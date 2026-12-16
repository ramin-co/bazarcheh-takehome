"""Business-hours arithmetic for the Tehran support SLA."""
from __future__ import annotations

from datetime import date, datetime, time, timedelta
from zoneinfo import ZoneInfo

from .localization import jalali_to_gregorian

TEHRAN = ZoneInfo("Asia/Tehran")
BUSINESS_START = time(9, 0)
BUSINESS_END = time(17, 0)
BUSINESS_WEEKDAYS = frozenset({0, 1, 2, 5, 6})  # Monday-Wednesday, Saturday-Sunday

_JALALI_HOLIDAYS_1405 = (
    (1, 1), (1, 2), (1, 3), (1, 4), (1, 12), (1, 13), (1, 25),
    (3, 7), (3, 14), (3, 15), (4, 5), (4, 6), (5, 15), (5, 23),
    (5, 25), (6, 1), (6, 10), (8, 24), (10, 3), (10, 17), (11, 5),
    (11, 22), (12, 10), (12, 20), (12, 21), (12, 29),
)
HOLIDAYS = frozenset(
    jalali_to_gregorian(1405, month, day)
    for month, day in _JALALI_HOLIDAYS_1405
)


def _local_date(value: date | datetime) -> date:
    if isinstance(value, datetime):
        if value.tzinfo is None or value.utcoffset() is None:
            raise ValueError("business-time datetimes must be timezone-aware")
        return value.astimezone(TEHRAN).date()
    return value


def is_business_day(value: date | datetime) -> bool:
    """Return whether the value is an open support day in Tehran."""
    local_day = _local_date(value)
    return local_day.weekday() in BUSINESS_WEEKDAYS and local_day not in HOLIDAYS


def business_hours_between(start: datetime, end: datetime) -> float:
    """Return business hours in the half-open interval using the Tehran calendar."""
    if start.tzinfo is None or start.utcoffset() is None:
        raise ValueError("start must be timezone-aware")
    if end.tzinfo is None or end.utcoffset() is None:
        raise ValueError("end must be timezone-aware")
    if end <= start:
        return 0.0

    local_start = start.astimezone(TEHRAN)
    local_end = end.astimezone(TEHRAN)
    total = timedelta(0)
    current_day = local_start.date()

    while current_day <= local_end.date():
        if is_business_day(current_day):
            opens = datetime.combine(current_day, BUSINESS_START, tzinfo=TEHRAN)
            closes = datetime.combine(current_day, BUSINESS_END, tzinfo=TEHRAN)
            interval_start = max(opens, local_start)
            interval_end = min(closes, local_end)
            if interval_end > interval_start:
                total += interval_end - interval_start
        current_day += timedelta(days=1)

    return total.total_seconds() / 3600.0
