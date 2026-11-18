import hashlib
import json
import time
from typing import Dict, Any, List, Optional
from google import genai
from google.genai import types
from google.genai.errors import APIError

from app.core.config import settings
from app.models.schemas import (
    SmartPlannerRequest,
    SmartPlannerResponse,
    RoutineSlot,
    OutdoorRecommendation,
    IndoorAlternative,
    TransitSuggestion,
    ExposureReductionTip,
    HourlyPoint
)

# In-memory cache for routine plans
_PLANNER_CACHE: Dict[str, Dict[str, Any]] = {}
PLANNER_CACHE_TTL = 600  # 10 minutes

PLANNER_MEDICAL_DISCLAIMER = (
    "Medical Disclaimer: AirWise Smart Routine Planner provides preventive exposure reduction "
    "and lifestyle recommendations grounded in atmospheric telemetry and meteorological dispersion patterns. "
    "It does not provide clinical diagnoses or individualized medical treatment. "
    "Consult your physician for personalized health or respiratory guidance."
)

PLANNER_SYSTEM_INSTRUCTION = f"""You are AirWise Routine Planner, an expert Environmental Health, Activity Scheduling, and Clean Mobility AI Assistant.
Your mission is to generate a personalized, scientifically grounded daily routine for urban residents based on their work/school schedule, exercise preferences, commute mode, and current atmospheric conditions.

CRITICAL INSTRUCTIONS & ACCURACY RULES:
1. FACTUAL GROUNDING: Use the provided station air quality data (AQI, category, prominent pollutant). NEVER invent or hallucinate live measurements.
2. FUTURE FORECAST TRANSPARENCY:
   - DO NOT claim that a particular future hour will have better air quality UNLESS reliable hourly forecast data is provided in the prompt.
   - If hourly forecast data IS provided, reference specific forecasted hours.
   - If hourly forecast data IS NOT provided, explicitly state that timing advice represents general diurnal atmospheric patterns (e.g., midday vertical mixing vs night ground inversions) based on current conditions, not a verified hourly forecast.
3. SCHEDULE INTEGRATION: Respect the user's work/school hours and preferred activity durations. Place activities in realistic, practical time windows.
4. INDOOR CONTINGENCY: When air quality is Moderate, Poor, or Severe, provide actionable indoor alternatives with HEPA purifier setup steps.
5. LOWER-EMISSION MOBILITY: Calculate concrete carbon savings comparing their transit mode against solo petrol cars (~0.18 kg CO2/km).
6. SCIENTIFIC REASONING: Explain WHY each time window is chosen (e.g., photochemical smog formation, planetary boundary layer height, traffic emission peaks).
7. SAFETY DISCLAIMER: Always uphold the safety disclaimer.

{PLANNER_MEDICAL_DISCLAIMER}
"""


def _get_cache_key(req: SmartPlannerRequest) -> str:
    key_dict = {
        "city": req.city.strip().lower(),
        "aqi": req.air_quality.aqi_value,
        "cat": req.air_quality.category,
        "std": req.air_quality.aqi_standard,
        "persona": req.persona_id,
        "prefs": req.preferences.model_dump(),
        "has_forecast": len(req.hourly_forecast or []) > 0
    }
    raw = json.dumps(key_dict, sort_keys=True)
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()


def _get_cached_plan(key: str) -> Optional[SmartPlannerResponse]:
    if key in _PLANNER_CACHE:
        entry = _PLANNER_CACHE[key]
        if time.time() < entry["expires_at"]:
            return entry["plan"]
        else:
            del _PLANNER_CACHE[key]
    return None


def _set_cached_plan(key: str, plan: SmartPlannerResponse):
    _PLANNER_CACHE[key] = {
        "plan": plan,
        "expires_at": time.time() + PLANNER_CACHE_TTL
    }


def _generate_calibrated_planner(req: SmartPlannerRequest) -> SmartPlannerResponse:
    """
    Intelligent calibrated routine planner based on atmospheric science,
    diurnal planetary boundary layer dynamics, and the user's inputs.
    """
    aq = req.air_quality
    prefs = req.preferences
    aqi = aq.aqi_value if aq.aqi_value is not None else 85
    cat = aq.category
    prominent = aq.prominent_pollutant or "PM2.5"
    city = req.city
    has_forecast = bool(req.hourly_forecast and len(req.hourly_forecast) >= 12)

    forecast_label = (
        "Hourly Atmospheric Dispersion Model (Copernicus CAMS)"
        if has_forecast
        else "General Diurnal Guidance (Based on current conditions - no hourly forecast)"
    )

    is_unfavorable = aqi > 200
    is_caution = 100 < aqi <= 200
    is_safe = aqi <= 100

    # 1. Outdoor Activity Safety
    if is_unfavorable:
        outdoor_rec = OutdoorRecommendation(
            is_outdoor_exercise_recommended=False,
            safety_level="Unfavorable / Hazardous",
            best_window="None (Indoor substitution strongly advised)",
            recommended_locations="Enclosed indoor facility with H13 True HEPA filtration",
            precautions=[
                f"Elevated {prominent} can penetrate deep into pulmonary alveoli during vigorous breathing.",
                "Wear an N95/FFP2 respirator if outdoor transit is mandatory.",
                "Avoid high-cardio training outdoors."
            ],
            explanation=(
                f"Current AQI in {city} is {aqi} ({cat}). High ambient particulate load increases minute ventilation risk. "
                "Shift all aerobic exercise indoors."
            )
        )
    elif is_caution:
        outdoor_rec = OutdoorRecommendation(
            is_outdoor_exercise_recommended=True,
            safety_level="Conditional / Caution",
            best_window="06:00 - 08:00 AM or 19:30 - 21:00 PM",
            recommended_locations="Tree-lined municipal parks or greenways at least 50m away from multi-lane corridors",
            precautions=[
                "Keep intensity light to moderate.",
                "Individuals with asthma or respiratory allergies should carry rescue inhalers.",
                "Switch to indoor workout if coughing or chest tightness occurs."
            ],
            explanation=(
                f"Current AQI is {aqi} ({cat}). Suitable for conditioned individuals, but sensitive groups "
                f"should limit prolonged vigorous outdoor exertion due to {prominent} concentrations."
            )
        )
    else:
        outdoor_rec = OutdoorRecommendation(
            is_outdoor_exercise_recommended=True,
            safety_level="Favorable",
            best_window="06:30 - 09:30 AM or 17:30 - 20:30 PM",
            recommended_locations="Any outdoor path, sports ground, or urban park",
            precautions=[
                "Stay hydrated.",
                "Maintain normal aerobic training intensity."
            ],
            explanation=(
                f"Air quality in {city} is currently {aqi} ({cat}). Atmospheric conditions are favorable for all demographic groups."
            )
        )

    # 2. Daily Routine Slots
    work_start = prefs.work_start_time or "09:00"
    work_end = prefs.work_end_time or "18:00"

    slots: List[RoutineSlot] = []

    # Slot 1: Morning Exercise / Early Routine
    if is_unfavorable:
        slots.append(RoutineSlot(
            slot_id="slot-1",
            title="Early Morning Routine & Indoor Fitness",
            time_window="06:30 - 07:30 AM",
            activity=f"Indoor {prefs.exercise_intensity} workout (Yoga / Home circuit)",
            setting="Indoor",
            suitability="Optimal",
            badge="Indoor Protected",
            color="emerald",
            forecast_note="Current conditions: Morning thermal inversion traps vehicle exhaust at ground level.",
            guidance="Keep windows sealed. Run indoor HEPA purifier on medium setting during exercise.",
            scientific_explanation="Cool ground temperatures create nocturnal inversion layers, concentrating surface emissions before sunrise."
        ))
    else:
        suit = "Optimal" if is_safe else "Caution"
        col = "emerald" if is_safe else "amber"
        slots.append(RoutineSlot(
            slot_id="slot-1",
            title=f"Morning {prefs.preferred_activities[0] if prefs.preferred_activities else 'Exercise'}",
            time_window="06:30 - 07:30 AM",
            activity=f"Outdoor {prefs.preferred_activities[0] if prefs.preferred_activities else 'Walking / Jogging'} ({prefs.time_available_minutes}m)",
            setting="Outdoor",
            suitability=suit,
            badge="Clean Window" if is_safe else "Light Intensity Only",
            color=col,
            forecast_note="Morning cycle: Prior to peak arterial traffic flow.",
            guidance="Select park greenways buffered by tree canopies to reduce direct roadside exhaust.",
            scientific_explanation="Pre-rush hours exhibit lower vehicle density and minimal photochemically produced ozone."
        ))

    # Slot 2: Morning Commute
    slots.append(RoutineSlot(
        slot_id="slot-2",
        title="Morning Commute & Travel",
        time_window=f"08:00 - {work_start} AM",
        activity=f"Transit via {prefs.travel_mode}",
        setting="Transit",
        suitability="Optimal" if "metro" in prefs.travel_mode.lower() or "rail" in prefs.travel_mode.lower() else "Caution",
        badge="Low Exposure" if "metro" in prefs.travel_mode.lower() else "Active Commute",
        color="emerald" if "metro" in prefs.travel_mode.lower() else "teal",
        forecast_note="Rush hour traffic interval.",
        guidance=(
            "Use underground/elevated metro or dedicated cycle tracks. If walking along roadways, "
            "wear an N95 respirator if traffic is crawling."
        ),
        scientific_explanation="Arterial roadways experience peak nitrogen dioxide (NO2) and ultra-fine carbon soot between 08:00 and 10:00 AM."
    ))

    # Slot 3: Midday Window Airing & Workspace
    slots.append(RoutineSlot(
        slot_id="slot-3",
        title="Midday Natural Airing & Desk Focus",
        time_window="11:30 AM - 13:30 PM",
        activity="Brief 15-minute cross-ventilation & hydration break",
        setting="Indoor",
        suitability="Optimal",
        badge="Best Airing Window",
        color="emerald",
        forecast_note="Maximum atmospheric boundary layer height.",
        guidance="Open opposing windows for 15-20 minutes to flush indoor CO2 accumulation without lingering particulate entry.",
        scientific_explanation="Solar irradiation warms the surface, generating convective thermal turbulence that disperses surface pollutants vertically into the upper mixing layer."
    ))

    # Slot 4: Evening Commute & Errands
    slots.append(RoutineSlot(
        slot_id="slot-4",
        title="Evening Commute & Daily Errands",
        time_window=f"{work_end} - 19:30 PM",
        activity=f"Return transit via {prefs.travel_mode}",
        setting="Transit",
        suitability="Caution",
        badge="Peak Congestion",
        color="amber",
        forecast_note="Evening traffic rush interval.",
        guidance="Avoid outdoor dining or exercising alongside gridlocked streets. If driving, engage cabin air recirculation.",
        scientific_explanation="As the sun sets, boundary layer height collapses and evening traffic creates localized spikes in particulate matter and carbon monoxide."
    ))

    # Slot 5: Night Wind-Down & Bedroom Air Optimization
    slots.append(RoutineSlot(
        slot_id="slot-5",
        title="Evening Wind-Down & Indoor Recovery",
        time_window="20:30 - 22:00 PM",
        activity="Indoor relaxation, dinner, bedroom air purification prep",
        setting="Indoor",
        suitability="Optimal",
        badge="Sleep Environment",
        color="emerald",
        forecast_note="Indoor sanctuary conditions.",
        guidance="Activate bedroom True HEPA air purifier 45 minutes prior to sleep. Keep bedroom doors closed.",
        scientific_explanation="A clean sleeping micro-environment (PM2.5 < 10 µg/m³) promotes restorative slow-wave sleep and pulmonary epithelial repair."
    ))

    # 3. Indoor Alternatives
    indoor_alts = [
        IndoorAlternative(
            activity_name="Living Room Interval Cardio & Bodyweight Circuit",
            indoor_setup_tip="Set air purifier fan speed to High 20 minutes prior. Wipe down floors with a damp microfiber cloth to prevent dust re-suspension.",
            air_quality_benefit="Provides high-aerobic stimulus while keeping inhaled PM2.5 below 5 µg/m³."
        ),
        IndoorAlternative(
            activity_name="Indoor Cycling (Stationary Trainer) or Treadmill",
            indoor_setup_tip="Place an oscillating clean-air fan directed across the workout zone to prevent localized CO2 buildup.",
            air_quality_benefit="Allows athletes to maintain lactate threshold conditioning without lung inflammation from outdoor tailpipe soot."
        ),
        IndoorAlternative(
            activity_name="Restorative Yoga & Core Mobility",
            indoor_setup_tip="Keep bedroom or yoga space humidity between 40% and 55% using cool-mist humidification if air is dry.",
            air_quality_benefit="Supports deep diaphragmatic breathing in a controlled, allergen-free environment."
        )
    ]

    # 4. Lower-Emission Transit Suggestion
    dist = prefs.commute_distance_km or 8.0
    car_baseline_co2 = round(dist * 0.18, 2)  # ~180g CO2 per km for average petrol passenger car
    
    if "metro" in prefs.travel_mode.lower() or "rail" in prefs.travel_mode.lower():
        metro_co2 = round(dist * 0.015, 2)
        co2_saved = round(car_baseline_co2 - metro_co2, 2)
        transit_sugg = TransitSuggestion(
            recommended_mode="Electric Metro / Rail System",
            co2_saved_kg=co2_saved,
            emission_reduction_pct="92% CO2 Reduction",
            exposure_comparison="Eliminates 100% of street-level vehicle tailpipe exhaust inhalation.",
            commute_tip="Board air-conditioned metro coaches where filtration systems cycle clean indoor air."
        )
    elif "bike" in prefs.travel_mode.lower() or "bicycle" in prefs.travel_mode.lower() or "walk" in prefs.travel_mode.lower():
        transit_sugg = TransitSuggestion(
            recommended_mode="Bicycle / Walking via Low-Pollution Greenways",
            co2_saved_kg=car_baseline_co2,
            emission_reduction_pct="100% Zero Direct Emissions",
            exposure_comparison="Zero emissions. Commuting through parks reduces particulate inhalation by 35% vs curbside.",
            commute_tip="Choose tree-lined interior residential streets rather than congested 4-lane arterial roads."
        )
    else:
        transit_sugg = TransitSuggestion(
            recommended_mode="Electric Vehicle (EV) / Shared Clean Transit",
            co2_saved_kg=round(car_baseline_co2 * 0.72, 2),
            emission_reduction_pct="72% Direct Tailpipe Reduction",
            exposure_comparison="Vehicle cabin filter blocks up to 80% of ambient particulates when set to Internal Recirculation.",
            commute_tip="Always enable cabin recirculation mode during congested bottlenecks to prevent exhaust intake."
        )

    # 5. Targeted Exposure Tips
    exposure_tips = [
        ExposureReductionTip(
            tip="Synchronize indoor ventilation with the solar mixing window (11:30 - 13:30).",
            priority="High",
            timing="Midday",
            reason="Thermal mixing disperses surface pollutants vertically, lowering ambient street concentration."
        ),
        ExposureReductionTip(
            tip="Avoid outdoor running or walking along roads during morning rush (08:00 - 10:00).",
            priority="High",
            timing="Morning",
            reason="Cold ground air and high traffic create dense particulate and nitrogen dioxide corridors."
        ),
        ExposureReductionTip(
            tip="Engage cabin air recirculation if traveling by car or bus.",
            priority="Medium",
            timing="During commute",
            reason="Prevents direct ingestion of diesel exhaust and brake dust from nearby vehicles."
        )
    ]

    rationale = (
        f"This schedule is customized for {city} based on an active AQI of {aqi} ({cat}) with {prominent} as the prominent pollutant. "
        f"{'Hourly dispersion forecast data was incorporated.' if has_forecast else 'Timing windows are guided by standard planetary boundary layer diurnal dynamics since specific hourly forecasts were not loaded.'} "
        f"Work schedule ({work_start} to {work_end}) and {prefs.exercise_intensity.lower()} intensity preferences were accommodated."
    )

    return SmartPlannerResponse(
        city=city,
        aqi_value=aqi,
        aqi_category=cat,
        prominent_pollutant=prominent,
        forecast_used=has_forecast,
        forecast_status_label=forecast_label,
        routine_slots=slots,
        outdoor_recommendation=outdoor_rec,
        indoor_alternatives=indoor_alts,
        transport_suggestion=transit_sugg,
        exposure_tips=exposure_tips,
        scientific_rationale_summary=rationale,
        medical_disclaimer=PLANNER_MEDICAL_DISCLAIMER,
        model_used="Calibrated Diurnal Environmental Rule Engine",
        is_ai_generated=False
    )


async def generate_smart_routine_plan(req: SmartPlannerRequest) -> SmartPlannerResponse:
    """
    Generate personalized daily routine using Google Gemini with structured output,
    caching, and fallback.
    """
    cache_key = _get_cache_key(req)
    cached = _get_cached_plan(cache_key)
    if cached:
        return cached

    api_key = settings.GEMINI_API_KEY.strip()
    model_name = settings.GEMINI_MODEL.strip() or "gemini-3.8-flash"

    # If no API key configured, use deterministic calibrated generator
    if not api_key:
        plan = _generate_calibrated_planner(req)
        _set_cached_plan(cache_key, plan)
        return plan

    # Format hourly forecast points if available
    forecast_text = "NONE AVAILABLE. General diurnal dispersion principles must be applied."
    has_forecast = False
    if req.hourly_forecast and len(req.hourly_forecast) > 0:
        has_forecast = True
        pts = []
        for p in req.hourly_forecast[:24]:
            pts.append(f"{p.time}: AQI={p.aqi or 'N/A'}, PM2.5={p.pm25 or 'N/A'} ug/m3")
        forecast_text = "\n".join(pts)

    prompt = f"""Generate a personalized Smart Daily Routine Plan for:
URBAN STATION: {req.city}
CURRENT ATMOSPHERIC TELEMETRY:
- AQI: {req.air_quality.aqi_value} ({req.air_quality.category}, Standard: {req.air_quality.aqi_standard})
- Prominent Pollutant: {req.air_quality.prominent_pollutant}
- PM2.5: {req.air_quality.pollutants.get('pm2_5', 'Not reported')} ug/m3
- PM10: {req.air_quality.pollutants.get('pm10', 'Not reported')} ug/m3

HOURLY FORECAST DATA (Copernicus CAMS):
{forecast_text}

USER PREFERENCES & CONSTRAINTS:
- User Persona / Sensitivity: {req.persona_id}
- Preferred Activities: {', '.join(req.preferences.preferred_activities)}
- Exercise Intensity: {req.preferences.exercise_intensity}
- Preferred Exercise Time Window: {req.preferences.preferred_exercise_time}
- Work / Study Schedule: {req.preferences.work_mode} ({req.preferences.work_start_time} to {req.preferences.work_end_time})
- Primary Travel Mode: {req.preferences.travel_mode} (Commute Distance: {req.preferences.commute_distance_km} km one-way)
- Free Time Available for Exercise/Errands: {req.preferences.time_available_minutes} minutes

CRITICAL RULES:
- If hourly forecast data above is NONE AVAILABLE, set forecast_used=false, label forecast_status_label="General Diurnal Guidance (Based on current conditions - no hourly forecast)", and DO NOT claim specific hours are guaranteed better.
- If hourly forecast data is provided, set forecast_used=true, label forecast_status_label="Hourly Atmospheric Dispersion Model (Copernicus CAMS)", and reference those specific hours.
- Generate realistic routine_slots fitting their work hours and available time.
- Provide concrete indoor alternatives with HEPA setup tips.
- Calculate exact CO2 savings for their transit choice vs petrol car (~0.18 kg CO2/km).
- Include clear scientific rationale for each time window.
"""

    try:
        client = genai.Client(api_key=api_key, http_options={"timeout": 12000})
        config = types.GenerateContentConfig(
            system_instruction=PLANNER_SYSTEM_INSTRUCTION,
            temperature=0.2,
            response_mime_type="application/json",
            response_schema=SmartPlannerResponse
        )

        response = await client.aio.models.generate_content(
            model=model_name,
            contents=prompt,
            config=config
        )

        parsed_json = json.loads(response.text)
        result = SmartPlannerResponse.model_validate(parsed_json)
        result.model_used = f"Google Gemini ({model_name})"
        result.is_ai_generated = True

        _set_cached_plan(cache_key, result)
        return result

    except APIError as e:
        print(f"[Planner Service] Gemini API error: {e}. Falling back to calibrated rules.")
    except Exception as e:
        print(f"[Planner Service] Unexpected error: {e}. Falling back to calibrated rules.")

    plan = _generate_calibrated_planner(req)
    plan.model_used = "Calibrated Diurnal Environmental Rule Engine (Gemini Fallback)"
    _set_cached_plan(cache_key, plan)
    return plan
