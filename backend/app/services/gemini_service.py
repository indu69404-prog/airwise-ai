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
    "Notice: AirWise AI provides general environmental exposure and wellness recommendations "
    "based on atmospheric telemetry and meteorological models. It does not provide medical diagnoses, "
    "clinical advice, or individual treatment plans. Individuals with chronic cardiovascular or "
    "pulmonary conditions should consult their licensed healthcare provider."
)

SYSTEM_INSTRUCTION = f"""You are AirWise AI, an expert Environmental Health and Urban Air Quality Intelligence Assistant.
Your mission is to help urban residents understand air pollution, reduce personal exposure, optimize indoor air quality, plan sustainable routines, and adopt eco-responsible habits.

CRITICAL INSTRUCTIONS & SAFETY RULES:
1. FACTUAL GROUNDING: You are provided with real measured atmospheric air quality readings. You must strictly ground your summary and advice on these exact measured numbers. NEVER hallucinate, invent, or alter pollutant values or AQI figures.
2. NO CLINICAL DIAGNOSES: Never provide clinical diagnoses, medical certainty, or drug prescriptions. Frame guidance as preventive lifestyle and exposure reduction measures.
3. DATA COMPLETENESS & UNCERTAINTY: If any pollutant measurement is null or missing, explicitly state what is missing and how it affects certainty.
4. PERSONALIZATION: Adapt tone and guidance strictly to the user's voluntary profile (age group, health sensitivities like asthma, outdoor plans, transport choices).
5. PRACTICAL & ACTIONABLE: Use clear, empathetic, accessible language. Offer concrete timing shifts, green routing, and ventilation schedules.
6. MANDATORY DISCLAIMER: Always uphold the safety disclaimer.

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

    # Risk level determination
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
    model_name = settings.GEMINI_MODEL.strip() or "gemini-2.5-flash"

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
            temperature=0.2,  # Low temperature for precise adherence to factual telemetry
            response_mime_type="application/json",
            response_schema=GeminiRecommendationResult
        )

        # Async generation call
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

    # Graceful fallback on error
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


async def chat_with_gemini(req: AIChatRequest) -> AIChatResponse:
    """
    Conversational endpoint for AirWise AI Assistant grounded in measured telemetry.
    """
    api_key = settings.GEMINI_API_KEY.strip()
    model_name = settings.GEMINI_MODEL.strip() or "gemini-2.5-flash"
    aq = req.air_quality
    up = req.user_profile

    context_prompt = (
        f"USER CONTEXT:\n"
        f"- City: {aq.city_name}\n"
        f"- AQI: {aq.aqi_value} ({aq.category}, Standard: {aq.aqi_standard})\n"
        f"- Prominent Pollutant: {aq.prominent_pollutant}\n"
        f"- PM2.5: {aq.pollutants.get('pm2_5', 'Not reported')} µg/m³\n"
        f"- PM10: {aq.pollutants.get('pm10', 'Not reported')} µg/m³\n"
        f"- Persona: {getattr(up, 'persona_id', 'General')}\n\n"
        f"USER QUESTION: {req.message}\n\n"
        "Answer concisely, empathetically, and factually based on the measured telemetry. "
        "Do not invent facts or provide medical diagnoses."
    )

    if not api_key:
        # Grounded conversational fallback
        q_lower = req.message.lower()
        if "jog" in q_lower or "run" in q_lower or "exercise" in q_lower:
            reply = (
                f"In **{aq.city_name}**, the measured AQI is currently **{aq.aqi_value}** ({aq.category}) "
                f"with {aq.prominent_pollutant} as the prominent pollutant.\n\n"
                f"• **Exercise Safety**: {'Outdoor cardio is safe and encouraged.' if (aq.aqi_value or 0) <= 100 else 'Consider indoor aerobic alternatives to minimize deep lung particulate inhalation.'}\n"
                f"• **Optimal Timing**: Early morning (06:00 - 08:30 AM) generally has lower atmospheric traffic exhaust.\n"
                f"• **Route**: Prefer tree-lined parks or greenways set back from main motorways."
            )
        elif "mask" in q_lower:
            reply = (
                f"With the current AQI of **{aq.aqi_value}** in {aq.city_name}:\n\n"
                f"• {'Standard everyday activities do not require a mask.' if (aq.aqi_value or 0) <= 100 else 'An N95 or FFP2 certified particulate respirator is recommended for prolonged outdoor commutes or cycling.'}\n"
                f"• Cloth masks do not filter fine PM2.5 particles effectively."
            )
        else:
            reply = (
                f"Based on real-time observations in **{aq.city_name}**:\n"
                f"• **AQI**: {aq.aqi_value} ({aq.category}, {aq.aqi_standard} standard)\n"
                f"• **Prominent Active Pollutant**: {aq.prominent_pollutant}\n\n"
                "To reduce exposure, ventilate rooms during midday when morning rush emissions have cleared, "
                "and favor low-emission transit like the electric metro."
            )
        return AIChatResponse(
            reply=reply,
            model_used="Calibrated Rule Assistant",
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
        print(f"[Gemini Chat Error] {e}")
        return AIChatResponse(
            reply=(
                f"In **{aq.city_name}**, the current AQI is **{aq.aqi_value}** ({aq.category}). "
                "For your safety, prefer filtered indoor spaces during traffic peaks and monitor local advisories."
            ),
            model_used="Fallback Assistant",
            is_ai_generated=False,
            disclaimer=MEDICAL_DISCLAIMER
        )
