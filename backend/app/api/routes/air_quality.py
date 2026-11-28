import logging
from fastapi import APIRouter, Query, HTTPException, status
from typing import List, Optional
from app.services.air_quality_service import (
    search_cities, 
    get_current_air_quality
)
from app.models.schemas import CitySearchResult, AirQualityResponse

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/air-quality", tags=["Air Quality Telemetry"])

# Curated list of prominent Indian metropolitan stations for immediate selection
DEFAULT_INDIAN_CITIES = [
    {"name": "New Delhi", "region": "National Capital Territory of Delhi, India", "latitude": 28.6139, "longitude": 77.2090},
    {"name": "Mumbai", "region": "Maharashtra, India", "latitude": 19.0760, "longitude": 72.8777},
    {"name": "Bengaluru", "region": "Karnataka, India", "latitude": 12.9716, "longitude": 77.5946},
    {"name": "Kolkata", "region": "West Bengal, India", "latitude": 22.5726, "longitude": 88.3639},
    {"name": "Chennai", "region": "Tamil Nadu, India", "latitude": 13.0827, "longitude": 80.2707},
    {"name": "Vellore", "region": "Tamil Nadu, India", "latitude": 12.9165, "longitude": 79.1325},
    {"name": "Hyderabad", "region": "Telangana, India", "latitude": 17.3850, "longitude": 78.4867},
    {"name": "Ahmedabad", "region": "Gujarat, India", "latitude": 23.0225, "longitude": 72.5714},
    {"name": "Pune", "region": "Maharashtra, India", "latitude": 18.5204, "longitude": 73.8567},
    {"name": "Coimbatore", "region": "Tamil Nadu, India", "latitude": 11.0168, "longitude": 76.9558},
    {"name": "Jaipur", "region": "Rajasthan, India", "latitude": 26.9124, "longitude": 75.7873},
    {"name": "Lucknow", "region": "Uttar Pradesh, India", "latitude": 26.8467, "longitude": 80.9462},
    {"name": "Chandigarh", "region": "Chandigarh, India", "latitude": 30.7333, "longitude": 76.7794},
    {"name": "Kochi", "region": "Kerala, India", "latitude": 9.9312, "longitude": 76.2673},
    {"name": "Surat", "region": "Gujarat, India", "latitude": 21.1702, "longitude": 72.8311},
    {"name": "Visakhapatnam", "region": "Andhra Pradesh, India", "latitude": 17.6868, "longitude": 83.2185},
    {"name": "Indore", "region": "Madhya Pradesh, India", "latitude": 22.7196, "longitude": 75.8577},
    {"name": "Bhopal", "region": "Madhya Pradesh, India", "latitude": 23.2599, "longitude": 77.4126},
    {"name": "Patna", "region": "Bihar, India", "latitude": 25.5941, "longitude": 85.1376},
    {"name": "Madurai", "region": "Tamil Nadu, India", "latitude": 9.9252, "longitude": 78.1198}
]


@router.get("/search", response_model=List[CitySearchResult])
async def search_locations(
    q: str = Query(..., min_length=2, description="City name or urban area to search")
):
    """
    Search cities and urban monitoring stations globally with priority for Indian cities.
    """
    try:
        results = await search_cities(q, limit=6)
        return results
    except RuntimeError as e:
        logger.error(f"Geocoding service error: {e}")
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Geocoding service is currently unavailable. Please try again later."
        )
    except Exception as e:
        logger.error(f"Unexpected error in city search: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An error occurred while searching for locations."
        )


@router.get("/current", response_model=AirQualityResponse)
async def get_air_quality(
    lat: float = Query(..., ge=-90.0, le=90.0, description="Latitude coordinate"),
    lon: float = Query(..., ge=-180.0, le=180.0, description="Longitude coordinate"),
    city: Optional[str] = Query(None, description="City name label"),
    region: Optional[str] = Query(None, description="Region/State label")
):
    """
    Retrieve live atmospheric telemetry, Indian NAQI, US AQI, and European CAQI.
    """
    try:
        data = await get_current_air_quality(
            latitude=lat,
            longitude=lon,
            city_name=city or "Selected Coordinates",
            region=region or ""
        )
        return data
    except TimeoutError as e:
        logger.warning(f"Air quality upstream timeout: {e}")
        raise HTTPException(
            status_code=status.HTTP_504_GATEWAY_TIMEOUT,
            detail="Air quality telemetry request timed out. Please retry."
        )
    except ValueError as e:
        logger.warning(f"Air quality data unavailable: {e}")
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No air quality telemetry available for these coordinates."
        )
    except RuntimeError as e:
        logger.error(f"Air quality upstream error: {e}")
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Upstream air quality telemetry provider is temporarily unreachable."
        )
    except Exception as e:
        logger.error(f"Internal air quality retrieval error: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An internal service error occurred while retrieving air quality telemetry."
        )


@router.get("/curated-cities")
async def get_curated_cities():
    """
    Returns curated major Indian metropolitan centers with pre-set coordinates.
    """
    return {"cities": DEFAULT_INDIAN_CITIES}
