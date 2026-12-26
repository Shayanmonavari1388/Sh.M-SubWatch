<div align="center">

# Sh.M-SubWatch

**Subscription and software-cost manager for Windows and Linux — Persian (RTL) and English.**

[Cloud app](https://subwatch.shayanmonavari.ir) · [Web app](https://shayanmonavari1388.github.io/Sh.M-SubWatch/) · [Download v0.4.0](https://github.com/Shayanmonavari1388/Sh.M-SubWatch/releases/latest) · [All releases](https://github.com/Shayanmonavari1388/Sh.M-SubWatch/releases) · [Download ZIP](https://github.com/Shayanmonavari1388/Sh.M-SubWatch/archive/refs/heads/main.zip)

| Latest release | Platform | Stack | Dependencies | License |
| --- | --- | --- | --- | --- |
| v0.4.0 | Windows · Linux · Web | Python 3.12+ · SQLite | CustomTkinter + Pillow (GUI) | MIT |

</div>

**مدیریت اشتراک‌ها و هزینه‌های نرم‌افزاری** — همه اشتراک‌هایت را یک‌جا ببین، مجموع ماهانه و سالانه را بدان و قبل از تمدید خبردار شو. فارسی و انگلیسی، روی **ویندوز و لینوکس**.

**Subscription & software-cost manager** — see every subscription in one place, know your monthly/yearly totals, and get warned before renewals. Persian (RTL) and English, on **Windows and Linux**.

---

## نسخه ابری / Cloud version

نسخه ابری روی Cloudflare Workers + D1 در [subwatch.shayanmonavari.ir](https://subwatch.shayanmonavari.ir) زنده است؛ ورود و ثبت‌نام با حساب یکپارچه Sh.M (login.shayanmonavari.ir) انجام می‌شود و هر کاربر فقط اشتراک‌های خودش را می‌بیند. افزودن/ویرایش/حذف، ریال/تومان/دلار، دوره هفتگی/ماهانه/سالانه، هشدار تمدید، مجموع و گزارش دسته‌ها، خروجی CSV/JSON، وارد کردن JSON و پشتیبان در داشبورد فارسی/انگلیسی هست. سورس در [`cloud/`](cloud/) است.

The cloud version runs on Cloudflare Workers + D1 at [subwatch.shayanmonavari.ir](https://subwatch.shayanmonavari.ir); sign-in uses the unified Sh.M account and each user sees only their own subscriptions. Source is in [`cloud/`](cloud/); deploy with `python3 cloud/deploy.py --update` through the Cloudflare API, or Wrangler using `cloud/wrangler.toml` (D1 binding `DB`, service binding `SHM_PORTAL` to `shm-portal`).

## ستاپ ساده (پیشنهادی) / Simple setup (recommended)

### ویندوز / Windows
1. فایل ZIP را دانلود و از حالت فشرده خارج کن.
2. روی **`install.bat`** دوبار کلیک کن. همین! خودش نصب می‌کند و مجموع و هشدارهای تمدید را نشان می‌دهد.
   (اگر پایتون نداشته باشی، خودش صفحه دانلود پایتون را باز می‌کند؛ هنگام نصب پایتون تیک **Add python.exe to PATH** را بزن و دوباره `install.bat` را اجرا کن.)
3. بعد از آن هر وقت خواستی روی **`run.bat`** دوبار کلیک کن.

1. Download and unzip the ZIP.
2. Double-click **`install.bat`** — that's it. It installs SubWatch and shows your summary + renewal alerts.
3. Afterwards, double-click **`run.bat`** any time.

### لینوکس / Linux
```bash
bash install.sh
```
همین یک خط نصب می‌کند و مجموع و هشدارها را نشان می‌دهد. اجرای سریع بدون نصب: `bash run.sh`

That one line installs and shows your summary + alerts. Quick run without installing: `bash run.sh`

---

## ستاپ حرفه‌ای ویندوز با Inno Setup / Professional Windows installer (Inno Setup)

نسخه آماده **`ShM-SubWatch-Setup.exe`** در [Release نسخه v0.4.0](https://github.com/Shayanmonavari1388/Sh.M-SubWatch/releases/latest) هست؛ دانلود و اجرا کن. ستاپ با PyInstaller و **Inno Setup** ساخته شده و میان‌بر دسکتاپ و منوی استارت، حذف نصب و نصب بدون نیاز به ادمین دارد. برای ساخت دوباره روی ویندوز، اسکریپت در [`installer/subwatch.iss`](installer/subwatch.iss) و فایل PyInstaller در [`installer/subwatch.spec`](installer/subwatch.spec) هست.

The ready-made **`ShM-SubWatch-Setup.exe`** is in the [v0.4.0 release](https://github.com/Shayanmonavari1388/Sh.M-SubWatch/releases/latest) — download and run it. It is built with PyInstaller and **Inno Setup** (desktop/Start-menu shortcuts, uninstaller, no-admin per-user install). To rebuild on Windows, use [`installer/subwatch.iss`](installer/subwatch.iss) and [`installer/subwatch.spec`](installer/subwatch.spec).

```bat
py -3 -m pip install pyinstaller
py -3 -m PyInstaller installer\subwatch.spec
"C:\Program Files (x86)\Inno Setup 6\ISCC.exe" installer\subwatch.iss
```
نتیجه: `dist\ShM-SubWatch-Setup.exe` — Inno Setup 6 را از https://jrsoftware.org/isinfo.php بگیر. برای زبان فارسی ستاپ، فایل `Farsi.isl` را از https://jrsoftware.org/files/istrans/ کنار اسکریپت بگذار و خط مربوطه را در اسکریپت فعال کن.

Result: `dist\ShM-SubWatch-Setup.exe`. Get Inno Setup 6 from https://jrsoftware.org/isinfo.php. For a Persian installer UI, put `Farsi.isl` from https://jrsoftware.org/files/istrans/ next to the script and uncomment its line.

---

## لینوکس و macOS / Linux & macOS

**لینوکس (همه توزیع‌ها، x86_64):** فایل `ShM-SubWatch-x86_64.AppImage` را از [Releases](https://github.com/Shayanmonavari1388/Sh.M-SubWatch/releases/latest) بگیر و اجرا کن: `chmod +x ShM-SubWatch-x86_64.AppImage && ./ShM-SubWatch-x86_64.AppImage` (بدون نیاز به پایتون یا نصب؛ اوبونتو/دبیان/مینت/فدورا/آرچ و...). اگر FUSE نداری: `--appimage-extract-and-run` را اضافه کن یا فایل `ShM-SubWatch-linux-x86_64.tar.gz` را بگیر، بازش کن و `./shm-subwatch` را اجرا کن؛ برای نصب کاربری با آیکون و میان‌بر منوی برنامه‌ها داخل آن `bash install.sh`. نیازمند glibc 2.35+ (اوبونتو 22.04 / دبیان 12 یا جدیدتر)؛ سیستم‌های ARM64 نسخه جدا می‌خواهند. ساخت از سورس: `bash installer/build-linux.sh`

**macOS:** فایل `ShM-SubWatch-macos.zip` را از Releases بگیر و `ShM-SubWatch.app` را به Applications بکش. برنامه هنوز امضا/نوتارایز نشده است، پس اجرای اول: راست‌کلیک روی برنامه ← Open ← Open. ساخت از سورس روی مک: `bash installer/build-macos.sh`

**Linux (all distros, x86_64):** download `ShM-SubWatch-x86_64.AppImage` from [Releases](https://github.com/Shayanmonavari1388/Sh.M-SubWatch/releases/latest) and run it: `chmod +x ShM-SubWatch-x86_64.AppImage && ./ShM-SubWatch-x86_64.AppImage` (no Python, no install; Ubuntu/Debian/Mint/Fedora/Arch/...). No FUSE? Add `--appimage-extract-and-run`, or use `ShM-SubWatch-linux-x86_64.tar.gz`: extract, run `./shm-subwatch`, or `bash install.sh` for a per-user install with icon and app-menu launcher. Requires glibc 2.35+ (Ubuntu 22.04 / Debian 12 or newer); ARM64 machines need a separate ARM build. Build from source: `bash installer/build-linux.sh`

**macOS:** download `ShM-SubWatch-macos.zip` from Releases and drag `ShM-SubWatch.app` to Applications. The app is not code-signed/notarized yet, so first launch: right-click the app → Open → Open. Build from source on a Mac: `bash installer/build-macos.sh`

---

## روش دستی / Manual install

پیش‌نیاز: Python 3.12+ — بدون هیچ وابستگی خارجی.
Requirement: Python 3.12+ — zero external dependencies.

**Windows (PowerShell):**
```powershell
git clone https://github.com/Shayanmonavari1388/Sh.M-SubWatch.git
cd Sh.M-SubWatch
py -3 -m pip install .
subwatch summary
```
اجرای مستقیم بدون نصب: `$env:PYTHONPATH="src"; py -3 -m subwatch summary`

**Linux:**
```bash
git clone https://github.com/Shayanmonavari1388/Sh.M-SubWatch.git
cd Sh.M-SubWatch
python3 -m pip install --user .
subwatch summary
```
اجرای مستقیم بدون نصب: `PYTHONPATH=src python3 -m subwatch summary`

دیتابیس به‌صورت خودکار در پوشه کاربر ساخته می‌شود — ویندوز: `%APPDATA%\ShM-SubWatch\subwatch.db`، لینوکس: `~/.local/share/shm-subwatch/subwatch.db` (با متغیر `SUBWATCH_DB` یا گزینه `--db` قابل تغییر است).

The database is created automatically in your user folder — Windows: `%APPDATA%\ShM-SubWatch\subwatch.db`, Linux: `~/.local/share/shm-subwatch/subwatch.db` (override with `SUBWATCH_DB` or `--db`).

## استفاده / Usage

```bash
# افزودن اشتراک / Add a subscription
subwatch add "Netflix" 20 --currency USD --period monthly --renewal 2027-01-15 --category streaming
subwatch add "هاست" 300000 --currency IRT --period yearly --renewal 2027-03-01 --category hosting

subwatch list                 # فهرست / list
subwatch list --search chat   # جست‌وجو / search
subwatch summary              # مجموع ماهانه و سالانه هر ارز / totals per currency
subwatch alerts               # تمدیدهای ۷ روز آینده / renewals in next 7 days
subwatch alerts --days 30
subwatch categories           # گزارش دسته‌ها / category report
subwatch edit 1 --amount 25   # ویرایش / edit
subwatch renew 1              # ثبت تمدید و جلو بردن تاریخ / mark renewed
subwatch delete 1             # حذف / delete
subwatch export csv --out subs.csv
subwatch export json --out subs.json
subwatch import subs.json
subwatch backup backup.db     # پشتیبان دیتابیس / database backup
subwatch --lang en summary    # English output
```

ارزها: `IRT` تومان، `IRR` ریال، `USD` دلار. دوره‌ها: `weekly` هفتگی، `monthly` ماهانه، `yearly` سالانه. مجموع هر ارز جدا حساب می‌شود (بدون نرخ تبدیل حدسی).

Currencies: `IRT` Toman, `IRR` Rial, `USD` Dollar. Periods: `weekly`, `monthly`, `yearly`. Totals are per currency (no guessed exchange rates).

## وب‌سایت / Web version

نسخه وب تک‌فایل در [`docs/index.html`](docs/index.html) همان کارها را در مرورگر انجام می‌دهد (افزودن، حذف، فعال/غیرفعال، مجموع، هشدار تمدید، جست‌وجو، خروجی JSON) و داده‌ها فقط در `localStorage` مرورگر خودت می‌مانند.

The single-file web version in [`docs/index.html`](docs/index.html) does the same in the browser (add, delete, enable/disable, totals, renewal alerts, search, JSON export); data stays in your browser's `localStorage`.

## اتصال تلگرام / Telegram connection

برنامه دسکتاپ از طریق سایت SubWatch به تلگرام وصل می‌شود و توکن بات روی سرور می‌ماند:

1. در تلگرام به بات [@shmsubwatchbot](https://t.me/shmsubwatchbot) دستور `/link` را بفرست؛ یک کد یک‌بارمصرف ۱۰ دقیقه‌ای می‌گیری. (یا در داشبورد سایت، بخش تلگرام، دکمه «کد اتصال دسکتاپ» را بزن.)
2. در برنامه، بخش «اتصال تلگرام»، شناسه عددی (اختیاری) و کد را وارد و «اتصال» را بزن.
3. با «ارسال آزمایشی» مطمئن شو پیام می‌رسد. از این پس هنگام باز شدن برنامه، تمدیدهای ۷ روز آینده در تلگرام یادآوری می‌شوند (بدون پیام تکراری). «قطع اتصال» توکن دستگاه را روی سرور باطل می‌کند.

خط فرمان هم دارد: `subwatch telegram link <code>` · `subwatch telegram test` · `subwatch telegram alerts` · `subwatch telegram status` · `subwatch telegram unlink`

The desktop app connects to Telegram through the SubWatch site; the bot token stays on the server:

1. Send `/link` to [@shmsubwatchbot](https://t.me/shmsubwatchbot) to get a one-time, 10-minute code (or use the "Desktop link code" button in the website dashboard).
2. In the app's Telegram section, enter your numeric chat ID (optional) and the code, then connect.
3. Send a test message. Renewals due within 7 days are then reminded in Telegram when the app opens, without duplicates. Disconnecting revokes the device token on the server.

## تست / Tests

```bash
python3 -m unittest discover -s tests -v    # Linux
py -3 -m unittest discover -s tests -v      # Windows
```

## نقشه راه / Roadmap

- [x] هشدار تلگرام قبل از تمدید (وب + دسکتاپ) / Telegram renewal alerts (web + desktop)
- [ ] هشدار ایمیل قبل از تمدید / Email renewal alerts
- [ ] داشبورد وب با نمودار هزینه ماهانه / Web dashboard with monthly-cost charts
- [x] انتشار `ShM-SubWatch-Setup.exe` آماده در GitHub Releases / Prebuilt Windows Setup.exe in GitHub Releases
- [x] بسته لینوکس tar.gz با .desktop و آیکون + اپ macOS (بدون امضا) / Linux tar.gz with .desktop + icon, macOS app (unsigned)
- [ ] تقویم شمسی در گزارش‌ها / Jalali calendar in reports

## عیب‌یابی / Troubleshooting

| مشکل / Problem | راه‌حل / Fix |
| --- | --- |
| `install.bat` پایتون را پیدا نمی‌کند / Python not found | Python 3.12+ را با تیک **Add python.exe to PATH** نصب و دوباره اجرا کن / Install Python 3.12+ with **Add python.exe to PATH**, then retry |
| دستور `subwatch` پیدا نمی‌شود / Command not found | از اجرای مستقیم `python -m subwatch` با `PYTHONPATH=src` استفاده کن / Use the direct `PYTHONPATH=src` form |
| داده‌ها کجا هستند؟ / Where is my data? | ویندوز `%APPDATA%\ShM-SubWatch\subwatch.db`، لینوکس `~/.local/share/shm-subwatch/subwatch.db`؛ با `subwatch backup` پشتیبان بگیر / Back it up with `subwatch backup` |
| مجموع ارزها با هم جمع نمی‌شود / Totals are not combined | عمدی است؛ نرخ تبدیل حدسی نداریم و مجموع هر ارز جداست / By design: no guessed exchange rates |

## امنیت و حریم خصوصی / Security and privacy

داده اشتراک‌ها محلی در SQLite روی دستگاه خودت می‌ماند. اگر تلگرام را وصل کنی، فقط نام/مبلغ/تاریخ تمدید اشتراک‌های نزدیک به تمدید از طریق API سایت [subwatch.shayanmonavari.ir](https://subwatch.shayanmonavari.ir) برای ارسال پیام استفاده می‌شود؛ توکن بات هرگز وارد برنامه نمی‌شود و اتصال با کد یک‌بارمصرف خود بات برقرار و هر لحظه قابل لغو است. گزارش آسیب‌پذیری: [`SECURITY.md`](SECURITY.md).

Subscription data stays local in SQLite on your device. If you link Telegram, only the name/amount/renewal date of subscriptions due soon are sent through the [subwatch.shayanmonavari.ir](https://subwatch.shayanmonavari.ir) API to deliver the message; the bot token never enters the app, linking uses a one-time code from the bot itself, and the connection can be revoked at any time. Vulnerability reports: [`SECURITY.md`](SECURITY.md).

## محدودیت‌ها / Limitations

هشدار تمدید داخل برنامه، با دستور `alerts` و در تلگرام (پس از اتصال) دیده می‌شود؛ هشدار ایمیل هنوز نیست. تاریخ‌ها میلادی‌اند و تقویم شمسی در نقشه راه است. تبدیل ارز انجام نمی‌شود.

Renewal alerts are shown in the app via `alerts` and, once linked, in Telegram; email alerts are not included yet. Dates are Gregorian, with a Jalali calendar on the roadmap. No currency conversion is performed.

## مستندات / Documentation

- [CHANGELOG.md](CHANGELOG.md) · [CONTRIBUTING.md](CONTRIBUTING.md) · [SECURITY.md](SECURITY.md) · [LICENSE](LICENSE)
- CI: [Actions](https://github.com/Shayanmonavari1388/Sh.M-SubWatch/actions)

## نویسنده / Author

**شایان منوری (Shayan Monavari)** — Sh.M
https://shayanmonavari.ir · GitHub: [@Shayanmonavari1388](https://github.com/Shayanmonavari1388)

## مجوز / License

MIT © Shayan Monavari — Sh.M
