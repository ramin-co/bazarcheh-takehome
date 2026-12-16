"""Normalization helpers for Persian/Arabic digits and export timestamps."""
from __future__ import annotations

import re
from datetime import date, datetime, timezone
from typing import Any
from zoneinfo import ZoneInfo

import pandas as pd
from persiantools import digits
from persiantools.jdatetime import JalaliDate

TEHRAN = ZoneInfo("Asia/Tehran")

_JALALI_TIMESTAMP = re.compile(
    r"^(?P<year>\d{4})/(?P<month>\d{1,2})/(?P<day>\d{1,2})"
    r"(?:\s+(?P<hour>\d{1,2}):(?P<minute>\d{2})(?::(?P<second>\d{2}))?)?$"
)


def normalize_digits(value: str) -> str:
    """Convert Persian and Arabic-Indic digits to ASCII digits."""
    return digits.fa_to_en(digits.ar_to_fa(value))


def jalali_to_gregorian(year: int, month: int, day: int) -> date:
    """Convert a validated Jalali date to Gregorian."""
    return JalaliDate(year, month, day).to_gregorian()


def parse_export_timestamp(value: Any) -> datetime | pd.NaT:
    """Parse an ISO UTC or Jalali Tehran timestamp and return UTC."""
    if value is None or pd.isna(value):
        return pd.NaT
    text = normalize_digits(str(value).strip())
    if not text:
        return pd.NaT

    match = _JALALI_TIMESTAMP.fullmatch(text)
    if match:
        parts = {key: int(raw or 0) for key, raw in match.groupdict().items()}
        try:
            gregorian = jalali_to_gregorian(parts["year"], parts["month"], parts["day"])
            local = datetime(
                gregorian.year,
                gregorian.month,
                gregorian.day,
                parts["hour"],
                parts["minute"],
                parts["second"],
                tzinfo=TEHRAN,
            )
        except ValueError:
            return pd.NaT
        return local.astimezone(timezone.utc)

    parsed = pd.to_datetime(text, errors="coerce", utc=True)
    if pd.isna(parsed):
        return pd.NaT
    return parsed.to_pydatetime()
