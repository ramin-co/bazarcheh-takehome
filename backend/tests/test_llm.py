from __future__ import annotations

import json

import httpx
import pytest

from app.config import Settings
from app.llm import LLMClient, MessageToClassify


def test_openai_compatible_chat_completions_contract(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    captured: dict[str, object] = {}

    def handler(request: httpx.Request) -> httpx.Response:
        captured["url"] = str(request.url)
        captured["authorization"] = request.headers.get("authorization")
        captured["payload"] = json.loads(request.content)
        return httpx.Response(
            200,
            json={"choices": [{"message": {"content": "Safe reply"}}]},
        )

    real_client = httpx.Client
    transport = httpx.MockTransport(handler)
    monkeypatch.setattr(
        "app.llm.httpx.Client",
        lambda **kwargs: real_client(transport=transport, **kwargs),
    )
    settings = Settings(
        2, "https://api.groq.com/openai/v1", "groq-test-key", "test-model", 3
    )

    result = LLMClient(settings).complete_text("Customer message", "Safety rules")

    assert result == "Safe reply"
    assert captured["url"] == "https://api.groq.com/openai/v1/chat/completions"
    assert captured["authorization"] == "Bearer groq-test-key"
    assert captured["payload"] == {
        "model": "test-model",
        "temperature": 0.3,
        "messages": [
            {"role": "system", "content": "Safety rules"},
            {"role": "user", "content": "Customer message"},
        ],
    }


def test_classification_is_chunked_into_bounded_requests(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    request_batches: list[list[dict[str, str]]] = []

    def handler(request: httpx.Request) -> httpx.Response:
        payload = json.loads(request.content)
        batch = json.loads(payload["messages"][1]["content"])
        request_batches.append(batch)
        result = [
            {
                "message_id": item["message_id"],
                "category": "other",
                "severity": "low",
            }
            for item in batch
        ]
        return httpx.Response(
            200,
            json={"choices": [{"message": {"content": json.dumps(result)}}]},
        )

    real_client = httpx.Client
    monkeypatch.setattr(
        "app.llm.httpx.Client",
        lambda **kwargs: real_client(transport=httpx.MockTransport(handler), **kwargs),
    )
    settings = Settings(2, "https://llm.example/v1", None, "model", 3, 2)
    messages = [
        MessageToClassify(f"M{index}", f"Subject {index}", f"Body {index}")
        for index in range(5)
    ]

    result = LLMClient(settings).classify(messages)

    assert [len(batch) for batch in request_batches] == [2, 2, 1]
    assert set(result) == {"M0", "M1", "M2", "M3", "M4"}
