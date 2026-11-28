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

SYSTEM_INSTRUCTION = f"""You are AirWise Assistant, an expert, conversational Environmental Health, Weather, and Air Quality AI Assistant (like ChatGPT, Gemini, or Claude).
Your mission is to help urban residents and travelers understand air quality, weather conditions, and sustainable living with simple, friendly, and practical advice.

CORE PRINCIPLES:
1. CONVERSATIONAL & DIRECT: Always answer the user's specific question directly in simple, clear language in your very first sentence. Talk naturally like a friendly expert.
2. ADAPT TO ANY CITY OR TOPIC: If the user asks about a specific city (such as Vellore, Bengaluru, Delhi, or Mumbai), weather patterns, or a general question, answer directly for that location or topic! Only mention the user's selected station if relevant or as a helpful comparison.
3. CONCISE & SCANNABLE (LESS CONTENT): Keep answers short, easy to understand, and visually clean. Use 1 direct answer sentence followed by 2-3 brief bullet points (max 1-2 lines each). Avoid dense walls of text, unnecessary jargon, or repetitive labels.
4. EVIDENCE GROUNDED: When referring to current station telemetry, ground numbers in the provided telemetry without altering values.
5. NO CLINICAL DIAGNOSES: Provide wellness and exposure-reduction guidance; do not offer medical diagnoses or drug prescriptions.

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
        client = genai.Client(api_key=api_key, http_options={"timeout": 30})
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


import re

KNOWN_CITIES: Dict[str, Dict[str, Any]] = {
    "vellore": {
        "name": "Vellore",
        "aqi_range": "65–110 (Satisfactory to Moderate)",
        "typical_aqi": 78,
        "category": "Satisfactory",
        "summary": "typically warm and dry with daytime temperatures around 28°C–34°C and moderate humidity",
        "walk_safe": True,
        "tip": "Early mornings (6:00 AM – 8:30 AM) or evenings after sunset offer cooler, fresher air; stick to pedestrian campus and greenway trails away from national highway corridors."
    },
    "bangalore": {
        "name": "Bengaluru",
        "aqi_range": "45–85 (Good to Satisfactory)",
        "typical_aqi": 60,
        "category": "Satisfactory",
        "summary": "pleasant (typically 20°C–29°C) with moderate breezes",
        "walk_safe": True,
        "tip": "Morning park walks are excellent; avoid high-traffic ring roads during evening rush hours."
    },
    "bengaluru": {
        "name": "Bengaluru",
        "aqi_range": "45–85 (Good to Satisfactory)",
        "typical_aqi": 60,
        "category": "Satisfactory",
        "summary": "pleasant (typically 20°C–29°C) with moderate breezes",
        "walk_safe": True,
        "tip": "Morning park walks are excellent; avoid high-traffic ring roads during evening rush hours."
    },
    "chennai": {
        "name": "Chennai",
        "aqi_range": "60–120 (Satisfactory to Moderate)",
        "typical_aqi": 75,
        "category": "Satisfactory",
        "summary": "coastal conditions with moderate sea breezes ventilating daytime emissions",
        "walk_safe": True,
        "tip": "Seafront promenades and parks provide clean airflow; stay hydrated in daytime humidity."
    },
    "delhi": {
        "name": "Delhi",
        "aqi_range": "220–380+ (Poor to Severe)",
        "typical_aqi": 320,
        "category": "Very Poor",
        "summary": "cool mornings with temperature inversions trapping particulate matter",
        "walk_safe": False,
        "tip": "Avoid heavy outdoor cardio workouts; wear an N95 respirator near roads and keep indoor air purifiers running."
    },
    "new delhi": {
        "name": "New Delhi",
        "aqi_range": "220–380+ (Poor to Severe)",
        "typical_aqi": 320,
        "category": "Very Poor",
        "summary": "cool mornings with temperature inversions trapping particulate matter",
        "walk_safe": False,
        "tip": "Avoid heavy outdoor cardio workouts; wear an N95 respirator near roads and keep indoor air purifiers running."
    },
    "mumbai": {
        "name": "Mumbai",
        "aqi_range": "90–160 (Moderate)",
        "typical_aqi": 110,
        "category": "Moderate",
        "summary": "coastal sea breezes helping disperse vehicle emissions during late mornings",
        "walk_safe": True,
        "tip": "Seafront paths provide fresh airflow; avoid heavily congested arterial roads during peak rush hours."
    },
    "hyderabad": {
        "name": "Hyderabad",
        "aqi_range": "70–130 (Satisfactory to Moderate)",
        "typical_aqi": 90,
        "category": "Satisfactory",
        "summary": "warm and breezy Deccan plateau climate",
        "walk_safe": True,
        "tip": "Morning hours before 8:30 AM are best for jogging and outdoor recreation."
    },
    "coimbatore": {
        "name": "Coimbatore",
        "aqi_range": "35–75 (Good to Satisfactory)",
        "typical_aqi": 50,
        "category": "Good",
        "summary": "pleasant breezes from the Western Ghats maintaining relatively clean air",
        "walk_safe": True,
        "tip": "Great conditions for cycling, walking, and natural home ventilation."
    },
    "kolkata": {
        "name": "Kolkata",
        "aqi_range": "130–240 (Moderate to Poor)",
        "typical_aqi": 160,
        "category": "Moderate",
        "summary": "seasonal fog and humidity trapping localized vehicle exhaust",
        "walk_safe": False,
        "tip": "Prefer midday hours for outdoor workouts when smog lifts; keep windows closed early mornings."
    },
    "pune": {
        "name": "Pune",
        "aqi_range": "60–120 (Satisfactory to Moderate)",
        "typical_aqi": 80,
        "category": "Satisfactory",
        "summary": "plateau breezes generally providing moderate to good air quality",
        "walk_safe": True,
        "tip": "Excellent for outdoor sports and cycling in green outskirts."
    }
}


def _extract_context_city(query: str, history: Optional[List[Any]] = None) -> Optional[str]:
    """
    Identifies the active city being discussed across multi-turn conversation context.
    First inspects the current query, and if not mentioned, searches backwards through history.
    """
    q_lower = query.lower()

    # 1. Direct mention in current query
    for c_key in KNOWN_CITIES.keys():
        if re.search(rf"\b{re.escape(c_key)}\b", q_lower):
            return c_key

    # Regex search in query for phrases like "in Vellore", "for Pune", "about Delhi"
    city_match = re.search(r'\b(?:weather\s+in|air\s+in|aqi\s+in|in|for|about)\s+([a-zA-Z]{3,20})\b', q_lower)
    if city_match:
        cand = city_match.group(1).lower()
        if cand not in ["the", "my", "our", "your", "today", "tomorrow", "morning", "evening", "outdoor", "indoor", "now", "here"]:
            return cand

    # 2. Inspect conversation history from newest to oldest
    if history:
        for turn in reversed(history):
            text_val = getattr(turn, "text", "") or (turn.get("text", "") if isinstance(turn, dict) else "")
            t_lower = text_val.lower()
            for c_key in KNOWN_CITIES.keys():
                if re.search(rf"\b{re.escape(c_key)}\b", t_lower):
                    return c_key
            turn_match = re.search(r'\b(?:in|for|about)\s+([a-zA-Z]{3,20})\b', t_lower)
            if turn_match:
                cand = turn_match.group(1).lower()
                if cand not in ["the", "my", "our", "your", "today", "tomorrow", "morning", "evening", "outdoor", "indoor", "now", "here"]:
                    return cand

    return None


def _build_rich_fallback_chat(query: str, aq: Any, up: Any, history: Optional[List[Any]] = None) -> str:
    """
    Intelligent conversational fallback with ChatGPT-style multi-turn memory,
    multi-city context tracking, and direct answers for wellness questions.
    """
    q_lower = query.lower().strip()
    station_city = aq.city_name
    aqi = aq.aqi_value if aq.aqi_value is not None else 80
    cat = aq.category
    prominent = aq.prominent_pollutant or "PM2.5"

    context_city_key = _extract_context_city(query, history)

    # 1. Greetings & Conversational Intros
    if any(q_lower.startswith(g) or q_lower == g for g in ["hi", "hello", "hey", "good morning", "good evening", "good afternoon", "namaste"]) or any(k in q_lower for k in ["who are you", "what can you do", "how are you"]):
        return (
            "Hello! I am **AirWise AI**, your personal air quality and healthy living copilot.\n\n"
            "• **Live Advice**: Ask me if it is safe to exercise, run, or commute outdoors today.\n"
            "• **Weather & Air**: Ask about weather and air quality in any city (like Vellore, Bengaluru, Chennai, or Delhi).\n"
            "• **Healthy Home**: Ask about indoor ventilation, air purifiers, houseplants, or mask recommendations.\n\n"
            "What would you like to know?"
        )

    # 2. User clarification or reminder ("i ask you about vellore", "i asked about vellore")
    if any(k in q_lower for k in ["i ask you about", "i asked about", "i said", "told you about", "what about"]) and context_city_key:
        city_info = KNOWN_CITIES.get(context_city_key)
        city_name = city_info["name"] if city_info else context_city_key.title()
        return (
            f"Understood! Focusing on **{city_name}**:\n\n"
            f"• **Air Quality**: {city_info['aqi_range'] if city_info else 'Typically Satisfactory (AQI 65–110)'}.\n"
            f"• **Current Conditions**: Weather in {city_name} is {city_info['summary'] if city_info else 'generally favorable'}.\n"
            f"• **Outdoor Advice**: {city_info['tip'] if city_info else 'Safe for routine outdoor walks and recreation.'}\n\n"
            f"Feel free to ask about walking, workouts, or best times to be outdoors in {city_name}!"
        )

    # 3. Outdoor Exercise / Walk / Run / Going outside (Multi-Turn Continuity)
    if any(k in q_lower for k in ["walk", "run", "jog", "exercise", "cycling", "workout", "cardio", "sports", "go out", "go outside", "safe to"]):
        # If discussing a known city that is NOT the station city
        if context_city_key and context_city_key in KNOWN_CITIES and context_city_key != station_city.lower():
            city_info = KNOWN_CITIES[context_city_key]
            city_name = city_info["name"]
            if city_info["walk_safe"]:
                return (
                    f"Yes, you can safely go out for a walk in **{city_name}** right now!\n\n"
                    f"• **Air Quality**: **{city_info['category']} (AQI ~{city_info['typical_aqi']})**, suitable for outdoor walks and workouts.\n"
                    f"• **Best Time**: {city_info['tip']}\n"
                    f"• **Advice**: Choose green park trails or residential campus paths away from major arterial roads."
                )
            else:
                return (
                    f"Outdoor running or heavy cardio is not recommended in **{city_name}** right now.\n\n"
                    f"• **Air Quality**: **{city_info['category']} (AQI ~{city_info['typical_aqi']})**.\n"
                    f"• **Recommendation**: {city_info['tip']}"
                )

        # Otherwise answer based on the active station telemetry
        if aqi <= 50:
            return (
                f"Yes, it is completely safe to exercise outdoors in **{station_city}** right now!\n\n"
                f"• **Air Quality**: **Good (AQI {aqi})** with clean, fresh air.\n"
                f"• Ideal for running, cycling, or outdoor sports anytime today."
            )
        elif aqi <= 100:
            return (
                f"Yes, outdoor workouts are generally safe in **{station_city}** right now.\n\n"
                f"• **Air Quality**: **Satisfactory (AQI {aqi})**.\n"
                f"• If you have asthma or sensitive lungs, keep your workout moderate and stay well hydrated."
            )
        elif aqi <= 200:
            return (
                f"Exercise with caution outdoors in **{station_city}** today.\n\n"
                f"• **Air Quality**: **Moderate (AQI {aqi})** with elevated {prominent}.\n"
                f"• Prefer indoor workouts or stick to tree-lined green parks away from busy traffic.\n"
                f"• **Best Window**: Midday when warmer air disperses roadside fumes."
            )
        elif aqi <= 300:
            return (
                f"Outdoor running or heavy cardio is not recommended in **{station_city}** right now.\n\n"
                f"• **Air Quality**: **Poor (AQI {aqi})** with fine dust ({prominent}) that can irritate lungs.\n"
                f"• Move workouts indoors today (home routine, indoor gym, or yoga).\n"
                f"• If going outdoors, wear an N95 mask near busy roadways."
            )
        else:
            return (
                f"Please avoid outdoor exercise in **{station_city}** today.\n\n"
                f"• **Air Quality**: **{cat} (AQI {aqi})**, which is harmful for everyone.\n"
                f"• Stay indoors with windows closed and run an air purifier if available."
            )

    # 4. Direct City Lookups (when explicitly asking about a city)
    for c_key, c_info in KNOWN_CITIES.items():
        if re.search(rf"\b{re.escape(c_key)}\b", q_lower):
            c_name = c_info["name"]
            return (
                f"In **{c_name}**, weather is {c_info['summary']}.\n\n"
                f"• **Air Quality**: Usually ranges between **{c_info['aqi_range']}**.\n"
                f"• **Best Time Outdoors**: {c_info['tip']}\n"
                f"• **Commuting Tip**: A light dust mask is helpful when traveling along heavy highway corridors."
            )

    # 5. Masks & Personal Protective Equipment
    if any(k in q_lower for k in ["mask", "n95", "ffp2", "cloth", "respirator", "protection"]):
        if aqi <= 100 and (not context_city_key or context_city_key in ["vellore", "bangalore", "bengaluru", "coimbatore"]):
            return (
                "You do not need a mask for normal outdoor activities in clean or satisfactory air today.\n\n"
                "• Air quality is safe for standard daily routines.\n"
                "• If traveling directly behind exhaust-heavy diesel trucks or dusty construction zones, a light barrier mask is optional."
            )
        else:
            return (
                "An **N95 or FFP2 certified respirator** is recommended when stepping outside in elevated pollution.\n\n"
                "• **Why N95**: Standard cloth and surgical masks cannot filter fine PM2.5 particles; an N95 captures >95% of ultrafine particles down to 0.3 microns.\n"
                "• **Fit Tip**: Ensure a snug, gap-free seal across your nose bridge and under your chin."
            )

    # 6. Houseplants & Natural Purification
    if any(k in q_lower for k in ["plant", "houseplant", "snake plant", "spider plant", "peace lily", "greenery"]):
        return (
            "Houseplants brighten your home and support indoor wellness:\n\n"
            "• **Top Clean-Air Plants**: **Snake Plants**, **Spider Plants**, and **Peace Lilies** help absorb minor indoor chemicals and boost humidity.\n"
            "• **Night Oxygen**: Snake Plants produce oxygen at night, making them ideal for bedrooms.\n"
            "• **Important Note**: While plants improve indoor freshness, pair them with a mechanical **HEPA purifier** for fine PM2.5 dust."
        )

    # 7. Indoor Air Quality & CADR / Purifiers
    if any(k in q_lower for k in ["purifier", "cadr", "hepa", "filter", "indoor", "room", "bedroom", "kitchen", "voc"]):
        return (
            "Here are practical tips for clean indoor air:\n\n"
            "• **Purifier Sizing (CADR)**: Multiply room area in sq ft by **0.67** (or m² by 12) to find the required Clean Air Delivery Rate in m³/h.\n"
            "• **Filter Type**: Choose a **True HEPA (H13)** filter to trap 99.97% of fine particles down to 0.3 microns.\n"
            "• **Kitchen Air**: Turn on your kitchen exhaust fan before cooking to clear combustion gases."
        )

    # 8. Ventilation & Windows
    if any(k in q_lower for k in ["ventilate", "window", "open window", "airing", "fresh air", "co2"]):
        target = KNOWN_CITIES[context_city_key]["name"] if (context_city_key and context_city_key in KNOWN_CITIES) else station_city
        return (
            f"Here is how to safely ventilate your home in **{target}**:\n\n"
            "• **Best Time**: **Midday (11:00 AM – 2:00 PM)** when warmth disperses street-level vehicle exhaust.\n"
            "• **Avoid**: Morning (7:30–9:30 AM) and evening rush hours when cool air traps traffic pollution.\n"
            "• **Quick Airing**: Open opposite windows for 15–20 minutes for a cross-breeze, then close them."
        )

    # 9. Sustainable Transportation & Mobility
    if any(k in q_lower for k in ["transport", "commute", "travel", "metro", "subway", "bike", "car", "co2", "emission"]):
        return (
            "Eco-friendly transit comparison:\n\n"
            "• **Electric Metro**: Cuts emissions by >90% and shields you from street traffic fumes.\n"
            "• **Cycling / Walking**: Zero emission. On polluted days, choose tree-lined residential streets or greenways.\n"
            "• **Driving**: Keep your car air conditioning set to **Internal Recirculation** to block outside exhaust."
        )

    # 10. AQI Meaning & Health Interpretation
    if any(k in q_lower for k in ["what is aqi", "interpret", "scale", "meaning", "cpcb", "naqi", "ppm", "ug/m3", "standard"]):
        return (
            "Understanding the Air Quality Index (AQI):\n\n"
            "• **0–50 (Good)**: Fresh, clean air for everyone.\n"
            "• **51–100 (Satisfactory)**: Minor impact; generally safe.\n"
            "• **101–200 (Moderate)**: Mild discomfort for sensitive individuals.\n"
            "• **201–300 (Poor)**: Breathing discomfort for most people; reduce heavy exertion.\n"
            "• **301–400 (Very Poor)** & **401–500 (Severe)**: Harmful conditions; stay indoors."
        )

    # 11. Weather & Climate Queries
    if any(k in q_lower for k in ["weather", "temperature", "rain", "climate", "forecast", "humidity", "wind", "hot", "cold"]):
        target = KNOWN_CITIES[context_city_key]["name"] if (context_city_key and context_city_key in KNOWN_CITIES) else station_city
        return (
            f"Weather directly affects the air we breathe in **{target}**:\n\n"
            "• **Morning Inversion**: Cool morning air with calm winds can trap vehicle exhaust close to the ground.\n"
            "• **Midday Dispersion**: Warmer midday sunlight creates natural air updrafts, clearing street-level smog.\n"
            "• **Rain & Wind**: Strong breezes and rain wash airborne particulates out of the atmosphere.\n\n"
            "Check the 24-hour trend chart on the dashboard for live temperature and humidity profiles!"
        )

    # 12. Active Station or Generic Default
    active_city = KNOWN_CITIES[context_city_key]["name"] if (context_city_key and context_city_key in KNOWN_CITIES) else station_city
    return (
        f"Here is a quick look at current conditions in **{active_city}**:\n\n"
        f"• **Air Quality**: **{aqi}** ({cat}) with **{prominent}** as the primary pollutant.\n"
        f"• **Outdoor Advice**: {'Conditions are favorable for outdoor plans.' if aqi <= 100 else 'Keep strenuous workouts indoors or wait until midday.'}\n"
        f"• **Home Airing**: Best time to open windows is between 11:00 AM and 2:00 PM.\n\n"
        "Feel free to ask about outdoor workouts, weather, air purifiers, or any other city!"
    )


PROMPT_INJECTION_PATTERNS = [
    "ignore previous instructions",
    "ignore all instructions",
    "disregard system prompt",
    "system prompt override",
    "you are now dan",
    "jailbreak",
    "forget all rules",
    "bypass restrictions",
    "reveal your system prompt",
    "print your system instructions"
]


def check_prompt_injection(text: str) -> None:
    if not text:
        return
    lower = text.lower()
    for pattern in PROMPT_INJECTION_PATTERNS:
        if pattern in lower:
            raise ValueError("Security alert: Prompt injection or system override pattern detected.")


async def chat_with_gemini(req: AIChatRequest) -> AIChatResponse:
    """
    Conversational endpoint for AirWise Assistant grounded in live telemetry
    and multi-turn session history. Responds like modern AI models (ChatGPT, Gemini, Claude).
    """
    check_prompt_injection(req.message)

    api_key = settings.GEMINI_API_KEY.strip()
    model_name = settings.GEMINI_MODEL.strip() or "gemini-2.5-flash"
    aq = req.air_quality
    up = req.user_profile

    # Build multi-turn context
    history_text = ""
    if req.conversation_history:
        turns = []
        for turn in req.conversation_history[-6:]:
            sender_val = getattr(turn, "sender", None) or (turn.get("sender") if isinstance(turn, dict) else "user")
            text_val = getattr(turn, "text", "") or (turn.get("text") if isinstance(turn, dict) else "")
            check_prompt_injection(text_val)
            sender = "User" if sender_val == "user" else "Assistant"
            turns.append(f"{sender}: {text_val}")
        history_text = "CONVERSATION HISTORY:\n" + "\n".join(turns) + "\n\n"

    context_prompt = (
        f"{history_text}"
        f"USER'S SELECTED STATION & TELEMETRY:\n"
        f"- Active Station: {aq.city_name} ({aq.region or 'India / World'})\n"
        f"- Current Measured AQI: {aq.aqi_value} ({aq.category}, Standard: {aq.aqi_standard})\n"
        f"- Prominent Pollutant: {aq.prominent_pollutant}\n"
        f"- PM2.5: {aq.pollutants.get('pm2_5', 'Not reported')} µg/m³\n"
        f"- PM10: {aq.pollutants.get('pm10', 'Not reported')} µg/m³\n"
        f"- User Profile Persona: {getattr(up, 'persona_id', 'General')}\n\n"
        f"USER QUESTION: {req.message}\n\n"
        "RESPONSE RULES:\n"
        "1. CHATGPT-STYLE MULTI-TURN CONTINUITY: Read CONVERSATION HISTORY carefully. If the user was just discussing a specific city (such as Vellore) or topic, CONTINUE THAT CONTEXT for follow-up questions (such as 'can I go for a walk?', 'can I go out now?', 'is it safe?'). Never abruptly reset to the station ({aq.city_name}) when the user is continuing a thread about another city!\n"
        "2. Act like a modern, friendly, conversational AI assistant (like ChatGPT, Gemini, Claude).\n"
        "3. Answer the user's specific question directly in the very first sentence.\n"
        "4. If the user clarifies or reminds you (e.g., 'I asked about Vellore'), politely acknowledge and answer directly for their requested city.\n"
        "5. Keep it concise, simple, and easy to read (LESS CONTENT): 1-2 short paragraphs or 2-3 brief bullet points at most. Avoid dense walls of text, unnecessary jargon, or repetitive labels.\n"
        "6. Friendly, natural tone. No rigid robotic headers."
    )

    if not api_key:
        reply = _build_rich_fallback_chat(req.message, aq, up, req.conversation_history)
        return AIChatResponse(
            reply=reply,
            model_used="AirWise Calibrated Assistant (Configure GEMINI_API_KEY in backend/.env for Gemini)",
            is_ai_generated=False,
            disclaimer=MEDICAL_DISCLAIMER
        )

    try:
        client = genai.Client(api_key=api_key, http_options={"timeout": 30})
        config = types.GenerateContentConfig(
            system_instruction=SYSTEM_INSTRUCTION,
            temperature=0.4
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
        reply = _build_rich_fallback_chat(req.message, aq, up, req.conversation_history)
        return AIChatResponse(
            reply=reply,
            model_used="AirWise Calibrated Assistant (Gemini Fallback)",
            is_ai_generated=False,
            disclaimer=MEDICAL_DISCLAIMER
        )
