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


# ==========================================
# Smart Daily Routine Planner Schemas
# ==========================================

class PlannerPreferencesInput(BaseModel):
    preferred_activities: List[str] = Field(
        default=["Outdoor Running / Walking", "Window Airing", "Commute"],
        description="List of activities user plans to do"
    )
    exercise_intensity: str = Field(
        default="Moderate",
        description="Light, Moderate, or Vigorous"
    )
    preferred_exercise_time: str = Field(
        default="Early Morning",
        description="Early Morning, Morning, Midday, Evening, or Night"
    )
    work_mode: str = Field(
        default="In-Office",
        description="In-Office, Remote / Work From Home, Hybrid, or Student / School"
    )
    work_start_time: str = Field(
        default="09:00",
        description="Work / School day start time"
    )
    work_end_time: str = Field(
        default="18:00",
        description="Work / School day end time"
    )
    travel_mode: str = Field(
        default="Electric Metro / Subway",
        description="Primary preferred mode of commute"
    )
    commute_distance_km: float = Field(
        default=8.0,
        description="One-way commute distance in km"
    )
    time_available_minutes: int = Field(
        default=60,
        description="Total free time available for exercise or errands in minutes"
    )


class RoutineSlot(BaseModel):
    slot_id: str
    title: str
    time_window: str
    activity: str
    setting: str  # "Outdoor", "Indoor", "Transit"
    suitability: str  # "Optimal", "Good", "Caution", "Avoid"
    badge: str
    color: str  # "emerald", "teal", "amber", "red"
    forecast_note: str
    guidance: str
    scientific_explanation: str


class OutdoorRecommendation(BaseModel):
    is_outdoor_exercise_recommended: bool
    safety_level: str  # "Favorable", "Conditional / Caution", "Unfavorable / Hazardous"
    best_window: str
    recommended_locations: str
    precautions: List[str]
    explanation: str


class IndoorAlternative(BaseModel):
    activity_name: str
    indoor_setup_tip: str
    air_quality_benefit: str


class TransitSuggestion(BaseModel):
    recommended_mode: str
    co2_saved_kg: float
    emission_reduction_pct: str
    exposure_comparison: str
    commute_tip: str


class ExposureReductionTip(BaseModel):
    tip: str
    priority: str  # "High", "Medium", "Low"
    timing: str
    reason: str


class SmartPlannerRequest(BaseModel):
    city: str
    air_quality: MeasuredAirQualityContext
    hourly_forecast: Optional[List[HourlyPoint]] = []
    preferences: PlannerPreferencesInput
    persona_id: Optional[str] = "general"


class SmartPlannerResponse(BaseModel):
    city: str
    aqi_value: Optional[int] = None
    aqi_category: str
    prominent_pollutant: str
    forecast_used: bool
    forecast_status_label: str
    routine_slots: List[RoutineSlot]
    outdoor_recommendation: OutdoorRecommendation
    indoor_alternatives: List[IndoorAlternative]
    transport_suggestion: TransitSuggestion
    exposure_tips: List[ExposureReductionTip]
    scientific_rationale_summary: str
    medical_disclaimer: str
    model_used: str
    is_ai_generated: bool

