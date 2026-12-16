"""Loading the support-system CSV export into a DataFrame."""
from __future__ import annotations

from pathlib import Path
from typing import IO

import pandas as pd

from .localization import parse_export_timestamp

COLUMNS: list[str] = [
    "message_id",
    "customer_id",
    "channel",
    "received_at",
    "answered_at",
    "subject",
    "body",
    "order_ref",
    "severity_hint",
]


def parse_timestamps(values: pd.Series) -> pd.Series:
    """Parse ISO UTC and Jalali Tehran timestamps into tz-aware UTC values."""
    parsed = [parse_export_timestamp(value) for value in values]
    return pd.Series(pd.to_datetime(parsed, errors="coerce", utc=True), index=values.index)


def load_messages(source: str | Path | IO[bytes] | IO[str]) -> pd.DataFrame:
    """Read a support export and return one row per message, in file order."""
    df = pd.read_csv(source, dtype=str, keep_default_na=False)

    missing = [c for c in COLUMNS if c not in df.columns]
    if missing:
        raise ValueError(f"export is missing columns: {', '.join(missing)}")

    df = df[COLUMNS].fillna("")
    for col in ("message_id", "customer_id", "channel", "order_ref", "severity_hint"):
        df[col] = df[col].str.strip()
    df["severity_hint"] = df["severity_hint"].str.lower()

    df = df[df["message_id"] != ""].copy().reset_index(drop=True)

    raw_received = df["received_at"].copy()
    raw_answered = df["answered_at"].copy()
    df["received_at"] = parse_timestamps(raw_received)
    df["answered_at"] = parse_timestamps(raw_answered)

    invalid_received = df.loc[df["received_at"].isna(), "message_id"].tolist()
    invalid_answered = df.loc[
        raw_answered.str.strip().ne("") & df["answered_at"].isna(), "message_id"
    ].tolist()
    errors: list[str] = []
    if invalid_received:
        errors.append(f"invalid received_at for message IDs: {', '.join(invalid_received)}")
    if invalid_answered:
        errors.append(f"invalid answered_at for message IDs: {', '.join(invalid_answered)}")
    if errors:
        raise ValueError("; ".join(errors))

    return df.reset_index(drop=True)
