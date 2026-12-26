"""Command-line interface for Sh.M SubWatch (Windows + Linux)."""
from __future__ import annotations

import argparse
import csv
import io
import json
import sys
from dataclasses import asdict
from pathlib import Path

from .core import (
    CURRENCIES, PERIODS, Subscription, advance_renewal,
    totals_by_category, totals_by_currency, upcoming_renewals,
)
from .db import Store
from .i18n import currency_name, format_amount, period_name, t
from .telegram_client import TelegramClient, TelegramError


def _sub_line(lang: str, s: Subscription) -> str:
    state = t(lang, "active") if s.active else t(lang, "inactive")
    renewal = s.next_renewal or "-"
    return (
        f"#{s.id} {s.name} — {format_amount(s.amount)} {currency_name(lang, s.currency)}"
        f" / {period_name(lang, s.period)} | {renewal} | {s.category} | {state}"
        + (f" | {s.note}" if s.note else "")
    )


def _when(lang: str, days_left: int) -> str:
    if days_left < 0:
        return t(lang, "overdue", n=abs(days_left))
    if days_left == 0:
        return t(lang, "today")
    if days_left == 1:
        return t(lang, "tomorrow")
    return t(lang, "in_days", n=days_left)


def build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(prog="subwatch", description="Sh.M SubWatch — subscription & cost manager")
    p.add_argument("--db", help="database file path (default: per-user data folder)")
    p.add_argument("--lang", choices=["fa", "en"], default="fa")
    sub = p.add_subparsers(dest="command", required=False)

    def common(sp, with_id=False):
        if with_id:
            sp.add_argument("id", type=int)

    a = sub.add_parser("add", help="add a subscription")
    a.add_argument("name")
    a.add_argument("amount", type=float)
    a.add_argument("--currency", choices=CURRENCIES, default="IRT")
    a.add_argument("--period", choices=PERIODS, default="monthly")
    a.add_argument("--renewal", default="", help="next renewal date YYYY-MM-DD")
    a.add_argument("--category", default="other")
    a.add_argument("--note", default="")
    a.add_argument("--inactive", action="store_true")

    ls = sub.add_parser("list", help="list / search subscriptions")
    ls.add_argument("--search", default="")
    ls.add_argument("--active-only", action="store_true")

    e = sub.add_parser("edit", help="edit a subscription")
    common(e, with_id=True)
    e.add_argument("--name")
    e.add_argument("--amount", type=float)
    e.add_argument("--currency", choices=CURRENCIES)
    e.add_argument("--period", choices=PERIODS)
    e.add_argument("--renewal")
    e.add_argument("--category")
    e.add_argument("--note")
    e.add_argument("--active", dest="active", action="store_true", default=None)
    e.add_argument("--inactive", dest="active", action="store_false")

    d = sub.add_parser("delete", help="delete a subscription")
    common(d, with_id=True)

    r = sub.add_parser("renew", help="mark renewed; advance the renewal date one period")
    common(r, with_id=True)

    sub.add_parser("summary", help="monthly/yearly totals per currency")

    al = sub.add_parser("alerts", help="renewals coming up soon")
    al.add_argument("--days", type=int, default=7)

    sub.add_parser("categories", help="totals grouped by category")

    ex = sub.add_parser("export", help="export CSV or JSON")
    ex.add_argument("format", choices=["csv", "json"])
    ex.add_argument("--out", help="output file (default: stdout)")

    im = sub.add_parser("import", help="import subscriptions from a JSON export")
    im.add_argument("file")

    tg = sub.add_parser("telegram", help="Telegram connection via the SubWatch site")
    tg_sub = tg.add_subparsers(dest="tg_command", required=True)
    tg_link = tg_sub.add_parser("link", help="link with a one-time code from @shmsubwatchbot (/link)")
    tg_link.add_argument("code")
    tg_link.add_argument("--chat-id", default="", help="numeric Telegram chat ID (optional check)")
    tg_sub.add_parser("status", help="show Telegram link status")
    tg_sub.add_parser("test", help="send a Telegram test message")
    tg_alerts = tg_sub.add_parser("alerts", help="send due renewal alerts to Telegram")
    tg_alerts.add_argument("--days", type=int, default=7)
    tg_sub.add_parser("unlink", help="revoke this device's Telegram connection")

    b = sub.add_parser("backup", help="back up the database file")
    b.add_argument("dest")
    return p


def _interactive(lang: str, db: str | None) -> int:
    """Menu shown when the app is opened from its desktop shortcut."""
    base = (["--db", db] if db else []) + ["--lang", lang]
    print("Sh.M-SubWatch — مدیریت اشتراک‌ها" if lang == "fa" else "Sh.M-SubWatch")
    while True:
        print("\n1) خلاصه  2) فهرست  3) تمدیدهای نزدیک  4) افزودن  5) خروج" if lang == "fa"
              else "\n1) Summary  2) List  3) Upcoming renewals  4) Add  5) Exit")
        try:
            choice = input("> ").strip()
        except (EOFError, KeyboardInterrupt):
            print(); return 0
        if choice in ("5", "q", "exit", ""):
            return 0
        if choice == "1":
            main(base + ["summary"])
        elif choice == "2":
            main(base + ["list"])
        elif choice == "3":
            main(base + ["alerts"])
        elif choice == "4":
            try:
                name = input("نام اشتراک: " if lang == "fa" else "Name: ").strip()
                amount = input("مبلغ: " if lang == "fa" else "Amount: ").strip()
                renewal = input("تاریخ تمدید (YYYY-MM-DD، اختیاری): " if lang == "fa" else "Renewal date (YYYY-MM-DD, optional): ").strip()
            except (EOFError, KeyboardInterrupt):
                print(); return 0
            if name and amount:
                cmd = base + ["add", name, amount]
                if renewal:
                    cmd += ["--renewal", renewal]
                main(cmd)
        else:
            print("گزینه نامعتبر" if lang == "fa" else "Invalid choice")


def main(argv: list[str] | None = None) -> int:
    # Make Persian output safe on Windows consoles too.
    for stream in (sys.stdout, sys.stderr):
        try:
            stream.reconfigure(encoding="utf-8", errors="replace")
        except (AttributeError, ValueError):
            pass
    args = build_parser().parse_args(argv)
    lang = args.lang
    if not args.command:
        return _interactive(lang, args.db)
    with Store(args.db) as store:
        cmd = args.command
        if cmd == "add":
            s = store.add(Subscription(
                name=args.name, amount=args.amount, currency=args.currency,
                period=args.period, next_renewal=args.renewal,
                category=args.category, note=args.note,
                active=not args.inactive,
            ))
            print(t(lang, "added", id=s.id, name=s.name))
        elif cmd == "list":
            subs = store.list(search=args.search, include_inactive=not args.active_only)
            if not subs:
                print(t(lang, "empty"))
            for s in subs:
                print(_sub_line(lang, s))
        elif cmd == "edit":
            s = store.get(args.id)
            if s is None:
                print(t(lang, "not_found", id=args.id)); return 1
            for field_name in ("name", "amount", "currency", "period", "category", "note"):
                value = getattr(args, field_name)
                if value is not None:
                    setattr(s, field_name, value)
            if args.renewal is not None:
                s.next_renewal = args.renewal
            if args.active is not None:
                s.active = args.active
            store.update(s)
            print(t(lang, "updated", id=s.id, name=s.name))
        elif cmd == "delete":
            if not store.delete(args.id):
                print(t(lang, "not_found", id=args.id)); return 1
            print(t(lang, "deleted", id=args.id))
        elif cmd == "renew":
            s = store.get(args.id)
            if s is None:
                print(t(lang, "not_found", id=args.id)); return 1
            if s.next_renewal:
                s.next_renewal = advance_renewal(s.next_renewal, s.period)
                store.update(s)
            print(t(lang, "renewed", id=s.id, name=s.name, date=s.next_renewal or "-"))
        elif cmd == "summary":
            print(t(lang, "summary_title"))
            for cur, tot in totals_by_currency(store.list()).items():
                print(f"- {currency_name(lang, cur)}: {t(lang, 'monthly')} "
                      f"{format_amount(tot['monthly'])} | {t(lang, 'yearly')} "
                      f"{format_amount(tot['yearly'])} | {t(lang, 'count')} {int(tot['count'])}")
        elif cmd == "alerts":
            due = upcoming_renewals(store.list(), days=args.days)
            if not due:
                print(t(lang, "no_alerts", days=args.days))
            else:
                print(t(lang, "alerts_title", days=args.days))
                for s, left in due:
                    print(f"⚠️ #{s.id} {s.name} — {format_amount(s.amount)} "
                          f"{currency_name(lang, s.currency)} | {s.next_renewal} ({_when(lang, left)})")
        elif cmd == "categories":
            print(t(lang, "categories_title"))
            for cat, by_cur in sorted(totals_by_category(store.list()).items()):
                for cur, tot in by_cur.items():
                    print(f"- {cat} ({currency_name(lang, cur)}): {t(lang, 'monthly')} "
                          f"{format_amount(tot['monthly'])} | {t(lang, 'yearly')} "
                          f"{format_amount(tot['yearly'])} | {t(lang, 'count')} {int(tot['count'])}")
        elif cmd == "export":
            subs = store.list()
            if args.format == "json":
                text = json.dumps([asdict(s) for s in subs], ensure_ascii=False, indent=2)
            else:
                buf = io.StringIO()
                fields = ["id", "name", "amount", "currency", "period",
                          "next_renewal", "category", "note", "active", "created_at"]
                writer = csv.DictWriter(buf, fieldnames=fields)
                writer.writeheader()
                for s in subs:
                    writer.writerow(asdict(s))
                text = buf.getvalue()
            if args.out:
                Path(args.out).expanduser().write_text(text, encoding="utf-8")
                print(t(lang, "exported", path=args.out))
            else:
                print(text)
        elif cmd == "import":
            data = json.loads(Path(args.file).expanduser().read_text(encoding="utf-8"))
            count = 0
            for item in data:
                item.pop("id", None); item.pop("created_at", None)
                store.add(Subscription(**item)); count += 1
            print(t(lang, "exported", path=f"{args.file} ({count})"))
        elif cmd == "telegram":
            client = TelegramClient(store)
            try:
                if args.tg_command == "link":
                    r = client.link(args.code, args.chat_id)
                    print(f"Telegram linked (chat {r.get('chat_id_masked', '')}).")
                elif args.tg_command == "status":
                    if not client.linked:
                        print("Telegram: not linked. Send /link to @shmsubwatchbot, "
                              "then run: subwatch telegram link <code>")
                    else:
                        r = client.status()
                        print(f"Telegram: linked (chat {r.get('chat_id_masked', '')}, "
                              f"enabled={r.get('enabled')}).")
                elif args.tg_command == "test":
                    client.send_test(); print("Telegram test message sent.")
                elif args.tg_command == "alerts":
                    r = client.send_alerts(store.list(), days=args.days)
                    print(f"Telegram alerts sent: {r.get('sent', 0)} "
                          f"(skipped duplicates: {r.get('skipped', 0)}).")
                elif args.tg_command == "unlink":
                    client.unlink(); print("Telegram unlinked.")
            except TelegramError as e:
                print(str(e), file=sys.stderr); return 1
        elif cmd == "backup":
            dest = store.backup(args.dest)
            print(t(lang, "backup_done", path=str(dest)))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
