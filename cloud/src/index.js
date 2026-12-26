import { renderApp } from "./ui.js";
const COOKIE="shm_session", VERSION="0.2.0";
const CURRENCIES=["IRR","IRT","USD"], PERIODS=["weekly","monthly","yearly"];
const json=(d,s=200,h={})=>new Response(JSON.stringify(d),{status:s,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store",...h}});
const now=()=>new Date().toISOString(), uid=()=>crypto.randomUUID();
function cookies(r){const o={};for(const p of(r.headers.get("cookie")||"").split(";")){const i=p.indexOf("=");if(i>0)o[p.slice(0,i).trim()]=decodeURIComponent(p.slice(i+1).trim())}return o}
function setCookie(t,r,max=14*86400){const sec=new URL(r.url).protocol==="https:"?"; Secure":"";return `${COOKIE}=${encodeURIComponent(t)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${Math.max(60,Math.min(+max||14*86400,14*86400))}${sec}`}
function clearCookie(r){const sec=new URL(r.url).protocol==="https:"?"; Secure":"";return `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${sec}`}
async function readJson(r){const t=await r.text();if(t.length>262144)throw new Error("body_too_large");return t?JSON.parse(t):{}}
const cleanEmail=v=>String(v||"").trim().toLowerCase();
const validEmail=v=>/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)&&v.length<=254;
async function rateLimit(env,key,limit,win){const w=Math.floor(Date.now()/1000/win)*win;const row=await env.DB.prepare("SELECT count FROM rate_limits WHERE key=? AND window_start=?").bind(key,w).first();if(row&&row.count>=limit)return false;await env.DB.prepare("INSERT INTO rate_limits(key,window_start,count) VALUES(?,?,1) ON CONFLICT(key,window_start) DO UPDATE SET count=count+1").bind(key,w).run();return true}
async function portal(env,req,path,{method="GET",body,token}={}){
 if(!env.SHM_PORTAL?.fetch)return{status:503,data:{error:"auth_unavailable"}};
 const headers={"content-type":"application/json","user-agent":"Sh.M-SubWatch/1.0"};
 const ip=req.headers.get("cf-connecting-ip");if(ip)headers["cf-connecting-ip"]=ip;
 if(token)headers.authorization=`Bearer ${token}`;
 try{const res=await env.SHM_PORTAL.fetch(new Request(`https://shm-portal${path}`,{method,headers,body:body===undefined?undefined:JSON.stringify(body)}));return{status:res.status,data:await res.json().catch(()=>({}))}}catch{return{status:503,data:{error:"auth_unavailable"}}}}
function publicUser(d){if(!d)return null;const id=d.user_id||d.id;if(!id||!d.email)return null;return{id:String(id),email:d.email,name:d.name||"",role:d.role||"user"}}
async function remember(env,u){const n=now();await env.DB.prepare("INSERT INTO account_profiles(user_id,email,name,role,created_at,updated_at) VALUES(?,?,?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET email=excluded.email,name=excluded.name,role=excluded.role,updated_at=excluded.updated_at").bind(u.id,u.email,u.name||null,u.role,n,n).run()}
async function currentUser(req,env){const token=cookies(req)[COOKIE];if(!token)return{user:null};const r=await portal(env,req,"/auth/me",{token});const user=r.status===200?publicUser(r.data):null;if(!user)return{user:null,invalid:r.status===401};await remember(env,user);return{user}}
function sameOrigin(req){const o=req.headers.get("origin");if(!o)return true;try{return new URL(o).origin===new URL(req.url).origin}catch{return false}}
async function authProxy(req,env,action){
 const body=await readJson(req),email=cleanEmail(body.email),ip=req.headers.get("cf-connecting-ip")||"unknown";
 if(!await rateLimit(env,`auth:${action}:${ip}:${email}`,action==="login"?20:10,900))return json({error:"rate_limited"},429);
 if(!validEmail(email))return json({error:"invalid_email"},400);
 const payload={email};
 if(["register","login","reset"].includes(action)){const p=String(body.password||"");if(p.length<8||p.length>200)return json({error:"invalid_password"},400);payload.password=p}
 if(action==="register")payload.name=String(body.name||"").trim().slice(0,100);
 if(["verify","reset"].includes(action)){const c=String(body.code||"").trim();if(!/^\d{4,8}$/.test(c))return json({error:"invalid_code"},400);payload.code=c}
 const r=await portal(env,req,`/auth/${action}`,{method:"POST",body:payload}),data=r.data||{};
 if(data.token){const user=publicUser(data);if(user)await remember(env,user);return json({ok:true,user},200,{"set-cookie":setCookie(data.token,req,data.expires_in)})}
 const safe={};for(const k of["ok","need_verify","message","error","email"])if(data[k]!==undefined)safe[k]=data[k];
 if(safe.need_verify)safe.email=email;
 return json(safe,r.status||502)}
export function validateSub(b){
 const name=String(b.name||"").trim().slice(0,120),amount=Number(b.amount);
 const currency=CURRENCIES.includes(b.currency)?b.currency:null,period=PERIODS.includes(b.period)?b.period:null;
 const next=String(b.next_renewal||b.nextRenewal||"").trim();
 if(!name)return{error:"name_required"};
 if(!Number.isFinite(amount)||amount<0||amount>1e15)return{error:"invalid_amount"};
 if(!currency)return{error:"invalid_currency"};if(!period)return{error:"invalid_period"};
 if(next&&!/^\d{4}-\d{2}-\d{2}$/.test(next))return{error:"invalid_date"};
 if(next&&Number.isNaN(Date.parse(next+"T00:00:00Z")))return{error:"invalid_date"};
 return{value:{name,amount,currency,period,next_renewal:next||null,category:String(b.category||"other").trim().slice(0,60)||"other",note:String(b.note||"").trim().slice(0,500),active:b.active===false||b.active===0?0:1}}}
export function advanceRenewal(iso,period){
 const d=new Date(iso+"T00:00:00Z");if(period==="weekly"){d.setUTCDate(d.getUTCDate()+7);return d.toISOString().slice(0,10)}
 const months=period==="monthly"?1:12,day=d.getUTCDate();
 d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+months);
 const last=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();
 d.setUTCDate(Math.min(day,last));return d.toISOString().slice(0,10)}
export function summarize(subs,today=new Date().toISOString().slice(0,10)){
 const perYear={weekly:52,monthly:12,yearly:1},totals={},cats={},upcoming=[];
 for(const s of subs){if(!s.active)continue;
  const m=s.amount*perYear[s.period]/12,y=s.amount*perYear[s.period];
  totals[s.currency]??={monthly:0,yearly:0,count:0};totals[s.currency].monthly+=m;totals[s.currency].yearly+=y;totals[s.currency].count++;
  cats[s.category]??={};cats[s.category][s.currency]??={monthly:0,yearly:0,count:0};
  cats[s.category][s.currency].monthly+=m;cats[s.category][s.currency].yearly+=y;cats[s.category][s.currency].count++;
  if(s.next_renewal){const days=Math.round((Date.parse(s.next_renewal)-Date.parse(today))/86400000);if(days<=7)upcoming.push({...s,days_left:days})}}
 upcoming.sort((a,b)=>a.days_left-b.days_left);
 return{totals,categories:cats,upcoming}}
async function listSubs(env,userId){const r=await env.DB.prepare("SELECT * FROM subscriptions WHERE user_id=? ORDER BY active DESC, next_renewal IS NULL, next_renewal, name").bind(userId).all();return r.results||[]}
const csvCell=v=>`"${String(v??"").replace(/"/g,'""')}"`;
async function handleApi(req,env,url){
 if(!env.DB)return json({error:"database_not_configured"},503);
 if(req.method!=="GET"&&!sameOrigin(req))return json({error:"bad_origin"},403);
 const path=url.pathname;
 if(path==="/api/health")return json({ok:true,service:"Sh.M-SubWatch",version:VERSION,auth:"Sh.M",portalBinding:!!env.SHM_PORTAL,time:now()});
 const am=path.match(/^\/api\/auth\/(register|verify|resend|forgot|reset|login)$/);
 if(am&&req.method==="POST")return authProxy(req,env,am[1]);
 if(path==="/api/auth/logout"&&req.method==="POST")return json({ok:true},200,{"set-cookie":clearCookie(req)});
 const auth=await currentUser(req,env),user=auth.user;
 if(!user)return json({error:"unauthorized"},401,auth.invalid?{"set-cookie":clearCookie(req)}:{});
 if(path==="/api/me")return json({user});
 if(path==="/api/dashboard"&&req.method==="GET"){const subs=await listSubs(env,user.id);return json({user,subscriptions:subs,...summarize(subs)})}
 if(path==="/api/subscriptions"&&req.method==="POST"){
  const c=await env.DB.prepare("SELECT COUNT(*) n FROM subscriptions WHERE user_id=?").bind(user.id).first();
  if(c.n>=500)return json({error:"limit_reached"},400);
  const v=validateSub(await readJson(req));if(v.error)return json({error:v.error},400);
  const s={id:uid(),user_id:user.id,...v.value,created_at:now(),updated_at:now()};
  await env.DB.prepare("INSERT INTO subscriptions(id,user_id,name,amount,currency,period,next_renewal,category,note,active,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)")
   .bind(s.id,s.user_id,s.name,s.amount,s.currency,s.period,s.next_renewal,s.category,s.note,s.active,s.created_at,s.updated_at).run();
  return json({subscription:s},201)}
 const sm=path.match(/^\/api\/subscriptions\/([0-9a-f-]{36})(\/renew)?$/i);
 if(sm){
  const own=await env.DB.prepare("SELECT * FROM subscriptions WHERE id=? AND user_id=?").bind(sm[1],user.id).first();
  if(!own)return json({error:"not_found"},404);
  if(sm[2]&&req.method==="POST"){
   if(!own.next_renewal)return json({error:"no_renewal_date"},400);
   const next=advanceRenewal(own.next_renewal,own.period);
   await env.DB.prepare("UPDATE subscriptions SET next_renewal=?,updated_at=? WHERE id=? AND user_id=?").bind(next,now(),own.id,user.id).run();
   return json({subscription:{...own,next_renewal:next}})}
  if(req.method==="PUT"){const v=validateSub(await readJson(req));if(v.error)return json({error:v.error},400);
   await env.DB.prepare("UPDATE subscriptions SET name=?,amount=?,currency=?,period=?,next_renewal=?,category=?,note=?,active=?,updated_at=? WHERE id=? AND user_id=?")
    .bind(v.value.name,v.value.amount,v.value.currency,v.value.period,v.value.next_renewal,v.value.category,v.value.note,v.value.active,now(),own.id,user.id).run();
   return json({subscription:{...own,...v.value}})}
  if(req.method==="DELETE"){await env.DB.prepare("DELETE FROM subscriptions WHERE id=? AND user_id=?").bind(own.id,user.id).run();return json({ok:true})}}
 if(path==="/api/export"&&req.method==="GET"){
  const subs=await listSubs(env,user.id),fmt=url.searchParams.get("format")||"json";
  const clean=subs.map(({user_id,...s})=>s);
  if(fmt==="csv"){const head=["id","name","amount","currency","period","next_renewal","category","note","active","created_at"];
   const body=[head.join(","),...clean.map(s=>head.map(k=>csvCell(s[k])).join(","))].join("\n");
   return new Response(body,{headers:{"content-type":"text/csv; charset=utf-8","content-disposition":'attachment; filename="shm-subwatch.csv"',"cache-control":"no-store"}})}
  return new Response(JSON.stringify({app:"Sh.M-SubWatch",version:VERSION,exported_at:now(),subscriptions:clean},null,2),
   {headers:{"content-type":"application/json; charset=utf-8","content-disposition":'attachment; filename="shm-subwatch-backup.json"',"cache-control":"no-store"}})}
 if(path==="/api/import"&&req.method==="POST"){
  const body=await readJson(req),items=Array.isArray(body)?body:body.subscriptions;
  if(!Array.isArray(items)||items.length>500)return json({error:"invalid_import"},400);
  let imported=0,skipped=0;
  for(const item of items){const v=validateSub(item);if(v.error){skipped++;continue}
   await env.DB.prepare("INSERT INTO subscriptions(id,user_id,name,amount,currency,period,next_renewal,category,note,active,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)")
    .bind(uid(),user.id,v.value.name,v.value.amount,v.value.currency,v.value.period,v.value.next_renewal,v.value.category,v.value.note,v.value.active,now(),now()).run();imported++}
  return json({ok:true,imported,skipped})}
 return json({error:"not_found"},404)}
const securityHeaders={"content-security-policy":"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'","x-content-type-options":"nosniff","x-frame-options":"DENY","referrer-policy":"strict-origin-when-cross-origin","permissions-policy":"camera=(), microphone=(), geolocation=()","strict-transport-security":"max-age=31536000; includeSubDomains"};
export default{async fetch(req,env){
 const url=new URL(req.url);
 try{
  if(url.pathname.startsWith("/api/"))return handleApi(req,env,url);
  if(url.pathname==="/"||url.pathname==="/en"||url.pathname==="/fa")
   return new Response(renderApp(url.pathname==="/en"?"en":"fa"),{headers:{"content-type":"text/html; charset=utf-8","cache-control":"no-store",...securityHeaders}});
  return new Response("Not found",{status:404,headers:securityHeaders});
 }catch(e){return json({error:e.message==="body_too_large"?"body_too_large":"internal_error"},e.message==="body_too_large"?413:500)}}};
