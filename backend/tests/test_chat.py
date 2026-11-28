import pytest
from fastapi.testclient import TestClient

SAMPLE_AQ_CONTEXT = {
    "city_name": "New Delhi",
    "region": "Delhi, India",
    "aqi_standard": "IN",
    "aqi_value": 280,
    "category": "Poor",
    "prominent_pollutant": "PM2.5",
    "pollutants": {
        "pm2_5": 115.0,
        "pm10": 210.0
    }
}

def test_chat_exercise_query(client: TestClient):
    payload = {
        "message": "Is it safe to run or exercise outdoors right now?",
        "air_quality": SAMPLE_AQ_CONTEXT
    }
    response = client.post("/api/v1/recommendations/chat", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert "reply" in data
    assert "disclaimer" in data
    # Verify natural, non-robotic language without "Exercise Verdict:"
    assert "exercise verdict" not in data["reply"].lower()
    assert "new delhi" in data["reply"].lower()


def test_chat_purifier_query(client: TestClient):
    payload = {
        "message": "What air purifier CADR is needed for my bedroom?",
        "air_quality": SAMPLE_AQ_CONTEXT
    }
    response = client.post("/api/v1/recommendations/chat", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert "cadr" in data["reply"].lower()
    assert "hepa" in data["reply"].lower()


def test_chat_metro_commute_query(client: TestClient):
    payload = {
        "message": "How much cleaner is taking the metro vs driving a car?",
        "air_quality": SAMPLE_AQ_CONTEXT
    }
    response = client.post("/api/v1/recommendations/chat", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert "metro" in data["reply"].lower()


def test_chat_multiturn_city_continuity(client: TestClient):
    """
    Verify ChatGPT-style conversational continuity:
    When a user asks about Vellore, and follows up with 'can i go out for a walk/',
    the assistant should answer for Vellore, not default back to New Delhi.
    """
    # Turn 1: Ask about Vellore
    turn1_payload = {
        "message": "how is the air in vellore",
        "air_quality": SAMPLE_AQ_CONTEXT,
        "conversation_history": []
    }
    r1 = client.post("/api/v1/recommendations/chat", json=turn1_payload)
    assert r1.status_code == 200
    r1_data = r1.json()
    assert "vellore" in r1_data["reply"].lower()

    # Turn 2: Follow-up question with history
    turn2_payload = {
        "message": "can i go out for a walk/",
        "air_quality": SAMPLE_AQ_CONTEXT,
        "conversation_history": [
            {"sender": "user", "text": "how is the air in vellore"},
            {"sender": "assistant", "text": r1_data["reply"]}
        ]
    }
    r2 = client.post("/api/v1/recommendations/chat", json=turn2_payload)
    assert r2.status_code == 200
    r2_data = r2.json()
    # It must maintain continuity for Vellore and NOT say New Delhi
    assert "vellore" in r2_data["reply"].lower()
    assert "new delhi" not in r2_data["reply"].lower()
    assert "safe" in r2_data["reply"].lower() or "walk" in r2_data["reply"].lower()
