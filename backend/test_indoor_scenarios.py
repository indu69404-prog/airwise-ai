import sys
import asyncio
import json

# Ensure unbuffered output
if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(line_buffering=True)

from httpx import AsyncClient, ASGITransport
from app.main import app

test_indoor_scenarios = [
    {
        "name": "Scenario 1: High Pollution City (New Delhi, AQI 275 Poor) - Kitchen with Gas Stove & Incense",
        "payload": {
            "city": "New Delhi",
            "air_quality": {
                "city_name": "New Delhi",
                "region": "National Capital Territory of Delhi, India",
                "aqi_standard": "IN",
                "aqi_value": 275,
                "category": "Poor",
                "prominent_pollutant": "PM2.5",
                "pollutants": {"pm2_5": 135.0, "pm10": 240.0, "no2": 65.0, "co": 1.8},
                "observation_time": "2026-11-19T08:00:00Z",
                "data_source": "Copernicus CAMS / Open-Meteo"
            },
            "room_type": "kitchen",
            "room_area_sqm": 15.0,
            "ceiling_height_m": 2.5,
            "current_window_status": "closed",
            "has_air_purifier": False,
            "purifier_type": "none",
            "cooking_source": "gas_stove",
            "indoor_sources": ["gas_stove", "incense_candles", "cleaning_chemicals"],
            "persona_id": "asthmatic",
            "custom_concern": "Cooking fumes irritating sensitive airways"
        }
    },
    {
        "name": "Scenario 2: Clean Ambient City (Bengaluru, AQI 55 Satisfactory) - Living Room with Natural Ventilation",
        "payload": {
            "city": "Bengaluru",
            "air_quality": {
                "city_name": "Bengaluru",
                "region": "Karnataka, India",
                "aqi_standard": "IN",
                "aqi_value": 55,
                "category": "Satisfactory",
                "prominent_pollutant": "PM2.5",
                "pollutants": {"pm2_5": 14.2, "pm10": 38.0, "no2": 15.0, "co": 0.4},
                "observation_time": "2026-11-19T08:00:00Z",
                "data_source": "Copernicus CAMS / Open-Meteo"
            },
            "room_type": "living",
            "room_area_sqm": 35.0,
            "ceiling_height_m": 2.7,
            "current_window_status": "wide_open",
            "has_air_purifier": True,
            "purifier_type": "basic_hepa",
            "cooking_source": "electric_induction",
            "indoor_sources": ["carpeting_dust"],
            "persona_id": "general",
            "custom_concern": "Maximizing natural fresh air without allergy triggers"
        }
    },
    {
        "name": "Scenario 3: Moderate Alert City (Mumbai, AQI 145 Moderate) - Children's Bedroom with Pet",
        "payload": {
            "city": "Mumbai",
            "air_quality": {
                "city_name": "Mumbai",
                "region": "Maharashtra, India",
                "aqi_standard": "IN",
                "aqi_value": 145,
                "category": "Moderate",
                "prominent_pollutant": "PM2.5",
                "pollutants": {"pm2_5": 52.0, "pm10": 110.0, "no2": 32.0, "co": 0.9},
                "observation_time": "2026-11-19T08:00:00Z",
                "data_source": "Copernicus CAMS / Open-Meteo"
            },
            "room_type": "nursery",
            "room_area_sqm": 20.0,
            "ceiling_height_m": 2.5,
            "current_window_status": "closed",
            "has_air_purifier": True,
            "purifier_type": "hepa_carbon",
            "cooking_source": "none",
            "indoor_sources": ["pets", "carpeting_dust"],
            "persona_id": "parent",
            "custom_concern": "Child night coughing and pet dander management"
        }
    }
]

async def run_indoor_tests():
    print("=" * 80)
    print("AIRWISE AI - INDOOR AIR QUALITY ASSISTANT TEST SUITE")
    print("=" * 80)

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://testserver") as client:
        for idx, item in enumerate(test_indoor_scenarios, 1):
            print(f"\n[TEST CASE {idx}/3] {item['name']}")
            payload = item["payload"]
            print(f" Room: {payload['room_type']} ({payload['room_area_sqm']} m²) | Outdoor AQI: {payload['air_quality']['aqi_value']} ({payload['air_quality']['category']})")
            print(f" Indoor Sources: {', '.join(payload['indoor_sources'])}")

            resp = await client.post("/api/v1/indoor/recommendations", json=payload)
            if resp.status_code != 200:
                print(f"❌ Failed with HTTP {resp.status_code}: {resp.text}")
                sys.exit(1)

            data = resp.json()
            print(f"✅ HTTP 200 OK")
            print(f" Model Used: {data['model_used']} | AI Generated: {data['is_ai_generated']}")
            print(f" Ventilation Status: {data['ventilation_decision']['status_level']}")
            print(f" Ventilation Recommendation: {data['ventilation_decision']['recommendation']}")
            print(f" Outdoor Dependency Explanation: {data['ventilation_decision']['outdoor_dependency_explanation'][:120]}...")
            print(f" Filtration Target: CADR {data['filtration']['recommended_cadr_m3h']} m³/h ({data['filtration']['recommended_cadr_cfm']} CFM)")
            print(f" Pollution Sources Count: {len(data['pollution_sources'])}")
            print(f" Cooking/Cleaning Tips Count: {len(data['cooking_cleaning']['cooking_practices']) + len(data['cooking_cleaning']['cleaning_practices'])}")
            print(f" Dust Reduction Sweet Spot: {data['dust_reduction']['humidity_sweet_spot'][:80]}...")
            print(f" Low-Cost Fixes Count: {len(data['low_cost_improvements'])} (e.g. {data['low_cost_improvements'][0]['title']})")
            print(f" Disclaimer Present: {'Medical' in data['medical_disclaimer'] or 'Health' in data['medical_disclaimer']}")

    print("\n" + "=" * 80)
    print("🎉 ALL 3 INDOOR AIR QUALITY ASSISTANT SCENARIOS PASSED!")
    print("=" * 80)

if __name__ == "__main__":
    asyncio.run(run_indoor_tests())
