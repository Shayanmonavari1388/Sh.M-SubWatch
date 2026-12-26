import { renderApp } from "./ui.js";
import { ICON_WEBP_BASE64 } from "./icon.js";
let iconBytes=null;
function iconResponse(){if(!iconBytes){const bin=atob(ICON_WEBP_BASE64);iconBytes=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)iconBytes[i]=bin.charCodeAt(i)}return new Response(iconBytes,{headers:{...securityHeaders,"content-type":"image/webp","cache-control":"public, max-age=86400"}})}
const COOKIE="shm_session", VERSION="0.4.0";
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

// --- Telegram bot (@shmsubwatchbot) ---
// Token lives only in TELEGRAM_BOT_TOKEN secret; webhook secret derived via SHA-256.
export async function telegramWebhookSecret(env){
 if(!env.TELEGRAM_BOT_TOKEN)return null;
 const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(`shm-subwatch-telegram-webhook:${env.TELEGRAM_BOT_TOKEN}`));
 return [...new Uint8Array(digest)].map(b=>b.toString(16).padStart(2,"0")).join("")}
function timingSafeEqual(a,b){const x=new TextEncoder().encode(String(a||"")),y=new TextEncoder().encode(String(b||""));
 if(x.length!==y.length)return false;let d=0;for(let i=0;i<x.length;i++)d|=x[i]^y[i];return d===0}
async function telegramApi(env,method,payload){
 const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),8000);
 try{const res=await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/${method}`,
  {method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(payload),signal:ctrl.signal});
  const data=await res.json().catch(()=>({}));
  return{status:res.status,ok:res.ok&&data.ok!==false,data}}finally{clearTimeout(timer)}}
export async function handleTelegramWebhook(req,env){
 if(req.method!=="POST")return json({error:"method_not_allowed"},405);
 const secret=await telegramWebhookSecret(env);
 if(!secret||!timingSafeEqual(req.headers.get("x-telegram-bot-api-secret-token")||"",secret))
  return json({error:"unauthorized"},401);
 let update;try{update=await readJson(req)}catch{return json({error:"invalid_json"},400)}
 const msg=update.message||update.edited_message;
 const chatId=msg?.chat?.id;
 if(chatId!==undefined&&chatId!==null){
  const cmd=String(msg.text||"").trim().toLowerCase();
  let text;
  if((cmd==="/link"||cmd.startsWith("/link ")||cmd==="/start link")&&env.DB){
   try{const {code}=await createLinkCode(env,chatId);
    text=["Sh.M-SubWatch — کد اتصال برنامه دسکتاپ","",
     `کد اتصال: ${code}`,"",
     "این کد را در برنامه دسکتاپ SubWatch، بخش «اتصال تلگرام» وارد کنید.",
     "کد فقط ۱۰ دقیقه اعتبار دارد و یک‌بار مصرف است. آن را با کسی به اشتراک نگذارید.","",
     `Chat ID شما: ${chatId}`].join("\n")}
   catch{text="ساخت کد اتصال ناموفق بود؛ کمی بعد دوباره /link را بفرستید."}
  }else{
   text=["Sh.M-SubWatch","",`Chat ID شما: ${chatId}`,`Your chat ID: ${chatId}`,"",
    "برای یادآوری در سایت: وارد https://subwatch.shayanmonavari.ir شوید و همین Chat ID را در بخش تلگرام ذخیره کنید.",
    "برای اتصال برنامه دسکتاپ: دستور /link را بفرستید تا کد اتصال یک‌بارمصرف بگیرید.","",
    "Website: paste this chat ID into the Telegram section of your SubWatch dashboard.",
    "Desktop app: send /link to get a one-time connection code."].join("\n")}
  try{await telegramApi(env,"sendMessage",{chat_id:chatId,text,disable_web_page_preview:true})}catch{}}
 return json({ok:true})}
export async function registerTelegramWebhook(env){
 if(!env.TELEGRAM_BOT_TOKEN)return{ok:false,error:"telegram_not_configured"};
 const secret=await telegramWebhookSecret(env);
 const r=await telegramApi(env,"setWebhook",{url:"https://subwatch.shayanmonavari.ir/api/telegram/webhook",
  secret_token:secret,allowed_updates:["message"],drop_pending_updates:false});
 return r.ok?{ok:true,webhook:"https://subwatch.shayanmonavari.ir/api/telegram/webhook"}
  :{ok:false,error:`telegram_http_${r.status}`}}
export async function runRenewalReminders(env,today=new Date().toISOString().slice(0,10)){
 if(!env.TELEGRAM_BOT_TOKEN||!env.DB)return 0;
 const rows=await env.DB.prepare(`SELECT s.*,t.chat_id FROM subscriptions s
  JOIN telegram_settings t ON t.user_id=s.user_id
  WHERE s.active=1 AND t.enabled=1 AND t.chat_id IS NOT NULL AND t.chat_id<>''
   AND s.next_renewal IS NOT NULL AND s.next_renewal>=date(?) AND s.next_renewal<=date(?,'+7 days')
   AND NOT EXISTS(SELECT 1 FROM telegram_reminders r WHERE r.subscription_id=s.id AND r.renewal_date=s.next_renewal)
  ORDER BY s.next_renewal LIMIT 100`).bind(today,today).all();
 let sent=0;const cur={IRT:"تومان",IRR:"ریال",USD:"دلار"};
 for(const s of rows.results||[]){
  const days=Math.round((Date.parse(s.next_renewal)-Date.parse(today))/86400000);
  const when=days===0?"امروز":days===1?"فردا":`${days} روز دیگر`;
  const text=`یادآوری تمدید Sh.M-SubWatch\n\n${s.name}\nمبلغ: ${Number(s.amount).toLocaleString("fa-IR")} ${cur[s.currency]||s.currency}\nتمدید: ${s.next_renewal} (${when})\nhttps://subwatch.shayanmonavari.ir`;
  try{const r=await telegramApi(env,"sendMessage",{chat_id:s.chat_id,text,disable_web_page_preview:true});
   if(r.ok){await env.DB.prepare("INSERT OR IGNORE INTO telegram_reminders(subscription_id,user_id,renewal_date,sent_at) VALUES(?,?,?,?)")
    .bind(s.id,s.user_id,s.next_renewal,now()).run();sent++}}catch{}}
 return sent}


// --- Desktop <-> Telegram link (bot token never leaves the server) ---
// Ownership proof: the one-time code is only ever shown inside the Telegram
// chat itself (bot /link) or to the logged-in account that saved that chat ID.
// The desktop receives a scoped, revocable device token; only its SHA-256
// hash is stored server-side.
export async function sha256Hex(text){
 const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(String(text)));
 return [...new Uint8Array(digest)].map(b=>b.toString(16).padStart(2,"0")).join("")}
const LINK_ALPHABET="ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no 0/O/1/I/L confusion
export function normalizeLinkCode(v){return String(v||"").toUpperCase().replace(/[^A-Z0-9]/g,"")}
export async function createLinkCode(env,chatId,userId=null){
 const bytes=crypto.getRandomValues(new Uint8Array(10));
 const raw=[...bytes].map(b=>LINK_ALPHABET[b%LINK_ALPHABET.length]).join("");
 const code=`${raw.slice(0,5)}-${raw.slice(5)}`;
 const expiresAt=Math.floor(Date.now()/1000)+600; // 10 minutes
 await env.DB.prepare("DELETE FROM telegram_link_codes WHERE chat_id=? AND used_at IS NULL").bind(String(chatId)).run();
 await env.DB.prepare("INSERT INTO telegram_link_codes(code_hash,chat_id,user_id,expires_at,created_at) VALUES(?,?,?,?,?)")
  .bind(await sha256Hex(raw),String(chatId),userId,expiresAt,now()).run();
 return{code,expires_at:new Date(expiresAt*1000).toISOString()}}
const maskChat=id=>{const v=String(id||"");return v.length>4?`…${v.slice(-4)}`:v};
async function deviceFromRequest(req,env){
 const m=(req.headers.get("authorization")||"").match(/^Bearer (swd_[A-Za-z0-9_-]{32,})$/);
 if(!m)return null;
 const row=await env.DB.prepare("SELECT * FROM desktop_devices WHERE token_hash=? AND revoked_at IS NULL")
  .bind(await sha256Hex(m[1])).first();
 if(!row)return null;
 await env.DB.prepare("UPDATE desktop_devices SET last_used_at=? WHERE id=?").bind(now(),row.id).run();
 return row}
async function deviceTarget(env,device){
 // If linked from a logged-in account, follow that account's current
 // Telegram settings (chat ID / enabled) so the website stays in control.
 if(device.user_id){
  const row=await env.DB.prepare("SELECT chat_id,enabled FROM telegram_settings WHERE user_id=?").bind(device.user_id).first();
  if(row)return{chat_id:row.chat_id||device.chat_id,enabled:!!row.enabled}}
 return{chat_id:device.chat_id,enabled:true}}
export function validateDesktopAlerts(body){
 const items=Array.isArray(body?.alerts)?body.alerts:null;
 if(!items||!items.length||items.length>20)return{error:"invalid_alerts"};
 const out=[];
 for(const a of items){
  const name=String(a?.name||"").trim().slice(0,80),amount=Number(a?.amount);
  const currency=CURRENCIES.includes(a?.currency)?a.currency:null;
  const renewal=String(a?.next_renewal||"").trim(),days=Number(a?.days_left);
  if(!name||!Number.isFinite(amount)||amount<0||amount>1e15||!currency)return{error:"invalid_alerts"};
  if(!/^\d{4}-\d{2}-\d{2}$/.test(renewal)||Number.isNaN(Date.parse(renewal+"T00:00:00Z")))return{error:"invalid_alerts"};
  if(!Number.isInteger(days)||days<-365||days>30)return{error:"invalid_alerts"};
  out.push({name,amount,currency,next_renewal:renewal,days_left:days})}
 return{value:out}}
async function handleDesktopTelegram(req,env,path){
 const ip=req.headers.get("cf-connecting-ip")||"unknown";
 if(path==="/api/desktop/telegram/link"&&req.method==="POST"){
  if(!await rateLimit(env,`dtg-link:${ip}`,10,900))return json({error:"rate_limited"},429);
  const body=await readJson(req),code=normalizeLinkCode(body.code);
  const chatId=String(body.chat_id||"").trim();
  if(code.length!==10)return json({error:"invalid_code"},400);
  if(chatId&&!/^-?\d{5,20}$/.test(chatId))return json({error:"invalid_chat_id"},400);
  const row=await env.DB.prepare("SELECT * FROM telegram_link_codes WHERE code_hash=?")
   .bind(await sha256Hex(code)).first();
  if(!row||row.used_at||row.expires_at<Math.floor(Date.now()/1000))
   return json({error:"code_expired_or_used"},400);
  if(chatId&&chatId!==String(row.chat_id))return json({error:"chat_id_mismatch"},400);
  const claimed=await env.DB.prepare("UPDATE telegram_link_codes SET used_at=? WHERE code_hash=? AND used_at IS NULL")
   .bind(now(),row.code_hash).run();
  if(!claimed.meta?.changes)return json({error:"code_expired_or_used"},400);
  const tokenBytes=crypto.getRandomValues(new Uint8Array(32));
  const token="swd_"+btoa(String.fromCharCode(...tokenBytes)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
  const device={id:uid(),user_id:row.user_id||null,chat_id:String(row.chat_id),
   name:String(body.device_name||"").trim().slice(0,60)||null,created_at:now()};
  await env.DB.prepare("INSERT INTO desktop_devices(id,user_id,chat_id,token_hash,name,created_at) VALUES(?,?,?,?,?,?)")
   .bind(device.id,device.user_id,device.chat_id,await sha256Hex(token),device.name,device.created_at).run();
  return json({ok:true,device_id:device.id,device_token:token,chat_id_masked:maskChat(device.chat_id),
   linked_account:!!device.user_id,bot:"@shmsubwatchbot"})}
 const device=await deviceFromRequest(req,env);
 if(!device)return json({error:"unauthorized"},401);
 const target=await deviceTarget(env,device);
 if(path==="/api/desktop/telegram/status"&&req.method==="GET")
  return json({ok:true,linked:true,chat_id_masked:maskChat(target.chat_id),enabled:target.enabled,
   linked_account:!!device.user_id,configured:!!env.TELEGRAM_BOT_TOKEN,bot:"@shmsubwatchbot"});
 if(path==="/api/desktop/telegram/unlink"&&req.method==="POST"){
  await env.DB.prepare("UPDATE desktop_devices SET revoked_at=? WHERE id=?").bind(now(),device.id).run();
  return json({ok:true,unlinked:true})}
 if(path==="/api/desktop/telegram/test"&&req.method==="POST"){
  if(!env.TELEGRAM_BOT_TOKEN)return json({error:"telegram_not_configured"},503);
  if(!target.enabled)return json({error:"telegram_disabled"},400);
  if(!await rateLimit(env,`dtg-test:${device.id}`,5,3600))return json({error:"rate_limited"},429);
  const r=await telegramApi(env,"sendMessage",{chat_id:target.chat_id,
   text:"Sh.M-SubWatch: اتصال برنامه دسکتاپ به تلگرام برقرار است. پیام آزمایشی رسید.\nhttps://subwatch.shayanmonavari.ir",
   disable_web_page_preview:true}).catch(()=>({ok:false,status:0}));
  return json(r.ok?{ok:true}:{ok:false,error:`telegram_http_${r.status}`},r.ok?200:502)}
 if(path==="/api/desktop/telegram/alerts"&&req.method==="POST"){
  if(!env.TELEGRAM_BOT_TOKEN)return json({error:"telegram_not_configured"},503);
  if(!target.enabled)return json({error:"telegram_disabled"},400);
  if(!await rateLimit(env,`dtg-alerts:${device.id}`,20,3600))return json({error:"rate_limited"},429);
  const v=validateDesktopAlerts(await readJson(req));if(v.error)return json({error:v.error},400);
  const fresh=[];
  for(const a of v.value){
   const key=await sha256Hex(`${a.name}|${a.next_renewal}|${a.amount}|${a.currency}`);
   const seen=await env.DB.prepare("SELECT 1 x FROM desktop_alert_log WHERE device_id=? AND alert_key=?")
    .bind(device.id,key).first();
   if(!seen)fresh.push({...a,key})}
  if(!fresh.length)return json({ok:true,sent:0,skipped:v.value.length});
  const cur={IRT:"تومان",IRR:"ریال",USD:"دلار"};
  const lines=fresh.map(a=>{
   const when=a.days_left<0?`${-a.days_left} روز گذشته`:a.days_left===0?"امروز":a.days_left===1?"فردا":`${a.days_left} روز دیگر`;
   return `• ${a.name} — ${Number(a.amount).toLocaleString("fa-IR")} ${cur[a.currency]}\n  تمدید: ${a.next_renewal} (${when})`});
  const text=`یادآوری تمدید Sh.M-SubWatch (برنامه دسکتاپ)\n\n${lines.join("\n")}\n\nhttps://subwatch.shayanmonavari.ir`;
  const r=await telegramApi(env,"sendMessage",{chat_id:target.chat_id,text,disable_web_page_preview:true})
   .catch(()=>({ok:false,status:0}));
  if(!r.ok)return json({ok:false,error:`telegram_http_${r.status}`},502);
  for(const a of fresh)
   await env.DB.prepare("INSERT OR IGNORE INTO desktop_alert_log(device_id,alert_key,sent_at) VALUES(?,?,?)")
    .bind(device.id,a.key,now()).run();
  return json({ok:true,sent:fresh.length,skipped:v.value.length-fresh.length})}
 return json({error:"not_found"},404)}

async function handleApi(req,env,url){
 if(!env.DB)return json({error:"database_not_configured"},503);
 if(req.method!=="GET"&&!sameOrigin(req))return json({error:"bad_origin"},403);
 const path=url.pathname;
 if(path==="/api/health")return json({ok:true,service:"Sh.M-SubWatch",version:VERSION,auth:"Sh.M",portalBinding:!!env.SHM_PORTAL,telegramConfigured:!!env.TELEGRAM_BOT_TOKEN,telegramBot:"@shmsubwatchbot",telegramWebhook:"/api/telegram/webhook",desktopTelegram:true,time:now()});
 if(path==="/api/telegram/webhook")return handleTelegramWebhook(req,env);
 if(path.startsWith("/api/desktop/telegram/"))return handleDesktopTelegram(req,env,path);
 if(path==="/api/telegram/setup"&&req.method==="POST"){
  const ip=req.headers.get("cf-connecting-ip")||"unknown";
  if(!await rateLimit(env,`tg-setup:${ip}`,5,3600))return json({error:"rate_limited"},429);
  const r=await registerTelegramWebhook(env);
  return json(r,r.ok?200:(r.error==="telegram_not_configured"?503:502))}
 const am=path.match(/^\/api\/auth\/(register|verify|resend|forgot|reset|login)$/);
 if(am&&req.method==="POST")return authProxy(req,env,am[1]);
 if(path==="/api/auth/logout"&&req.method==="POST")return json({ok:true},200,{"set-cookie":clearCookie(req)});
 const auth=await currentUser(req,env),user=auth.user;
 if(!user)return json({error:"unauthorized"},401,auth.invalid?{"set-cookie":clearCookie(req)}:{});
 if(path==="/api/me")return json({user});
 if(path==="/api/telegram/settings"&&req.method==="GET"){
  const row=await env.DB.prepare("SELECT chat_id,enabled FROM telegram_settings WHERE user_id=?").bind(user.id).first();
  return json({chat_id:row?.chat_id||"",enabled:row?!!row.enabled:true,configured:!!env.TELEGRAM_BOT_TOKEN,bot:"@shmsubwatchbot"})}
 if(path==="/api/telegram/settings"&&req.method==="PUT"){
  const body=await readJson(req),chatId=String(body.chat_id||"").trim();
  if(chatId&&!/^-?\d{5,20}$/.test(chatId))return json({error:"invalid_chat_id"},400);
  await env.DB.prepare("INSERT INTO telegram_settings(user_id,chat_id,enabled,updated_at) VALUES(?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET chat_id=excluded.chat_id,enabled=excluded.enabled,updated_at=excluded.updated_at")
   .bind(user.id,chatId||null,body.enabled===false?0:1,now()).run();
  return json({ok:true,chat_id:chatId,enabled:body.enabled!==false,configured:!!env.TELEGRAM_BOT_TOKEN})}
 if(path==="/api/telegram/test"&&req.method==="POST"){
  if(!env.TELEGRAM_BOT_TOKEN)return json({error:"telegram_not_configured"},503);
  const row=await env.DB.prepare("SELECT chat_id,enabled FROM telegram_settings WHERE user_id=?").bind(user.id).first();
  if(!row?.chat_id)return json({error:"chat_id_not_set"},400);
  const r=await telegramApi(env,"sendMessage",{chat_id:row.chat_id,
   text:"Sh.M-SubWatch: پیام آزمایشی رسید. یادآوری تمدید اشتراک‌ها فعال است.\nhttps://subwatch.shayanmonavari.ir",
   disable_web_page_preview:true}).catch(()=>({ok:false,status:0}));
  return json(r.ok?{ok:true,detail:`http_${r.status}`}:{ok:false,error:`telegram_http_${r.status}`},r.ok?200:502)}
 if(path==="/api/telegram/link-code"&&req.method==="POST"){
  if(!await rateLimit(env,`tg-link-code:${user.id}`,10,3600))return json({error:"rate_limited"},429);
  const row=await env.DB.prepare("SELECT chat_id,enabled FROM telegram_settings WHERE user_id=?").bind(user.id).first();
  if(!row?.chat_id)return json({error:"chat_id_not_set"},400);
  const {code,expires_at}=await createLinkCode(env,row.chat_id,user.id);
  return json({ok:true,code,expires_at,chat_id_masked:maskChat(row.chat_id)})}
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
export default{async scheduled(event,env,ctx){ctx.waitUntil(runRenewalReminders(env))},
async fetch(req,env){
 const url=new URL(req.url);
 try{
  if((url.pathname==="/assets/icon.webp"||url.pathname==="/favicon.ico"||url.pathname==="/favicon.webp")&&req.method==="GET")return iconResponse();
  if(url.pathname.startsWith("/api/"))return handleApi(req,env,url);
  if(url.pathname==="/"||url.pathname==="/en"||url.pathname==="/fa")
   return new Response(renderApp(url.pathname==="/en"?"en":"fa"),{headers:{"content-type":"text/html; charset=utf-8","cache-control":"no-store",...securityHeaders}});
  return new Response("Not found",{status:404,headers:securityHeaders});
 }catch(e){return json({error:e.message==="body_too_large"?"body_too_large":"internal_error"},e.message==="body_too_large"?413:500)}}};
