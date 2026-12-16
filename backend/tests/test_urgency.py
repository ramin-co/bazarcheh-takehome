from __future__ import annotations

from datetime import datetime
from zoneinfo import ZoneInfo

import pandas as pd

from app.urgency import is_unanswered, is_urgent

TEHRAN = ZoneInfo("Asia/Tehran")


def _tehran(*args: int) -> datetime:
    return datetime(*args, tzinfo=TEHRAN)


def test_exactly_two_business_hours_is_urgent() -> None:
    received = _tehran(2026, 10, 26, 10, 0)
    assert not is_urgent("high", received, None, _tehran(2026, 10, 26, 11, 59), 2)
    assert is_urgent("high", received, None, _tehran(2026, 10, 26, 12, 0), 2)


def test_answered_high_severity_message_is_not_urgent() -> None:
    received = _tehran(2026, 10, 26, 10, 0)
    answered = _tehran(2026, 10, 26, 12, 30)
    now = _tehran(2026, 10, 26, 13, 0)
    assert not is_urgent("high", received, answered, now, 2)


def test_missing_answer_timestamp_remains_unanswered() -> None:
    received = _tehran(2026, 10, 26, 10, 0)
    assert is_urgent("high", received, pd.NaT, _tehran(2026, 10, 26, 12, 0), 2)


def test_answer_after_reference_time_is_still_unanswered_at_that_time() -> None:
    now = _tehran(2026, 10, 26, 11, 0)
    assert is_unanswered(_tehran(2026, 10, 26, 12, 0), now)
