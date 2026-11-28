from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any, Literal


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
    city_name: str = Field(..., min_length=1, max_length=100)
    region: Optional[str] = Field("", max_length=200)
    aqi_standard: str = Field("IN", pattern="^(IN|US|EU)$")
    aqi_value: Optional[int] = Field(None, ge=0, le=1000)
    category: str = Field("Moderate", max_length=50)
    prominent_pollutant: Optional[str] = Field("PM2.5", max_length=30)
    pollutants: Dict[str, Optional[float]] = Field(default_factory=dict)
    observation_time: Optional[str] = Field(None, max_length=100)
    data_source: Optional[str] = Field("Copernicus Atmosphere Monitoring Service (CAMS) / Open-Meteo", max_length=200)


class AIRecommendationRequest(BaseModel):
    air_quality: MeasuredAirQualityContext
    user_profile: Optional[UserProfileInput] = None
    custom_query: Optional[str] = Field(None, max_length=500)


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


class ChatTurn(BaseModel):
    sender: Literal["user", "assistant"]
    text: str = Field(..., min_length=1, max_length=1000)


class AIChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=500)
    air_quality: MeasuredAirQualityContext
    user_profile: Optional[UserProfileInput] = None
    conversation_history: Optional[List[ChatTurn]] = Field(default=[], max_length=10)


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


# ==========================================
# Indoor Air Quality Assistant Schemas
# ==========================================

class IndoorAnalysisRequest(BaseModel):
    city: str
    air_quality: MeasuredAirQualityContext
    room_type: str = Field(default="living", description="living, bedroom, kitchen, office, nursery")
    room_area_sqm: float = Field(default=25.0, description="Floor area in square meters")
    ceiling_height_m: float = Field(default=2.5, description="Ceiling height in meters")
    current_window_status: str = Field(default="closed", description="closed, cracked, wide_open")
    has_air_purifier: bool = Field(default=False)
    purifier_type: str = Field(default="none", description="none, basic_hepa, hepa_carbon, diy_box")
    cooking_source: str = Field(default="gas_stove", description="gas_stove, electric_induction, electric_coil, none")
    indoor_sources: List[str] = Field(
        default=["gas_stove", "cleaning_chemicals", "carpeting_dust"],
        description="Active indoor pollution sources"
    )
    persona_id: Optional[str] = "general"
    custom_concern: Optional[str] = None


class VentilationDecision(BaseModel):
    recommendation: str
    status_level: str
    badge_color: str
    action_summary: str
    outdoor_dependency_explanation: str
    optimal_ventilation_window: str
    worst_ventilation_window: str
    co2_management_advice: str


class IndoorPollutionSourceAssessment(BaseModel):
    source_name: str
    pollutants_released: str
    risk_level: str
    impact_description: str
    mitigation_action: str


class CookingCleaningHygiene(BaseModel):
    cooking_practices: List[str]
    cleaning_practices: List[str]
    products_to_avoid: List[str]
    safe_alternatives: List[str]


class FiltrationGuidance(BaseModel):
    recommended_ach: int
    recommended_cadr_m3h: int
    recommended_cadr_cfm: int
    filter_technology_recommendation: str
    placement_and_maintenance: List[str]
    ozone_ionizer_warning: str


class DustReductionProtocol(BaseModel):
    dusting_technique: str
    vacuuming_advice: str
    bedding_and_textiles: str
    humidity_sweet_spot: str
    action_checklist: List[str]


class LowCostImprovement(BaseModel):
    title: str
    cost_tier: str
    estimated_impact: str
    action_steps: str
    category: str


class IndoorAnalysisResponse(BaseModel):
    city: str
    room_type: str
    outdoor_aqi: Optional[int] = None
    outdoor_category: str
    prominent_pollutant: str
    overall_indoor_status: str
    ventilation_decision: VentilationDecision
    pollution_sources: List[IndoorPollutionSourceAssessment]
    cooking_cleaning: CookingCleaningHygiene
    filtration: FiltrationGuidance
    dust_reduction: DustReductionProtocol
    low_cost_improvements: List[LowCostImprovement]
    scientific_summary: str
    medical_disclaimer: str
    model_used: str
    is_ai_generated: bool


# ==========================================
# Green Mobility Advisor Schemas
# ==========================================

class GreenMobilityRequest(BaseModel):
    city: str
    air_quality: MeasuredAirQualityContext
    commute_distance_km: float = Field(default=8.0, description="Commute distance in km")
    travel_time_slot: str = Field(default="morning_rush", description="morning_rush, midday, evening_rush, night")
    route_type: str = Field(default="moderate_urban", description="busy_arterial, moderate_urban, dedicated_greenway")
    user_sensitivity: Optional[str] = Field(default="general", description="general, asthmatic, elderly, children, athlete")
    current_mode_used: Optional[str] = "solo_petrol_car"


class MobilityModeComparison(BaseModel):
    mode_id: str
    mode_name: str
    category: str
    icon: str
    travel_time_minutes: int
    carbon_emissions_kg: float
    co2_savings_vs_car_kg: float
    co2_savings_pct: str
    personal_exposure_level: str
    exposure_score: int
    exposure_color: str
    suitability_verdict: str
    exposure_rationale: str
    protective_action: str


class ActiveTravelAdvisory(BaseModel):
    walking_recommended: bool
    cycling_recommended: bool
    active_travel_verdict: str
    inhalation_rate_factor: str
    safe_corridor_conditions: str
    best_active_window: str


class GreenMobilityResponse(BaseModel):
    city: str
    outdoor_aqi: Optional[int] = None
    outdoor_category: str
    prominent_pollutant: str
    commute_distance_km: float
    travel_time_slot: str
    route_type: str
    modes_comparison: List[MobilityModeComparison]
    active_travel_advisory: ActiveTravelAdvisory
    exposure_vs_emission_paradox_explanation: str
    public_transit_guidance: List[str]
    carpooling_optimization_tips: List[str]
    cleanest_travel_summary: str
    medical_disclaimer: str
    model_used: str
    is_ai_generated: bool

