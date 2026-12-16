from __future__ import annotations

from io import StringIO
from pathlib import Path

import pandas as pd
import pytest

from app.ingest import load_messages


def test_loads_all_clean_rows(sample_csv: Path) -> None:
    df = load_messages(sample_csv)
    assert list(df["message_id"]) == ["M001", "M002", "M003", "M004"]
    assert "does not work" in df.loc[3, "body"]


def test_iso_timestamps_are_utc(sample_csv: Path) -> None:
    df = load_messages(sample_csv)
    assert df.loc[0, "received_at"] == pd.Timestamp("2026-10-26T08:00:00Z")
    assert str(df["received_at"].dt.tz) == "UTC"
    assert pd.isna(df.loc[1, "answered_at"])


def test_jalali_answered_timestamp_is_interpreted_in_tehran() -> None:
    source = StringIO(
        "message_id,customer_id,channel,received_at,answered_at,subject,body,order_ref,severity_hint\n"
        "M1,C1,email,2026-08-14T05:36:00Z,۱۴۰۵/۰۵/۲۳ ۱۱:۵۲,s,b,,low\n"
    )
    df = load_messages(source)
    assert df.loc[0, "answered_at"] == pd.Timestamp("2026-08-14T08:22:00Z")


def test_invalid_nonempty_timestamp_rejects_export() -> None:
    source = StringIO(
        "message_id,customer_id,channel,received_at,answered_at,subject,body,order_ref,severity_hint\n"
        "M1,C1,email,not-a-date,,s,b,,low\n"
    )
    with pytest.raises(ValueError, match="invalid received_at.*M1"):
        load_messages(source)


def test_invalid_non_leap_esfand_date_rejects_export() -> None:
    source = StringIO(
        "message_id,customer_id,channel,received_at,answered_at,subject,body,order_ref,severity_hint\n"
        "M1,C1,email,۱۴۰۵/۱۲/۳۰ ۱۰:۰۰,,s,b,,low\n"
    )
    with pytest.raises(ValueError, match="invalid received_at.*M1"):
        load_messages(source)


def test_ignoring_blank_message_id_does_not_shift_timestamps() -> None:
    source = StringIO(
        "message_id,customer_id,channel,received_at,answered_at,subject,body,order_ref,severity_hint\n"
        ",C0,email,2026-01-01T00:00:00Z,,ignored,ignored,,low\n"
        "M1,C1,email,2026-08-14T05:36:00Z,,s,b,,low\n"
    )
    df = load_messages(source)
    assert df.loc[0, "message_id"] == "M1"
    assert df.loc[0, "received_at"] == pd.Timestamp("2026-08-14T05:36:00Z")
