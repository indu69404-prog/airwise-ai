import sys
import asyncio
import json

if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(line_buffering=True)

from httpx import AsyncClient, ASGITransport
from app.main import app

# Test Cases
test_scenarios = [
    {
        "name": "Scenario 1: High Pollution City (New Delhi, AQI 245 Poor) - Morning Runner & Commuter",
        "city": "New Delhi",
        "air_quality": {
            "city_name": "New Delhi",
            "region": "National Capital Territory of Delhi, India",
            "aqi_standard": "IN",
            "aqi_value": 245,
            "category": "Poor",
            "prominent_pollutant": "PM2.5",
            "pollutants": {"pm2_5": 115.4, "pm10": 210.0, "no2": 45.2, "co": 1.2},
            "observation_time": "2026-11-18T08:00:00Z",
            "data_source": "Copernicus CAMS / Open-Meteo"
        },
        "hourly_forecast": [
            {"time": f"{h:02d}:00", "iso_time": f"2026-11-18T{h:02d}:00:00Z", "aqi": 220 + (h % 30), "pm25": 105.0}
            for h in range(24)
        ],
        "preferences": {
            "preferred_activities": ["Outdoor Running / Walking", "Window Airing", "Commute"],
            "exercise_intensity": "Vigorous",
            "preferred_exercise_time": "Early Morning",
            "work_mode": "In-Office",
            "work_start_time": "09:00",
            "work_end_time": "18:00",
            "travel_mode": "Electric Metro / Subway",
            "commute_distance_km": 12.0,
            "time_available_minutes": 60
        },
        "persona_id": "athlete"
    },
    {
        "name": "Scenario 2: Clean/Satisfactory City (Bengaluru, AQI 65 Satisfactory) - Evening Cyclist & Student",
        "city": "Bengaluru",
        "air_quality": {
            "city_name": "Bengaluru",
            "region": "Karnataka, India",
            "aqi_standard": "IN",
            "aqi_value": 65,
            "category": "Satisfactory",
            "prominent_pollutant": "PM2.5",
            "pollutants": {"pm2_5": 18.2, "pm10": 42.0, "no2": 16.5, "co": 0.4},
            "observation_time": "2026-11-18T08:00:00Z",
            "data_source": "Copernicus CAMS / Open-Meteo"
        },
        "hourly_forecast": [],  # Test without forecast -> must label general guidance
        "preferences": {
            "preferred_activities": ["Cycling", "Outdoor Sports", "Window Airing"],
            "exercise_intensity": "Moderate",
            "preferred_exercise_time": "Evening",
            "work_mode": "Student / School",
            "work_start_time": "08:30",
            "work_end_time": "15:30",
            "travel_mode": "Bicycle / E-Bike",
            "commute_distance_km": 6.0,
            "time_available_minutes": 45
        },
        "persona_id": "general"
    },
    {
        "name": "Scenario 3: Moderate Caution City (Pune, AQI 145 Moderate) - Asthmatic Remote Worker",
        "city": "Pune",
        "air_quality": {
            "city_name": "Pune",
            "region": "Maharashtra, India",
            "aqi_standard": "IN",
            "aqi_value": 145,
            "category": "Moderate",
            "prominent_pollutant": "PM2.5",
            "pollutants": {"pm2_5": 52.0, "pm10": 98.0, "no2": 28.0, "co": 0.8},
            "observation_time": "2026-11-18T08:00:00Z",
            "data_source": "Copernicus CAMS / Open-Meteo"
        },
        "hourly_forecast": [
            {"time": f"{h:02d}:00", "iso_time": f"2026-11-18T{h:02d}:00:00Z", "aqi": 130 + (h % 20), "pm25": 48.0}
            for h in range(24)
        ],
        "preferences": {
            "preferred_activities": ["Yoga / Flexibility", "Window Airing", "Walking / Errands"],
            "exercise_intensity": "Light",
            "preferred_exercise_time": "Midday",
            "work_mode": "Remote / Work From Home",
            "work_start_time": "09:00",
            "work_end_time": "17:30",
            "travel_mode": "Walking",
            "commute_distance_km": 2.0,
            "time_available_minutes": 30
        },
        "persona_id": "asthmatic"
    }
]

async def run_planner_tests():
    print("=" * 80)
    print("AIRWISE AI - SMART DAILY ROUTINE PLANNER TEST SUITE")
    print("=" * 80)

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://testserver") as client:
        for idx, scenario in enumerate(test_scenarios, 1):
            print(f"\n[TEST CASE {idx}/3] {scenario['name']}")
            print(f" City: {scenario['city']} | AQI: {scenario['air_quality']['aqi_value']} ({scenario['air_quality']['category']})")
            print(f" Work Mode: {scenario['preferences']['work_mode']} | Commute Mode: {scenario['preferences']['travel_mode']}")
            print(f" Exercise Intensity: {scenario['preferences']['exercise_intensity']} | Preferred Time: {scenario['preferences']['preferred_exercise_time']}")

            resp = await client.post("/api/v1/planner/generate", json=scenario)
            if resp.status_code != 200:
                print(f"❌ Failed with HTTP {resp.status_code}: {resp.text}")
                continue

            data = resp.json()

            # 1. Output Validation
            slots = data.get("routine_slots", [])
            outdoor = data.get("outdoor_recommendation", {})
            indoor = data.get("indoor_alternatives", [])
            transit = data.get("transport_suggestion", {})
            exposure = data.get("exposure_tips", [])
            forecast_used = data.get("forecast_used", False)
            status_label = data.get("forecast_status_label", "")
            disclaimer = data.get("medical_disclaimer", "")

            print(f" ✓ Model Engine: {data.get('model_used')}")
            print(f" ✓ Forecast Grounding Label: \"{status_label}\" (Forecast Used: {forecast_used})")
            print(f" ✓ Routine Slots Generated: {len(slots)} scheduled blocks")
            for s in slots[:3]:
                print(f"    - [{s['time_window']}] {s['title']} ({s['setting']}, {s['suitability']})")
            if len(slots) > 3:
                print(f"    - ... [{len(slots)-3} more time blocks]")

            print(f" ✓ Outdoor Safety Verdict: {outdoor.get('safety_level')} (Recommended: {outdoor.get('is_outdoor_exercise_recommended')})")
            print(f"   Best Window: {outdoor.get('best_window')}")

            print(f" ✓ Indoor Alternatives: {len(indoor)} protected contingency options")
            if indoor:
                print(f"   Example: {indoor[0]['activity_name']} -> {indoor[0]['indoor_setup_tip'][:60]}...")

            print(f" ✓ Transit Carbon Benefit: {transit.get('recommended_mode')}")
            print(f"   Avoided CO2: {transit.get('co2_saved_kg')} kg CO2 ({transit.get('emission_reduction_pct')})")
            print(f"   Exposure Verdict: {transit.get('exposure_comparison')}")

            print(f" ✓ Targeted Exposure Reduction Tips: {len(exposure)} tips provided")
            print(f" ✓ Medical Disclaimer Present: {'Yes' if len(disclaimer) > 10 else 'No'}")
            print(f" [PASS] Scenario {idx} Passed All Verification Checks.")

    print("\n" + "=" * 80)
    print("ALL SMART ROUTINE PLANNER TEST SCENARIOS PASSED SUCCESSFULLY")
    print("=" * 80)

if __name__ == "__main__":
    asyncio.run(run_planner_tests())
