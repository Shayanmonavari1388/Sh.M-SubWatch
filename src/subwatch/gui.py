"""Sh.M-SubWatch desktop GUI — professional dark navy, Persian RTL.

Built with CustomTkinter (rounded cards, real app icon in the title bar,
taskbar and header). Design system: solid navy surfaces, one blue brand
color, cyan/amber/green only for state, Segoe UI / Tahoma typography.
"""
from __future__ import annotations

import base64
import io
import sys
import tempfile
import threading
import webbrowser
from pathlib import Path
from tkinter import messagebox

import customtkinter as ctk
from PIL import Image

from . import __version__
from .core import Subscription, advance_renewal, totals_by_currency, upcoming_renewals
from .db import Store
from .telegram_client import BOT_URL, TelegramClient, TelegramError

# --- design tokens -------------------------------------------------------
BG = "#071224"        # window background (deep navy)
SURF = "#0c1a30"      # card surface
SURF2 = "#12233f"     # raised surface / inputs
LINE = "#1d3357"      # borders
TEXT = "#eaf2ff"
MUTED = "#93a7c4"
BLUE = "#1e9bff"      # brand
BLUE_D = "#0f7fd6"
CYAN = "#22d3ee"
AMBER = "#f5b544"
RED = "#ff6b6b"
GREEN = "#2fbf9b"
FONT = "Segoe UI"

CUR = {"IRT": "تومان", "IRR": "ریال", "USD": "دلار"}
PER = {"weekly": "هفتگی", "monthly": "ماهانه", "yearly": "سالانه"}
RCUR = {v: k for k, v in CUR.items()}
RPER = {v: k for k, v in PER.items()}
AVATAR_COLORS = ["#1e9bff", "#2fbf9b", "#f5b544", "#a78bfa", "#fb7185", "#22d3ee"]


def fmt(n: float) -> str:
    return f"{n:,.0f}" if abs(n - round(n)) < .005 else f"{n:,.2f}"


def _transparent_corners(im: Image.Image) -> Image.Image:
    """Make the black area outside the icon's rounded border transparent.

    Flood-fills from the four corners through near-black pixels; the blue
    rounded border stops the fill, so the dark interior stays opaque and
    the icon blends into any background (header, empty state, title bar)
    instead of showing a black square.
    """
    from collections import deque

    im = im.convert("RGBA")
    w, h = im.size
    px = im.load()
    seen: set[tuple[int, int]] = set()
    queue = deque([(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)])
    while queue:
        x, y = queue.popleft()
        if (x, y) in seen or not (0 <= x < w and 0 <= y < h):
            continue
        r, g, b, _a = px[x, y]
        if max(r, g, b) > 28:
            continue
        seen.add((x, y))
        px[x, y] = (r, g, b, 0)
        queue += [(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)]
    return im


def load_icon_image(size: int) -> Image.Image | None:
    """Decode the bundled real app icon (src/subwatch/icon.b64)."""
    try:
        raw = base64.b64decode((Path(__file__).parent / "icon.b64").read_bytes())
        icon = _transparent_corners(Image.open(io.BytesIO(raw)))
        return icon.resize((size, size), Image.LANCZOS)
    except Exception:
        return None


def _extract_ico() -> str | None:
    """Write the bundled multi-size .ico to a temp file for iconbitmap."""
    try:
        raw = base64.b64decode((Path(__file__).parent / "icon-ico.b64").read_bytes())
        path = Path(tempfile.gettempdir()) / "shm-subwatch.ico"
        if not path.exists() or path.stat().st_size != len(raw):
            path.write_bytes(raw)
        return str(path)
    except Exception:
        return None


def set_app_user_model_id() -> None:
    """Give Windows a stable identity so the taskbar uses our icon.

    Without an explicit AppUserModelID, Windows groups the window under
    the host process (python.exe / generic) and can show a generic icon
    in the taskbar instead of the app icon. Must run before any window
    is created.
    """
    if sys.platform != "win32":
        return
    try:
        import ctypes

        ctypes.windll.shell32.SetCurrentProcessExplicitAppUserModelID(
            "ShM.SubWatch"
        )
    except Exception:
        pass


class App(ctk.CTk):
    def __init__(self, db=None):
        super().__init__()
        ctk.set_appearance_mode("dark")
        self.title("Sh.M-SubWatch — مدیریت اشتراک‌ها")
        self.geometry("1180x820")
        self.minsize(980, 620)
        self.configure(fg_color=BG)
        # Real icon in title bar + taskbar. On Windows, iconbitmap with
        # the multi-size .ico is what the title bar/taskbar actually use;
        # iconphoto (several sizes) covers other platforms and dialogs.
        ico = _extract_ico()
        if ico:
            try:
                self.iconbitmap(default=ico)
            except Exception:
                pass
        from PIL import ImageTk

        self._icon_photos = [
            ImageTk.PhotoImage(icon)
            for size in (16, 24, 32, 48, 64, 128, 256)
            if (icon := load_icon_image(size)) is not None
        ]
        if self._icon_photos:
            self.iconphoto(True, *self._icon_photos)
        self.store = Store(db) if db else Store()
        self.telegram = TelegramClient(self.store)
        self.edit_id = None
        self.selected_id = None
        self._build()
        self.refresh()
        self.tg_refresh_status()
        self.tg_auto_alerts()

    # --- layout ----------------------------------------------------------
    def _build(self):
        # Header: icon + brand on the right (RTL), version/website on left.
        head = ctk.CTkFrame(self, fg_color=SURF, corner_radius=0, height=84)
        head.pack(fill="x")
        head.pack_propagate(False)
        icon = load_icon_image(112)
        if icon is not None:
            self._head_icon = ctk.CTkImage(icon, size=(56, 56))
            ctk.CTkLabel(head, image=self._head_icon, text="").pack(side="right", padx=(8, 20), pady=14)
        titles = ctk.CTkFrame(head, fg_color="transparent")
        titles.pack(side="right", pady=14)
        ctk.CTkLabel(titles, text="Sh.M-SubWatch", font=(FONT, 22, "bold"),
                     text_color=TEXT).pack(anchor="e")
        ctk.CTkLabel(titles, text="مدیریت اشتراک‌ها و هزینه‌های نرم‌افزاری",
                     font=(FONT, 12), text_color=MUTED).pack(anchor="e")
        ctk.CTkButton(head, text=f"نسخه {__version__}", width=86, height=30,
                      corner_radius=15, fg_color=SURF2, hover_color=SURF2,
                      text_color=CYAN, font=(FONT, 12, "bold"),
                      command=lambda: webbrowser.open("https://shm.shayanmonavari.ir")
                      ).pack(side="left", padx=20, pady=27)

        # Stats row (real numbers only).
        stats = ctk.CTkFrame(self, fg_color="transparent")
        stats.pack(fill="x", padx=20, pady=(16, 4))
        self.stat_labels = {}
        for key, label, color in [
            ("count", "اشتراک فعال", BLUE),
            ("monthly", "هزینه ماهانه", CYAN),
            ("yearly", "هزینه سالانه", GREEN),
            ("soon", "تمدید نزدیک (۷ روز)", AMBER),
        ]:
            card = ctk.CTkFrame(stats, fg_color=SURF, corner_radius=14,
                                border_width=1, border_color=LINE)
            card.pack(side="right", fill="x", expand=True, padx=6)
            ctk.CTkFrame(card, fg_color=color, height=3, corner_radius=2).pack(fill="x", padx=14, pady=(10, 0))
            value = ctk.CTkLabel(card, text="—", font=(FONT, 19, "bold"), text_color=TEXT)
            value.pack(anchor="e", padx=14, pady=(6, 0))
            ctk.CTkLabel(card, text=label, font=(FONT, 11), text_color=MUTED).pack(
                anchor="e", padx=14, pady=(0, 10))
            self.stat_labels[key] = value

        self.warn = ctk.CTkLabel(self, text="", font=(FONT, 12, "bold"), text_color=AMBER)
        self.warn.pack(fill="x", padx=26, pady=(6, 0))

        body = ctk.CTkFrame(self, fg_color="transparent")
        body.pack(fill="both", expand=True, padx=20, pady=12)

        # Form card (right, RTL primary column).
        form = ctk.CTkFrame(body, fg_color=SURF, corner_radius=16,
                            border_width=1, border_color=LINE, width=320)
        form.pack(side="right", fill="y", padx=(14, 0))
        form.pack_propagate(False)
        inner = ctk.CTkScrollableFrame(form, fg_color="transparent", scrollbar_button_color=LINE,
                                       scrollbar_button_hover_color=BLUE_D)
        inner.pack(fill="both", expand=True, padx=10, pady=12)
        self.form_title = ctk.CTkLabel(inner, text="اشتراک جدید", font=(FONT, 16, "bold"),
                                       text_color=TEXT)
        self.form_title.pack(anchor="e", pady=(0, 4))
        ctk.CTkLabel(inner, text="مشخصات اشتراک را وارد و ذخیره کن.",
                     font=(FONT, 11), text_color=MUTED).pack(anchor="e", pady=(0, 8))

        self.vars = {}
        fields = [("name", "نام اشتراک", "مثلاً Netflix"),
                  ("amount", "مبلغ", "۰"),
                  ("renewal", "تاریخ تمدید", "YYYY-MM-DD"),
                  ("category", "دسته‌بندی", "مثلاً سرگرمی"),
                  ("note", "یادداشت", "اختیاری")]
        for key, label, ph in fields:
            ctk.CTkLabel(inner, text=label, font=(FONT, 12), text_color=MUTED).pack(
                anchor="e", pady=(6, 2))
            entry = ctk.CTkEntry(inner, height=36, corner_radius=10, fg_color=SURF2,
                                 border_color=LINE, text_color=TEXT, justify="right",
                                 placeholder_text=ph, font=(FONT, 13))
            entry.pack(fill="x")
            self.vars[key] = entry

        row = ctk.CTkFrame(inner, fg_color="transparent")
        row.pack(fill="x", pady=(10, 0))
        per_box = ctk.CTkFrame(row, fg_color="transparent")
        per_box.pack(side="left", fill="x", expand=True, padx=(0, 6))
        ctk.CTkLabel(per_box, text="دوره", font=(FONT, 12), text_color=MUTED).pack(anchor="e", pady=(0, 3))
        self.per = ctk.CTkOptionMenu(per_box, values=list(PER.values()), height=38,
                                     corner_radius=10, fg_color=SURF2, button_color=LINE,
                                     button_hover_color=BLUE_D, text_color=TEXT, font=(FONT, 13))
        self.per.set("ماهانه")
        self.per.pack(fill="x")
        cur_box = ctk.CTkFrame(row, fg_color="transparent")
        cur_box.pack(side="right", fill="x", expand=True, padx=(6, 0))
        ctk.CTkLabel(cur_box, text="ارز", font=(FONT, 12), text_color=MUTED).pack(anchor="e", pady=(0, 3))
        self.cur = ctk.CTkOptionMenu(cur_box, values=list(CUR.values()), height=38,
                                     corner_radius=10, fg_color=SURF2, button_color=LINE,
                                     button_hover_color=BLUE_D, text_color=TEXT, font=(FONT, 13))
        self.cur.set("تومان")
        self.cur.pack(fill="x")

        self.active = ctk.CTkSwitch(inner, text="اشتراک فعال است", font=(FONT, 12),
                                    text_color=TEXT, progress_color=GREEN,
                                    button_color=TEXT, button_hover_color=TEXT)
        self.active.select()
        self.active.pack(anchor="e", pady=14)

        ctk.CTkButton(inner, text="ذخیره اشتراک", height=44, corner_radius=12,
                      fg_color=BLUE, hover_color=BLUE_D, text_color="#ffffff",
                      font=(FONT, 14, "bold"), command=self.save).pack(fill="x")
        ctk.CTkButton(inner, text="فرم جدید", height=38, corner_radius=12,
                      fg_color="transparent", hover_color=SURF2, text_color=MUTED,
                      border_width=1, border_color=LINE, font=(FONT, 12),
                      command=self.clear).pack(fill="x", pady=(8, 0))
        # --- Telegram connection (via the SubWatch site, bot token stays
        # on the server; this app only holds a revocable device token) ---
        ctk.CTkFrame(inner, fg_color=LINE, height=1).pack(fill="x", pady=(18, 12))
        ctk.CTkLabel(inner, text="اتصال تلگرام", font=(FONT, 15, "bold"),
                     text_color=TEXT).pack(anchor="e")
        ctk.CTkLabel(inner, text="در بات @shmsubwatchbot دستور /link را بفرست و کد "
                                 "یک‌بارمصرف را اینجا وارد کن تا یادآوری تمدید در تلگرام بگیری.",
                     font=(FONT, 11), text_color=MUTED, wraplength=270,
                     justify="right").pack(anchor="e", pady=(2, 8))
        self.tg_status = ctk.CTkLabel(inner, text="", font=(FONT, 12, "bold"),
                                      text_color=MUTED, wraplength=270, justify="right")
        self.tg_status.pack(anchor="e", pady=(0, 6))
        ctk.CTkLabel(inner, text="شناسه عددی تلگرام (اختیاری)", font=(FONT, 12),
                     text_color=MUTED).pack(anchor="e", pady=(4, 2))
        self.tg_chat = ctk.CTkEntry(inner, height=36, corner_radius=10, fg_color=SURF2,
                                    border_color=LINE, text_color=TEXT, justify="right",
                                    placeholder_text="123456789", font=(FONT, 13))
        self.tg_chat.pack(fill="x")
        ctk.CTkLabel(inner, text="کد اتصال", font=(FONT, 12),
                     text_color=MUTED).pack(anchor="e", pady=(8, 2))
        self.tg_code = ctk.CTkEntry(inner, height=36, corner_radius=10, fg_color=SURF2,
                                    border_color=LINE, text_color=TEXT, justify="right",
                                    placeholder_text="XXXXX-XXXXX", font=(FONT, 13))
        self.tg_code.pack(fill="x")
        tg_row = ctk.CTkFrame(inner, fg_color="transparent")
        tg_row.pack(fill="x", pady=(10, 0))
        ctk.CTkButton(tg_row, text="اتصال", height=38, corner_radius=12,
                      fg_color=BLUE, hover_color=BLUE_D, text_color="#ffffff",
                      font=(FONT, 13, "bold"), command=self.tg_link).pack(
            side="right", fill="x", expand=True, padx=(6, 0))
        ctk.CTkButton(tg_row, text="باز کردن بات", height=38, corner_radius=12,
                      fg_color="transparent", hover_color=SURF2, text_color=CYAN,
                      border_width=1, border_color=LINE, font=(FONT, 12),
                      command=lambda: webbrowser.open(BOT_URL)).pack(
            side="left", fill="x", expand=True, padx=(0, 6))
        tg_row2 = ctk.CTkFrame(inner, fg_color="transparent")
        tg_row2.pack(fill="x", pady=(8, 0))
        ctk.CTkButton(tg_row2, text="ارسال آزمایشی", height=36, corner_radius=12,
                      fg_color=SURF2, hover_color=LINE, text_color=TEXT,
                      font=(FONT, 12), command=self.tg_test).pack(
            side="right", fill="x", expand=True, padx=(6, 0))
        ctk.CTkButton(tg_row2, text="قطع اتصال", height=36, corner_radius=12,
                      fg_color="transparent", hover_color="#3a1620", text_color=RED,
                      border_width=1, border_color=LINE, font=(FONT, 12),
                      command=self.tg_unlink).pack(
            side="left", fill="x", expand=True, padx=(0, 6))
        ctk.CTkLabel(inner, text="توکن بات روی سرور می‌ماند؛ این برنامه فقط یک توکن "
                                 "دستگاه قابل لغو دارد و پیام‌ها از سایت SubWatch ارسال می‌شوند.",
                     font=(FONT, 10), text_color=MUTED, wraplength=270,
                     justify="right").pack(anchor="e", pady=(10, 4))

        # List column.
        left = ctk.CTkFrame(body, fg_color="transparent")
        left.pack(side="left", fill="both", expand=True)
        bar = ctk.CTkFrame(left, fg_color="transparent")
        bar.pack(fill="x", pady=(0, 10))
        self.search = ctk.CTkEntry(bar, height=40, corner_radius=12, fg_color=SURF,
                                   border_color=LINE, text_color=TEXT, justify="right",
                                   placeholder_text="جست‌وجو در اشتراک‌ها…", font=(FONT, 13))
        self.search.pack(side="right", fill="x", expand=True, padx=(10, 0))
        self.search.bind("<KeyRelease>", lambda e: self.refresh())
        for text, cmd, fg, tc in [
            ("ویرایش", self.load_selected, SURF2, TEXT),
            ("تمدید شد", self.renew, SURF2, GREEN),
            ("حذف", self.delete, "#3a1620", RED),
        ]:
            ctk.CTkButton(bar, text=text, width=92, height=40, corner_radius=12,
                          fg_color=fg, hover_color=LINE, text_color=tc,
                          font=(FONT, 12, "bold"), command=cmd).pack(side="left", padx=(0, 8))

        self.list_frame = ctk.CTkScrollableFrame(left, fg_color=SURF, corner_radius=16,
                                                 border_width=1, border_color=LINE)
        self.list_frame.pack(fill="both", expand=True)

        foot = ctk.CTkLabel(self, text="Sh.M · Shayan Monavari — داده‌ها روی دستگاه خودت است؛ فقط یادآوری تلگرام از سایت ارسال می‌شود.",
                            font=(FONT, 10), text_color=MUTED)
        foot.pack(pady=(0, 10))

    # --- data / rendering --------------------------------------------------
    def refresh(self):
        query = self.search.get().strip() if hasattr(self, "search") else ""
        subs = self.store.list(query)
        all_subs = self.store.list()
        for child in self.list_frame.winfo_children():
            child.destroy()
        soon = {s.id: d for s, d in upcoming_renewals(all_subs, 7)}
        if not subs:
            icon = load_icon_image(144)
            if icon is not None:
                self._empty_icon = ctk.CTkImage(icon, size=(72, 72))
                ctk.CTkLabel(self.list_frame, image=self._empty_icon, text="").pack(pady=(60, 10))
            ctk.CTkLabel(self.list_frame, text="هنوز اشتراکی ثبت نشده است",
                         font=(FONT, 16, "bold"), text_color=TEXT).pack()
            ctk.CTkLabel(self.list_frame,
                         text="از فرم سمت راست اولین اشتراکت را اضافه کن تا هزینه‌ها و تمدیدها را زیر نظر بگیری.",
                         font=(FONT, 12), text_color=MUTED).pack(pady=(4, 60))
        for s in subs:
            self._row(s, soon.get(s.id))

        tot = totals_by_currency(all_subs)
        active = sum(1 for s in all_subs if s.active)
        self.stat_labels["count"].configure(text=str(active))
        self.stat_labels["monthly"].configure(
            text="  ·  ".join(f"{fmt(v['monthly'])} {CUR[c]}" for c, v in tot.items()) or "—")
        self.stat_labels["yearly"].configure(
            text="  ·  ".join(f"{fmt(v['yearly'])} {CUR[c]}" for c, v in tot.items()) or "—")
        up = upcoming_renewals(all_subs, 7)
        self.stat_labels["soon"].configure(text=str(len(up)))
        self.warn.configure(text=("تمدید نزدیک: " + "، ".join(
            f"{s.name} ({'گذشته' if d < 0 else 'امروز' if d == 0 else f'{d} روز دیگر'})"
            for s, d in up)) if up else "")

    def _row(self, s: Subscription, days_left):
        selected = s.id == self.selected_id
        row = ctk.CTkFrame(self.list_frame, fg_color=SURF2 if selected else SURF,
                           corner_radius=12, border_width=1,
                           border_color=BLUE if selected else LINE, height=68)
        row.pack(fill="x", padx=10, pady=5)
        row.pack_propagate(False)
        color = AVATAR_COLORS[sum(s.name.encode()) % len(AVATAR_COLORS)]
        avatar = ctk.CTkLabel(row, text=(s.name.strip()[:1] or "?").upper(), width=44, height=44,
                              corner_radius=22, fg_color=color, text_color="#071224",
                              font=(FONT, 17, "bold"))
        avatar.pack(side="right", padx=(10, 14), pady=12)
        name_box = ctk.CTkFrame(row, fg_color="transparent")
        name_box.pack(side="right", pady=12)
        ctk.CTkLabel(name_box, text=s.name, font=(FONT, 14, "bold"),
                     text_color=TEXT if s.active else MUTED).pack(anchor="e")
        ctk.CTkLabel(name_box, text=s.category or "other", font=(FONT, 11),
                     text_color=MUTED).pack(anchor="e")
        # status / renewal badge (left side)
        if not s.active:
            badge, bcolor = "غیرفعال", MUTED
        elif days_left is not None and days_left < 0:
            badge, bcolor = "تمدید گذشته", RED
        elif days_left is not None:
            badge, bcolor = ("امروز" if days_left == 0 else f"{days_left} روز تا تمدید"), AMBER
        else:
            badge, bcolor = "فعال", GREEN
        ctk.CTkLabel(row, text=badge, font=(FONT, 11, "bold"), text_color=bcolor,
                     fg_color=BG, corner_radius=11, width=110, height=26).pack(
            side="left", padx=14, pady=21)
        meta = ctk.CTkFrame(row, fg_color="transparent")
        meta.pack(side="left", pady=12)
        ctk.CTkLabel(meta, text=f"{fmt(s.amount)} {CUR[s.currency]}",
                     font=(FONT, 14, "bold"), text_color=TEXT).pack(anchor="w")
        ctk.CTkLabel(meta, text=f"{PER[s.period]} · {s.next_renewal or 'بدون تاریخ'}",
                     font=(FONT, 11), text_color=MUTED).pack(anchor="w")
        for widget in (row, avatar, name_box, meta):
            widget.bind("<Button-1>", lambda e, sid=s.id: self.select(sid))
            widget.bind("<Double-Button-1>", lambda e, sid=s.id: (self.select(sid), self.load_selected()))

    def select(self, sub_id):
        self.selected_id = sub_id
        self.refresh()

    # --- actions -----------------------------------------------------------
    def clear(self):
        self.edit_id = None
        self.form_title.configure(text="اشتراک جدید")
        for entry in self.vars.values():
            entry.delete(0, "end")
        self.cur.set("تومان")
        self.per.set("ماهانه")
        self.active.select()

    def selected(self):
        return self.store.get(self.selected_id) if self.selected_id else None

    def load_selected(self):
        s = self.selected()
        if not s:
            messagebox.showinfo("Sh.M-SubWatch", "اول یک اشتراک را از فهرست انتخاب کن.")
            return
        self.edit_id = s.id
        self.form_title.configure(text=f"ویرایش: {s.name}")
        values = {"name": s.name, "amount": fmt(s.amount).replace(",", ""),
                  "renewal": s.next_renewal, "category": s.category, "note": s.note}
        for key, value in values.items():
            self.vars[key].delete(0, "end")
            self.vars[key].insert(0, value)
        self.cur.set(CUR[s.currency])
        self.per.set(PER[s.period])
        self.active.select() if s.active else self.active.deselect()

    def save(self):
        try:
            amount = float(self.vars["amount"].get().replace(",", "").replace("٬", "").strip() or 0)
            s = Subscription(
                name=self.vars["name"].get().strip(), amount=amount,
                currency=RCUR[self.cur.get()], period=RPER[self.per.get()],
                next_renewal=self.vars["renewal"].get().strip(),
                category=self.vars["category"].get().strip() or "other",
                note=self.vars["note"].get().strip(),
                active=bool(self.active.get()), id=self.edit_id)
            self.store.update(s) if self.edit_id else self.store.add(s)
            self.selected_id = s.id
        except Exception as e:
            messagebox.showerror("Sh.M-SubWatch", f"ورودی درست نیست:\n{e}")
            return
        self.clear()
        self.refresh()

    def delete(self):
        s = self.selected()
        if s and messagebox.askyesno("حذف اشتراک", f"«{s.name}» حذف شود؟"):
            self.store.delete(s.id)
            self.selected_id = None
            self.clear()
            self.refresh()

    def renew(self):
        s = self.selected()
        if not s or not s.next_renewal:
            messagebox.showinfo("Sh.M-SubWatch", "اول یک اشتراک با تاریخ تمدید انتخاب کن.")
            return
        s.next_renewal = advance_renewal(s.next_renewal, s.period)
        self.store.update(s)
        self.refresh()

    # --- Telegram actions (network work runs off the UI thread) ----------
    def tg_refresh_status(self):
        if self.telegram.linked:
            masked = self.telegram.chat_id_masked
            self.tg_status.configure(
                text=f"متصل است{(' · چت ' + masked) if masked else ''}",
                text_color=GREEN)
        else:
            self.tg_status.configure(text="متصل نیست", text_color=MUTED)

    def _tg_run(self, fn, done):
        def work():
            try:
                result, error = fn(), None
            except TelegramError as e:
                result, error = None, str(e)
            except Exception:
                result, error = None, "خطای غیرمنتظره؛ دوباره تلاش کن."
            self.after(0, lambda: done(result, error))
        threading.Thread(target=work, daemon=True).start()

    def tg_link(self):
        code, chat = self.tg_code.get(), self.tg_chat.get()
        self.tg_status.configure(text="در حال اتصال…", text_color=AMBER)
        def done(result, error):
            if error:
                self.tg_refresh_status()
                messagebox.showerror("اتصال تلگرام", error)
                return
            self.tg_code.delete(0, "end")
            self.tg_refresh_status()
            messagebox.showinfo("اتصال تلگرام",
                                "متصل شد. یادآوری تمدیدها در تلگرام ارسال می‌شود.")
            self.tg_auto_alerts()
        self._tg_run(lambda: self.telegram.link(code, chat), done)

    def tg_test(self):
        if not self.telegram.linked:
            messagebox.showinfo("اتصال تلگرام", "اول با کد اتصال به تلگرام وصل شو.")
            return
        def done(result, error):
            if error:
                messagebox.showerror("اتصال تلگرام", error)
            else:
                messagebox.showinfo("اتصال تلگرام", "پیام آزمایشی ارسال شد؛ تلگرام را بررسی کن.")
        self._tg_run(self.telegram.send_test, done)

    def tg_unlink(self):
        if not self.telegram.linked:
            messagebox.showinfo("اتصال تلگرام", "اتصالی وجود ندارد.")
            return
        if not messagebox.askyesno("قطع اتصال تلگرام",
                                   "اتصال این دستگاه به تلگرام قطع شود؟"):
            return
        def done(result, error):
            self.tg_refresh_status()
            messagebox.showinfo("اتصال تلگرام", "اتصال قطع شد.")
        self._tg_run(self.telegram.unlink, done)

    def tg_auto_alerts(self):
        """On launch / after linking, push due renewal alerts (server
        de-duplicates, so this never spams). Silent on failure."""
        if not self.telegram.linked:
            return
        subs = self.store.list()
        threading.Thread(
            target=lambda: self._tg_alerts_quiet(subs), daemon=True).start()

    def _tg_alerts_quiet(self, subs):
        try:
            self.telegram.send_alerts(subs, days=7)
        except Exception:
            pass


def main(db=None):
    set_app_user_model_id()
    App(db).mainloop()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
