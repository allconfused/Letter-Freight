import unittest
from reconcile import reconcile


class ClockTests(unittest.TestCase):
    zone = "America/Edmonton"
    fold = "2025-11-02T01:30:00"

    def test_two_occurrences(self):
        for offset, hour in [("-06:00", "07"), ("-07:00", "08")]:
            self.assertEqual(reconcile(self.fold, self.zone, offset),
                             ("resolved", f"2025-11-02T{hour}:30:00Z", "foldcheck"))

    def test_missing_offset(self):
        self.assertEqual(reconcile(self.fold, self.zone), ("ambiguous", None, "foldcheck"))

    def test_gap_with_offset(self):
        self.assertEqual(reconcile("2025-03-09T02:30", self.zone, "-07:00"), ("gap", None, "gapcheck"))

    def test_conflict(self):
        self.assertEqual(reconcile(self.fold, self.zone, "-08:00"), ("conflict", None, "offsetcheck"))

    def test_unique(self):
        self.assertEqual(reconcile("2025-03-09T03:00", self.zone)[1], "2025-03-09T09:00:00Z")

    def test_unknown(self):
        self.assertEqual(reconcile(self.fold, "Unknown/Local")[0], "unknown-zone")

    def test_non_hour_transition(self):
        self.assertEqual(reconcile("2025-04-06T01:45", "Australia/Lord_Howe")[0], "ambiguous")

    def test_reject_malformed(self):
        for stamp, offset in [(self.fold+"Z", None), (self.fold, "+24:00")]:
            with self.assertRaises(ValueError):
                reconcile(stamp, self.zone, offset)
