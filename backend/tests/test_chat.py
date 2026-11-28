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
