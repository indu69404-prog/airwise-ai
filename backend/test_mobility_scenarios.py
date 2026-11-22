import sys
import asyncio
import json

# Ensure unbuffered output
if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(line_buffering=True)

from httpx import AsyncClient, ASGITransport
from app.main import app

test_mobility_scenarios = [
    {
        "name": "Scenario 1: High Pollution Arterial Corridor (Delhi AQI 280 Poor) - 12km Commute",
        "payload": {
            "city": "New Delhi",
            "air_quality": {
                "city_name": "New Delhi",
                "region": "National Capital Territory of Delhi, India",
                "aqi_standard": "IN",
                "aqi_value": 280,
                "category": "Poor",
                "prominent_pollutant": "PM2.5",
                "pollutants": {"pm2_5": 142.0, "pm10": 250.0, "no2": 68.0, "co": 1.9},
                "observation_time": "2026-11-19T08:00:00Z",
                "data_source": "Copernicus CAMS / Open-Meteo"
            },
            "commute_distance_km": 12.0,
            "travel_time_slot": "morning_rush",
            "route_type": "busy_arterial",
            "user_sensitivity": "asthmatic",
            "current_mode_used": "solo_petrol_car"
        }
    },
    {
        "name": "Scenario 2: Clean Ambient Greenway (Bengaluru AQI 52 Satisfactory) - 5km Commute",
        "payload": {
            "city": "Bengaluru",
            "air_quality": {
                "city_name": "Bengaluru",
                "region": "Karnataka, India",
                "aqi_standard": "IN",
                "aqi_value": 52,
                "category": "Satisfactory",
                "prominent_pollutant": "PM2.5",
                "pollutants": {"pm2_5": 13.0, "pm10": 34.0, "no2": 14.0, "co": 0.4},
                "observation_time": "2026-11-19T08:00:00Z",
                "data_source": "Copernicus CAMS / Open-Meteo"
            },
            "commute_distance_km": 5.0,
            "travel_time_slot": "midday",
            "route_type": "dedicated_greenway",
            "user_sensitivity": "general",
            "current_mode_used": "solo_petrol_car"
        }
    },
    {
        "name": "Scenario 3: Moderate Alert Urban Commute (Kolkata AQI 165 Moderate) - 8km Commute",
        "payload": {
            "city": "Kolkata",
            "air_quality": {
                "city_name": "Kolkata",
                "region": "West Bengal, India",
                "aqi_standard": "IN",
                "aqi_value": 165,
                "category": "Moderate",
                "prominent_pollutant": "PM2.5",
                "pollutants": {"pm2_5": 62.0, "pm10": 125.0, "no2": 38.0, "co": 1.1},
                "observation_time": "2026-11-19T08:00:00Z",
                "data_source": "Copernicus CAMS / Open-Meteo"
            },
            "commute_distance_km": 8.0,
            "travel_time_slot": "evening_rush",
            "route_type": "moderate_urban",
            "user_sensitivity": "general",
            "current_mode_used": "carpooling"
        }
    }
]

async def run_mobility_tests():
    print("=" * 80)
    print("AIRWISE AI - GREEN MOBILITY ADVISOR TEST SUITE")
    print("=" * 80)

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://testserver") as client:
        for idx, item in enumerate(test_mobility_scenarios, 1):
            print(f"\n[TEST CASE {idx}/3] {item['name']}")
            payload = item["payload"]
            print(f" Distance: {payload['commute_distance_km']} km | Route: {payload['route_type']} | Slot: {payload['travel_time_slot']}")
            print(f" Outdoor AQI: {payload['air_quality']['aqi_value']} ({payload['air_quality']['category']})")

            resp = await client.post("/api/v1/mobility/recommendations", json=payload)
            if resp.status_code != 200:
                print(f"❌ Failed with HTTP {resp.status_code}: {resp.text}")
                sys.exit(1)

            data = resp.json()
            print(f"✅ HTTP 200 OK")
            print(f" Model Used: {data['model_used']} | AI Generated: {data['is_ai_generated']}")
            print(f" Active Travel Verdict: {data['active_travel_advisory']['active_travel_verdict']}")
            print(f" Cycling Recommended: {data['active_travel_advisory']['cycling_recommended']} | Walking Recommended: {data['active_travel_advisory']['walking_recommended']}")
            print(f" Modes Compared Count: {len(data['modes_comparison'])}")

            for mode in data['modes_comparison']:
                print(f"   - {mode['mode_name']}: CO2={mode['carbon_emissions_kg']}kg (Saved: {mode['co2_savings_pct']}) | Exposure={mode['personal_exposure_level']} (Score: {mode['exposure_score']}/100) | Verdict={mode['suitability_verdict']}")

            print(f" Paradox Explanation: {data['exposure_vs_emission_paradox_explanation'][:140]}...")
            print(f" Transit Guidance Count: {len(data['public_transit_guidance'])} | Carpool Tips Count: {len(data['carpooling_optimization_tips'])}")
            print(f" Disclaimer Present: {'Health' in data['medical_disclaimer'] or 'Advisory' in data['medical_disclaimer']}")

    print("\n" + "=" * 80)
    print("🎉 ALL 3 GREEN MOBILITY ADVISOR SCENARIOS PASSED!")
    print("=" * 80)

if __name__ == "__main__":
    asyncio.run(run_mobility_tests())
