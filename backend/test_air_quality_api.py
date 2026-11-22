import sys
import asyncio

# Ensure unbuffered output
if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(line_buffering=True)

from httpx import AsyncClient, ASGITransport
from app.main import app
from app.services.air_quality_service import (
    calculate_cpcb_sub_index,
    calculate_indian_aqi,
    CPCB_BREAKPOINTS
)

async def run_air_quality_tests():
    print("=" * 80)
    print("AIRWISE AI - AIR QUALITY TELEMETRY & BREAKPOINT TEST SUITE")
    print("=" * 80)

    # 1. Test CPCB Mathematical Breakpoint Calculations
    print("\n[TEST 1/4] CPCB Linear Breakpoint Mathematical Accuracy")
    # PM2.5 = 25.0 µg/m³ -> Good range (0-30 -> 0-50): 25/30 * 50 = 42
    sub_good = calculate_cpcb_sub_index(25.0, CPCB_BREAKPOINTS["pm2_5"])
    assert sub_good == 42, f"Expected 42, got {sub_good}"
    print(f"✅ PM2.5 @ 25.0 µg/m³ -> Sub-index {sub_good} (Good)")

    # PM2.5 = 110.0 µg/m³ -> Poor range (90.1-120 -> 201-300):
    sub_poor = calculate_cpcb_sub_index(110.0, CPCB_BREAKPOINTS["pm2_5"])
    assert 201 <= sub_poor <= 300, f"Expected Poor range (201-300), got {sub_poor}"
    print(f"✅ PM2.5 @ 110.0 µg/m³ -> Sub-index {sub_poor} (Poor)")

    # Test full Indian AQI aggregation (max sub-index rule)
    pollutants_sample = {
        "pm2_5": 85.0,  # Moderate range (101-200)
        "pm10": 180.0,  # Moderate range (101-200)
        "no2": 35.0,    # Good range (0-50)
        "so2": 12.0,    # Good range
        "co": 0.8,      # Good range
        "o3": 45.0      # Good range
    }
    aqi_res = calculate_indian_aqi(pollutants_sample)
    assert aqi_res["category"] == "Moderate", f"Expected Moderate, got {aqi_res['category']}"
    assert aqi_res["prominent_pollutant"] in ["PM2.5", "PM10"], "Prominent pollutant mismatch"
    print(f"✅ Full Indian AQI: Value={aqi_res['value']} | Category={aqi_res['category']} | Driver={aqi_res['prominent_pollutant']}")

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://testserver") as client:
        # 2. Test Curated Cities Endpoint
        print("\n[TEST 2/4] Curated Indian Metropolitan Cities (GET /api/v1/air-quality/curated-cities)")
        resp = await client.get("/api/v1/air-quality/curated-cities")
        assert resp.status_code == 200, f"Expected 200, got {resp.status_code}"
        data = resp.json()
        assert "cities" in data and len(data["cities"]) >= 8, "Curated cities list too short"
        city_names = [c["name"] for c in data["cities"]]
        assert "New Delhi" in city_names and "Bengaluru" in city_names, "Missing major Indian metros"
        print(f"✅ HTTP 200 OK | {len(data['cities'])} Curated Cities: {', '.join(city_names[:5])}...")

        # 3. Test City Search Parameter Validation (Min Length)
        print("\n[TEST 3/4] Geocoding Search Validation (GET /api/v1/air-quality/search?q=a)")
        resp = await client.get("/api/v1/air-quality/search?q=a")
        assert resp.status_code == 422, f"Expected 422 validation error for short query, got {resp.status_code}"
        print(f"✅ HTTP 422 Unprocessable Entity properly enforced for 1-char query")

        # 4. Test Coordinate Boundary Validation
        print("\n[TEST 4/4] Coordinate Validation (GET /api/v1/air-quality/current?lat=999&lon=999)")
        resp = await client.get("/api/v1/air-quality/current?lat=999&lon=999")
        assert resp.status_code == 422, f"Expected 422 for out-of-range coordinates, got {resp.status_code}"
        print(f"✅ HTTP 422 Validation error properly enforced for invalid coordinates")

    print("\n" + "=" * 80)
    print("🎉 ALL 4 AIR QUALITY API & BREAKPOINT TESTS PASSED!")
    print("=" * 80)

if __name__ == "__main__":
    asyncio.run(run_air_quality_tests())
