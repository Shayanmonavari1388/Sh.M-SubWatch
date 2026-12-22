"""Cross-platform tests (Windows + Linux): no OS-specific paths or shells."""
import json
import sys
import tempfile
import unittest
from datetime import date
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from subwatch.cli import main
from subwatch.core import (
    Subscription, advance_renewal, totals_by_category,
    totals_by_currency, upcoming_renewals,
)
from subwatch.db import Store, default_db_path


class CoreTests(unittest.TestCase):
    def test_monthly_yearly_conversion(self):
        monthly = Subscription("A", 120, period="monthly")
        yearly = Subscription("B", 1200, period="yearly")
        weekly = Subscription("C", 10, period="weekly")
        self.assertEqual(monthly.monthly_cost, 120)
        self.assertEqual(monthly.yearly_cost, 1440)
        self.assertEqual(yearly.monthly_cost, 100)
        self.assertAlmostEqual(weekly.yearly_cost, 520)
        self.assertAlmostEqual(weekly.monthly_cost, 520 / 12)

    def test_totals_separate_currencies_and_skip_inactive(self):
        subs = [
            Subscription("Netflix", 20, currency="USD"),
            Subscription("Host", 300_000, currency="IRT"),
            Subscription("Old", 999, currency="USD", active=False),
        ]
        totals = totals_by_currency(subs)
        self.assertEqual(totals["USD"]["monthly"], 20)
        self.assertEqual(totals["USD"]["count"], 1)
        self.assertEqual(totals["IRT"]["yearly"], 3_600_000)

    def test_category_report(self):
        subs = [
            Subscription("A", 10, currency="USD", category="streaming"),
            Subscription("B", 30, currency="USD", category="streaming"),
            Subscription("C", 5, currency="USD", category="music"),
        ]
        report = totals_by_category(subs)
        self.assertEqual(report["streaming"]["USD"]["monthly"], 40)
        self.assertEqual(report["music"]["USD"]["count"], 1)

    def test_upcoming_renewals_window_and_overdue(self):
        today = date(2026, 12, 22)
        subs = [
            Subscription("Soon", 1, next_renewal="2026-12-25"),
            Subscription("Later", 1, next_renewal="2027-02-01"),
            Subscription("Overdue", 1, next_renewal="2026-12-20"),
            Subscription("Off", 1, next_renewal="2026-12-23", active=False),
            Subscription("NoDate", 1),
        ]
        due = upcoming_renewals(subs, days=7, today=today)
        self.assertEqual([s.name for s, _ in due], ["Overdue", "Soon"])
        self.assertEqual(due[0][1], -2)

    def test_advance_renewal_month_end_and_year(self):
        self.assertEqual(advance_renewal("2026-01-31", "monthly"), "2026-02-28")
        self.assertEqual(advance_renewal("2026-12-15", "monthly"), "2027-01-15")
        self.assertEqual(advance_renewal("2026-12-22", "weekly"), "2026-12-29")
        self.assertEqual(advance_renewal("2024-02-29", "yearly"), "2025-02-28")

    def test_validation(self):
        with self.assertRaises(ValueError):
            Subscription("", 1).validate()
        with self.assertRaises(ValueError):
            Subscription("A", -1).validate()
        with self.assertRaises(ValueError):
            Subscription("A", 1, currency="EUR").validate()
        with self.assertRaises(ValueError):
            Subscription("A", 1, next_renewal="22-12-2026").validate()


class StoreTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.db = Path(self.tmp.name) / "sub" / "test.db"  # nested: auto-created
        self.store = Store(self.db)

    def tearDown(self):
        self.store.close()
        self.tmp.cleanup()

    def test_crud_and_search(self):
        s = self.store.add(Subscription("Netflix", 20, currency="USD", category="streaming"))
        self.assertIsNotNone(s.id)
        self.store.add(Subscription("Spotify", 10, currency="USD", category="music"))
        self.assertEqual(len(self.store.list(search="net")), 1)
        self.assertEqual(len(self.store.list(search="music")), 1)
        s.amount = 25
        self.store.update(s)
        self.assertEqual(self.store.get(s.id).amount, 25)
        self.assertTrue(self.store.delete(s.id))
        self.assertFalse(self.store.delete(s.id))
        self.assertEqual(len(self.store.list()), 1)

    def test_backup_file(self):
        self.store.add(Subscription("A", 1))
        dest = Path(self.tmp.name) / "backup.db"
        self.store.backup(dest)
        self.assertTrue(dest.exists())
        with Store(dest) as restored:
            self.assertEqual(len(restored.list()), 1)

    def test_default_db_path_is_pathlib(self):
        path = default_db_path()
        self.assertIsInstance(path, Path)
        self.assertEqual(path.name, "subwatch.db")


class CliTests(unittest.TestCase):
    def test_cli_add_summary_alerts_export(self):
        with tempfile.TemporaryDirectory() as tmp:
            db = str(Path(tmp) / "cli.db")
            out = Path(tmp) / "export.json"
            self.assertEqual(main(["--db", db, "--lang", "en", "add", "Netflix", "20",
                                   "--currency", "USD", "--renewal", "2026-12-25",
                                   "--category", "ai"]), 0)
            self.assertEqual(main(["--db", db, "summary"]), 0)
            self.assertEqual(main(["--db", db, "alerts", "--days", "3650"]), 0)
            self.assertEqual(main(["--db", db, "categories"]), 0)
            self.assertEqual(main(["--db", db, "export", "json", "--out", str(out)]), 0)
            data = json.loads(out.read_text(encoding="utf-8"))
            self.assertEqual(data[0]["name"], "Netflix")
            self.assertEqual(main(["--db", db, "renew", "1"]), 0)
            self.assertEqual(main(["--db", db, "edit", "1", "--amount", "25"]), 0)
            self.assertEqual(main(["--db", db, "delete", "1"]), 0)
            self.assertEqual(main(["--db", db, "delete", "1"]), 1)


if __name__ == "__main__":
    unittest.main()
