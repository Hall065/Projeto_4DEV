import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from guardrails import RequestRejected, UserRequestGuard


class GuardrailTests(unittest.TestCase):
    def test_rate_limit_exposes_retry_without_leaking_state(self):
        now = [100.0]
        guard = UserRequestGuard(limit=2, window_seconds=10, clock=lambda: now[0])
        for _ in range(2):
            with guard.slot("opaque-user"):
                pass
        with self.assertRaises(RequestRejected) as raised:
            guard.enter("opaque-user")
        self.assertEqual(raised.exception.reason, "rate_limit")
        self.assertEqual(raised.exception.retry_after, 10)
        now[0] = 111.0
        with guard.slot("opaque-user"):
            pass

    def test_concurrent_request_is_rejected_and_slot_is_released(self):
        guard = UserRequestGuard(limit=10, max_concurrent=1)
        guard.enter("opaque-user")
        with self.assertRaises(RequestRejected) as raised:
            guard.enter("opaque-user")
        self.assertEqual(raised.exception.reason, "concurrent_limit")
        guard.exit("opaque-user")
        with guard.slot("opaque-user"):
            pass


if __name__ == "__main__":
    unittest.main()

