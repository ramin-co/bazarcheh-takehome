from __future__ import annotations

import json

import httpx
import pytest

from app.config import Settings
from app.llm import LLMClient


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
