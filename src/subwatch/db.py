"""SQLite storage for Sh.M SubWatch. Cross-platform via pathlib."""
from __future__ import annotations

import os
import shutil
import sqlite3
import sys
from datetime import datetime, timezone
from pathlib import Path

from .core import Subscription

SCHEMA = """
CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS subscriptions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    amount REAL NOT NULL,
    currency TEXT NOT NULL DEFAULT 'IRT',
    period TEXT NOT NULL DEFAULT 'monthly',
    next_renewal TEXT NOT NULL DEFAULT '',
    category TEXT NOT NULL DEFAULT 'other',
    note TEXT NOT NULL DEFAULT '',
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT ''
);
"""


def default_db_path() -> Path:
    """Per-user database location that works on Windows and Linux.

    Windows: %APPDATA%\\ShM-SubWatch\\subwatch.db
    Linux:   $XDG_DATA_HOME/shm-subwatch/subwatch.db or ~/.local/share/...
    Override anywhere with the SUBWATCH_DB environment variable.
    """
    override = os.environ.get("SUBWATCH_DB")
    if override:
        return Path(override).expanduser()
    if sys.platform.startswith("win"):
        base = Path(os.environ.get("APPDATA", Path.home() / "AppData" / "Roaming"))
        return base / "ShM-SubWatch" / "subwatch.db"
    if sys.platform == "darwin":
        return (Path.home() / "Library" / "Application Support"
                / "ShM-SubWatch" / "subwatch.db")
    xdg = os.environ.get("XDG_DATA_HOME")
    base = Path(xdg).expanduser() if xdg else Path.home() / ".local" / "share"
    return base / "shm-subwatch" / "subwatch.db"


class Store:
    def __init__(self, path: Path | str | None = None):
        self.path = Path(path).expanduser() if path else default_db_path()
        if str(self.path) != ":memory:":
            self.path.parent.mkdir(parents=True, exist_ok=True)
        self.conn = sqlite3.connect(str(self.path))
        self.conn.row_factory = sqlite3.Row
        self.conn.executescript(SCHEMA)
        self.conn.commit()

    def close(self) -> None:
        self.conn.close()

    def __enter__(self) -> "Store":
        return self

    def __exit__(self, *exc) -> None:
        self.close()

    @staticmethod
    def _to_sub(row: sqlite3.Row) -> Subscription:
        return Subscription(
            id=row["id"], name=row["name"], amount=row["amount"],
            currency=row["currency"], period=row["period"],
            next_renewal=row["next_renewal"], category=row["category"],
            note=row["note"], active=bool(row["active"]),
            created_at=row["created_at"],
        )

    def add(self, sub: Subscription) -> Subscription:
        sub.validate()
        sub.created_at = datetime.now(timezone.utc).isoformat(timespec="seconds")
        cur = self.conn.execute(
            "INSERT INTO subscriptions (name, amount, currency, period,"
            " next_renewal, category, note, active, created_at)"
            " VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (sub.name.strip(), sub.amount, sub.currency, sub.period,
             sub.next_renewal, sub.category or "other", sub.note,
             int(sub.active), sub.created_at),
        )
        self.conn.commit()
        sub.id = cur.lastrowid
        return sub

    def get(self, sub_id: int) -> Subscription | None:
        row = self.conn.execute(
            "SELECT * FROM subscriptions WHERE id = ?", (sub_id,)
        ).fetchone()
        return self._to_sub(row) if row else None

    def list(self, search: str = "", include_inactive: bool = True) -> list[Subscription]:
        sql = "SELECT * FROM subscriptions"
        clauses, params = [], []
        if search:
            clauses.append("(name LIKE ? OR category LIKE ? OR note LIKE ?)")
            like = f"%{search}%"
            params += [like, like, like]
        if not include_inactive:
            clauses.append("active = 1")
        if clauses:
            sql += " WHERE " + " AND ".join(clauses)
        sql += " ORDER BY active DESC, next_renewal = '', next_renewal, name"
        rows = self.conn.execute(sql, params).fetchall()
        return [self._to_sub(r) for r in rows]

    def update(self, sub: Subscription) -> Subscription:
        if sub.id is None or self.get(sub.id) is None:
            raise ValueError(f"subscription {sub.id} not found")
        sub.validate()
        self.conn.execute(
            "UPDATE subscriptions SET name=?, amount=?, currency=?, period=?,"
            " next_renewal=?, category=?, note=?, active=? WHERE id=?",
            (sub.name.strip(), sub.amount, sub.currency, sub.period,
             sub.next_renewal, sub.category or "other", sub.note,
             int(sub.active), sub.id),
        )
        self.conn.commit()
        return sub

    def delete(self, sub_id: int) -> bool:
        cur = self.conn.execute("DELETE FROM subscriptions WHERE id = ?", (sub_id,))
        self.conn.commit()
        return cur.rowcount > 0

    # --- app settings (e.g. Telegram device token, stored only locally) ---
    def get_setting(self, key: str, default: str = "") -> str:
        row = self.conn.execute(
            "SELECT value FROM settings WHERE key = ?", (key,)).fetchone()
        return row["value"] if row else default

    def set_setting(self, key: str, value: str) -> None:
        self.conn.execute(
            "INSERT INTO settings (key, value) VALUES (?, ?)"
            " ON CONFLICT(key) DO UPDATE SET value = excluded.value",
            (key, value))
        self.conn.commit()

    def delete_setting(self, key: str) -> None:
        self.conn.execute("DELETE FROM settings WHERE key = ?", (key,))
        self.conn.commit()

    def backup(self, dest: Path | str) -> Path:
        """Copy the database file to ``dest`` (a consistent SQLite backup)."""
        dest = Path(dest).expanduser()
        dest.parent.mkdir(parents=True, exist_ok=True)
        if str(self.path) == ":memory:":
            with sqlite3.connect(str(dest)) as target:
                self.conn.backup(target)
        else:
            self.conn.commit()
            shutil.copyfile(self.path, dest)
        return dest
