"""Secure Telegram connection for the SubWatch desktop app.

The desktop app never sees the Telegram bot token. It talks only to the
SubWatch site API over HTTPS:

1. The user sends ``/link`` to @shmsubwatchbot (or presses "Desktop link
   code" on the website) and gets a one-time, 10-minute code that is only
   ever shown inside their own Telegram chat / logged-in account.
2. The app redeems that code at ``/api/desktop/telegram/link`` and receives
   a scoped, revocable device token (only its SHA-256 hash is kept on the
   server). The token is stored in the local database on this device.
3. Renewal alerts are posted to the site API, which sends them through the
   bot to the linked chat. No other data leaves the device.
"""
from __future__ import annotations

import json
import platform
import re
import ssl
import urllib.error
import urllib.request

from . import __version__
from .core import upcoming_renewals

API_BASE = "https://subwatch.shayanmonavari.ir"
BOT_USERNAME = "@shmsubwatchbot"
BOT_URL = "https://t.me/shmsubwatchbot"

_TOKEN_KEY = "telegram_device_token"
_CHAT_KEY = "telegram_chat_id_masked"


class TelegramError(Exception):
    """User-facing error from the SubWatch Telegram API."""


_MESSAGES = {
    "invalid_code": "کد اتصال درست نیست؛ کد ۱۰ کاراکتری بات را کامل وارد کن.",
    "code_expired_or_used": "کد اتصال منقضی یا قبلاً استفاده شده است؛ در بات دوباره /link بفرست.",
    "chat_id_mismatch": "شناسه عددی با چتی که کد از آن صادر شده یکی نیست.",
    "invalid_chat_id": "شناسه عددی تلگرام باید ۵ تا ۲۰ رقم باشد.",
    "unauthorized": "اتصال تلگرام معتبر نیست؛ دوباره با کد جدید وصل شو.",
    "rate_limited": "درخواست‌ها زیاد شده است؛ کمی صبر کن و دوباره تلاش کن.",
    "telegram_not_configured": "بات تلگرام هنوز روی سرور تنظیم نشده است.",
    "telegram_disabled": "یادآوری تلگرام در سایت غیرفعال است؛ در داشبورد فعالش کن.",
}


def normalize_code(code: str) -> str:
    return re.sub(r"[^A-Za-z0-9]", "", code or "").upper()


def valid_chat_id(chat_id: str) -> bool:
    return bool(re.fullmatch(r"-?\d{5,20}", (chat_id or "").strip()))


class TelegramClient:
    """Thin HTTPS client for the desktop Telegram endpoints.

    ``opener`` is injectable for tests; production uses urllib with the
    default TLS context (certificate verification always on) and only ever
    talks to API_BASE.
    """

    def __init__(self, store, base_url: str = API_BASE, opener=None, timeout: float = 15.0):
        if not base_url.startswith("https://"):
            raise ValueError("Telegram API base must be HTTPS")
        self.store = store
        self.base_url = base_url.rstrip("/")
        self.timeout = timeout
        self._opener = opener or urllib.request.build_opener(
            urllib.request.HTTPSHandler(context=ssl.create_default_context())
        )

    # --- local settings --------------------------------------------------
    @property
    def device_token(self) -> str:
        return self.store.get_setting(_TOKEN_KEY, "") or ""

    @property
    def chat_id_masked(self) -> str:
        return self.store.get_setting(_CHAT_KEY, "") or ""

    @property
    def linked(self) -> bool:
        return bool(self.device_token)

    # --- HTTP -------------------------------------------------------------
    def _request(self, method: str, path: str, body: dict | None = None,
                 auth: bool = False) -> dict:
        data = json.dumps(body or {}).encode("utf-8") if method != "GET" else None
        req = urllib.request.Request(self.base_url + path, data=data, method=method)
        req.add_header("Content-Type", "application/json")
        req.add_header("User-Agent", f"Sh.M-SubWatch/{__version__} (desktop)")
        if auth:
            if not self.device_token:
                raise TelegramError("هنوز به تلگرام وصل نشده‌ای.")
            req.add_header("Authorization", f"Bearer {self.device_token}")
        try:
            with self._opener.open(req, timeout=self.timeout) as resp:
                return json.loads(resp.read().decode("utf-8") or "{}")
        except urllib.error.HTTPError as e:
            try:
                payload = json.loads(e.read().decode("utf-8") or "{}")
            except Exception:
                payload = {}
            code = payload.get("error", "")
            raise TelegramError(_MESSAGES.get(code, f"خطای سرور ({e.code})")) from None
        except (urllib.error.URLError, TimeoutError, OSError):
            raise TelegramError(
                "به سایت SubWatch وصل نشد؛ اینترنت را بررسی کن و دوباره تلاش کن."
            ) from None

    # --- actions ------------------------------------------------------------
    def link(self, code: str, chat_id: str = "") -> dict:
        code = normalize_code(code)
        if len(code) != 10:
            raise TelegramError(_MESSAGES["invalid_code"])
        chat_id = (chat_id or "").strip()
        if chat_id and not valid_chat_id(chat_id):
            raise TelegramError(_MESSAGES["invalid_chat_id"])
        result = self._request("POST", "/api/desktop/telegram/link", {
            "code": code,
            "chat_id": chat_id,
            "device_name": f"{platform.system()} desktop",
        })
        token = result.get("device_token", "")
        if not token.startswith("swd_"):
            raise TelegramError("پاسخ سرور کامل نبود؛ دوباره تلاش کن.")
        self.store.set_setting(_TOKEN_KEY, token)
        self.store.set_setting(_CHAT_KEY, result.get("chat_id_masked", ""))
        return result

    def status(self) -> dict:
        result = self._request("GET", "/api/desktop/telegram/status", auth=True)
        if result.get("chat_id_masked"):
            self.store.set_setting(_CHAT_KEY, result["chat_id_masked"])
        return result

    def send_test(self) -> dict:
        return self._request("POST", "/api/desktop/telegram/test", {}, auth=True)

    def send_alerts(self, subs, days: int = 7) -> dict:
        """Send renewal alerts for subscriptions due within ``days`` days.

        The server de-duplicates per subscription+renewal date, so calling
        this on every launch never spams the chat.
        """
        due = upcoming_renewals(subs, days=days)
        if not due:
            return {"ok": True, "sent": 0, "skipped": 0}
        alerts = [{
            "name": s.name,
            "amount": s.amount,
            "currency": s.currency,
            "next_renewal": s.next_renewal,
            "days_left": left,
        } for s, left in due[:20]]
        return self._request(
            "POST", "/api/desktop/telegram/alerts", {"alerts": alerts}, auth=True)

    def unlink(self) -> dict:
        result = {}
        if self.device_token:
            try:
                result = self._request(
                    "POST", "/api/desktop/telegram/unlink", {}, auth=True)
            finally:
                self.store.delete_setting(_TOKEN_KEY)
                self.store.delete_setting(_CHAT_KEY)
        return result
