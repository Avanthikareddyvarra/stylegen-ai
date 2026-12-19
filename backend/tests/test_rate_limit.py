from datetime import datetime, timedelta, timezone

from fastapi.testclient import TestClient

from app.core.rate_limit import AIRequestLimiter
from app.main import app

client = TestClient(app)


def test_ai_limiter_enforces_per_client_window_and_resets_expired_requests():
    limiter = AIRequestLimiter(per_ip_limit=2, daily_limit=10, window_seconds=60)
    utc_now = datetime(2026, 1, 1, tzinfo=timezone.utc)

    assert limiter.check("192.0.2.1", now=0, utc_now=utc_now) == (True, None, None)
    assert limiter.check("192.0.2.1", now=1, utc_now=utc_now) == (True, None, None)

    allowed, reason, retry_after = limiter.check("192.0.2.1", now=2, utc_now=utc_now)
    assert (allowed, reason) == (False, "client")
    assert retry_after == 58
    assert limiter.check("192.0.2.2", now=2, utc_now=utc_now) == (True, None, None)
    assert limiter.check("192.0.2.1", now=60, utc_now=utc_now) == (True, None, None)


def test_ai_limiter_enforces_shared_daily_limit_and_resets_at_utc_midnight():
    limiter = AIRequestLimiter(per_ip_limit=10, daily_limit=2)
    first_day = datetime(2026, 1, 1, 12, tzinfo=timezone.utc)

    assert limiter.check("192.0.2.1", now=0, utc_now=first_day) == (True, None, None)
    assert limiter.check("192.0.2.2", now=1, utc_now=first_day) == (True, None, None)
    allowed, reason, retry_after = limiter.check("192.0.2.3", now=2, utc_now=first_day)
    assert (allowed, reason) == (False, "daily")
    assert retry_after == 12 * 60 * 60

    next_day = first_day + timedelta(days=1)
    assert limiter.check("192.0.2.3", now=3, utc_now=next_day) == (True, None, None)


def test_chat_endpoint_returns_429_after_client_limit(monkeypatch):
    from app import main
    from app.routers import chat

    async def fake_chat(message, history, images):
        return f"{message}: {len(history)} previous messages, {len(images)} images."

    monkeypatch.setattr(main, "ai_request_limiter", AIRequestLimiter(per_ip_limit=2, daily_limit=10))
    monkeypatch.setattr(chat, "chat", fake_chat)
    payload = {"message": "Suggest a colour pairing", "history": [], "images": []}

    assert client.post("/api/chat", json=payload).status_code == 200
    assert client.post("/api/chat", json=payload).status_code == 200
    response = client.post("/api/chat", json=payload)

    assert response.status_code == 429
    assert response.json()["detail"] == "Too many AI requests from this address. Please wait and try again."
    assert int(response.headers["retry-after"]) > 0
