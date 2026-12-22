"""Persian / English strings for the CLI."""
from __future__ import annotations

STRINGS = {
    "fa": {
        "added": "اشتراک اضافه شد: #{id} {name}",
        "updated": "اشتراک به‌روز شد: #{id} {name}",
        "deleted": "اشتراک #{id} حذف شد.",
        "not_found": "اشتراک #{id} پیدا نشد.",
        "empty": "هنوز اشتراکی ثبت نشده است.",
        "summary_title": "مجموع هزینه اشتراک‌های فعال",
        "monthly": "ماهانه",
        "yearly": "سالانه",
        "count": "تعداد",
        "alerts_title": "تمدیدهای {days} روز آینده",
        "no_alerts": "تمدید نزدیکی در {days} روز آینده نیست. ✅",
        "today": "امروز",
        "tomorrow": "فردا",
        "in_days": "{n} روز دیگر",
        "overdue": "{n} روز گذشته!",
        "categories_title": "گزارش دسته‌ها",
        "exported": "خروجی نوشته شد: {path}",
        "backup_done": "پشتیبان گرفته شد: {path}",
        "renewed": "تمدید ثبت شد: #{id} {name} — تمدید بعدی {date}",
        "active": "فعال",
        "inactive": "غیرفعال",
        "currencies": {"IRR": "ریال", "IRT": "تومان", "USD": "دلار"},
        "periods": {"weekly": "هفتگی", "monthly": "ماهانه", "yearly": "سالانه"},
    },
    "en": {
        "added": "Subscription added: #{id} {name}",
        "updated": "Subscription updated: #{id} {name}",
        "deleted": "Subscription #{id} deleted.",
        "not_found": "Subscription #{id} not found.",
        "empty": "No subscriptions yet.",
        "summary_title": "Active subscription totals",
        "monthly": "monthly",
        "yearly": "yearly",
        "count": "count",
        "alerts_title": "Renewals in the next {days} days",
        "no_alerts": "No renewals in the next {days} days. ✅",
        "today": "today",
        "tomorrow": "tomorrow",
        "in_days": "in {n} days",
        "overdue": "{n} days overdue!",
        "categories_title": "Category report",
        "exported": "Export written: {path}",
        "backup_done": "Backup written: {path}",
        "renewed": "Renewed: #{id} {name} — next renewal {date}",
        "active": "active",
        "inactive": "inactive",
        "currencies": {"IRR": "Rial", "IRT": "Toman", "USD": "USD"},
        "periods": {"weekly": "weekly", "monthly": "monthly", "yearly": "yearly"},
    },
}


def t(lang: str, key: str, **kwargs) -> str:
    text = STRINGS.get(lang, STRINGS["en"]).get(key, key)
    return text.format(**kwargs) if kwargs else text


def currency_name(lang: str, code: str) -> str:
    return STRINGS.get(lang, STRINGS["en"])["currencies"].get(code, code)


def period_name(lang: str, period: str) -> str:
    return STRINGS.get(lang, STRINGS["en"])["periods"].get(period, period)


def format_amount(amount: float) -> str:
    if amount == int(amount):
        return f"{int(amount):,}"
    return f"{amount:,.2f}"
