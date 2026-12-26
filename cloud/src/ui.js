export function renderApp(lang="fa"){
const fa=lang!=="en";
const t=fa?{title:"Sh.M-SubWatch",sub:"اشتراک‌ها و هزینه‌های نرم‌افزاری، یک‌جا و زیر حساب Sh.M تو",login:"ورود",register:"ثبت‌نام",email:"ایمیل",password:"رمز عبور",name:"نام",code:"کد تأیید",forgot:"فراموشی رمز",add:"افزودن اشتراک",save:"ذخیره",logout:"خروج",monthly:"مجموع ماهانه",yearly:"مجموع سالانه",active:"فعال",renewals:"تمدیدهای نزدیک",empty:"هنوز اشتراکی نداری؛ اولین اشتراکت را اضافه کن.",exportJ:"خروجی JSON / پشتیبان",exportC:"خروجی CSV",import:"وارد کردن JSON",search:"جست‌وجو…",all:"همه دسته‌ها"}
:{title:"Sh.M-SubWatch",sub:"Subscriptions and software costs, in one place under your Sh.M account",login:"Sign in",register:"Register",email:"Email",password:"Password",name:"Name",code:"Verification code",forgot:"Forgot password",add:"Add subscription",save:"Save",logout:"Sign out",monthly:"Monthly total",yearly:"Yearly total",active:"Active",renewals:"Upcoming renewals",empty:"No subscriptions yet; add your first one.",exportJ:"Export JSON / backup",exportC:"Export CSV",import:"Import JSON",search:"Search…",all:"All categories"};
return `<!doctype html><html lang="${fa?"fa":"en"}" dir="${fa?"rtl":"ltr"}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${t.title}</title>
<meta name="description" content="${t.sub}">
<style>
:root{--bg:#100e0c;--surface:#191613;--surface2:#211d18;--line:#322b23;--text:#f4efe7;--muted:#b3a893;--brand:#c99a3c;--accent:#3fae8a;--warn:#d9a441;--danger:#d95f4b;--radius:14px}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font-family:${fa?"Tahoma,'Segoe UI',sans-serif":"'Segoe UI',Inter,sans-serif"};line-height:1.7}
a{color:var(--brand)}button,input,select,textarea{font:inherit;color:var(--text);background:var(--surface2);border:1px solid var(--line);border-radius:10px;padding:10px 12px;min-height:44px}
button{cursor:pointer}button.primary{background:var(--brand);color:#171310;border-color:var(--brand);font-weight:700}
button.ghost{background:transparent}button:focus-visible,input:focus-visible,select:focus-visible,a:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.wrap{max-width:1180px;margin:auto;padding:20px}header{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
.brand{display:flex;align-items:center;gap:12px}.mark{width:44px;height:44px;border:1px solid var(--brand);border-radius:12px;display:grid;place-items:center;color:var(--brand);font-weight:800}
h1{font-size:28px;margin:0;line-height:1.3}.sub{color:var(--muted);margin:4px 0 0}
.card{background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);padding:18px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px;margin:18px 0}
.kpi b{font-size:26px;font-variant-numeric:tabular-nums;display:block}.kpi span{color:var(--muted)}
.layout{display:grid;grid-template-columns:360px 1fr;gap:16px;align-items:start}@media(max-width:820px){.layout{grid-template-columns:1fr}}
form{display:grid;gap:10px}label{display:grid;gap:4px;color:var(--muted);font-size:14px}
.row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.between{justify-content:space-between}
.sub-item{display:flex;justify-content:space-between;gap:12px;padding:14px 0;border-bottom:1px solid var(--line);flex-wrap:wrap}
.sub-item:last-child{border-bottom:0}.amount{font-variant-numeric:tabular-nums;font-weight:700}
.badge{border:1px solid var(--line);border-radius:999px;padding:1px 9px;color:var(--muted);font-size:13px}
.warn{color:var(--warn)}.danger{color:var(--danger)}.ok{color:var(--accent)}.muted{color:var(--muted)}
.hidden{display:none!important}.msg{min-height:24px}.tabs{display:flex;gap:8px;margin-bottom:12px}.tabs button[aria-selected="true"]{background:var(--brand);color:#171310;font-weight:700}
footer{color:var(--muted);padding:24px 0;font-size:14px}@media(prefers-reduced-motion:reduce){*{transition:none!important}}
</style></head><body><div class="wrap">
<header><div class="brand"><div class="mark" aria-hidden="true">Sh.M</div><div><h1>${t.title}</h1><p class="sub">${t.sub}</p></div></div>
<div class="row"><a href="${fa?"/en":"/fa"}">${fa?"English":"فارسی"}</a><span id="who" class="muted"></span><button id="logout" class="ghost hidden">${t.logout}</button></div></header>

<section id="auth" class="card" style="max-width:460px;margin:32px auto">
<div class="tabs" role="tablist"><button id="tab-login" aria-selected="true">${t.login}</button><button id="tab-register" aria-selected="false">${t.register}</button></div>
<form id="auth-form">
<label id="name-wrap" class="hidden">${t.name}<input id="name" autocomplete="name"></label>
<label>${t.email}<input id="email" type="email" required autocomplete="email" dir="ltr"></label>
<label id="pass-wrap">${t.password}<input id="password" type="password" required minlength="8" autocomplete="current-password"></label>
<label id="code-wrap" class="hidden">${t.code}<input id="code" inputmode="numeric" autocomplete="one-time-code" dir="ltr"></label>
<button class="primary" id="auth-submit">${t.login}</button>
<div class="row between"><button type="button" class="ghost" id="forgot">${t.forgot}</button><button type="button" class="ghost hidden" id="resend">${fa?"ارسال دوباره کد":"Resend code"}</button></div>
<p class="msg" id="auth-msg" role="status"></p></form></section>

<main id="app" class="hidden">
<div class="grid" id="kpis"></div>
<section class="card" id="renewal-card"><h2>${t.renewals}</h2><div id="renewals"></div></section>
<div class="layout" style="margin-top:16px">
<section class="card"><h2 id="form-title">${t.add}</h2>
<form id="sub-form"><input type="hidden" id="f-id">
<label>${fa?"نام":"Name"}<input id="f-name" required maxlength="120"></label>
<label>${fa?"مبلغ":"Amount"}<input id="f-amount" type="number" min="0" step="any" required dir="ltr"></label>
<label>${fa?"ارز":"Currency"}<select id="f-currency"><option value="IRT">${fa?"تومان":"Toman"}</option><option value="IRR">${fa?"ریال":"Rial"}</option><option value="USD">${fa?"دلار":"USD"}</option></select></label>
<label>${fa?"دوره":"Period"}<select id="f-period"><option value="monthly">${fa?"ماهانه":"Monthly"}</option><option value="weekly">${fa?"هفتگی":"Weekly"}</option><option value="yearly">${fa?"سالانه":"Yearly"}</option></select></label>
<label>${fa?"تمدید بعدی":"Next renewal"}<input id="f-renewal" type="date" dir="ltr"></label>
<label>${fa?"دسته":"Category"}<input id="f-category" list="cats" placeholder="streaming"><datalist id="cats"></datalist></label>
<label>${fa?"یادداشت":"Note"}<textarea id="f-note" rows="2" maxlength="500"></textarea></label>
<label class="row"><input type="checkbox" id="f-active" checked style="min-height:auto"> ${t.active}</label>
<div class="row"><button class="primary">${t.save}</button><button type="button" class="ghost hidden" id="cancel-edit">${fa?"لغو ویرایش":"Cancel edit"}</button></div>
<p class="msg" id="form-msg" role="status"></p></form>
<hr style="border-color:var(--line)">
<div class="row"><a href="/api/export?format=json"><button type="button">${t.exportJ}</button></a>
<a href="/api/export?format=csv"><button type="button">${t.exportC}</button></a>
<label style="display:inline-block"><span class="badge" style="padding:10px 12px;cursor:pointer">${t.import}</span><input id="import-file" type="file" accept="application/json" class="hidden"></label></div>
</section>
<section class="card"><div class="row between"><h2>${fa?"اشتراک‌ها":"Subscriptions"}</h2>
<div class="row"><input id="search" placeholder="${t.search}"><select id="cat-filter"><option value="">${t.all}</option></select></div></div>
<div id="list"></div><div id="cat-report" class="muted"></div></section>
</div></main>
<footer>Sh.M-SubWatch · <a href="https://shayanmonavari.ir">shayanmonavari.ir</a> · <a href="https://login.shayanmonavari.ir">${fa?"حساب Sh.M":"Sh.M account"}</a></footer>
</div>
<script>
const FA=${fa?"true":"false"};let mode="login",subs=[],summary=null;
const $=id=>document.getElementById(id),fmt=n=>new Intl.NumberFormat(FA?"fa-IR":"en-US",{maximumFractionDigits:2}).format(n);
const cur={IRT:FA?"تومان":"Toman",IRR:FA?"ریال":"Rial",USD:FA?"دلار":"USD"};
const per={weekly:FA?"هفتگی":"weekly",monthly:FA?"ماهانه":"monthly",yearly:FA?"سالانه":"yearly"};
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
async function api(path,opt={}){const r=await fetch(path,{headers:{"content-type":"application/json"},...opt});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||r.status);return d}
function setMode(m){mode=m;$("tab-login").setAttribute("aria-selected",m==="login");$("tab-register").setAttribute("aria-selected",m==="register");
$("name-wrap").classList.toggle("hidden",m!=="register");$("code-wrap").classList.add("hidden");$("pass-wrap").classList.remove("hidden");
$("auth-submit").textContent=m==="login"?"${t.login}":"${t.register}"}
$("tab-login").onclick=()=>setMode("login");$("tab-register").onclick=()=>setMode("register");
$("forgot").onclick=async()=>{try{await api("/api/auth/forgot",{method:"POST",body:JSON.stringify({email:$("email").value})});mode="reset";
$("code-wrap").classList.remove("hidden");$("auth-submit").textContent=FA?"بازنشانی رمز":"Reset password";$("auth-msg").textContent=FA?"اگر حساب باشد، کد ارسال شد.":"If the account exists, a code was sent."}catch(e){$("auth-msg").textContent=e.message}};
$("resend").onclick=async()=>{try{await api("/api/auth/resend",{method:"POST",body:JSON.stringify({email:$("email").value})});$("auth-msg").textContent=FA?"کد دوباره ارسال شد.":"Code resent."}catch(e){$("auth-msg").textContent=e.message}};
$("auth-form").onsubmit=async e=>{e.preventDefault();$("auth-msg").textContent="…";
 const body={email:$("email").value,password:$("password").value,name:$("name").value,code:$("code").value};
 try{const action=mode==="reset"?"reset":($("code-wrap").classList.contains("hidden")?mode:"verify");
  const d=await api("/api/auth/"+action,{method:"POST",body:JSON.stringify(body)});
  if(d.need_verify){$("code-wrap").classList.remove("hidden");$("resend").classList.remove("hidden");$("pass-wrap").classList.add("hidden");
   $("auth-submit").textContent=FA?"تأیید کد":"Verify code";$("auth-msg").textContent=FA?"کد تأیید ایمیل را وارد کن.":"Enter the email verification code.";return}
  await load()}catch(err){$("auth-msg").textContent=err.message}};
$("logout").onclick=async()=>{await api("/api/auth/logout",{method:"POST",body:"{}"});location.reload()};
async function load(){try{const d=await api("/api/dashboard");subs=d.subscriptions;summary=d;
 $("auth").classList.add("hidden");$("app").classList.remove("hidden");$("logout").classList.remove("hidden");
 $("who").textContent=d.user.name||d.user.email;render()}catch{$("auth").classList.remove("hidden")}}
function render(){
 const totals=summary.totals||{},keys=Object.keys(totals);
 $("kpis").innerHTML=keys.length?keys.map(c=>'<div class="card kpi"><span>'+cur[c]+' · ${t.monthly}</span><b>'+fmt(totals[c].monthly)+'</b><span>${t.yearly}: '+fmt(totals[c].yearly)+' · '+totals[c].count+'</span></div>').join("")
  :'<div class="card kpi"><span>${t.monthly}</span><b>0</b></div>';
 const up=summary.upcoming||[];
 $("renewals").innerHTML=up.length?up.map(s=>'<div class="sub-item"><span>'+esc(s.name)+'</span><span class="'+(s.days_left<0?"danger":"warn")+'">'+(s.days_left<0?(FA?"گذشته ":"overdue ")+Math.abs(s.days_left):s.days_left)+(FA?" روز":" days")+' · '+esc(s.next_renewal)+'</span></div>').join(""):'<p class="muted">'+(FA?"تمدیدی در ۷ روز آینده نیست.":"No renewals in the next 7 days.")+'</p>';
 const cats=[...new Set(subs.map(s=>s.category))];
 $("cats").innerHTML=cats.map(c=>'<option value="'+esc(c)+'">').join("");
 const sel=$("cat-filter"),curVal=sel.value;
 sel.innerHTML='<option value="">${t.all}</option>'+cats.map(c=>'<option>'+esc(c)+'</option>').join("");sel.value=curVal;
 const q=$("search").value.trim().toLowerCase(),cf=sel.value;
 const shown=subs.filter(s=>(!cf||s.category===cf)&&(!q||s.name.toLowerCase().includes(q)||s.category.toLowerCase().includes(q)));
 $("list").innerHTML=shown.length?shown.map(s=>'<div class="sub-item"><div><b>'+esc(s.name)+'</b> <span class="badge">'+esc(s.category)+'</span> '+(s.active?'':'<span class="badge">'+(FA?"غیرفعال":"inactive")+'</span>')
  +'<div class="muted">'+per[s.period]+(s.next_renewal?' · '+(FA?"تمدید: ":"renewal: ")+esc(s.next_renewal):"")+(s.note?' · '+esc(s.note):"")+'</div></div>'
  +'<div class="row"><span class="amount">'+fmt(s.amount)+' '+cur[s.currency]+'</span>'
  +(s.next_renewal?'<button data-act="renew" data-id="'+s.id+'">'+(FA?"تمدید شد":"Renewed")+'</button>':"")
  +'<button data-act="edit" data-id="'+s.id+'">'+(FA?"ویرایش":"Edit")+'</button>'
  +'<button data-act="del" data-id="'+s.id+'">'+(FA?"حذف":"Delete")+'</button></div></div>').join("")
  :'<p class="muted">${t.empty}</p>';
 const cr=summary.categories||{};
 $("cat-report").innerHTML=Object.keys(cr).length?'<h3>'+(FA?"گزارش دسته‌ها":"Categories")+'</h3>'+Object.entries(cr).map(([c,v])=>'<div>'+esc(c)+': '+Object.entries(v).map(([cur2,x])=>fmt(x.monthly)+' '+cur[cur2]+'/'+(FA?"ماه":"mo")).join(" · ")+'</div>').join(""):"";
 document.querySelectorAll("[data-act]").forEach(b=>b.onclick=()=>act(b.dataset.act,b.dataset.id))}
async function act(kind,id){const s=subs.find(x=>x.id===id);
 if(kind==="edit"){$("f-id").value=s.id;$("f-name").value=s.name;$("f-amount").value=s.amount;$("f-currency").value=s.currency;
  $("f-period").value=s.period;$("f-renewal").value=s.next_renewal||"";$("f-category").value=s.category;$("f-note").value=s.note||"";
  $("f-active").checked=!!s.active;$("form-title").textContent=FA?"ویرایش اشتراک":"Edit subscription";$("cancel-edit").classList.remove("hidden");scrollTo({top:0,behavior:"smooth"});return}
 if(kind==="del"&&!confirm(FA?"حذف شود؟":"Delete?"))return;
 try{if(kind==="del")await api("/api/subscriptions/"+id,{method:"DELETE"});
  if(kind==="renew")await api("/api/subscriptions/"+id+"/renew",{method:"POST",body:"{}"});await load()}catch(e){alert(e.message)}}
$("cancel-edit").onclick=()=>{$("sub-form").reset();$("f-id").value="";$("f-active").checked=true;$("cancel-edit").classList.add("hidden")};
$("sub-form").onsubmit=async e=>{e.preventDefault();const id=$("f-id").value;
 const body={name:$("f-name").value,amount:Number($("f-amount").value),currency:$("f-currency").value,period:$("f-period").value,
 next_renewal:$("f-renewal").value,category:$("f-category").value||"other",note:$("f-note").value,active:$("f-active").checked};
 try{await api(id?"/api/subscriptions/"+id:"/api/subscriptions",{method:id?"PUT":"POST",body:JSON.stringify(body)});
  $("sub-form").reset();$("f-id").value="";$("f-active").checked=true;$("form-msg").textContent=FA?"ذخیره شد.":"Saved.";await load()}
 catch(err){$("form-msg").textContent=err.message}};
$("search").oninput=render;$("cat-filter").onchange=render;
$("import-file").onchange=async e=>{const f=e.target.files[0];if(!f)return;
 try{const data=JSON.parse(await f.text());const d=await api("/api/import",{method:"POST",body:JSON.stringify(data)});
  alert((FA?"وارد شد: ":"Imported: ")+d.imported+" · "+(FA?"رد شد: ":"skipped: ")+d.skipped);await load()}catch(err){alert(err.message)}};
load();
</script></body></html>`}
