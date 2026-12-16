"""Urgency rule for the support dashboard."""
from __future__ import annotations

from datetime import datetime

import pandas as pd

from .sla import business_hours_between


def is_unanswered(answered_at: datetime | None, now: datetime) -> bool:
    """Whether the message had no answer at the report reference time."""
    return answered_at is None or pd.isna(answered_at) or answered_at > now


def is_urgent(
    severity: str,
    received_at: datetime,
    answered_at: datetime | None,
    now: datetime,
    sla_hours: float,
) -> bool:
    """A message is urgent when it is high severity, still unanswered at
    ``now``, and has waited at least ``sla_hours`` business hours.

    Severity is the validated result of the classification stage.
    """
    if severity != "high":
        return False
    if not is_unanswered(answered_at, now):
        return False
    return business_hours_between(received_at, now) >= sla_hours
