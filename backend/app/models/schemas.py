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


# ==========================================
# Google Gemini Recommendation & Chat Schemas
# ==========================================

class UserProfileInput(BaseModel):
    persona_id: Optional[str] = "general"
    age_group: Optional[str] = None  # e.g. "child", "young_adult", "adult", "senior"
    health_sensitivities: Optional[List[str]] = []  # e.g. ["asthma", "allergies", "cardiovascular"]
    activity_preferences: Optional[List[str]] = []  # e.g. ["running", "cycling", "morning_walk"]
    outdoor_plans_today: Optional[str] = None  # e.g. "5km outdoor run at 6 PM"
    transport_preference: Optional[str] = "metro"  # metro, bicycle, walking, ev, car
    indoor_environment: Optional[str] = "apartment_with_purifier"


class MeasuredAirQualityContext(BaseModel):
    city_name: str
    region: Optional[str] = ""
    aqi_standard: str = "IN"  # "IN", "US", "EU"
    aqi_value: Optional[int] = None
    category: str  # "Good", "Moderate", "Poor", etc.
    prominent_pollutant: Optional[str] = "PM2.5"
    pollutants: Dict[str, Optional[float]] = {}
    observation_time: Optional[str] = None
    data_source: Optional[str] = "Copernicus Atmosphere Monitoring Service (CAMS) / Open-Meteo"


class AIRecommendationRequest(BaseModel):
    air_quality: MeasuredAirQualityContext
    user_profile: Optional[UserProfileInput] = None
    custom_query: Optional[str] = None


class ExposureReductionItem(BaseModel):
    action: str
    rationale: str
    priority: str  # "High", "Medium", "Low"
    timing: Optional[str] = None


class IndoorAirTip(BaseModel):
    area: str  # "Ventilation", "Purification", "Plants & Humidity", "Habit"
    tip: str
    impact: str


class SustainableLifestyleRec(BaseModel):
    category: str  # "Mobility", "Energy", "Community"
    recommendation: str
    carbon_benefit: str


class ActivityAlternative(BaseModel):
    original_activity: str
    recommended_alternative: str
    suggested_time_window: str
    reason: str


class AirQualitySummary(BaseModel):
    headline: str
    plain_language_interpretation: str
    health_risk_level: str  # "Low", "Moderate", "Elevated", "High", "Critical"
    dominant_pollutant_impact: str


class GeminiRecommendationResult(BaseModel):
    summary: AirQualitySummary
    exposure_reduction: List[ExposureReductionItem]
    indoor_improvement: List[IndoorAirTip]
    sustainable_lifestyle: List[SustainableLifestyleRec]
    activity_alternatives: List[ActivityAlternative]
    uncertainty_notes: Optional[str] = None
    medical_disclaimer: str


class AIRecommendationEnvelope(BaseModel):
    is_ai_generated: bool
    model_used: str
    cached: bool
    generated_at: str
    measured_facts: Dict[str, Any]
    recommendations: GeminiRecommendationResult


class AIChatRequest(BaseModel):
    message: str
    air_quality: MeasuredAirQualityContext
    user_profile: Optional[UserProfileInput] = None
    conversation_history: Optional[List[Dict[str, str]]] = []


class AIChatResponse(BaseModel):
    reply: str
    model_used: str
    is_ai_generated: bool
    disclaimer: str
