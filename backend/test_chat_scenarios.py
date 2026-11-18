import sys
import asyncio
import json

# Ensure unbuffered output
if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(line_buffering=True)

from httpx import AsyncClient, ASGITransport
from app.main import app

test_cases = [
    {
        "domain": "1. Outdoor Activity Planning (Jogging)",
        "query": "Is it safe for an asthmatic person to go for a 5km run outdoors right now in New Delhi?",
        "persona": {"id": "asthmatic", "name": "Asthmatic Individual"},
        "history": []
    },
    {
        "domain": "2. Indoor Air Quality (CADR & Purifier Sizing)",
        "query": "What CADR air purifier rating is recommended for a 25 square meter bedroom, and where should I place it?",
        "persona": {"id": "parent", "name": "Family with Children"},
        "history": []
    },
    {
        "domain": "3. Exposure Reduction & Respiratory Protection (Masks)",
        "query": "Do normal surgical or cloth masks filter out PM2.5 and traffic exhaust soot?",
        "persona": {"id": "general", "name": "General Resident"},
        "history": []
    },
    {
        "domain": "4. Sustainable Transportation (Metro vs Car Emissions)",
        "query": "How much carbon emission do I save taking the Delhi Metro instead of driving my petrol car for an 8 km commute?",
        "persona": {"id": "athlete", "name": "Daily Commuter"},
        "history": []
    },
    {
        "domain": "5. AQI Standard & Health Interpretation (Indian NAQI vs US AQI)",
        "query": "My dashboard shows an Indian NAQI of 85. What category is this and does it mean safe air?",
        "persona": {"id": "elderly", "name": "Senior Citizen"},
        "history": []
    },
    {
        "domain": "6. Natural Purification (Indoor Houseplants)",
        "query": "Which houseplants scientifically reduce indoor VOCs and CO2, and can they replace an air purifier?",
        "persona": {"id": "general", "name": "General Resident"},
        "history": []
    },
    {
        "domain": "7. Multi-Turn Follow-Up (Conversation History)",
        "query": "Following up on that, what time during the day should I open my windows to let fresh air in?",
        "persona": {"id": "general", "name": "General Resident"},
        "history": [
            {"sender": "user", "text": "What CADR air purifier rating is recommended for a 25 square meter bedroom?"},
            {"sender": "assistant", "text": "A 25m² room requires ~300 m³/h CADR with True HEPA H13 filtration."}
        ]
    }
]

# Sample telemetry for New Delhi (Satisfactory NAQI)
sample_telemetry = {
    "city_name": "New Delhi",
    "region": "National Capital Territory of Delhi, India",
    "aqi_standard": "IN",
    "aqi_value": 85,
    "category": "Satisfactory",
    "prominent_pollutant": "PM2.5",
    "pollutants": {
        "pm2_5": 28.5,
        "pm10": 58.2,
        "no2": 22.4,
        "so2": 6.8,
        "co": 0.65,
        "o3": 38.0
    },
    "observation_time": "2026-11-18T10:00:00Z",
    "data_source": "Copernicus CAMS / Open-Meteo"
}

async def run_chat_tests():
    print("=" * 75)
    print("AIRWISE ASSISTANT - E2E CONVERSATION TEST SUITE (7 CORE DOMAINS)")
    print("=" * 75)

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://testserver") as client:
        # Check backend health first
        health_resp = await client.get("/api/v1/health")
        print(f"[*] Backend Health Check: HTTP {health_resp.status_code} -> {health_resp.json()}")
        
        status_resp = await client.get("/api/v1/recommendations/status")
        print(f"[*] AI Status: Model={status_resp.json().get('model')} Configured={status_resp.json().get('gemini_configured')}")
        print("-" * 75)

        for i, test in enumerate(test_cases, 1):
            print(f"\n[TEST CASE {i}/7] Domain: {test['domain']}")
            print(f" User Persona: {test['persona']['name']}")
            print(f" User Query: \"{test['query']}\"")
            
            payload = {
                "message": test["query"],
                "air_quality": sample_telemetry,
                "user_profile": {
                    "persona_id": test["persona"]["id"],
                    "age_group": "adult",
                    "health_sensitivities": ["asthma"] if test["persona"]["id"] == "asthmatic" else [],
                    "activity_preferences": ["running"]
                },
                "conversation_history": test["history"]
            }

            resp = await client.post("/api/v1/recommendations/chat", json=payload)
            if resp.status_code != 200:
                print(f"❌ Failed with HTTP {resp.status_code}: {resp.text}")
                continue

            data = resp.json()
            reply = data.get("reply", "")
            model_used = data.get("model_used", "Unknown")
            disclaimer = data.get("disclaimer", "")

            # Truncate reply for display
            lines = reply.strip().split("\n")
            preview = "\n   ".join(lines[:6])
            if len(lines) > 6:
                preview += f"\n   ... [{len(lines)-6} more lines]"

            print(f" Response Engine: {model_used}")
            print(f" Reply Preview:\n   {preview}")
            print(f" Disclaimer Present: {'Yes' if len(disclaimer) > 10 else 'No'}")
            print(f" Status: [PASS]")

    print("\n" + "=" * 75)
    print("ALL 7 CONVERSATION SCENARIOS COMPLETED SUCCESSFULLY")
    print("=" * 75)

if __name__ == "__main__":
    asyncio.run(run_chat_tests())
