from __future__ import annotations

import pandas as pd
import pytest

from app.classify import classify_keywords, classify_messages
from app.config import Settings
from app.llm import Classification, parse_classification, parse_classification_batch


@pytest.mark.parametrize(
    ("subject", "body", "expected_category"),
    [
        ("Charged twice", "My card was charged twice.", "payment"),
        ("ورود ناشناس", "حساب من هک شده و ورود ناشناس می‌بینم", "account"),
        ("Delivery", "It says delivered but I never received the parcel", "delivery"),
        ("کالای خطرناک", "دستگاه آتش گرفت و دود کرد", "product_quality"),
        ("pul do bar kam shod", "pool do bar az hesabam kam shode", "payment"),
    ],
)
def test_critical_content_is_high_even_with_low_hint(
    subject: str, body: str, expected_category: str
) -> None:
    result = classify_keywords(subject, body, "low")
    assert result.category == expected_category
    assert result.severity == "high"


def test_routine_refund_keeps_non_high_hint() -> None:
    result = classify_keywords("Refund", "Please return my money", "medium")
    assert result == Classification(category="refund", severity="medium")


def test_noncritical_high_hint_is_not_enough_for_urgency() -> None:
    result = classify_keywords(
        "Support hours", "When is phone support available?", "high"
    )
    assert result == Classification(category="other", severity="medium")


@pytest.mark.parametrize(
    "text",
    [
        "not json",
        '{"category": "made_up", "severity": "high"}',
        '{"category": "delivery", "severity": "critical"}',
        '[{"category": "delivery", "severity": "high"}]',
    ],
)
def test_invalid_llm_classification_is_rejected(text: str) -> None:
    assert parse_classification(text) is None


def test_batch_parser_keeps_only_valid_expected_messages() -> None:
    text = """[
      {"message_id":"M1","category":"delivery","severity":"medium"},
      {"message_id":"M2","category":"invented","severity":"high"},
      {"message_id":"UNKNOWN","category":"account","severity":"high"}
    ]"""

    assert parse_classification_batch(text, {"M1", "M2"}) == {
        "M1": Classification(category="delivery", severity="medium")
    }


def test_batch_parser_accepts_json_code_fence() -> None:
    text = """```json
    [{"message_id":"M1","category":"account","severity":"low"}]
    ```"""

    assert parse_classification_batch(text, {"M1"}) == {
        "M1": Classification(category="account", severity="low")
    }


def test_missing_llm_result_uses_rules(monkeypatch: pytest.MonkeyPatch) -> None:
    settings = Settings(2, "https://llm.example/v1", None, "model", 1)
    frame = pd.DataFrame(
        [
            {
                "message_id": "M1",
                "subject": "Charged twice",
                "body": "My card was charged twice",
                "severity_hint": "low",
            }
        ]
    )
    monkeypatch.setattr("app.classify.LLMClient.classify", lambda self, messages: {})

    result = classify_messages(frame, settings).iloc[0]

    assert result == Classification(category="payment", severity="high")


def test_model_cannot_downgrade_critical_content(monkeypatch: pytest.MonkeyPatch) -> None:
    settings = Settings(2, "https://llm.example/v1", None, "model", 1)
    frame = pd.DataFrame(
        [
            {
                "message_id": "M1",
                "subject": "Unknown login",
                "body": "My account was taken over",
                "severity_hint": "low",
            }
        ]
    )
    monkeypatch.setattr(
        "app.classify.LLMClient.classify",
        lambda self, messages: {
            "M1": Classification(category="account", severity="low")
        },
    )

    assert classify_messages(frame, settings).iloc[0].severity == "high"


def test_model_can_correct_a_noncritical_high_hint(monkeypatch: pytest.MonkeyPatch) -> None:
    settings = Settings(2, "https://llm.example/v1", None, "model", 1)
    frame = pd.DataFrame(
        [
            {
                "message_id": "M1",
                "subject": "Support hours",
                "body": "When is phone support available?",
                "severity_hint": "high",
            }
        ]
    )
    monkeypatch.setattr(
        "app.classify.LLMClient.classify",
        lambda self, messages: {
            "M1": Classification(category="other", severity="low")
        },
    )

    assert classify_messages(frame, settings).iloc[0] == Classification(
        category="other", severity="low"
    )


def test_model_cannot_move_critical_content_to_wrong_category(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    settings = Settings(2, "https://llm.example/v1", None, "model", 1)
    frame = pd.DataFrame(
        [
            {
                "message_id": "M1",
                "subject": "Charged twice",
                "body": "My card was charged twice",
                "severity_hint": "medium",
            }
        ]
    )
    monkeypatch.setattr(
        "app.classify.LLMClient.classify",
        lambda self, messages: {
            "M1": Classification(category="account", severity="low")
        },
    )

    assert classify_messages(frame, settings).iloc[0] == Classification(
        category="payment", severity="high"
    )
