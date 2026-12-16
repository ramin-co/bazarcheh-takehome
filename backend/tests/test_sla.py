from __future__ import annotations

from datetime import datetime, timezone
from zoneinfo import ZoneInfo

import pytest

from app.sla import business_hours_between

TEHRAN = ZoneInfo("Asia/Tehran")


def _tehran(*args: int) -> datetime:
    return datetime(*args, tzinfo=TEHRAN)


def test_business_hours_within_one_day_use_tehran_time() -> None:
    start = _tehran(2026, 10, 26, 10, 0).astimezone(timezone.utc)
    end = _tehran(2026, 10, 26, 13, 30).astimezone(timezone.utc)
    assert business_hours_between(start, end) == 3.5


def test_business_hours_skip_thursday_and_friday() -> None:
    start = _tehran(2026, 10, 21, 16, 0)  # Wednesday
    end = _tehran(2026, 10, 24, 10, 0)  # Saturday
    assert business_hours_between(start, end) == 2.0


def test_business_hours_skip_official_holiday() -> None:
    start = _tehran(2026, 11, 14, 16, 0)  # Saturday
    end = _tehran(2026, 11, 16, 10, 0)  # Monday; Sunday is 1405/08/24
    assert business_hours_between(start, end) == 2.0


def test_business_hours_ignore_time_outside_shift() -> None:
    start = _tehran(2026, 10, 26, 7, 0)
    end = _tehran(2026, 10, 26, 18, 30)
    assert business_hours_between(start, end) == 8.0


def test_business_hours_empty_interval() -> None:
    moment = _tehran(2026, 10, 26, 10, 0)
    assert business_hours_between(moment, moment) == 0.0


def test_business_hours_reject_naive_datetimes() -> None:
    with pytest.raises(ValueError, match="timezone-aware"):
        business_hours_between(datetime(2026, 10, 26, 10, 0), _tehran(2026, 10, 26, 11, 0))
