from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any


class HealthResponse(BaseModel):
    status: str
    version: str
    project: str
    environment: str
    gemini_configured: bool


class SystemStatusResponse(BaseModel):
    status: str
    service: str
    features: List[str]
    apis: Dict[str, str]


class CitySearchResult(BaseModel):
    id: str
    name: str
    region: str
    country: str
    country_code: str
    latitude: float
    longitude: float
    timezone: str


class PollutantDetail(BaseModel):
    value: Optional[float] = None
    unit: str
    name: str
    who_24h_guideline: Optional[float] = None
    raw_ugm3: Optional[float] = None


class AQIStandardDetail(BaseModel):
    standard: str
    scale: str
    value: Optional[int] = None
    category: str
    prominent_pollutant: Optional[str] = None
    sub_indices: Optional[Dict[str, int]] = None
    description: str


class LocationData(BaseModel):
    name: str
    region: str
    latitude: float
    longitude: float
    timezone: str


class ObservationData(BaseModel):
    time: Optional[str] = None
    data_source: str
    model_resolution: str
    retrieved_at: str


class HourlyPoint(BaseModel):
    time: str
    iso_time: str
    aqi: Optional[int] = None
    pm25: Optional[float] = None
    pm10: Optional[float] = None
    o3: Optional[float] = None
    no2: Optional[float] = None


class AirQualityResponse(BaseModel):
    is_live_data: bool
    location: LocationData
    observation: ObservationData
    standards: Dict[str, AQIStandardDetail]
    pollutants: Dict[str, PollutantDetail]
    hourly_trend: List[HourlyPoint]
