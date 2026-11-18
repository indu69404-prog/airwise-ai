from fastapi import APIRouter, Query, HTTPException, status
from typing import List, Optional
from app.services.air_quality_service import (
    search_cities, 
    get_current_air_quality
)
from app.models.schemas import CitySearchResult, AirQualityResponse

router = APIRouter(prefix="/air-quality", tags=["Air Quality Telemetry"])

# Curated list of prominent Indian metropolitan stations for immediate selection
DEFAULT_INDIAN_CITIES = [
    {"name": "New Delhi", "region": "National Capital Territory of Delhi, India", "latitude": 28.6139, "longitude": 77.2090},
    {"name": "Mumbai", "region": "Maharashtra, India", "latitude": 19.0760, "longitude": 72.8777},
    {"name": "Bengaluru", "region": "Karnataka, India", "latitude": 12.9716, "longitude": 77.5946},
    {"name": "Kolkata", "region": "West Bengal, India", "latitude": 22.5726, "longitude": 88.3639},
    {"name": "Chennai", "region": "Tamil Nadu, India", "latitude": 13.0827, "longitude": 80.2707},
    {"name": "Hyderabad", "region": "Telangana, India", "latitude": 17.3850, "longitude": 78.4867},
    {"name": "Ahmedabad", "region": "Gujarat, India", "latitude": 23.0225, "longitude": 72.5714},
    {"name": "Pune", "region": "Maharashtra, India", "latitude": 18.5204, "longitude": 73.8567},
    {"name": "Jaipur", "region": "Rajasthan, India", "latitude": 26.9124, "longitude": 75.7873},
    {"name": "Lucknow", "region": "Uttar Pradesh, India", "latitude": 26.8467, "longitude": 80.9462}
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
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(e)
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"An unexpected error occurred during city search: {str(e)}"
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
        raise HTTPException(
            status_code=status.HTTP_504_GATEWAY_TIMEOUT,
            detail=str(e)
        )
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(e)
        )
    except RuntimeError as e:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(e)
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Internal service error retrieving air quality data: {str(e)}"
        )


@router.get("/curated-cities")
async def get_curated_cities():
    """
    Returns curated major Indian metropolitan centers with pre-set coordinates.
    """
    return {"cities": DEFAULT_INDIAN_CITIES}
