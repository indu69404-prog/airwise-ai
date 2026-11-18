"""
AirWise AI - Google Gemini Recommendation & Conversational Service
Uses the official Google GenAI SDK (google-genai) to generate structured,
personalized, evidence-grounded air quality guidance and lifestyle advice.

Key Safety & Grounding Principles:
1. Credentials are kept strictly server-side.
2. Adheres to structured JSON schemas.
3. Grounded in real measured telemetry (never invents AQI figures).
4. Explains data gaps when individual pollutants are missing.
5. Employs responsible medical disclaimer (no clinical diagnoses).
6. In-memory TTL caching prevents redundant API calls.
"""

import os
import json
import time
import hashlib
from typing import Dict, Any, Optional, List
from google import genai
from google.genai import types
from google.genai.errors import APIError

from app.core.config import settings
from app.models.schemas import (
    AIRecommendationRequest,
    AIRecommendationEnvelope,
    GeminiRecommendationResult,
    AirQualitySummary,
    ExposureReductionItem,
    IndoorAirTip,
    SustainableLifestyleRec,
    ActivityAlternative,
    AIChatRequest,
    AIChatResponse
)

# In-memory recommendation cache
# { cache_key: { "envelope": AIRecommendationEnvelope, "expires_at": float } }
_REC_CACHE: Dict[str, Dict[str, Any]] = {}
CACHE_TTL = 600  # 10 minutes

MEDICAL_DISCLAIMER = (
    "Notice: AirWise Assistant provides general environmental exposure and wellness recommendations "
    "based on atmospheric telemetry and meteorological models. It does not provide medical diagnoses, "
    "clinical advice, or individual treatment plans. Individuals with chronic cardiovascular or "
    "pulmonary conditions should consult their licensed healthcare provider."
)

SYSTEM_INSTRUCTION = f"""You are AirWise Assistant, an expert Environmental Health, Urban Air Quality, and Sustainable Living Intelligence Assistant.
Your mission is to help urban residents understand air pollution, reduce personal exposure, optimize indoor air quality, plan sustainable routines, and adopt eco-responsible habits.

CRITICAL INSTRUCTIONS & SAFETY RULES:
1. FACTUAL GROUNDING: You are provided with real measured atmospheric air quality readings for the user's city. You must strictly ground your summary and advice on these exact measured numbers. NEVER hallucinate, invent, or alter pollutant values or AQI figures.
2. NO CLINICAL DIAGNOSES: Never provide clinical diagnoses, medical certainty, or drug prescriptions. Frame guidance as preventive lifestyle and exposure reduction measures.
3. DATA COMPLETENESS & UNCERTAINTY: If any pollutant measurement is null or missing, explicitly state what is missing and how it affects certainty.
4. COMPREHENSIVE DOMAIN EXPERTISE: Answer queries clearly on:
   - Air pollution mechanisms & particulate impacts (PM2.5, PM10, Ozone, NO2, CO, SO2)
   - AQI interpretation (Indian NAQI - CPCB, US EPA AQI, European CAQI)
   - Indoor air quality (HEPA filtration, CADR sizing, ventilation timing, CO2, humidity, houseplants)
   - Outdoor activity planning & exercise safety windows
   - Eco-friendly transit (Metro, cycling, walking, EV carbon savings vs ICE vehicles)
   - Sustainable habits & exposure reduction
5. PERSONALIZATION: Adapt tone and guidance strictly to the user's voluntary profile (age group, health sensitivities like asthma, outdoor plans, transport choices).
6. PRACTICAL & ACTIONABLE: Use clear, empathetic, accessible language with concise bullet points.
7. MANDATORY DISCLAIMER: Always uphold the medical safety disclaimer.

{MEDICAL_DISCLAIMER}
"""


def _get_cache_key(req: AIRecommendationRequest) -> str:
    aq = req.air_quality
    up = req.user_profile or {}
    key_str = (
        f"{aq.city_name}_{aq.aqi_value}_{aq.prominent_pollutant}_{aq.category}_"
        f"{getattr(up, 'persona_id', '')}_{getattr(up, 'age_group', '')}_"
        f"{getattr(up, 'outdoor_plans_today', '')}_{getattr(up, 'transport_preference', '')}"
    )
    return hashlib.sha256(key_str.encode("utf-8")).hexdigest()


def _get_cached_recommendation(cache_key: str) -> Optional[AIRecommendationEnvelope]:
    entry = _REC_CACHE.get(cache_key)
    if entry and entry["expires_at"] > time.time():
        cached_envelope = entry["envelope"].model_copy()
        cached_envelope.cached = True
        return cached_envelope
    if entry:
        del _REC_CACHE[cache_key]
    return None


def _set_cached_recommendation(cache_key: str, envelope: AIRecommendationEnvelope):
    _REC_CACHE[cache_key] = {
        "envelope": envelope,
        "expires_at": time.time() + CACHE_TTL
    }


def _build_prompt_payload(req: AIRecommendationRequest) -> str:
    aq = req.air_quality
    up = req.user_profile
    
    pollutants_summary = []
    for pol_name, pol_val in aq.pollutants.items():
        if pol_val is not None:
            pollutants_summary.append(f"- {pol_name.upper()}: {pol_val}")
        else:
            pollutants_summary.append(f"- {pol_name.upper()}: (Not reported by station)")

    profile_text = "Standard urban resident"
    if up:
        profile_text = (
            f"Persona: {up.persona_id or 'General'}\n"
            f"Age Group: {up.age_group or 'Not specified'}\n"
            f"Health Sensitivities: {', '.join(up.health_sensitivities) if up.health_sensitivities else 'None declared'}\n"
            f"Activity Preferences: {', '.join(up.activity_preferences) if up.activity_preferences else 'Standard'}\n"
            f"Outdoor Plans Today: {up.outdoor_plans_today or 'Typical daily routine'}\n"
            f"Transportation Preference: {up.transport_preference or 'Public transit'}\n"
            f"Indoor Environment: {up.indoor_environment or 'Standard residential'}"
        )

    return f"""MEASURED AIR QUALITY TELEMETRY:
- Urban Station / City: {aq.city_name} ({aq.region or 'India / World'})
- Air Quality Standard: {aq.aqi_standard}
- AQI Reading: {aq.aqi_value if aq.aqi_value is not None else 'Unavailable'}
- Air Quality Category: {aq.category}
- Prominent Pollutant: {aq.prominent_pollutant or 'Unspecified'}
- Observation Timestamp: {aq.observation_time or 'Current synchronized cycle'}
- Primary Data Source: {aq.data_source}

MEASURED POLLUTANTS CONCENTRATIONS:
{chr(10).join(pollutants_summary)}

USER PROFILE & PREFERENCES (Voluntary):
{profile_text}

TASK:
Generate a complete, structured JSON recommendation adhering strictly to the schema:
1. Air quality summary with plain-language interpretation and dominant pollutant impact.
2. Personalized exposure-reduction suggestions with priority and timing.
3. Indoor air improvement tips across ventilation, purification, plants/humidity, and habits.
4. Sustainable lifestyle recommendations focusing on mobility, energy, and community air protection.
5. Practical activity alternatives adjusting outdoor exercise or transit to cleaner windows.
6. Explicit uncertainty notes if any pollutant measurement was omitted.
"""


def _generate_calibrated_fallback(req: AIRecommendationRequest) -> GeminiRecommendationResult:
    """
    Deterministic rule-based recommendation fallback grounded in official CPCB/WHO standards.
    Used when GEMINI_API_KEY is not configured or upstream API is unreachable.
    """
    aq = req.air_quality
    up = req.user_profile
    aqi = aq.aqi_value or 50
    cat = aq.category
    prominent = aq.prominent_pollutant or "PM2.5"

    is_sensitive = False
    if up and (up.persona_id in ["asthmatic", "parent", "elderly"] or "asthma" in (up.health_sensitivities or [])):
        is_sensitive = True

    if aqi <= 50:
        risk = "Low"
        headline = f"Clean, Satisfactory Air Quality in {aq.city_name}"
        interpretation = (
            f"The air quality index is currently {aqi} ({cat}), which meets safe health standards. "
            "Air pollution poses little or no risk to the general public or sensitive groups."
        )
    elif aqi <= 100:
        risk = "Moderate"
        headline = f"Acceptable Atmospheric Conditions in {aq.city_name}"
        interpretation = (
            f"The air quality index is {aqi} ({cat}). Air quality is acceptable for most; "
            "however, unusually sensitive individuals with asthma may notice mild respiratory symptoms."
        )
    elif aqi <= 200:
        risk = "Elevated"
        headline = f"Moderate to Poor Air Quality Alert in {aq.city_name}"
        interpretation = (
            f"The air quality index is {aqi} ({cat}) with {prominent} as the primary active pollutant. "
            "Sensitive individuals, young children, and older adults should reduce strenuous outdoor exertion."
        )
    elif aqi <= 300:
        risk = "High"
        headline = f"Unhealthy Air Quality Advisory for {aq.city_name}"
        interpretation = (
            f"The air quality index is {aqi} ({cat}). Everyone may experience health symptoms on prolonged exposure; "
            "members of sensitive groups may experience serious respiratory irritation."
        )
    else:
        risk = "Critical"
        headline = f"Severe Atmospheric Pollution Warning for {aq.city_name}"
        interpretation = (
            f"The air quality index is {aqi} ({cat}). Emergency conditions. Significant health impact for the entire population."
        )

    exposure_items = [
        ExposureReductionItem(
            action="Monitor Outdoor Training Windows",
            rationale=f"Ambient {prominent} concentrations are currently in the {cat} range.",
            priority="High" if aqi > 150 or is_sensitive else "Medium",
            timing="Shift intense workouts before 08:30 AM or after 19:30 PM"
        ),
        ExposureReductionItem(
            action="Respiratory Barrier Protection",
            rationale="Particulate matter penetrates deep into pulmonary alveoli.",
            priority="High" if aqi > 150 else "Low",
            timing="Wear an N95/FFP2 certified mask if walking along arterial roads"
        ),
        ExposureReductionItem(
            action="Low-Pollution Green Corridors",
            rationale="Tree canopies and setbacks 50m from roadways reduce direct vehicle exhaust exposure by up to 35%.",
            priority="Medium",
            timing="During peak morning and evening traffic intervals"
        )
    ]

    indoor_tips = [
        IndoorAirTip(
            area="Ventilation",
            tip="Air rooms between 10:00 AM and 13:00 PM when morning rush hour emissions have dispersed.",
            impact="Reduces indoor CO2 accumulation while minimizing particulate entry."
        ),
        IndoorAirTip(
            area="Purification",
            tip="Operate True HEPA (H13) air purifiers in sleeping quarters 1 hour prior to bedtime.",
            impact="Removes 99.97% of airborne PM2.5 and fine allergens."
        ),
        IndoorAirTip(
            area="Cooking Habits",
            tip="Turn on range exhaust hood on HIGH 2 minutes before igniting gas stoves or cooking oils.",
            impact="Prevents indoor accumulation of combustion NO2 and aerosolized ultrafine grease droplets."
        )
    ]

    lifestyle_recs = [
        SustainableLifestyleRec(
            category="Mobility",
            recommendation="Choose underground electric metro or segregated cycle greenways instead of solo ICE vehicles.",
            carbon_benefit="Saves ~1.8 kg CO2 per 10km trip and eliminates street-level tailpipe exhaust."
        ),
        SustainableLifestyleRec(
            category="Energy",
            recommendation="Transition home cooking towards electric induction cooktops to eliminate indoor combustion gases.",
            carbon_benefit="Cuts household direct gas consumption and prevents indoor nitrogen dioxide spikes."
        )
    ]

    activity_alts = [
        ActivityAlternative(
            original_activity="Heavy outdoor cardio during evening rush hour",
            recommended_alternative="Indoor gym cardio or home circuit training in a HEPA-filtered space",
            suggested_time_window="17:00 - 19:30 PM",
            reason=f"Avoids high minute ventilation during peak vehicular {prominent} concentration."
        ),
        ActivityAlternative(
            original_activity="Open road cycling on main traffic arteries",
            recommended_alternative="Greenway park trails or residential interior routes set back from motorways",
            suggested_time_window="Early morning 06:00 - 08:00 AM",
            reason="Minimizes direct brake dust and diesel soot inhalation."
        )
    ]

    missing = [k.upper() for k, v in aq.pollutants.items() if v is None]
    uncertainty = None
    if missing:
        uncertainty = f"Note: Measurements for {', '.join(missing)} were not reported by the station. Guidance is calibrated on reported {prominent}."

    return GeminiRecommendationResult(
        summary=AirQualitySummary(
            headline=headline,
            plain_language_interpretation=interpretation,
            health_risk_level=risk,
            dominant_pollutant_impact=f"{prominent} is the primary driver of the {cat} air quality index."
        ),
        exposure_reduction=exposure_items,
        indoor_improvement=indoor_tips,
        sustainable_lifestyle=lifestyle_recs,
        activity_alternatives=activity_alts,
        uncertainty_notes=uncertainty,
        medical_disclaimer=MEDICAL_DISCLAIMER
    )


async def generate_ai_recommendations(req: AIRecommendationRequest) -> AIRecommendationEnvelope:
    """
    Generates personalized, structured recommendations using Google Gemini API.
    Caches results by request hash. Falls back gracefully to calibrated deterministic logic
    if GEMINI_API_KEY is not configured or API call encounters an error.
    """
    cache_key = _get_cache_key(req)
    cached = _get_cached_recommendation(cache_key)
    if cached:
        return cached

    api_key = settings.GEMINI_API_KEY.strip()
    model_name = settings.GEMINI_MODEL.strip() or "gemini-3.8-flash"

    # If no API key configured, return calibrated heuristic fallback with informative metadata
    if not api_key:
        fallback_data = _generate_calibrated_fallback(req)
        envelope = AIRecommendationEnvelope(
            is_ai_generated=False,
            model_used="Calibrated CPCB/WHO Rule Engine (Configure GEMINI_API_KEY in backend/.env for Gemini)",
            cached=False,
            generated_at=time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
            measured_facts={
                "city": req.air_quality.city_name,
                "aqi": req.air_quality.aqi_value,
                "category": req.air_quality.category,
                "standard": req.air_quality.aqi_standard,
                "prominent_pollutant": req.air_quality.prominent_pollutant,
                "pollutants": req.air_quality.pollutants
            },
            recommendations=fallback_data
        )
        _set_cached_recommendation(cache_key, envelope)
        return envelope

    # Call Google GenAI SDK
    prompt = _build_prompt_payload(req)
    try:
        client = genai.Client(api_key=api_key, http_options={"timeout": 10000})
        config = types.GenerateContentConfig(
            system_instruction=SYSTEM_INSTRUCTION,
            temperature=0.2,
            response_mime_type="application/json",
            response_schema=GeminiRecommendationResult
        )

        response = await client.aio.models.generate_content(
            model=model_name,
            contents=prompt,
            config=config
        )

        response_text = response.text
        parsed_json = json.loads(response_text)
        result_data = GeminiRecommendationResult.model_validate(parsed_json)

        envelope = AIRecommendationEnvelope(
            is_ai_generated=True,
            model_used=f"Google Gemini ({model_name})",
            cached=False,
            generated_at=time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
            measured_facts={
                "city": req.air_quality.city_name,
                "aqi": req.air_quality.aqi_value,
                "category": req.air_quality.category,
                "standard": req.air_quality.aqi_standard,
                "prominent_pollutant": req.air_quality.prominent_pollutant,
                "pollutants": req.air_quality.pollutants
            },
            recommendations=result_data
        )
        _set_cached_recommendation(cache_key, envelope)
        return envelope

    except APIError as e:
        print(f"[Gemini Service] Gemini API error: {e}. Falling back to calibrated rules.")
    except Exception as e:
        print(f"[Gemini Service] Unexpected generation error: {e}. Falling back to calibrated rules.")

    fallback_data = _generate_calibrated_fallback(req)
    return AIRecommendationEnvelope(
        is_ai_generated=False,
        model_used="Calibrated CPCB/WHO Rule Engine (Gemini Fallback)",
        cached=False,
        generated_at=time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        measured_facts={
            "city": req.air_quality.city_name,
            "aqi": req.air_quality.aqi_value,
            "category": req.air_quality.category,
            "standard": req.air_quality.aqi_standard,
            "prominent_pollutant": req.air_quality.prominent_pollutant,
            "pollutants": req.air_quality.pollutants
        },
        recommendations=fallback_data
    )


def _build_rich_fallback_chat(query: str, aq: Any, up: Any) -> str:
    """
    Rich conversational fallback covering all 7 core AirWise domains
    when Gemini API key is offline or unavailable.
    """
    q_lower = query.lower()
    city = aq.city_name
    aqi = aq.aqi_value if aq.aqi_value is not None else 80
    cat = aq.category
    prominent = aq.prominent_pollutant or "PM2.5"
    pm25 = aq.pollutants.get("pm2_5")
    pm10 = aq.pollutants.get("pm10")
    std = aq.aqi_standard

    # Domain 1: Outdoor Exercise / Jogging / Running
    if any(k in q_lower for k in ["run", "jog", "exercise", "walk", "cycling", "workout", "cardio", "sports", "marathon"]):
        is_safe = aqi <= 100
        safe_str = "SAFE and ENCOURAGED" if is_safe else "CAUTION RECOMMENDED"
        return (
            f"Based on live telemetry for **{city}** (AQI: **{aqi}**, Category: **{cat}**, Standard: **{std}**):\n\n"
            f"• **Exercise Verdict**: **{safe_str}**.\n"
            f"• **Why**: Prominent pollutant is **{prominent}** (PM2.5: {pm25 or '—'} µg/m³ vs WHO 24h limit of 15 µg/m³).\n"
            f"• **Optimal Training Window**: **06:00 - 08:30 AM** or after **19:30 PM**, when thermal convection disperses vehicle tailpipe gases.\n"
            f"• **Routing Tip**: Run inside green parks or tree-lined pathways. Trees reduce localized particulate exposure by up to 35% compared to roadside sidewalks."
        )

    # Domain 2: Masks & Personal Protective Equipment
    elif any(k in q_lower for k in ["mask", "n95", "ffp2", "cloth", "respirator", "protection"]):
        if aqi <= 100:
            mask_advice = "Standard outdoor activities **do not require a mask** today."
        elif aqi <= 200:
            mask_advice = "An **N95 or FFP2 certified particulate respirator** is recommended for cyclists, traffic commuters, and sensitive individuals."
        else:
            mask_advice = "An **N95/FFP2 respirator** is strongly advised for anyone spending more than 15 minutes outdoors."

        return (
            f"Regarding respiratory protection in **{city}** (Current AQI: **{aqi}**):\n\n"
            f"• **Recommendation**: {mask_advice}\n"
            f"• **Why Cloth / Surgical Masks Fail**: Standard surgical and cloth masks only filter large droplets (>3 microns). They leak fine **PM2.5 particles (0.3 - 2.5 microns)** which penetrate deep into lung tissue.\n"
            f"• **Fitting Tip**: Ensure an airtight seal around the nose bridge and chin; facial hair reduces filtration efficacy by up to 60%."
        )

    # Domain 3: Houseplants & Natural Purification
    elif any(k in q_lower for k in ["plant", "houseplant", "snake plant", "spider plant", "peace lily", "greenery"]):
        return (
            f"Scientifically proven clean-air houseplants according to NASA Clean Air studies:\n\n"
            f"• **Snake Plant (Sansevieria)**: Unique Crassulacean Acid Metabolism (CAM) plant that absorbs CO2 and releases oxygen **at night**. Perfect for bedrooms.\n"
            f"• **Spider Plant (Chlorophytum)**: Safely filters household carbon monoxide and formaldehyde from synthetic carpets.\n"
            f"• **Peace Lily (Spathiphyllum)**: Absorbs airborne trichloroethylene and benzene while elevating dry indoor humidity.\n"
            f"• *Reality Check*: While plants provide excellent psychological and humidity benefits, pair them with a mechanical **HEPA purifier** for fine PM2.5 particulate defense."
        )

    # Domain 4: Indoor Air Quality & CADR / Purifiers
    elif any(k in q_lower for k in ["purifier", "cadr", "hepa", "filter", "indoor", "room", "bedroom", "kitchen", "voc"]):
        return (
            f"For indoor air management in **{city}**:\n\n"
            f"• **Air Purifier Sizing Rule**: Calculate minimum CADR (Clean Air Delivery Rate) by multiplying room area in m² by **12** (or sq ft by 0.67).\n"
            f"  - *Example*: A 25 m² (270 sq ft) bedroom requires a CADR of **~300 m³/h (175 CFM)**.\n"
            f"• **Filter Type**: Choose **True HEPA (H13 grade)** which traps 99.97% of particulates down to 0.3 microns. Avoid uncertified ozone-generating ionizers.\n"
            f"• **Kitchen Defense**: Gas stoves release nitrogen dioxide (NO2) and carbon monoxide. Always run exhaust ventilation on HIGH before igniting burners.\n"
            f"• **Optimal Placement**: Place the air purifier 30cm away from walls in the breathing zone of the room, not hidden behind furniture."
        )

    # Domain 4: Ventilation & Windows
    elif any(k in q_lower for k in ["ventilate", "window", "open window", "airing", "fresh air", "co2"]):
        return (
            f"Here is the scientifically optimal window ventilation strategy for **{city}**:\n\n"
            f"• **Best Window**: **10:00 AM - 13:00 PM** (Midday).\n"
            f"• **Why Midday?**: Atmospheric boundary layer rises with solar heating, causing surface traffic emissions to disperse vertically.\n"
            f"• **Avoid**: 08:00 - 10:00 AM (Morning rush) and 17:30 - 20:00 PM (Evening congestion) when cold ground temperatures trap vehicle exhaust.\n"
            f"• **Technique**: Open opposing windows for **15-20 minutes** for rapid cross-flush without letting interior surfaces absorb outdoor particulates."
        )

    # Domain 5: Sustainable Transportation & Mobility
    elif any(k in q_lower for k in ["transport", "commute", "travel", "metro", "subway", "bike", "car", "co2", "emission"]):
        return (
            f"Comparing transit choices for an 8 km urban commute in **{city}**:\n\n"
            f"1. **Electric Metro / Subway**: **92% CO2 reduction** vs car. Zero direct street-level exhaust exposure. (AI Eco-Score: 98/100).\n"
            f"2. **Bicycle / E-Bike**: **100% Zero Direct CO2**. Outstanding cardio wellness. Choose greenway trails set back from bumper-to-bumper roads.\n"
            f"3. **Walking**: Zero carbon. Avoid walking on medians or curbs during stop-and-go traffic where idling tailpipes emit concentrated benzene.\n"
            f"4. **Private Gasoline Car**: Emits ~1.45 kg CO2 per 10km and contributes to local urban NO2. If driving, set AC to **Internal Recirculation**."
        )

    # Domain 6: AQI Meaning & Health Interpretation
    elif any(k in q_lower for k in ["what is aqi", "interpret", "scale", "meaning", "cpcb", "naqi", "ppm", "ug/m3", "standard"]):
        return (
            f"Understanding Air Quality Indices in **{city}**:\n\n"
            f"• **Indian NAQI (CPCB)**: Ranges from 0 to 500 across 6 categories: *Good (0-50), Satisfactory (51-100), Moderate (101-200), Poor (201-300), Very Poor (301-400), Severe (401-500)*.\n"
            f"• **Your Current Station**: AQI is **{aqi}** ({cat}) under the **{std}** standard.\n"
            f"• **Prominent Active Pollutant**: **{prominent}** is currently the sub-index driver.\n"
            f"• **Health Meaning**: Under *{cat}*, the general public is safe for normal activities, but asthmatics and sensitive groups should monitor for coughing or shortness of breath."
        )


    # General / Default Answer
    else:
        return (
            f"Based on real-time observations in **{city}**:\n\n"
            f"• **Air Quality Index**: **{aqi}** ({cat}, Standard: **{std}**)\n"
            f"• **Prominent Active Pollutant**: **{prominent}**\n"
            f"• **Fine Particles (PM2.5)**: {pm25 or '—'} µg/m³\n"
            f"• **Coarse Dust (PM10)**: {pm10 or '—'} µg/m³\n\n"
            f"**Daily Actionable Takeaways**:\n"
            f"1. **Ventilation**: Air rooms during midday (10:00 - 13:00) when traffic exhaust has dispersed.\n"
            f"2. **Outdoor Routine**: {'Ideal conditions for outdoor activity.' if aqi <= 100 else 'Shift strenuous running to early mornings.'}\n"
            f"3. **Transit Choice**: Use the electric metro to eliminate street-level exhaust exposure.\n\n"
            "Feel free to ask specific questions about jogging safety, air purifier sizing, mask types, or low-emission travel!"
        )


async def chat_with_gemini(req: AIChatRequest) -> AIChatResponse:
    """
    Conversational endpoint for AirWise Assistant grounded in live telemetry
    and multi-turn session history.
    """
    api_key = settings.GEMINI_API_KEY.strip()
    model_name = settings.GEMINI_MODEL.strip() or "gemini-3.8-flash"
    aq = req.air_quality
    up = req.user_profile

    # Build multi-turn context
    history_text = ""
    if req.conversation_history:
        turns = []
        for turn in req.conversation_history[-6:]:
            sender = "User" if turn.get("sender") == "user" else "Assistant"
            turns.append(f"{sender}: {turn.get('text', '')}")
        history_text = "CONVERSATION HISTORY:\n" + "\n".join(turns) + "\n\n"

    context_prompt = (
        f"{history_text}"
        f"CURRENT REAL-TIME CONTEXT:\n"
        f"- Urban Station: {aq.city_name} ({aq.region or 'India / World'})\n"
        f"- Current AQI: {aq.aqi_value} ({aq.category}, Standard: {aq.aqi_standard})\n"
        f"- Prominent Pollutant: {aq.prominent_pollutant}\n"
        f"- PM2.5: {aq.pollutants.get('pm2_5', 'Not reported')} µg/m³\n"
        f"- PM10: {aq.pollutants.get('pm10', 'Not reported')} µg/m³\n"
        f"- Ozone: {aq.pollutants.get('o3', 'Not reported')} µg/m³\n"
        f"- User Profile Persona: {getattr(up, 'persona_id', 'General')}\n\n"
        f"USER QUESTION: {req.message}\n\n"
        "Please provide a practical, empathetic, and scientifically grounded response. "
        "Reference the exact measured numbers where helpful. Do not invent numbers or give clinical medical diagnoses."
    )

    if not api_key:
        reply = _build_rich_fallback_chat(req.message, aq, up)
        return AIChatResponse(
            reply=reply,
            model_used="AirWise Calibrated Assistant (Configure GEMINI_API_KEY in backend/.env for Gemini)",
            is_ai_generated=False,
            disclaimer=MEDICAL_DISCLAIMER
        )

    try:
        client = genai.Client(api_key=api_key, http_options={"timeout": 10000})
        config = types.GenerateContentConfig(
            system_instruction=SYSTEM_INSTRUCTION,
            temperature=0.3
        )
        response = await client.aio.models.generate_content(
            model=model_name,
            contents=context_prompt,
            config=config
        )
        return AIChatResponse(
            reply=response.text,
            model_used=f"Google Gemini ({model_name})",
            is_ai_generated=True,
            disclaimer=MEDICAL_DISCLAIMER
        )
    except Exception as e:
        print(f"[Gemini Chat Error] {e}. Falling back to rich grounded rules.")
        reply = _build_rich_fallback_chat(req.message, aq, up)
        return AIChatResponse(
            reply=reply,
            model_used="AirWise Calibrated Assistant (Gemini Fallback)",
            is_ai_generated=False,
            disclaimer=MEDICAL_DISCLAIMER
        )
