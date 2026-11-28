import pytest
from app.services.air_quality_service import (
    calculate_cpcb_sub_index,
    calculate_indian_aqi,
    _get_us_aqi_category,
    _get_eu_aqi_category,
    CPCB_BREAKPOINTS
)

def test_cpcb_sub_index_pm25():
    # PM2.5 in Good range (0-30 -> 0-50)
    sub = calculate_cpcb_sub_index(15.0, CPCB_BREAKPOINTS["pm2_5"])
    assert sub is not None
    assert 0 <= sub <= 50

    # PM2.5 in Poor range (90.1-120 -> 201-300)
    sub_poor = calculate_cpcb_sub_index(105.0, CPCB_BREAKPOINTS["pm2_5"])
    assert sub_poor is not None
    assert 201 <= sub_poor <= 300

    # Above max capped at 500
    sub_capped = calculate_cpcb_sub_index(600.0, CPCB_BREAKPOINTS["pm2_5"])
    assert sub_capped == 500


def test_calculate_indian_aqi_max_driver():
    pollutants = {
        "pm2_5": 110.0,  # sub-index in 201-300 (Poor)
        "pm10": 45.0,    # sub-index in 0-50 (Good)
        "no2": 20.0,     # sub-index in 0-50 (Good)
        "so2": 15.0,     # sub-index in 0-50 (Good)
        "co": 500.0,     # 0.5 mg/m3 -> sub-index in 0-50 (Good)
        "o3": 30.0       # sub-index in 0-50 (Good)
    }
    result = calculate_indian_aqi(pollutants)
    assert result["value"] is not None
    assert result["category"] == "Poor"
    assert result["prominent_pollutant"] == "PM2.5"


def test_us_and_eu_categories():
    assert _get_us_aqi_category(40) == "Good"
    assert _get_us_aqi_category(120) == "Unhealthy for Sensitive Groups"
    assert _get_us_aqi_category(350) == "Hazardous"

    assert _get_eu_aqi_category(20) == "Very Good"
    assert _get_eu_aqi_category(60) == "Medium"
    assert _get_eu_aqi_category(109) == "Very Poor"


def test_air_quality_coordinate_validation(client):
    # Invalid latitude > 90
    res_bad_lat = client.get("/api/v1/air-quality/current?lat=95.0&lon=77.0")
    assert res_bad_lat.status_code == 422

    # Invalid longitude < -180
    res_bad_lon = client.get("/api/v1/air-quality/current?lat=28.0&lon=-190.0")
    assert res_bad_lon.status_code == 422
