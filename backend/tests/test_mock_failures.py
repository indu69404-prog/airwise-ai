import pytest
from unittest.mock import patch
import httpx
from fastapi.testclient import TestClient
from app.services import air_quality_service
from app.services import gemini_service
from app.models.schemas import MeasuredAirQualityContext, AIRecommendationRequest, AIChatRequest

SAMPLE_AQ_CONTEXT = {
    "city_name": "New Delhi",
    "region": "Delhi, India",
    "aqi_standard": "IN",
    "aqi_value": 299,
    "category": "Poor",
    "prominent_pollutant": "PM2.5",
    "pollutants": {"pm2_5": 120.0, "pm10": 230.0}
}

def test_open_meteo_timeout_handled(client: TestClient):
    """Verify Open-Meteo timeout raises clean 504 without leaking internal traceback."""
    with patch("httpx.AsyncClient.get", side_effect=httpx.TimeoutException("Mocked timeout")):
        # Clear cache for this coordinate to ensure service call happens
        air_quality_service._CACHE.clear()
        response = client.get("/api/v1/air-quality/current?lat=28.6139&lon=77.2090")
        assert response.status_code == 504
        data = response.json()
        assert "detail" in data
        assert "traceback" not in data["detail"].lower()


def test_open_meteo_502_error_handled(client: TestClient):
    """Verify Open-Meteo connection failure raises clean 502 Bad Gateway."""
    with patch("httpx.AsyncClient.get", side_effect=httpx.RequestError("Connection failed")):
        air_quality_service._CACHE.clear()
        response = client.get("/api/v1/air-quality/current?lat=28.6139&lon=77.2090")
        assert response.status_code == 502
        data = response.json()
        assert "temporarily unreachable" in data["detail"].lower()


@pytest.mark.asyncio
async def test_gemini_api_failure_falls_back_gracefully():
    """Verify Gemini API failure does not crash, but falls back cleanly to rule engine."""
    with patch("google.genai.models.AsyncModels.generate_content", side_effect=Exception("Simulated 503 Quota Exceeded")):
        req = AIRecommendationRequest(
            air_quality=MeasuredAirQualityContext(**SAMPLE_AQ_CONTEXT)
        )
        envelope = await gemini_service.generate_ai_recommendations(req)
        assert envelope is not None
        assert envelope.is_ai_generated is False
        assert "Fallback" in envelope.model_used or "Calibrated" in envelope.model_used
        assert envelope.recommendations.summary.headline is not None


@pytest.mark.asyncio
async def test_gemini_chat_failure_falls_back_gracefully():
    """Verify Gemini chat network drop returns clean calibrated fallback answer."""
    with patch("google.genai.models.AsyncModels.generate_content", side_effect=Exception("Simulated API Drop")):
        req = AIChatRequest(
            message="Is it safe to run outside?",
            air_quality=MeasuredAirQualityContext(**SAMPLE_AQ_CONTEXT)
        )
        chat_resp = await gemini_service.chat_with_gemini(req)
        assert chat_resp is not None
        assert chat_resp.is_ai_generated is False
        assert "Calibrated" in chat_resp.model_used or "Fallback" in chat_resp.model_used
        assert len(chat_resp.reply) > 20
