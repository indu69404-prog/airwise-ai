import pytest
from fastapi.testclient import TestClient

SAMPLE_AQ_CONTEXT = {
    "city_name": "Bengaluru",
    "region": "Karnataka, India",
    "aqi_standard": "IN",
    "aqi_value": 75,
    "category": "Satisfactory",
    "prominent_pollutant": "PM2.5",
    "pollutants": {
        "pm2_5": 28.0,
        "pm10": 55.0
    }
}

def test_planner_generation_success(client: TestClient):
    payload = {
        "city": "Bengaluru",
        "air_quality": SAMPLE_AQ_CONTEXT,
        "preferences": {
            "preferred_activities": ["Running", "Window Airing", "Commute"],
            "exercise_intensity": "Moderate",
            "preferred_exercise_time": "Early Morning",
            "work_mode": "In-Office"
        }
    }
    response = client.post("/api/v1/planner/generate", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert "routine_slots" in data
    assert len(data["routine_slots"]) > 0
    assert "outdoor_recommendation" in data
    assert "medical_disclaimer" in data
