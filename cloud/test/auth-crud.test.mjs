import assert from "node:assert/strict";import worker from "../src/index.js";
const users={"ta":{user_id:"a",email:"a@x.com"},"tb":{user_id:"b",email:"b@x.com"}};
const portal={async fetch(r){const u=new URL(r.url);const body=r.method==="POST"?await r.json():{};
 const reply=(d,s=200)=>new Response(JSON.stringify(d),{status:s,headers:{"content-type":"application/json"}});
 if(u.pathname==="/auth/login")return body.email==="b@x.com"?reply({token:"tb",...users.tb}):reply({error:"invalid"},401);
 if(u.pathname==="/auth/me"){const t=(r.headers.get("authorization")||"").slice(7);return users[t]?reply(users[t]):reply({error:"x"},401)}
 return reply({ok:true})}};
class DB{constructor(){this.subs=[];this.rates=new Map()}
 prepare(sql){const db=this;let a=[];return{bind(...v){a=v;return this},
  async first(){if(sql.includes("rate_limits")){const n=db.rates.get(a[0])||0;return n?{count:n}:null}
   if(sql.includes("COUNT(*)"))return{n:db.subs.filter(s=>s.user_id===a[0]).length};
   if(sql.includes("WHERE id=?"))return db.subs.find(s=>s.id===a[0]&&s.user_id===a[1])||null;return null},
  async all(){return{results:db.subs.filter(s=>s.user_id===a[0])}},
  async run(){if(sql.includes("INSERT INTO rate_limits"))db.rates.set(a[0],(db.rates.get(a[0])||0)+1);
   else if(sql.includes("INSERT INTO subscriptions"))db.subs.push({id:a[0],user_id:a[1],name:a[2],amount:a[3],currency:a[4],period:a[5],next_renewal:a[6],category:a[7],note:a[8],active:a[9],created_at:a[10],updated_at:a[11]});
   else if(sql.includes("UPDATE subscriptions SET next_renewal")){const s=db.subs.find(x=>x.id===a[2]&&x.user_id===a[3]);s.next_renewal=a[0]}
   else if(sql.includes("UPDATE subscriptions SET name")){const s=db.subs.find(x=>x.id===a[9]&&x.user_id===a[10]);Object.assign(s,{name:a[0],amount:a[1],currency:a[2],period:a[3],next_renewal:a[4],category:a[5],note:a[6],active:a[7]})}
   else if(sql.includes("DELETE FROM subscriptions"))db.subs=db.subs.filter(s=>!(s.id===a[0]&&s.user_id===a[1]));
   return{success:true}}}}}
const db=new DB(),env={DB:db,SHM_PORTAL:portal};
const call=(p,{method="GET",body,cookie}={})=>worker.fetch(new Request("https://subwatch.example"+p,{method,headers:{"content-type":"application/json",origin:"https://subwatch.example",...(cookie?{cookie}:{})},body:body===undefined?undefined:JSON.stringify(body)}),env);
let r=await call("/api/health");assert.equal((await r.json()).portalBinding,true);
r=await call("/api/auth/login",{method:"POST",body:{email:"a@x.com",password:"wrongpass"}});assert.equal(r.status,401);
const cookieA="shm_session=ta",cookieB="shm_session=tb";
r=await call("/api/subscriptions",{method:"POST",cookie:cookieA,body:{name:"Host",amount:300000,currency:"IRT",period:"yearly",next_renewal:"2026-12-30",category:"hosting"}});
assert.equal(r.status,201);const sub=(await r.json()).subscription;
r=await call("/api/dashboard",{cookie:cookieB});assert.equal((await r.json()).subscriptions.length,0);
r=await call(`/api/subscriptions/${sub.id}`,{method:"DELETE",cookie:cookieB});assert.equal(r.status,404);
r=await call(`/api/subscriptions/${sub.id}`,{method:"PUT",cookie:cookieA,body:{name:"Host2",amount:360000,currency:"IRT",period:"yearly",next_renewal:"2026-12-30",category:"hosting",active:true}});assert.equal(r.status,200);
r=await call(`/api/subscriptions/${sub.id}/renew`,{method:"POST",cookie:cookieA,body:{}});assert.equal((await r.json()).subscription.next_renewal,"2027-12-30");
r=await call("/api/export?format=csv",{cookie:cookieA});assert.match(await r.text(),/Host2/);
r=await call("/api/import",{method:"POST",cookie:cookieA,body:{subscriptions:[{name:"Music",amount:10,currency:"USD",period:"monthly"}]}});assert.equal((await r.json()).imported,1);
r=await call(`/api/subscriptions/${sub.id}`,{method:"DELETE",cookie:cookieA});assert.equal(r.status,200);
assert.equal(db.subs.length,1); // imported remains in fake db only, cleaned with process
console.log("auth+CRUD+isolation ok");
