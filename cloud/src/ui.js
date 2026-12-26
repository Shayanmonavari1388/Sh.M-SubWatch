export function renderApp(lang="fa"){
const fa=lang!=="en";
const t=fa?{title:"Sh.M-SubWatch",sub:"اشتراک‌ها و هزینه‌های نرم‌افزاری، یک‌جا و زیر حساب Sh.M تو",login:"ورود",register:"ثبت‌نام",email:"ایمیل",password:"رمز عبور",name:"نام",code:"کد تأیید",forgot:"فراموشی رمز",add:"افزودن اشتراک",save:"ذخیره",logout:"خروج",monthly:"مجموع ماهانه",yearly:"مجموع سالانه",active:"فعال",renewals:"تمدیدهای نزدیک",empty:"هنوز اشتراکی نداری؛ اولین اشتراکت را اضافه کن.",exportJ:"خروجی JSON / پشتیبان",exportC:"خروجی CSV",import:"وارد کردن JSON",search:"جست‌وجو…",all:"همه دسته‌ها"}
:{title:"Sh.M-SubWatch",sub:"Subscriptions and software costs, in one place under your Sh.M account",login:"Sign in",register:"Register",email:"Email",password:"Password",name:"Name",code:"Verification code",forgot:"Forgot password",add:"Add subscription",save:"Save",logout:"Sign out",monthly:"Monthly total",yearly:"Yearly total",active:"Active",renewals:"Upcoming renewals",empty:"No subscriptions yet; add your first one.",exportJ:"Export JSON / backup",exportC:"Export CSV",import:"Import JSON",search:"Search…",all:"All categories"};
const ic={
 wallet:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h13a1 1 0 0 1 1 1v2"/><path d="M3 7v10a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1H5a2 2 0 0 1-2-2z"/><circle cx="16.5" cy="14" r="1" fill="currentColor"/></svg>',
 bell:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8"/><path d="M10.3 21a2 2 0 0 0 3.4 0"/></svg>',
 plus:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
 list:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M8 6h13M8 12h13M8 18h13"/><path d="M3.5 6h.01M3.5 12h.01M3.5 18h.01"/></svg>',
 send:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4z"/></svg>',
 chart:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
 shield:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-3.6 8-10V5l-8-3-8 3v7c0 6.4 8 10 8 10z"/><path d="m9 11.5 2 2 4-4.5"/></svg>',
 cal:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>'};
return `<!doctype html><html lang="${fa?"fa":"en"}" dir="${fa?"rtl":"ltr"}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${t.title}</title>
<meta name="description" content="${t.sub}"><meta name="theme-color" content="#050b18">
<link rel="icon" type="image/webp" href="/assets/icon.webp">
<link rel="apple-touch-icon" href="/assets/icon.webp">
<meta property="og:title" content="${t.title}"><meta property="og:description" content="${t.sub}">
<meta property="og:image" content="https://subwatch.shayanmonavari.ir/assets/icon.webp">
<meta name="twitter:card" content="summary"><meta name="twitter:image" content="https://subwatch.shayanmonavari.ir/assets/icon.webp">
<style>
:root{--bg:#050b18;--surface:#0a1428;--surface2:#0f1d38;--surface3:#16294a;--line:#1e3560;--text:#eef4ff;--muted:#9db4d4;--brand:#1e9bff;--brand-ink:#ffffff;--accent:#22d3ee;--warn:#f0b429;--danger:#f87171;--radius:16px}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;background:var(--bg);color:var(--text);font-family:${fa?"Tahoma,'Segoe UI',system-ui,sans-serif":"'Segoe UI',Inter,system-ui,sans-serif"};line-height:1.65;font-size:15.5px}
a{color:var(--brand);text-decoration:none}a:hover{text-decoration:underline}
button,input,select,textarea{font:inherit;color:var(--text);background:var(--surface2);border:1px solid var(--line);border-radius:11px;padding:10px 13px;min-height:44px;transition:border-color .15s,background .15s}
input::placeholder,textarea::placeholder{color:#6f7582}
input:focus,select:focus,textarea:focus{border-color:var(--brand);outline:none}
button{cursor:pointer;display:inline-flex;align-items:center;gap:7px;justify-content:center}
button:hover{background:var(--surface3)}
button.primary{background:var(--brand);color:var(--brand-ink);border-color:var(--brand);font-weight:800}
button.primary:hover{background:#f0ae4d}
button.ghost{background:transparent;border-color:transparent;color:var(--muted)}
button.ghost:hover{color:var(--text);background:var(--surface2)}
button.small{min-height:38px;padding:6px 12px;font-size:14px;border-radius:9px}
button.danger-btn:hover{color:var(--danger);border-color:var(--danger)}
:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
svg{width:20px;height:20px;flex:none}
.topbar{position:sticky;top:0;z-index:20;background:rgba(13,15,18,.94);border-bottom:1px solid var(--line)}
.topbar-in{max-width:1240px;margin:auto;padding:12px 20px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
.brand{display:flex;align-items:center;gap:13px;min-width:0}
.mark{width:46px;height:46px;border-radius:13px;overflow:hidden;flex:none}.mark img{width:46px;height:46px;display:block;object-fit:cover}
.mark svg{width:26px;height:26px}
h1{font-size:21px;margin:0;line-height:1.25;letter-spacing:.2px}
.sub{color:var(--muted);margin:1px 0 0;font-size:13.5px}
.wrap{max-width:1240px;margin:auto;padding:22px 20px 8px}
.row{display:flex;gap:9px;flex-wrap:wrap;align-items:center}
.between{justify-content:space-between}
.muted{color:var(--muted)}.warn{color:var(--warn)}.danger{color:var(--danger)}.ok{color:var(--accent)}
.hidden{display:none!important}
.chip{border:1px solid var(--line);border-radius:999px;padding:5px 13px;color:var(--muted);font-size:13.5px;background:var(--surface)}
/* auth */
.auth-grid{display:grid;grid-template-columns:1.05fr .95fr;gap:22px;align-items:stretch;margin:26px 0 10px}
.auth-side{background:var(--surface);border:1px solid var(--line);border-radius:20px;padding:34px 32px;display:flex;flex-direction:column;justify-content:center;gap:8px}
.auth-side h2{font-size:30px;line-height:1.35;margin:0}
.auth-side p{color:var(--muted);margin:0;max-width:44ch}
.feat{display:flex;gap:12px;align-items:flex-start;margin-top:16px}
.feat .fic{width:40px;height:40px;border-radius:11px;background:var(--surface2);border:1px solid var(--line);color:var(--brand);display:grid;place-items:center;flex:none}
.feat b{display:block}.feat span{color:var(--muted);font-size:14px}
.card{background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);padding:20px}
.card h2{font-size:18px;margin:0 0 14px;display:flex;align-items:center;gap:9px}
.card h2 svg{color:var(--brand)}
.tabs{display:grid;grid-template-columns:1fr 1fr;gap:6px;background:var(--surface2);border:1px solid var(--line);border-radius:13px;padding:5px;margin-bottom:18px}
.tabs button{border:0;background:transparent;color:var(--muted);border-radius:9px;font-weight:700}
.tabs button[aria-selected="true"]{background:var(--brand);color:var(--brand-ink)}
form{display:grid;gap:13px}
label{display:grid;gap:5px;color:var(--muted);font-size:14px;font-weight:600}
label input,label select,label textarea{font-weight:400}
.msg{min-height:24px;margin:0;font-size:14px}
.check{display:flex;align-items:center;gap:9px;color:var(--text);cursor:pointer}
.check input{width:20px;height:20px;min-height:0;accent-color:var(--brand)}
/* dashboard */
.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:14px;margin-bottom:14px}
.kpi{background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);padding:18px 20px}
.kpi .klabel{color:var(--muted);font-size:13.5px;display:flex;align-items:center;gap:8px}
.kpi .klabel svg{width:17px;height:17px;color:var(--brand)}
.kpi b{font-size:32px;font-variant-numeric:tabular-nums;display:block;line-height:1.3;margin:4px 0 2px}
.kpi .ksub{color:var(--muted);font-size:13.5px;font-variant-numeric:tabular-nums}
.renew-strip{display:flex;gap:10px;flex-wrap:wrap}
.renew-item{display:flex;align-items:center;gap:10px;background:var(--surface2);border:1px solid var(--line);border-radius:12px;padding:9px 14px}
.renew-item .days{font-weight:800;font-variant-numeric:tabular-nums}
.dash{display:grid;grid-template-columns:minmax(0,1fr) 380px;gap:16px;align-items:start;margin-top:16px}
.col{display:grid;gap:16px;min-width:0}
.two{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.toolbar{display:flex;gap:9px;flex-wrap:wrap}
.toolbar input[type=search]{flex:1;min-width:160px}
.sub-item{display:flex;justify-content:space-between;gap:14px;padding:15px 4px;border-bottom:1px solid var(--line);flex-wrap:wrap;align-items:center}
.sub-item:last-child{border-bottom:0}
.sub-main{display:flex;gap:13px;align-items:center;min-width:0}
.avatar{width:44px;height:44px;border-radius:12px;background:var(--surface3);border:1px solid var(--line);display:grid;place-items:center;font-weight:800;color:var(--brand);font-size:18px;flex:none}
.sub-name{font-weight:800;font-size:16px}
.sub-meta{color:var(--muted);font-size:13.5px}
.badge{border:1px solid var(--line);border-radius:999px;padding:0 9px;color:var(--muted);font-size:12.5px;background:var(--surface2);white-space:nowrap}
.badge.off{color:var(--danger)}
.amount{font-variant-numeric:tabular-nums;font-weight:800;font-size:17px;white-space:nowrap}
.empty-state{text-align:center;padding:38px 16px;color:var(--muted)}
.empty-state svg{width:44px;height:44px;color:var(--brand);margin-bottom:8px}
.cat-row{display:flex;justify-content:space-between;gap:10px;padding:8px 0;border-bottom:1px dashed var(--line);font-variant-numeric:tabular-nums}
.cat-row:last-child{border-bottom:0}
hr.sep{border:0;border-top:1px solid var(--line);margin:18px 0}
footer{color:var(--muted);padding:26px 0 30px;font-size:14px;display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
@media(max-width:920px){.dash{grid-template-columns:1fr}.auth-grid{grid-template-columns:1fr}.auth-side{padding:24px}.auth-side h2{font-size:24px}}
@media(max-width:560px){.wrap{padding:16px 13px 4px}.topbar-in{padding:10px 13px}.two{grid-template-columns:1fr}.sub-item{align-items:flex-start}.kpi b{font-size:27px}h1{font-size:18px}.sub{display:none}}
@media(prefers-reduced-motion:reduce){*{transition:none!important;scroll-behavior:auto!important}}
</style></head><body>
<header class="topbar"><div class="topbar-in">
<div class="brand"><div class="mark"><img src="/assets/icon.webp" alt="Sh.M-SubWatch" width="46" height="46"></div>
<div><h1>${t.title}</h1><p class="sub">${t.sub}</p></div></div>
<div class="row"><a class="chip" href="${fa?"/en":"/fa"}">${fa?"English":"فارسی"}</a>
<span id="who" class="chip hidden"></span>
<button id="logout" class="ghost small hidden">${t.logout}</button></div>
</div></header>
<div class="wrap">

<section id="auth" class="auth-grid">
<div class="auth-side">
<h2>${fa?"همه اشتراک‌هات، زیر کنترل تو":"All your subscriptions, under your control"}</h2>
<p>${fa?"هزینه ماهانه و سالانه، تاریخ تمدید و دسته‌بندی هر اشتراک را یک‌جا ببین و قبل از تمدید یادآوری بگیر.":"See monthly and yearly cost, renewal dates and categories in one place, and get reminded before renewals."}</p>
<div class="feat"><div class="fic">${ic.chart}</div><div><b>${fa?"مجموع واقعی هزینه‌ها":"Real totals"}</b><span>${fa?"تومان، ریال و دلار جدا از هم، ماهانه و سالانه":"Toman, Rial and USD kept separate, monthly and yearly"}</span></div></div>
<div class="feat"><div class="fic">${ic.bell}</div><div><b>${fa?"یادآوری تلگرام":"Telegram reminders"}</b><span>${fa?"هفت روز مانده به تمدید، پیام یادآوری بگیر":"Get a reminder seven days before each renewal"}</span></div></div>
<div class="feat"><div class="fic">${ic.shield}</div><div><b>${fa?"حساب یکپارچه Sh.M":"Unified Sh.M account"}</b><span>${fa?"با همان حساب Sh.M وارد شو؛ داده‌هایت فقط مال خودت است":"Sign in with your Sh.M account; your data is only yours"}</span></div></div>
</div>
<div class="card">
<div class="tabs" role="tablist"><button id="tab-login" aria-selected="true">${t.login}</button><button id="tab-register" aria-selected="false">${t.register}</button></div>
<form id="auth-form">
<label id="name-wrap" class="hidden">${t.name}<input id="name" autocomplete="name"></label>
<label>${t.email}<input id="email" type="email" required autocomplete="email" dir="ltr" placeholder="you@example.com"></label>
<label id="pass-wrap">${t.password}<input id="password" type="password" required minlength="8" autocomplete="current-password"></label>
<label id="tg-wrap" class="hidden">${fa?"شناسه عددی تلگرام (اختیاری)":"Numeric Telegram chat ID (optional)"}<input id="tg-signup" inputmode="numeric" dir="ltr" pattern="-?[0-9]{5,20}" placeholder="123456789"><span class="muted" style="font-weight:400">${fa?'برای یادآوری تلگرام به بات پیام /start بده و شناسه عددی را وارد کن:':'For Telegram reminders, send /start to the bot and enter your numeric chat ID:'} <a href="https://t.me/shmsubwatchbot" target="_blank" rel="noopener" dir="ltr">@shmsubwatchbot</a></span></label>
<label id="code-wrap" class="hidden">${t.code}<input id="code" inputmode="numeric" autocomplete="one-time-code" dir="ltr"></label>
<button class="primary" id="auth-submit">${t.login}</button>
<div class="row between"><button type="button" class="ghost small" id="forgot">${t.forgot}</button><button type="button" class="ghost small hidden" id="resend">${fa?"ارسال دوباره کد":"Resend code"}</button></div>
<p class="msg" id="auth-msg" role="status"></p></form>
</div></section>

<main id="app" class="hidden">
<div class="kpis" id="kpis"></div>
<section class="card"><h2>${ic.cal}${t.renewals}</h2><div id="renewals" class="renew-strip"></div></section>

<div class="dash">
<div class="col">
<section class="card">
<div class="row between" style="margin-bottom:6px"><h2 style="margin:0">${ic.list}${fa?"اشتراک‌ها":"Subscriptions"}</h2></div>
<div class="toolbar"><input id="search" type="search" placeholder="${t.search}"><select id="cat-filter"><option value="">${t.all}</option></select></div>
<div id="list"></div>
</section>
<section class="card" id="cat-card"><h2>${ic.chart}${fa?"گزارش دسته‌ها":"Category report"}</h2><div id="cat-report"></div></section>
</div>

<div class="col">
<section class="card"><h2>${ic.plus}<span id="form-title">${t.add}</span></h2>
<form id="sub-form"><input type="hidden" id="f-id">
<label>${fa?"نام اشتراک":"Subscription name"}<input id="f-name" required maxlength="120" placeholder="${fa?"مثلاً نتفلیکس":"e.g. Netflix"}"></label>
<div class="two">
<label>${fa?"مبلغ":"Amount"}<input id="f-amount" type="number" min="0" step="any" required dir="ltr" placeholder="0"></label>
<label>${fa?"ارز":"Currency"}<select id="f-currency"><option value="IRT">${fa?"تومان":"Toman"}</option><option value="IRR">${fa?"ریال":"Rial"}</option><option value="USD">${fa?"دلار":"USD"}</option></select></label>
</div>
<div class="two">
<label>${fa?"دوره":"Period"}<select id="f-period"><option value="monthly">${fa?"ماهانه":"Monthly"}</option><option value="weekly">${fa?"هفتگی":"Weekly"}</option><option value="yearly">${fa?"سالانه":"Yearly"}</option></select></label>
<label>${fa?"تمدید بعدی":"Next renewal"}<input id="f-renewal" type="date" dir="ltr"></label>
</div>
<label>${fa?"دسته":"Category"}<input id="f-category" list="cats" placeholder="streaming"><datalist id="cats"></datalist></label>
<label>${fa?"یادداشت":"Note"}<textarea id="f-note" rows="2" maxlength="500"></textarea></label>
<label class="check"><input type="checkbox" id="f-active" checked> ${t.active}</label>
<div class="row"><button class="primary" style="flex:1">${t.save}</button><button type="button" class="ghost hidden" id="cancel-edit">${fa?"لغو ویرایش":"Cancel edit"}</button></div>
<p class="msg" id="form-msg" role="status"></p></form>
<hr class="sep">
<div class="row">
<a href="/api/export?format=json"><button type="button" class="small">${t.exportJ}</button></a>
<a href="/api/export?format=csv"><button type="button" class="small">${t.exportC}</button></a>
<label style="display:inline-block"><span class="badge" style="padding:8px 13px;cursor:pointer;display:inline-block">${t.import}</span><input id="import-file" type="file" accept="application/json" class="hidden"></label>
</div></section>

<section class="card"><h2>${ic.send}${fa?"یادآوری تلگرام":"Telegram reminders"}</h2>
<p class="muted" style="margin-top:0">${fa?'به بات <a href="https://t.me/shmsubwatchbot" dir="ltr">@shmsubwatchbot</a> پیام /start بده، شناسه عددی را اینجا وارد کن تا یادآوری تمدید بگیری. برای برنامه دسکتاپ، دستور /link را به بات بفرست یا دکمه «کد اتصال دسکتاپ» را بزن.':'Message <a href="https://t.me/shmsubwatchbot" dir="ltr">@shmsubwatchbot</a> with /start, then paste your numeric chat ID here to get renewal reminders.'}</p>
<form id="tg-form">
<label>${fa?"شناسه عددی تلگرام":"Numeric Telegram chat ID"}<input id="tg-chat" dir="ltr" inputmode="numeric" pattern="-?[0-9]{5,20}" placeholder="123456789"></label>
<label class="check"><input type="checkbox" id="tg-enabled" checked> ${fa?"یادآوری فعال":"Reminders enabled"}</label>
<div class="row"><button type="button" class="primary" id="tg-save" style="flex:1">${t.save}</button>
<button type="button" id="tg-test">${fa?"ارسال آزمایشی":"Send test"}</button>
<button type="button" id="tg-link-code">${fa?"کد اتصال دسکتاپ":"Desktop link code"}</button></div>
<p class="msg" id="tg-msg" role="status"></p></form></section>
</div>
</div>
</main>
<footer><span>Sh.M-SubWatch</span><span>·</span><a href="https://shayanmonavari.ir">shayanmonavari.ir</a><span>·</span><a href="https://login.shayanmonavari.ir">${fa?"حساب Sh.M":"Sh.M account"}</a></footer>
</div>
<script>
const FA=${fa?"true":"false"};let mode="login",subs=[],summary=null;
const $=id=>document.getElementById(id),fmt=n=>new Intl.NumberFormat(FA?"fa-IR":"en-US",{maximumFractionDigits:2}).format(n);
const cur={IRT:FA?"تومان":"Toman",IRR:FA?"ریال":"Rial",USD:FA?"دلار":"USD"};
const per={weekly:FA?"هفتگی":"weekly",monthly:FA?"ماهانه":"monthly",yearly:FA?"سالانه":"yearly"};
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
async function api(path,opt={}){const r=await fetch(path,{headers:{"content-type":"application/json"},...opt});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||r.status);return d}
function setMode(m){mode=m;$("tab-login").setAttribute("aria-selected",m==="login");$("tab-register").setAttribute("aria-selected",m==="register");
$("name-wrap").classList.toggle("hidden",m!=="register");$("tg-wrap").classList.toggle("hidden",m!=="register");$("code-wrap").classList.add("hidden");$("pass-wrap").classList.remove("hidden");
$("auth-submit").textContent=m==="login"?"${t.login}":"${t.register}"}
$("tab-login").onclick=()=>setMode("login");$("tab-register").onclick=()=>setMode("register");
$("forgot").onclick=async()=>{try{await api("/api/auth/forgot",{method:"POST",body:JSON.stringify({email:$("email").value})});mode="reset";
$("code-wrap").classList.remove("hidden");$("auth-submit").textContent=FA?"بازنشانی رمز":"Reset password";$("auth-msg").textContent=FA?"اگر حساب باشد، کد ارسال شد.":"If the account exists, a code was sent."}catch(e){$("auth-msg").textContent=e.message}};
$("resend").onclick=async()=>{try{await api("/api/auth/resend",{method:"POST",body:JSON.stringify({email:$("email").value})});$("auth-msg").textContent=FA?"کد دوباره ارسال شد.":"Code resent."}catch(e){$("auth-msg").textContent=e.message}};
$("auth-form").onsubmit=async e=>{e.preventDefault();$("auth-msg").textContent="…";
 const body={email:$("email").value,password:$("password").value,name:$("name").value,code:$("code").value};
 const tg=$("tg-signup").value.trim();if(mode==="register"&&tg&&!/^-?\\d{5,20}$/.test(tg)){$("auth-msg").textContent=FA?"شناسه تلگرام باید عددی باشد (۵ تا ۲۰ رقم).":"Telegram chat ID must be numeric (5-20 digits).";return}if(mode==="register"&&tg)sessionStorage.setItem("sub_pending_tg",tg);
 try{const action=mode==="reset"?"reset":($("code-wrap").classList.contains("hidden")?mode:"verify");
  const d=await api("/api/auth/"+action,{method:"POST",body:JSON.stringify(body)});
  if(d.need_verify){$("code-wrap").classList.remove("hidden");$("resend").classList.remove("hidden");$("pass-wrap").classList.add("hidden");
   $("auth-submit").textContent=FA?"تأیید کد":"Verify code";$("auth-msg").textContent=FA?"کد تأیید ایمیل را وارد کن.":"Enter the email verification code.";return}
  await load();loadTelegram()}catch(err){$("auth-msg").textContent=err.message}};
$("logout").onclick=async()=>{await api("/api/auth/logout",{method:"POST",body:"{}"});location.reload()};
async function load(){try{const d=await api("/api/dashboard");subs=d.subscriptions;summary=d;
 $("auth").classList.add("hidden");$("app").classList.remove("hidden");$("logout").classList.remove("hidden");
 $("who").classList.remove("hidden");$("who").textContent=d.user.name||d.user.email;render()}catch{$("auth").classList.remove("hidden")}}
function render(){
 const totals=summary.totals||{},keys=Object.keys(totals);
 const activeCount=subs.filter(s=>s.active).length;
 $("kpis").innerHTML=(keys.length?keys.map(c=>'<div class="kpi"><span class="klabel">'+cur[c]+' · ${t.monthly}</span><b>'+fmt(totals[c].monthly)+' <small style="font-size:15px;color:var(--muted)">'+cur[c]+'</small></b><span class="ksub">${t.yearly}: '+fmt(totals[c].yearly)+' '+cur[c]+'</span></div>').join("")
  :'<div class="kpi"><span class="klabel">${t.monthly}</span><b>0</b><span class="ksub">'+(FA?"هنوز اشتراک فعالی نیست":"No active subscriptions yet")+'</span></div>')
  +'<div class="kpi"><span class="klabel">'+(FA?"اشتراک‌های فعال":"Active subscriptions")+'</span><b>'+fmt(activeCount)+'</b><span class="ksub">'+(FA?"از مجموع ":"of ")+fmt(subs.length)+(FA?" اشتراک":" total")+'</span></div>';
 const up=summary.upcoming||[];
 $("renewals").innerHTML=up.length?up.map(s=>'<div class="renew-item"><span>'+esc(s.name)+'</span><span class="days '+(s.days_left<0?"danger":s.days_left<=3?"warn":"ok")+'">'+(s.days_left<0?(FA?"گذشته ":"overdue ")+fmt(Math.abs(s.days_left)):fmt(s.days_left))+(FA?" روز":" days")+'</span><span class="muted" dir="ltr">'+esc(s.next_renewal)+'</span></div>').join("")
  :'<span class="muted">'+(FA?"تمدیدی در ۷ روز آینده نیست.":"No renewals in the next 7 days.")+'</span>';
 const cats=[...new Set(subs.map(s=>s.category))];
 $("cats").innerHTML=cats.map(c=>'<option value="'+esc(c)+'">').join("");
 const sel=$("cat-filter"),curVal=sel.value;
 sel.innerHTML='<option value="">${t.all}</option>'+cats.map(c=>'<option>'+esc(c)+'</option>').join("");sel.value=curVal;
 const q=$("search").value.trim().toLowerCase(),cf=sel.value;
 const shown=subs.filter(s=>(!cf||s.category===cf)&&(!q||s.name.toLowerCase().includes(q)||s.category.toLowerCase().includes(q)));
 $("list").innerHTML=shown.length?shown.map(s=>'<div class="sub-item"><div class="sub-main"><div class="avatar" aria-hidden="true">'+esc((s.name||"?").trim().charAt(0).toUpperCase())+'</div><div>'
  +'<div class="sub-name">'+esc(s.name)+' <span class="badge">'+esc(s.category)+'</span>'+(s.active?'':' <span class="badge off">'+(FA?"غیرفعال":"inactive")+'</span>')+'</div>'
  +'<div class="sub-meta">'+per[s.period]+(s.next_renewal?' · '+(FA?"تمدید: ":"renewal: ")+'<span dir="ltr">'+esc(s.next_renewal)+'</span>':"")+(s.note?' · '+esc(s.note):"")+'</div></div></div>'
  +'<div class="row"><span class="amount">'+fmt(s.amount)+' '+cur[s.currency]+'</span>'
  +(s.next_renewal?'<button class="small" data-act="renew" data-id="'+s.id+'">'+(FA?"تمدید شد":"Renewed")+'</button>':"")
  +'<button class="small" data-act="edit" data-id="'+s.id+'">'+(FA?"ویرایش":"Edit")+'</button>'
  +'<button class="small danger-btn" data-act="del" data-id="'+s.id+'">'+(FA?"حذف":"Delete")+'</button></div></div>').join("")
  :'<div class="empty-state">${ic.wallet}<div>${t.empty}</div></div>';
 const cr=summary.categories||{};
 $("cat-card").classList.toggle("hidden",!Object.keys(cr).length);
 $("cat-report").innerHTML=Object.entries(cr).map(([c,v])=>'<div class="cat-row"><span>'+esc(c)+'</span><span>'+Object.entries(v).map(([cur2,x])=>fmt(x.monthly)+' '+cur[cur2]+'/'+(FA?"ماه":"mo")).join(" · ")+'</span></div>').join("");
 document.querySelectorAll("[data-act]").forEach(b=>b.onclick=()=>act(b.dataset.act,b.dataset.id))}
async function act(kind,id){const s=subs.find(x=>x.id===id);
 if(kind==="edit"){$("f-id").value=s.id;$("f-name").value=s.name;$("f-amount").value=s.amount;$("f-currency").value=s.currency;
  $("f-period").value=s.period;$("f-renewal").value=s.next_renewal||"";$("f-category").value=s.category;$("f-note").value=s.note||"";
  $("f-active").checked=!!s.active;$("form-title").textContent=FA?"ویرایش اشتراک":"Edit subscription";$("cancel-edit").classList.remove("hidden");$("sub-form").scrollIntoView({behavior:"smooth",block:"center"});return}
 if(kind==="del"&&!confirm(FA?"حذف شود؟":"Delete?"))return;
 try{if(kind==="del")await api("/api/subscriptions/"+id,{method:"DELETE"});
  if(kind==="renew")await api("/api/subscriptions/"+id+"/renew",{method:"POST",body:"{}"});await load()}catch(e){alert(e.message)}}
$("cancel-edit").onclick=()=>{$("sub-form").reset();$("f-id").value="";$("f-active").checked=true;$("cancel-edit").classList.add("hidden");$("form-title").textContent="${t.add}"};
$("sub-form").onsubmit=async e=>{e.preventDefault();const id=$("f-id").value;
 const body={name:$("f-name").value,amount:Number($("f-amount").value),currency:$("f-currency").value,period:$("f-period").value,
 next_renewal:$("f-renewal").value,category:$("f-category").value||"other",note:$("f-note").value,active:$("f-active").checked};
 try{await api(id?"/api/subscriptions/"+id:"/api/subscriptions",{method:id?"PUT":"POST",body:JSON.stringify(body)});
  $("sub-form").reset();$("f-id").value="";$("f-active").checked=true;$("cancel-edit").classList.add("hidden");$("form-title").textContent="${t.add}";$("form-msg").textContent=FA?"ذخیره شد.":"Saved.";await load()}
 catch(err){$("form-msg").textContent=err.message}};
$("search").oninput=render;$("cat-filter").onchange=render;
$("import-file").onchange=async e=>{const f=e.target.files[0];if(!f)return;
 try{const data=JSON.parse(await f.text());const d=await api("/api/import",{method:"POST",body:JSON.stringify(data)});
  alert((FA?"وارد شد: ":"Imported: ")+d.imported+" · "+(FA?"رد شد: ":"skipped: ")+d.skipped);await load();loadTelegram()}catch(err){alert(err.message)}};
async function loadTelegram(){try{let d=await api("/api/telegram/settings");const pending=sessionStorage.getItem("sub_pending_tg");if(pending&&!/^-?\\d{5,20}$/.test(pending))sessionStorage.removeItem("sub_pending_tg");else if(pending&&!d.chat_id){await api("/api/telegram/settings",{method:"PUT",body:JSON.stringify({chat_id:pending,enabled:true})});sessionStorage.removeItem("sub_pending_tg");d=await api("/api/telegram/settings")}
 $("tg-chat").value=d.chat_id||"";$("tg-enabled").checked=d.enabled!==false;
 if(!d.configured)$("tg-msg").textContent=FA?"توکن بات هنوز روی سرور تنظیم نشده است.":"Bot token is not configured on the server yet."}catch{}}
$("tg-save").onclick=async()=>{const v=$("tg-chat").value.trim();if(v&&!/^-?\\d{5,20}$/.test(v)){$("tg-msg").textContent=FA?"شناسه تلگرام باید عددی باشد (۵ تا ۲۰ رقم).":"Telegram chat ID must be numeric (5-20 digits).";return}try{await api("/api/telegram/settings",{method:"PUT",
 body:JSON.stringify({chat_id:$("tg-chat").value.trim(),enabled:$("tg-enabled").checked})});
 $("tg-msg").textContent=FA?"ذخیره شد.":"Saved."}catch(e){$("tg-msg").textContent=e.message}};
$("tg-test").onclick=async()=>{try{await api("/api/telegram/settings",{method:"PUT",
 body:JSON.stringify({chat_id:$("tg-chat").value.trim(),enabled:$("tg-enabled").checked})});
 const d=await api("/api/telegram/test",{method:"POST",body:"{}"});
 $("tg-msg").textContent=FA?"پیام آزمایشی ارسال شد.":"Test message sent."}catch(e){$("tg-msg").textContent=e.message}};
$("tg-link-code").onclick=async()=>{try{await api("/api/telegram/settings",{method:"PUT",
 body:JSON.stringify({chat_id:$("tg-chat").value.trim(),enabled:$("tg-enabled").checked})});
 const d=await api("/api/telegram/link-code",{method:"POST",body:"{}"});
 $("tg-msg").textContent=(FA?"کد اتصال دسکتاپ (۱۰ دقیقه، یک‌بارمصرف): ":"Desktop link code (10 min, one-time): ")+d.code}
 catch(e){$("tg-msg").textContent=e.message==="chat_id_not_set"?(FA?"اول شناسه عددی تلگرام را ذخیره کن.":"Save your numeric chat ID first."):e.message}};
load().then(loadTelegram);
</script></body></html>`}
