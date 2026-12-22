"""Core domain logic for Sh.M SubWatch (no external dependencies)."""
from __future__ import annotations

import calendar
from dataclasses import dataclass, field
from datetime import date, timedelta

CURRENCIES = ("IRR", "IRT", "USD")  # Rial, Toman, US Dollar
PERIODS = ("weekly", "monthly", "yearly")

# How many times a period repeats in a year / month.
_PER_YEAR = {"weekly": 52.0, "monthly": 12.0, "yearly": 1.0}


@dataclass
class Subscription:
    name: str
    amount: float
    currency: str = "IRT"
    period: str = "monthly"
    next_renewal: str = ""  # ISO date YYYY-MM-DD
    category: str = "other"
    note: str = ""
    active: bool = True
    id: int | None = None
    created_at: str = field(default="")

    def validate(self) -> None:
        if not self.name.strip():
            raise ValueError("name is required")
        if self.amount < 0:
            raise ValueError("amount must not be negative")
        if self.currency not in CURRENCIES:
            raise ValueError(f"currency must be one of {CURRENCIES}")
        if self.period not in PERIODS:
            raise ValueError(f"period must be one of {PERIODS}")
        if self.next_renewal:
            date.fromisoformat(self.next_renewal)  # raises on bad format

    @property
    def monthly_cost(self) -> float:
        return self.amount * _PER_YEAR[self.period] / 12.0

    @property
    def yearly_cost(self) -> float:
        return self.amount * _PER_YEAR[self.period]

    def days_until_renewal(self, today: date | None = None) -> int | None:
        if not self.next_renewal:
            return None
        today = today or date.today()
        return (date.fromisoformat(self.next_renewal) - today).days


def advance_renewal(iso_date: str, period: str) -> str:
    """Return the next renewal date one period after ``iso_date``."""
    d = date.fromisoformat(iso_date)
    if period == "weekly":
        return (d + timedelta(days=7)).isoformat()
    months = 1 if period == "monthly" else 12
    month = d.month - 1 + months
    year = d.year + month // 12
    month = month % 12 + 1
    day = min(d.day, calendar.monthrange(year, month)[1])
    return date(year, month, day).isoformat()


def totals_by_currency(subs: list[Subscription]) -> dict[str, dict[str, float]]:
    """Monthly/yearly totals per currency for active subscriptions.

    Currencies are never mixed: there is no reliable offline exchange rate,
    so Rial, Toman and Dollar totals are reported side by side.
    """
    out: dict[str, dict[str, float]] = {}
    for s in subs:
        if not s.active:
            continue
        bucket = out.setdefault(s.currency, {"monthly": 0.0, "yearly": 0.0, "count": 0})
        bucket["monthly"] += s.monthly_cost
        bucket["yearly"] += s.yearly_cost
        bucket["count"] += 1
    return out


def totals_by_category(subs: list[Subscription]) -> dict[str, dict[str, dict[str, float]]]:
    """category -> currency -> {monthly, yearly, count} for active subs."""
    out: dict[str, dict[str, dict[str, float]]] = {}
    for s in subs:
        if not s.active:
            continue
        cat = out.setdefault(s.category or "other", {})
        bucket = cat.setdefault(s.currency, {"monthly": 0.0, "yearly": 0.0, "count": 0})
        bucket["monthly"] += s.monthly_cost
        bucket["yearly"] += s.yearly_cost
        bucket["count"] += 1
    return out


def upcoming_renewals(
    subs: list[Subscription], days: int = 7, today: date | None = None
) -> list[tuple[Subscription, int]]:
    """Active subscriptions renewing within ``days`` days (overdue included).

    Returns (subscription, days_left) sorted by days_left; negative means
    the renewal date has already passed.
    """
    today = today or date.today()
    result = []
    for s in subs:
        if not s.active:
            continue
        left = s.days_until_renewal(today)
        if left is not None and left <= days:
            result.append((s, left))
    return sorted(result, key=lambda pair: pair[1])
