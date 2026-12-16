from __future__ import annotations

import json
from pathlib import Path

from app.analysis import analyze, parse_now
from app.cli import main


def test_category_counts_use_unique_messages(sample_csv: Path) -> None:
    report = analyze(sample_csv, now=parse_now("2026-10-26T10:00:00Z"))
    assert report["total_unique_messages"] == 3
    assert sum(report["category_counts"].values()) == 3
    assert report["category_counts"]["delivery"] == 1
    assert report["category_counts"]["account"] == 1
    assert set(report["category_counts"]) == {
        "delivery", "payment", "refund", "product_quality", "account", "other"
    }
    assert report["category_counts"]["refund"] == 0


def test_attention_is_separate_from_sla_and_excludes_duplicates(sample_csv: Path) -> None:
    report = analyze(
        sample_csv,
        now=parse_now("2026-10-26T08:30:00Z"),
        include_details=True,
    )
    by_id = {message["message_id"]: message for message in report["messages"]}

    assert by_id["M002"]["severity"] == "high"
    assert by_id["M002"]["needs_attention"] is True
    assert by_id["M002"]["is_urgent"] is False
    assert by_id["M001"]["needs_attention"] is False
    assert by_id["M003"]["needs_attention"] is False


def test_cli_writes_output_schema(sample_csv: Path, tmp_path: Path) -> None:
    out = tmp_path / "out.json"
    assert main(["analyze", "--input", str(sample_csv), "--output", str(out),
                 "--now", "2026-10-26T12:00:00Z"]) == 0

    report = json.loads(out.read_text(encoding="utf-8"))
    assert set(report) == {"total_unique_messages", "category_counts",
                           "urgent_message_ids", "messages"}
    assert len(report["messages"]) == 4
    first = report["messages"][0]
    assert set(first) == {"message_id", "category", "is_urgent", "order_ref", "duplicate_of"}
    assert first["order_ref"] == "BZ-10234"
    assert report["messages"][2]["duplicate_of"] == "M001"
    assert report["urgent_message_ids"] == ["M002"]
