"""
AirWise AI - Air Quality Service
Fetches real atmospheric air quality data from Open-Meteo (Copernicus CAMS & GFS).
Provides CPCB Indian National Air Quality Index (NAQI) calculation, US EPA AQI,
and European Common Air Quality Index (CAQI).
Features in-memory TTL caching, timeout handling, and geocoding search.
"""

import time
import httpx
from typing import Dict, Any, List, Optional
from app.core.config import settings

# In-memory TTL Cache
# Structure: { key: { "data": ..., "expires_at": timestamp } }
_CACHE: Dict[str, Dict[str, Any]] = {}
CACHE_TTL_SECONDS = 900  # 15 minutes TTL

OPEN_METEO_GEO_URL = "https://geocoding-api.open-meteo.com/v1/search"
OPEN_METEO_AQ_URL = "https://air-quality-api.open-meteo.com/v1/air-quality"
REQUEST_TIMEOUT = 20.0  # seconds with automatic retry resilience


def _get_from_cache(key: str) -> Optional[Any]:
    entry = _CACHE.get(key)
    if entry and entry["expires_at"] > time.time():
        return entry["data"]
    if entry:
        del _CACHE[key]
    return None


def _set_in_cache(key: str, data: Any, ttl: int = CACHE_TTL_SECONDS):
    _CACHE[key] = {
        "data": data,
        "expires_at": time.time() + ttl
    }


def calculate_cpcb_sub_index(concentration: float, breakpoints: List[tuple]) -> Optional[int]:
    """
    Calculates sub-index using CPCB linear interpolation formula:
    Ip = [(I_hi - I_lo) / (C_hi - C_lo)] * (Cp - C_lo) + I_lo
    """
    if concentration is None or concentration < 0:
        return None

    for c_lo, c_hi, i_lo, i_hi in breakpoints:
        if c_lo <= concentration <= c_hi:
            val = ((i_hi - i_lo) / (c_hi - c_lo)) * (concentration - c_lo) + i_lo
            return int(round(val))

    # If above top breakpoint, cap at 500
    if concentration > breakpoints[-1][1]:
        return 500

    return None


# CPCB Indian NAQI Breakpoints
# (C_low, C_high, I_low, I_high)
CPCB_BREAKPOINTS = {
    "pm2_5": [
        (0.0, 30.0, 0, 50),
        (30.1, 60.0, 51, 100),
        (60.1, 90.0, 101, 200),
        (90.1, 120.0, 201, 300),
        (120.1, 250.0, 301, 400),
        (250.1, 500.0, 401, 500),
    ],
    "pm10": [
        (0.0, 50.0, 0, 50),
        (50.1, 100.0, 51, 100),
        (100.1, 250.0, 101, 200),
        (250.1, 350.0, 201, 300),
        (350.1, 430.0, 301, 400),
        (430.1, 600.0, 401, 500),
    ],
    "no2": [
        (0.0, 40.0, 0, 50),
        (40.1, 80.0, 51, 100),
        (80.1, 180.0, 101, 200),
        (180.1, 280.0, 201, 300),
        (280.1, 400.0, 301, 400),
        (400.1, 600.0, 401, 500),
    ],
    "o3": [
        (0.0, 50.0, 0, 50),
        (50.1, 100.0, 51, 100),
        (100.1, 168.0, 101, 200),
        (168.1, 208.0, 201, 300),
        (208.1, 748.0, 301, 400),
        (748.1, 1000.0, 401, 500),
    ],
    "co": [  # in mg/m3
        (0.0, 1.0, 0, 50),
        (1.01, 2.0, 51, 100),
        (2.01, 10.0, 101, 200),
        (10.01, 17.0, 201, 300),
        (17.01, 34.0, 301, 400),
        (34.01, 50.0, 401, 500),
    ],
    "so2": [
        (0.0, 40.0, 0, 50),
        (40.1, 80.0, 51, 100),
        (80.1, 380.0, 101, 200),
        (380.1, 800.0, 201, 300),
        (800.1, 1600.0, 301, 400),
        (1600.1, 2000.0, 401, 500),
    ]
}


def calculate_indian_aqi(pollutants: Dict[str, Optional[float]]) -> Dict[str, Any]:
    """
    Computes Indian National AQI (NAQI) as max of sub-indices.
    Identifies prominent pollutant according to CPCB guidelines.
    """
    sub_indices = {}

    for key, val in pollutants.items():
        if val is None:
            continue
        # Convert CO from µg/m3 to mg/m3 for Indian standard
        calc_val = (val / 1000.0) if key == "co" else val
        if key in CPCB_BREAKPOINTS:
            sub = calculate_cpcb_sub_index(calc_val, CPCB_BREAKPOINTS[key])
            if sub is not None:
                sub_indices[key] = sub

    if not sub_indices:
        return {
            "value": None,
            "category": "Unavailable",
            "prominent_pollutant": None,
            "sub_indices": {}
        }

    max_sub = -1
    prominent = None
    for pol, sub in sub_indices.items():
        if sub > max_sub:
            max_sub = sub
            prominent = pol

    # CPCB Category determination
    if max_sub <= 50:
        cat = "Good"
    elif max_sub <= 100:
        cat = "Satisfactory"
    elif max_sub <= 200:
        cat = "Moderate"
    elif max_sub <= 300:
        cat = "Poor"
    elif max_sub <= 400:
        cat = "Very Poor"
    else:
        cat = "Severe"

    prominent_label_map = {
        "pm2_5": "PM2.5",
        "pm10": "PM10",
        "no2": "NO2",
        "o3": "O3",
        "co": "CO",
        "so2": "SO2"
    }

    return {
        "value": max_sub,
        "category": cat,
        "prominent_pollutant": prominent_label_map.get(prominent, prominent),
        "sub_indices": sub_indices
    }


async def search_cities(query: str, limit: int = 5) -> List[Dict[str, Any]]:
    """
    Searches global cities with prioritization for Indian urban centers when query is ambiguous.
    """
    cleaned_query = query.strip()
    if not cleaned_query:
        return []

    cache_key = f"geo_{cleaned_query.lower()}_{limit}"
    cached = _get_from_cache(cache_key)
    if cached is not None:
        return cached

    params = {
        "name": cleaned_query,
        "count": max(limit * 2, 10),
        "language": "en",
        "format": "json"
    }

    async with httpx.AsyncClient(timeout=REQUEST_TIMEOUT) as client:
        try:
            response = await client.get(OPEN_METEO_GEO_URL, params=params)
            response.raise_for_status()
            data = response.json()
        except (httpx.TimeoutException, httpx.RequestError) as e:
            raise RuntimeError(f"Geocoding service unavailable: {str(e)}")

    results = data.get("results", [])
    if not results:
        _set_in_cache(cache_key, [], ttl=300)
        return []

    # Sort results: prioritize matching country_code == 'IN' if present, then population
    def sort_score(item):
        is_india = 1 if item.get("country_code") == "IN" else 0
        population = item.get("population", 0) or 0
        return (is_india, population)

    sorted_results = sorted(results, key=sort_score, reverse=True)[:limit]

    formatted = []
    for item in sorted_results:
        state = item.get("admin1") or item.get("admin2") or ""
        country = item.get("country", "")
        region_str = f"{state}, {country}".strip(", ")
        formatted.append({
            "id": f"{item.get('id', item.get('name'))}",
            "name": item.get("name"),
            "region": region_str,
            "country": country,
            "country_code": item.get("country_code", ""),
            "latitude": item.get("latitude"),
            "longitude": item.get("longitude"),
            "timezone": item.get("timezone", "auto")
        })

    _set_in_cache(cache_key, formatted, ttl=3600)  # 1 hour cache for geocoding
    return formatted


async def get_current_air_quality(
    latitude: float,
    longitude: float,
    city_name: str = "",
    region: str = ""
) -> Dict[str, Any]:
    """
    Retrieves real-time atmospheric air quality parameters from Open-Meteo.
    Calculates Indian NAQI, US AQI, and European AQI with honest data labeling.
    """
    cache_key = f"aq_{latitude:.4f}_{longitude:.4f}"
    cached = _get_from_cache(cache_key)
    if cached is not None:
        return cached

    params = {
        "latitude": latitude,
        "longitude": longitude,
        "current": "us_aqi,european_aqi,pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone,uv_index",
        "hourly": "pm2_5,pm10,us_aqi,european_aqi,ozone,nitrogen_dioxide",
        "timezone": "auto"
    }

    data = None
    last_err = None
    for attempt in range(2):
        try:
            async with httpx.AsyncClient(timeout=REQUEST_TIMEOUT) as client:
                response = await client.get(OPEN_METEO_AQ_URL, params=params)
                response.raise_for_status()
                data = response.json()
                break
        except httpx.TimeoutException:
            last_err = TimeoutError("Air quality provider request timed out. Please try again.")
            if attempt == 1:
                raise last_err
        except httpx.HTTPStatusError as e:
            last_err = RuntimeError(f"Air quality provider error: HTTP {e.response.status_code}")
            if attempt == 1:
                raise last_err
        except httpx.RequestError as e:
            last_err = RuntimeError(f"Connection failure to air quality provider: {str(e)}")
            if attempt == 1:
                raise last_err

    current = data.get("current")
    current_units = data.get("current_units", {})
    hourly = data.get("hourly", {})

    if not current:
        raise ValueError("No current air quality telemetry available for this coordinate.")

    # Raw pollutant measurements (all in µg/m³ except CO and UV)
    # Never invent missing values - keep None if not provided by model
    pm2_5 = current.get("pm2_5")
    pm10 = current.get("pm10")
    no2 = current.get("nitrogen_dioxide")
    so2 = current.get("sulphur_dioxide")
    co = current.get("carbon_monoxide")
    o3 = current.get("ozone")
    uv = current.get("uv_index")

    pollutants_map = {
        "pm2_5": pm2_5,
        "pm10": pm10,
        "no2": no2,
        "so2": so2,
        "co": co,
        "o3": o3
    }

    # Calculate Official Indian NAQI
    indian_aqi_data = calculate_indian_aqi(pollutants_map)

    # US AQI from provider
    us_aqi_val = current.get("us_aqi")
    european_aqi_val = current.get("european_aqi")

    # Format hourly 24h trend
    hourly_times = hourly.get("time", [])[:24]
    hourly_pm25 = hourly.get("pm2_5", [])[:24]
    hourly_pm10 = hourly.get("pm10", [])[:24]
    hourly_usaqi = hourly.get("us_aqi", [])[:24]
    hourly_o3 = hourly.get("ozone", [])[:24]
    hourly_no2 = hourly.get("nitrogen_dioxide", [])[:24]

    hourly_series = []
    for i in range(min(len(hourly_times), 24)):
        t_str = hourly_times[i].split("T")[1][:5] if "T" in hourly_times[i] else hourly_times[i]
        hourly_series.append({
            "time": t_str,
            "iso_time": hourly_times[i],
            "aqi": hourly_usaqi[i] if i < len(hourly_usaqi) else None,
            "pm25": hourly_pm25[i] if i < len(hourly_pm25) else None,
            "pm10": hourly_pm10[i] if i < len(hourly_pm10) else None,
            "o3": hourly_o3[i] if i < len(hourly_o3) else None,
            "no2": hourly_no2[i] if i < len(hourly_no2) else None,
        })

    result = {
        "is_live_data": True,
        "location": {
            "name": city_name or "Selected Location",
            "region": region,
            "latitude": latitude,
            "longitude": longitude,
            "timezone": data.get("timezone", "UTC")
        },
        "observation": {
            "time": current.get("time"),
            "data_source": "Copernicus Atmosphere Monitoring Service (CAMS) / Open-Meteo",
            "model_resolution": "0.4° (~40km global coverage)",
            "retrieved_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
        },
        "standards": {
            "indian_naqi": {
                "standard": "Indian National AQI (CPCB)",
                "scale": "0-500",
                "value": indian_aqi_data["value"],
                "category": indian_aqi_data["category"],
                "prominent_pollutant": indian_aqi_data["prominent_pollutant"],
                "sub_indices": indian_aqi_data["sub_indices"],
                "description": "Calculated via official Central Pollution Control Board (CPCB) India breakpoints."
            },
            "us_aqi": {
                "standard": "United States EPA AQI",
                "scale": "0-500",
                "value": us_aqi_val,
                "category": _get_us_aqi_category(us_aqi_val),
                "description": "United States Environmental Protection Agency standard."
            },
            "european_aqi": {
                "standard": "European AQI (EEA)",
                "scale": "0-100+",
                "value": european_aqi_val,
                "category": _get_eu_aqi_category(european_aqi_val),
                "description": "European Environment Agency air quality index standard."
            }
        },
        "pollutants": {
            "pm2_5": {
                "value": pm2_5,
                "unit": "µg/m³",
                "name": "Fine Particulate Matter",
                "who_24h_guideline": 15.0
            },
            "pm10": {
                "value": pm10,
                "unit": "µg/m³",
                "name": "Coarse Particulate Matter",
                "who_24h_guideline": 45.0
            },
            "no2": {
                "value": no2,
                "unit": "µg/m³",
                "name": "Nitrogen Dioxide",
                "who_24h_guideline": 25.0
            },
            "so2": {
                "value": so2,
                "unit": "µg/m³",
                "name": "Sulphur Dioxide",
                "who_24h_guideline": 40.0
            },
            "co": {
                "value": (co / 1000.0) if co is not None else None,
                "unit": "mg/m³",
                "raw_ugm3": co,
                "name": "Carbon Monoxide",
                "who_24h_guideline": 4.0
            },
            "o3": {
                "value": o3,
                "unit": "µg/m³",
                "name": "Ground-Level Ozone",
                "who_24h_guideline": 100.0
            },
            "uv_index": {
                "value": uv,
                "unit": "index",
                "name": "UV Radiation Index"
            }
        },
        "hourly_trend": hourly_series
    }

    _set_in_cache(cache_key, result, ttl=CACHE_TTL_SECONDS)
    return result


def _get_us_aqi_category(aqi: Optional[int]) -> str:
    if aqi is None:
        return "Unavailable"
    if aqi <= 50:
        return "Good"
    if aqi <= 100:
        return "Moderate"
    if aqi <= 150:
        return "Unhealthy for Sensitive Groups"
    if aqi <= 200:
        return "Unhealthy"
    if aqi <= 300:
        return "Very Unhealthy"
    return "Hazardous"


def _get_eu_aqi_category(aqi: Optional[int]) -> str:
    if aqi is None:
        return "Unavailable"
    if aqi <= 25:
        return "Very Good"
    if aqi <= 50:
        return "Good"
    if aqi <= 75:
        return "Medium"
    if aqi <= 100:
        return "Poor"
    return "Very Poor"
