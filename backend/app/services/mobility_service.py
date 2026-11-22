"""
AirWise AI - Green Mobility Advisor & Exposure Comparison Service
Powered by Google Gemini 3.8 Flash via the official google-genai SDK.

Provides practical, scientifically grounded transportation suggestions:
1. Public transportation (Electric Metro, Subway, Commuter Rail, Electric Bus)
2. Carpooling & Shared Transit (Occupancy scaling, AC cabin recirculation vs draft)
3. Walking & Active Pedestrian Travel (Exposure risk, duration penalty, green corridor routing)
4. Cycling & Micro-Mobility (E-bike vs mechanical cycle, inhalation volume physics)
5. Lower-emission travel alternatives (Electric Vehicles, Multi-modal transit)

CRITICAL SAFETY DIRECTIVE:
Considers outdoor pollution exposure before recommending walking or cycling.
NEVER assumes low-emission transport always means lower personal pollution exposure.
Actively explains the Emission-vs-Exposure Paradox.
"""

import hashlib
import json
import time
from typing import Dict, Any, List, Optional
from google import genai
from google.genai import types
from google.genai.errors import APIError

from app.core.config import settings
from app.models.schemas import (
    GreenMobilityRequest,
    GreenMobilityResponse,
    MobilityModeComparison,
    ActiveTravelAdvisory
)

# In-memory cache for mobility recommendations
_MOBILITY_CACHE: Dict[str, Dict[str, Any]] = {}
MOBILITY_CACHE_TTL = 600  # 10 minutes

MOBILITY_MEDICAL_DISCLAIMER = (
    "Commuter Health Advisory: Green mobility guidance provides environmental carbon metrics "
    "and atmospheric inhalation exposure estimates. It does not replace medical advice or clinical "
    "exercise clearance. Individuals with cardiovascular, asthmatic, or pulmonary conditions should "
    "consult their healthcare specialist prior to engaging in strenuous outdoor active commuting."
)

MOBILITY_SYSTEM_INSTRUCTION = f"""You are AirWise Green Mobility Specialist, an expert in urban transportation planning, carbon footprint analysis, occupational exposure science, and human respiratory toxicology.
Your mission is to provide rigorous, practical, and honest transportation guidance that balances decarbonization with human personal exposure safety.

CRITICAL INSTRUCTIONS & EXPOSURE PHYSICS:
1. THE EMISSION VS. EXPOSURE PARADOX:
   - NEVER assume that zero-emission or low-emission transport always means lower personal pollution exposure!
   - You MUST explain this paradox explicitly:
     * Walking and cycling produce ZERO direct greenhouse gas emissions.
     * HOWEVER, active physical exertion increases human minute ventilation from resting (~12 Liters/minute) to 40-75 Liters/minute (a 3x to 6x surge in inhaled air volume).
     * Slower speeds mean longer outdoor exposure duration (e.g. an 8km walk takes ~90 mins vs 18 mins by train).
     * Therefore, walking or cycling along busy arterial roads, during peak traffic rush hours, or during elevated outdoor AQI (Moderate/Poor/Severe) can result in MUCH GREATER internal particulate and toxic soot deposition in lung alveoli than traveling in an air-conditioned electric metro or a car with recirculating cabin air filtration!
2. ACTIVE COMMUTE SAFETY THRESHOLDS:
   - When outdoor AQI is Poor (>200) or Unhealthy (>150): Walking and cycling are NOT recommended for daily commutes unless utilizing a segregated park greenway AND wearing a sealed N95/FFP2 certified respirator. Recommend electric metro or clean carpooling instead.
   - When outdoor AQI is Moderate (101-200): Walking/cycling is CONDITIONAL. Only advise if rerouted away from traffic arteries into green corridors, with intensity kept moderate.
   - When outdoor AQI is Good / Satisfactory (<=100): Walking and cycling are enthusiastically recommended for cardiovascular wellness and 100% emission reduction.
3. PUBLIC TRANSPORTATION:
   - High-capacity electric metro and subway trains represent the gold standard: massive carbon savings (80-85% vs solo petrol car) combined with clean, filtered carriage environments.
   - Electric buses offer 75-80% carbon reductions; note that waiting at roadside bus stops introduces brief particulate spikes.
4. CARPOOLING:
   - Carpooling (3-4 passengers sharing one ride) cuts per-person carbon emissions by 65-75%.
   - Practical cabin exposure rule: Ensure the vehicle cabin air filter is set to RECIRCULATE ('air recycle' mode), and close windows when idling behind heavy diesel trucks.
5. GROUNDED CALCULATION REFERENCE (Standard solo petrol car emits ~0.18 kg CO2/km):
   - Solo ICE Car: 0.18 kg CO2/km (0% savings)
   - Carpooling (4-up): 0.045 kg CO2/km (75% savings)
   - Electric Vehicle (EV): 0.040 kg CO2/km grid-average (78% savings)
   - Electric Bus: 0.035 kg CO2/km (81% savings)
   - Electric Metro/Subway: 0.028 kg CO2/km (84% savings)
   - Walking / Cycling: 0.000 kg CO2/km (100% savings)
6. SAFETY DISCLAIMER: Always include the commuter health advisory.

{MOBILITY_MEDICAL_DISCLAIMER}
"""


def _get_cache_key(req: GreenMobilityRequest) -> str:
    key_dict = {
        "city": req.city.strip().lower(),
        "aqi": req.air_quality.aqi_value,
        "cat": req.air_quality.category,
        "std": req.air_quality.aqi_standard,
        "distance": req.commute_distance_km,
        "slot": req.travel_time_slot,
        "route": req.route_type,
        "sensitivity": req.user_sensitivity
    }
    raw = json.dumps(key_dict, sort_keys=True)
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()


def _get_cached_mobility_advice(key: str) -> Optional[GreenMobilityResponse]:
    if key in _MOBILITY_CACHE:
        entry = _MOBILITY_CACHE[key]
        if time.time() < entry["expires_at"]:
            return entry["response"]
        else:
            del _MOBILITY_CACHE[key]
    return None


def _set_cached_mobility_advice(key: str, response: GreenMobilityResponse):
    _MOBILITY_CACHE[key] = {
        "response": response,
        "expires_at": time.time() + MOBILITY_CACHE_TTL
    }


def _generate_calibrated_mobility_advice(req: GreenMobilityRequest) -> GreenMobilityResponse:
    """
    Calibrated deterministic green mobility engine modeling emissions (kg CO2)
    and respiratory exposure risks based on ambient AQI, route corridor type,
    and minute ventilation dynamics.
    """
    aq = req.air_quality
    aqi = aq.aqi_value if aq.aqi_value is not None else 85
    cat = aq.category
    prominent = aq.prominent_pollutant or "PM2.5"
    city = req.city
    dist = req.commute_distance_km or 8.0
    slot = req.travel_time_slot or "morning_rush"
    route = req.route_type or "moderate_urban"
    sens = req.user_sensitivity or "general"

    # Base Car emissions: 0.18 kg CO2 per km
    base_car_co2 = round(dist * 0.18, 2)

    # Route factor: arterial traffic worsens outdoor exposure
    route_penalty = 15 if route == "busy_arterial" else 5 if route == "moderate_urban" else 0
    slot_penalty = 10 if "rush" in slot else 0

    # Sensitivity penalty
    is_sensitive = sens in ["asthmatic", "elderly", "children"]

    # 1. Mode: Electric Metro / Subway
    metro_co2 = round(dist * 0.028, 2)
    metro_savings_kg = round(base_car_co2 - metro_co2, 2)
    metro_savings_pct = f"{round((metro_savings_kg / max(base_car_co2, 0.01)) * 100)}%"
    metro_time = int(round(dist * 2.2 + 8))  # ~2.2 min/km + station wait
    metro_score = max(10, min(96, 92 - (aqi // 30)))
    metro = MobilityModeComparison(
        mode_id="metro_train",
        mode_name="Electric Metro / Rapid Rail",
        category="Public Transit",
        icon="Train",
        travel_time_minutes=metro_time,
        carbon_emissions_kg=metro_co2,
        co2_savings_vs_car_kg=metro_savings_kg,
        co2_savings_pct=metro_savings_pct,
        personal_exposure_level="Low",
        exposure_score=metro_score,
        exposure_color="emerald",
        suitability_verdict="Highly Recommended",
        exposure_rationale=(
            "Underground and elevated rapid transit cars feature high-volume mechanical HVAC filtration "
            "and isolated guideways that keep passengers shielded from street-level tailpipe exhaust plumes."
        ),
        protective_action="Wear a standard surgical or KF94 mask during peak underground crowd density."
    )

    # 2. Mode: Electric Bus
    bus_co2 = round(dist * 0.035, 2)
    bus_savings_kg = round(base_car_co2 - bus_co2, 2)
    bus_savings_pct = f"{round((bus_savings_kg / max(base_car_co2, 0.01)) * 100)}%"
    bus_time = int(round(dist * 3.5 + 10))
    bus_score = max(10, min(90, 80 - (aqi // 25) - (route_penalty // 2)))
    bus = MobilityModeComparison(
        mode_id="electric_bus",
        mode_name="Electric Transit Bus",
        category="Public Transit",
        icon="Bus",
        travel_time_minutes=bus_time,
        carbon_emissions_kg=bus_co2,
        co2_savings_vs_car_kg=bus_savings_kg,
        co2_savings_pct=bus_savings_pct,
        personal_exposure_level="Moderate" if aqi > 120 else "Low",
        exposure_score=bus_score,
        exposure_color="teal" if aqi <= 120 else "amber",
        suitability_verdict="Recommended",
        exposure_rationale=(
            "High passenger capacity cuts carbon dramatically. However, passenger doors opening at curbside "
            "stations allow momentary influx of diesel soot and street dust."
        ),
        protective_action="Sit toward the middle or rear of the bus, away from front doors; wear a mask at roadside stops."
    )

    # 3. Mode: Carpooling (3-4 Commuters)
    pool_co2 = round(dist * 0.045, 2)
    pool_savings_kg = round(base_car_co2 - pool_co2, 2)
    pool_savings_pct = f"{round((pool_savings_kg / max(base_car_co2, 0.01)) * 100)}%"
    pool_time = int(round(dist * 2.8 + 6))
    pool_score = max(10, min(92, 85 - (aqi // 35)))
    pool = MobilityModeComparison(
        mode_id="carpooling",
        mode_name="Carpooling (Shared Ride)",
        category="Shared Ride",
        icon="Users",
        travel_time_minutes=pool_time,
        carbon_emissions_kg=pool_co2,
        co2_savings_vs_car_kg=pool_savings_kg,
        co2_savings_pct=pool_savings_pct,
        personal_exposure_level="Low" if aqi <= 180 else "Moderate",
        exposure_score=pool_score,
        exposure_color="emerald" if aqi <= 180 else "amber",
        suitability_verdict="Recommended",
        exposure_rationale=(
            "Sharing a vehicle reduces per-capita emissions by 75%. Occupants are physically shielded inside "
            "the cabin with air conditioning filtration, avoiding direct outdoor ambient inhalation."
        ),
        protective_action="Ensure vehicle AC is switched to 'Recirculate' mode to prevent drawing dirty bumper-to-bumper exhaust into the cabin."
    )

    # 4. Mode: Cycling / E-Bike
    cycle_co2 = 0.0
    cycle_savings_kg = base_car_co2
    cycle_savings_pct = "100%"
    cycle_time = int(round(dist * 3.2))  # ~18-20 km/h

    # Cycling exposure computation:
    # Heavy exertion = 4x minute ventilation!
    cycle_base_score = 100 - int(aqi * 0.35) - route_penalty - slot_penalty
    if aqi > 200:
        cycle_exposure_lvl = "Very High"
        cycle_color = "red"
        cycle_verdict = "Avoid / High Respiratory Inhalation Risk"
    elif aqi > 100 or route == "busy_arterial":
        cycle_exposure_lvl = "High"
        cycle_color = "amber"
        cycle_verdict = "Conditional (Mask & Greenway Mandatory)"
    else:
        cycle_exposure_lvl = "Low"
        cycle_color = "emerald"
        cycle_verdict = "Highly Recommended"

    cycle = MobilityModeComparison(
        mode_id="cycling",
        mode_name="Bicycle / E-Bike Commute",
        category="Active Travel",
        icon="Bike",
        travel_time_minutes=cycle_time,
        carbon_emissions_kg=cycle_co2,
        co2_savings_vs_car_kg=cycle_savings_kg,
        co2_savings_pct=cycle_savings_pct,
        personal_exposure_level=cycle_exposure_lvl,
        exposure_score=max(12, min(95, cycle_base_score)),
        exposure_color=cycle_color,
        suitability_verdict=cycle_verdict,
        exposure_rationale=(
            f"Zero direct emissions, but cycling increases minute ventilation to 45-70 L/min (4x resting rate). "
            f"On roadways with AQI {aqi} ({cat}) or arterial traffic, deep alveolar deposition of {prominent} "
            f"is significantly higher than sitting in a car or train."
        ),
        protective_action=(
            "Reroute along residential greenways set back at least 50m from multi-lane corridors. "
            "Wear a certified N95 respirator if riding during traffic hours."
        )
    )

    # 5. Mode: Walking
    walk_co2 = 0.0
    walk_savings_kg = base_car_co2
    walk_savings_pct = "100%"
    walk_time = int(round(dist * 12.0))  # ~5 km/h

    # Walking exposure computation: prolonged duration penalty!
    walk_base_score = 100 - int(aqi * 0.30) - (route_penalty // 2) - (15 if dist > 4 else 0)
    if aqi > 200 or dist > 6.0:
        walk_exposure_lvl = "High"
        walk_color = "red"
        walk_verdict = "Not Recommended for Long Distance" if dist > 6 else "Avoid High Pollution Inhalation"
    elif aqi > 100:
        walk_exposure_lvl = "Moderate"
        walk_color = "amber"
        walk_verdict = "Recommended for Short Trips Only (<3km)"
    else:
        walk_exposure_lvl = "Low"
        walk_color = "emerald"
        walk_verdict = "Highly Recommended (Health Bonus)"

    walk = MobilityModeComparison(
        mode_id="walking",
        mode_name="Walking / Pedestrian Commute",
        category="Active Travel",
        icon="Footprints",
        travel_time_minutes=walk_time,
        carbon_emissions_kg=walk_co2,
        co2_savings_vs_car_kg=walk_savings_kg,
        co2_savings_pct=walk_savings_pct,
        personal_exposure_level=walk_exposure_lvl,
        exposure_score=max(15, min(95, walk_base_score)),
        exposure_color=walk_color,
        suitability_verdict=walk_verdict,
        exposure_rationale=(
            f"100% emission reduction, but walking {dist}km requires ~{walk_time} minutes of continuous outdoor exposure. "
            f"Under current outdoor AQI {aqi}, prolonged cumulative inhalation of fine {prominent} particulates can cause airway irritation."
        ),
        protective_action="Choose tree-lined interior streets. Keep walking trips under 3km when AQI exceeds 100."
    )

    # 6. Mode: Electric Vehicle (EV)
    ev_co2 = round(dist * 0.040, 2)
    ev_savings_kg = round(base_car_co2 - ev_co2, 2)
    ev_savings_pct = f"{round((ev_savings_kg / max(base_car_co2, 0.01)) * 100)}%"
    ev_time = int(round(dist * 2.8 + 4))
    ev = MobilityModeComparison(
        mode_id="electric_vehicle",
        mode_name="Electric Vehicle (EV)",
        category="Lower-Emission",
        icon="Zap",
        travel_time_minutes=ev_time,
        carbon_emissions_kg=ev_co2,
        co2_savings_vs_car_kg=ev_savings_kg,
        co2_savings_pct=ev_savings_pct,
        personal_exposure_level="Low",
        exposure_score=max(20, min(95, 90 - (aqi // 35))),
        exposure_color="emerald",
        suitability_verdict="Recommended Alternative",
        exposure_rationale="Zero tailpipe emissions at point of use. Advanced HEPA/cabin filtration protects occupants from exterior roadway smog.",
        protective_action="Maintain cabin air filters with annual activated carbon HEPA replacements."
    )

    # 7. Benchmark: Solo Petrol/Diesel ICE Car
    car_time = int(round(dist * 2.8 + 4))
    car = MobilityModeComparison(
        mode_id="solo_petrol_car",
        mode_name="Solo Petrol / Diesel Car (Benchmark)",
        category="Private Motorized",
        icon="Car",
        travel_time_minutes=car_time,
        carbon_emissions_kg=base_car_co2,
        co2_savings_vs_car_kg=0.0,
        co2_savings_pct="0% (Baseline)",
        personal_exposure_level="Low" if aqi <= 150 else "Moderate",
        exposure_score=max(15, min(85, 80 - (aqi // 35))),
        exposure_color="amber" if aqi > 150 else "teal",
        suitability_verdict="High Carbon Impact",
        exposure_rationale="Driver is partially shielded by cabin filter, but generates highest direct tailpipe exhaust, driving urban smog.",
        protective_action="Switch to public transit or carpooling to reduce community toxic emissions."
    )

    # Active Travel Advisory
    walking_rec = aqi <= 150 and dist <= 4.0 and not (is_sensitive and aqi > 100)
    cycling_rec = aqi <= 150 and not (is_sensitive and aqi > 100) and route != "busy_arterial"

    if aqi > 200:
        active_verdict = f"Unfavorable: Outdoor AQI in {city} is {aqi} ({cat}). Active commuting poses severe respiratory particulate deposition."
        inhalation_factor = "3.8x to 5.2x higher particulate deposition rate during cycling/walking compared to resting cabin passengers"
    elif aqi > 100:
        active_verdict = f"Conditional / Caution: Outdoor AQI is {aqi} ({cat}). Safe only on segregated greenways with moderate pace."
        inhalation_factor = "2.5x to 3.5x increased minute ventilation elevates soot intake along traffic corridors"
    else:
        active_verdict = f"Favorable: Outdoor AQI is {aqi} ({cat}). Active travel is safe, healthy, and zero-carbon."
        inhalation_factor = "Normal exercise respiratory uptake within safe atmospheric exposure limits"

    active_advisory = ActiveTravelAdvisory(
        walking_recommended=walking_rec,
        cycling_recommended=cycling_rec,
        active_travel_verdict=active_verdict,
        inhalation_rate_factor=inhalation_factor,
        safe_corridor_conditions=(
            "Segregated park greenways or residential roads with tree canopies set back >50 meters from "
            "multi-lane highways. Avoid cycling directly behind heavy commercial vehicles."
        ),
        best_active_window=(
            "06:30 - 08:30 AM or 12:30 - 15:30 PM (Avoid morning rush hour 08:30-10:00 & evening inversion 18:30-21:00)"
        )
    )

    paradox_explanation = (
        "THE EMISSION VS. PERSONAL EXPOSURE PARADOX: "
        "A common misconception is that choosing zero-emission transport (walking or cycling) automatically guarantees "
        "the cleanest personal breathing air. In reality, active physical exertion elevates minute ventilation from "
        "resting (~12 L/min) to 45-75 L/min. When commuting along high-traffic corridors during moderate-to-poor air quality, "
        "a cyclist or pedestrian directly inhales up to 400% more fine particulate matter (PM2.5), black carbon soot, "
        "and nitrogen dioxide deep into their lung alveoli than a passenger inside an electric metro or a car operating "
        "with internal AC recirculation. Therefore, transit decisions must balance community decarbonization with personal exposure protection."
    )

    public_transit_guidance = [
        "Underground Electric Metro is the #1 transit choice: it cuts carbon by ~85% while isolating passengers in filtered carriages away from street exhaust.",
        "When taking the bus, stand back at least 3 meters from the curb while awaiting arrivals to avoid direct tailpipe plumes from pulling-in vehicles.",
        "During peak crowded transit hours, a lightweight KN95 or surgical mask offers dual protection against viral droplets and station dust."
    ]

    carpooling_tips = [
        "Ensure the vehicle's HVAC ventilation system is set to 'Air Recirculation' rather than drawing in fresh outside traffic fumes.",
        "Do not roll windows down when decelerating at red lights or queueing behind diesel trucks and older buses.",
        "Consolidate daily office commutes: pooling 4 colleagues saves up to ~1.4 kg of direct CO2 exhaust per person daily.",
        "Check that the vehicle cabin air filter (pollen/HEPA filter) has been replaced within the past 12 months."
    ]

    cleanest_summary = (
        f"For this {dist}km commute in {city} (AQI {aqi} {cat}): Electric Metro/Rapid Rail provides the optimum balance, "
        f"saving {metro_savings_kg} kg CO2 ({metro_savings_pct}) while maintaining the lowest personal pollution exposure (Score: {metro_score}/100). "
        + ("Active cycling/walking should be deferred or masked due to elevated ambient particulate levels." if not cycling_rec else
           "Active cycling is favorable if routed through greenway corridors.")
    )

    return GreenMobilityResponse(
        city=city,
        outdoor_aqi=aqi,
        outdoor_category=cat,
        prominent_pollutant=prominent,
        commute_distance_km=dist,
        travel_time_slot=slot,
        route_type=route,
        modes_comparison=[metro, bus, pool, cycle, walk, ev, car],
        active_travel_advisory=active_advisory,
        exposure_vs_emission_paradox_explanation=paradox_explanation,
        public_transit_guidance=public_transit_guidance,
        carpooling_optimization_tips=carpooling_tips,
        cleanest_travel_summary=cleanest_summary,
        medical_disclaimer=MOBILITY_MEDICAL_DISCLAIMER,
        model_used="AirWise Calibrated Decarbonization & Exposure Engine",
        is_ai_generated=False
    )


def _build_mobility_prompt(req: GreenMobilityRequest) -> str:
    aq = req.air_quality
    dist = req.commute_distance_km
    slot = req.travel_time_slot
    route = req.route_type
    sens = req.user_sensitivity or "general"
    base_car_co2 = round(dist * 0.18, 2)

    return f"""MEASURED OUTDOOR AIR TELEMETRY:
- City/Station: {req.city} ({aq.region or 'India / World'})
- Outdoor AQI: {aq.aqi_value} ({aq.category}) [Standard: {aq.aqi_standard}]
- Prominent Pollutant: {aq.prominent_pollutant or 'PM2.5'}
- Concentrations: {json.dumps(aq.pollutants)}

COMMUTE PROFILE:
- Commute Distance: {dist} km one-way
- Travel Time Slot: {slot} (e.g. morning rush, midday, evening rush)
- Route Type: {route} (e.g. busy arterial corridor vs greenway)
- Commuter Sensitivity: {sens} (e.g. asthmatic, athlete, general public)
- Solo Petrol Car Baseline Emissions: {base_car_co2} kg CO2

TASK:
Produce a comprehensive Green Mobility and Exposure assessment complying strictly with the JSON schema:
1. Mode Comparisons:
   Provide comparative metrics for:
   - Electric Metro / Rapid Rail
   - Electric Transit Bus
   - Carpooling (Shared Ride 3-4 occupants)
   - Cycling / E-Bike
   - Walking / Pedestrian
   - Electric Vehicle (EV)
   - Solo Petrol/Diesel Car (Baseline)
   For each mode include: travel time, direct CO2 emissions (kg), CO2 savings vs solo car, personal exposure level (Low/Moderate/High/Very High), exposure score (0-100), suitability verdict, exposure rationale, and protective actions.
2. Crucial Exposure Physics:
   EXPLICITLY address the Emission vs Exposure Paradox: Explain why active travel (cycling/walking) produces 0 emissions, but increased minute ventilation (3x-5x breathing volume) means a cyclist on an arterial road or high AQI day inhales far more toxic particulates into deep lungs than a person in a filtered metro or car cabin!
3. Active Travel Advisory:
   Determine if walking and cycling are safe or should be avoided/cautioned based on outdoor AQI ({aq.aqi_value}) and route type ({route}). Specify safe corridor conditions and best active windows.
4. Actionable Guidance:
   Provide specific bulleted recommendations for public transit, carpooling cabin air hygiene, and an overall cleanest travel summary.
"""


async def generate_green_mobility_advice(req: GreenMobilityRequest) -> GreenMobilityResponse:
    """
    Generate contextual green mobility advice using Google Gemini (gemini-3.8-flash)
    with automated fallback to calibrated decarbonization and exposure engine.
    """
    cache_key = _get_cache_key(req)
    cached = _get_cached_mobility_advice(cache_key)
    if cached:
        return cached

    api_key = settings.GEMINI_API_KEY.strip()
    model_name = settings.GEMINI_MODEL.strip() or "gemini-3.8-flash"

    # If no Gemini API key configured, use calibrated engine
    if not api_key:
        fallback = _generate_calibrated_mobility_advice(req)
        _set_cached_mobility_advice(cache_key, fallback)
        return fallback

    prompt = _build_mobility_prompt(req)

    try:
        client = genai.Client(api_key=api_key, http_options={"timeout": 30})
        config = types.GenerateContentConfig(
            system_instruction=MOBILITY_SYSTEM_INSTRUCTION,
            temperature=0.2,
            response_mime_type="application/json",
            response_schema=GreenMobilityResponse
        )

        response = await client.aio.models.generate_content(
            model=model_name,
            contents=prompt,
            config=config
        )

        response_text = response.text
        parsed_json = json.loads(response_text)
        result = GreenMobilityResponse.model_validate(parsed_json)
        result.is_ai_generated = True
        result.model_used = f"Google Gemini ({model_name})"
        result.outdoor_aqi = req.air_quality.aqi_value
        result.outdoor_category = req.air_quality.category
        result.prominent_pollutant = req.air_quality.prominent_pollutant or "PM2.5"

        _set_cached_mobility_advice(cache_key, result)
        return result

    except APIError as e:
        print(f"[Mobility Service] Gemini API error: {e}. Falling back to calibrated engine.")
    except Exception as e:
        print(f"[Mobility Service] Unexpected mobility generation error: {e}. Falling back to calibrated engine.")

    fallback = _generate_calibrated_mobility_advice(req)
    _set_cached_mobility_advice(cache_key, fallback)
    return fallback
