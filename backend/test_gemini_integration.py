import sys
import asyncio

# Ensure unbuffered output
if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(line_buffering=True)

from httpx import AsyncClient, ASGITransport
from app.main import app

test_cases = [
    {
        "persona": "asthmatic",
        "city": "New Delhi",
        "aqi": 245,
        "category": "Poor",
        "prominent": "PM2.5"
    },
    {
        "persona": "parent",
        "city": "Bengaluru",
        "aqi": 58,
        "category": "Satisfactory",
        "prominent": "PM2.5"
    }
]

async def run_gemini_integration_tests():
    print("=" * 80)
    print("AIRWISE AI - GOOGLE GEMINI RECOMMENDATION TEST SUITE")
    print("=" * 80)

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://testserver") as client:
        for idx, tc in enumerate(test_cases, 1):
            print(f"\n[TEST CASE {idx}/2] Persona: {tc['persona'].title()} in {tc['city']} (AQI {tc['aqi']} {tc['category']})")
            payload = {
                "air_quality": {
                    "city_name": tc["city"],
                    "region": "India",
                    "aqi_standard": "IN",
                    "aqi_value": tc["aqi"],
                    "category": tc["category"],
                    "prominent_pollutant": tc["prominent"],
                    "pollutants": {"pm2_5": 115.0 if tc["aqi"] > 100 else 18.0, "pm10": 190.0 if tc["aqi"] > 100 else 42.0},
                    "observation_time": "2026-11-19T08:00:00Z",
                    "data_source": "Copernicus CAMS"
                },
                "user_profile": {
                    "persona_id": tc["persona"],
                    "health_sensitivities": ["asthma"] if tc["persona"] == "asthmatic" else [],
                    "activity_preferences": ["walking"]
                }
            }

            resp = await client.post("/api/v1/recommendations/generate", json=payload)
            assert resp.status_code == 200, f"Expected 200, got {resp.status_code}: {resp.text}"
            data = resp.json()

            print(f"✅ HTTP 200 OK | Model: {data['model_used']} | AI Generated: {data['is_ai_generated']}")
            recs = data["recommendations"]
            assert "summary" in recs, "Missing summary block"
            assert len(recs["exposure_reduction"]) >= 1, "Missing exposure reduction items"
            assert len(recs["indoor_improvement"]) >= 1, "Missing indoor tips"
            assert "medical_disclaimer" in recs and len(recs["medical_disclaimer"]) > 20, "Missing medical disclaimer"

            print(f" Summary Headline: {recs['summary']['headline']}")
            print(f" Risk Level: {recs['summary']['health_risk_level']}")
            print(f" Exposure Items: {len(recs['exposure_reduction'])} | Indoor Tips: {len(recs['indoor_improvement'])}")
            print(f" Disclaimer Present: {'Notice' in recs['medical_disclaimer'] or 'medical' in recs['medical_disclaimer']}")

    print("\n" + "=" * 80)
    print("🎉 ALL GEMINI RECOMMENDATION INTEGRATION TESTS PASSED!")
    print("=" * 80)

if __name__ == "__main__":
    asyncio.run(run_gemini_integration_tests())
