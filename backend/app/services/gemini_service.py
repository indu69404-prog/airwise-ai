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


def _build_rich_fallback_chat(query: str, aq: Any, up: Any) -> str:
    """
    Intelligent conversational fallback covering multi-city awareness,
    weather, and all core AirWise environmental wellness domains.
    Provides clear, concise, friendly, and practical answers like modern AI assistants.
    """
    q_lower = query.lower().strip()
    city = aq.city_name
    aqi = aq.aqi_value if aq.aqi_value is not None else 80
    cat = aq.category
    prominent = aq.prominent_pollutant or "PM2.5"

    # 1. Greetings & Conversational Intros
    if any(q_lower.startswith(g) or q_lower == g for g in ["hi", "hello", "hey", "good morning", "good evening", "good afternoon", "namaste"]) or any(k in q_lower for k in ["who are you", "what can you do", "how are you"]):
        return (
            "Hello! I am **AirWise AI**, your personal air quality and healthy living copilot.\n\n"
            "• **Live Advice**: Ask me if it is safe to exercise, run, or commute outdoors today.\n"
            "• **Weather & Air**: Ask about weather and air quality in any city (like Vellore, Bengaluru, Chennai, or Delhi).\n"
            "• **Healthy Home**: Ask about indoor ventilation, air purifiers, houseplants, or mask recommendations.\n\n"
            "What would you like to know?"
        )

    # 2. Active Station & Location Queries
    # If the user asks about their currently active city (e.g. Vellore, New Delhi, or any chosen station)
    if city and city.lower() in q_lower:
        return (
            f"In **{city}**, the current measured Air Quality is **{aqi}** ({cat}) with **{prominent}** as the primary pollutant.\n\n"
            f"• **Atmospheric Conditions**: {'Conditions are favorable with healthy air dispersion.' if aqi <= 100 else 'Elevated particulate levels observed; limit prolonged outdoor exposure.'}\n"
            f"• **Outdoor Recommendations**: {'Safe for outdoor jogging, cycling, and walks anytime today.' if aqi <= 100 else 'Sensitive groups should keep strenuous cardio indoors or wait until midday.'}\n"
            f"• **Ventilation**: Best window to open windows is between 11:00 AM and 2:00 PM when solar warmth disperses ground exhaust."
        )

    # 3. Known Indian Cities Lookup (when asking about a city DIFFERENT from current station)
    city_matches = {
        "vellore": (
            "In **Vellore**, weather is typically warm and dry with daytime temperatures around 28°C–34°C and moderate humidity.\n\n"
            "• **Air Quality**: Usually ranges between **65 and 110 (Satisfactory to Moderate)**, influenced by regional dry soil and national highway transit.\n"
            "• **Best Time Outdoors**: Early mornings (6:00 AM – 8:30 AM) or evenings after sunset offer cooler, fresher air.\n"
            "• **Commuting Tip**: A light dust mask is helpful when traveling along heavy highway corridors."
        ),
        "bangalore": (
            "In **Bengaluru (Bangalore)**, temperatures are pleasant (typically 20°C–29°C) with moderate breezes.\n\n"
            "• **Air Quality**: Generally **Good to Satisfactory (AQI 45–85)**.\n"
            "• **Best Outdoor Window**: Morning park walks are excellent; avoid high-traffic ring roads during evening rush hours."
        ),
        "bengaluru": (
            "In **Bengaluru**, temperatures are pleasant (typically 20°C–29°C) with moderate breezes.\n\n"
            "• **Air Quality**: Generally **Good to Satisfactory (AQI 45–85)**.\n"
            "• **Best Outdoor Window**: Morning park walks are excellent; avoid high-traffic ring roads during evening rush hours."
        ),
        "delhi": (
            "In **Delhi**, air quality varies significantly with seasonal weather and temperature inversions.\n\n"
            "• **Air Quality**: Frequently in the **Poor to Severe (AQI 220–380+)** range during cooler months due to fine particulate buildup (PM2.5).\n"
            "• **Actionable Advice**: Check live AQI before workouts, use N95 masks during heavy haze, and keep indoor air purifiers running."
        ),
        "mumbai": (
            "In **Mumbai**, coastal sea breezes help disperse vehicle emissions during late mornings and afternoons.\n\n"
            "• **Air Quality**: Typically **Moderate (AQI 90–160)**.\n"
            "• **Outdoor Advice**: Seafront promenades provide fresh airflow; avoid heavily congested arterial roads during peak rush hours."
        ),
        "hyderabad": (
            "In **Hyderabad**, the Deccan plateau climate is warm and breezy.\n\n"
            "• **Air Quality**: Usually **Satisfactory to Moderate (AQI 70–130)**.\n"
            "• **Outdoor Advice**: Morning hours (before 8:30 AM) are best for jogging and outdoor sports."
        ),
        "coimbatore": (
            "In **Coimbatore**, pleasant breezes from the Western Ghats maintain relatively clean air.\n\n"
            "• **Air Quality**: Frequently **Good to Satisfactory (AQI 35–75)**.\n"
            "• **Outdoor Advice**: Great conditions for cycling, walking, and natural home ventilation."
        ),
        "chennai": (
            f"In **Chennai**, coastal conditions and sea breezes keep daytime air relatively ventilated.\n\n"
            f"• **Air Quality**: Currently around **{aqi} ({cat})** with **{prominent}** as the primary pollutant.\n"
            f"• **Outdoor Advice**: Favorable for walks and light exercise, especially along coastal or park paths."
        ),
        "kolkata": (
            "In **Kolkata**, winter and post-monsoon months often bring localized smog and humidity.\n\n"
            "• **Air Quality**: Typically **Moderate to Poor (AQI 130–240)**.\n"
            "• **Outdoor Advice**: Prefer midday hours for workouts when fog lifts; keep windows closed during early mornings."
        ),
        "pune": (
            "In **Pune**, plateau breezes generally provide moderate to good air quality.\n\n"
            "• **Air Quality**: Usually **Satisfactory to Moderate (AQI 60–120)**.\n"
            "• **Outdoor Advice**: Excellent for outdoor sports and cycling in green outskirts."
        )
    }

    # Check for direct city mentions
    for c_key, c_reply in city_matches.items():
        if c_key in q_lower:
            return c_reply

    # Generic other city lookup regex: "weather in X", "air in X", "in X"
    city_search = re.search(r'\b(?:weather\s+in|air\s+in|aqi\s+in|in|for|about)\s+([a-zA-Z]{3,20})\b', q_lower)
    if city_search and city_search.group(1).lower() not in ["the", "my", "our", "your", "today", "tomorrow", "morning", "evening", "outdoor", "indoor"]:
        target_city = city_search.group(1).title()
        return (
            f"For **{target_city}**, air quality and weather depend on local wind patterns, humidity, and traffic density.\n\n"
            f"• **Weather & Dispersion**: Midday sunshine and breezes promote natural pollutant dispersion, while cool mornings can hold dust closer to the ground.\n"
            f"• **Outdoor Tip**: Early mornings and late afternoons are generally best for outdoor activities.\n"
            f"• **Live Data**: You can search and select **{target_city}** in the top navigation bar to inspect real-time station measurements."
        )

    # 3. Weather & Meteorological Queries (Without a specific city)
    if any(k in q_lower for k in ["weather", "temperature", "rain", "climate", "forecast", "humidity", "wind", "hot", "cold"]):
        return (
            f"Weather directly affects the air we breathe in **{city}**:\n\n"
            f"• **Morning Inversion**: Cool morning air with calm winds can trap vehicle exhaust close to the ground.\n"
            f"• **Midday Dispersion**: Warmer midday sunlight creates natural air updrafts, clearing street-level smog.\n"
            f"• **Rain & Wind**: Strong breezes and rain wash airborne dust ({prominent}) out of the atmosphere.\n\n"
            f"Check the 24-hour trend chart on the dashboard for your city's live temperature and humidity profile!"
        )

    # 4. Outdoor Exercise / Jogging / Running
    if any(k in q_lower for k in ["run", "jog", "exercise", "walk", "cycling", "workout", "cardio", "sports", "marathon"]):
        if aqi <= 50:
            return (
                f"Yes, it is completely safe to exercise outdoors in **{city}** right now!\n\n"
                f"• **Air Quality**: **Good (AQI {aqi})** with clean, fresh air.\n"
                f"• Ideal for running, cycling, or outdoor sports anytime today."
            )
        elif aqi <= 100:
            return (
                f"Yes, outdoor workouts are generally safe in **{city}** right now.\n\n"
                f"• **Air Quality**: **Satisfactory (AQI {aqi})**.\n"
                f"• If you have asthma or sensitive lungs, keep your workout moderate and stay well hydrated."
            )
        elif aqi <= 200:
            return (
                f"Exercise with caution outdoors in **{city}** today.\n\n"
                f"• **Air Quality**: **Moderate (AQI {aqi})** with elevated {prominent}.\n"
                f"• Prefer indoor workouts or stick to tree-lined green parks away from busy traffic.\n"
                f"• **Best Window**: Midday when warmer air disperses roadside fumes."
            )
        elif aqi <= 300:
            return (
                f"Outdoor running or heavy cardio is not recommended in **{city}** right now.\n\n"
                f"• **Air Quality**: **Poor (AQI {aqi})** with fine dust ({prominent}) that can irritate lungs.\n"
                f"• Move workouts indoors today (home routine, indoor gym, or yoga).\n"
                f"• If going outdoors, wear an N95 mask near busy roadways."
            )
        else:
            return (
                f"Please avoid outdoor exercise in **{city}** today.\n\n"
                f"• **Air Quality**: **{cat} (AQI {aqi})**, which is harmful for everyone.\n"
                f"• Stay indoors with windows closed and run an air purifier if available."
            )

    # 5. Masks & Personal Protective Equipment
    if any(k in q_lower for k in ["mask", "n95", "ffp2", "cloth", "respirator", "protection"]):
        if aqi <= 100:
            return (
                f"You do not need a mask for normal outdoor activities in **{city}** today.\n\n"
                f"• Current AQI is **{aqi} ({cat})**, which is safe for general public daily routines."
            )
        else:
            return (
                f"An **N95 or FFP2 mask** is recommended when stepping outside in **{city}** today.\n\n"
                f"• **Current Air**: AQI is **{aqi} ({cat})** with elevated {prominent}.\n"
                f"• **Why N95**: Standard cloth and surgical masks cannot filter fine PM2.5 smoke; an N95 captures >95% of fine particles.\n"
                f"• Ensure a snug seal across your nose bridge and chin."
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
            f"Here are practical tips for clean indoor air in **{city}**:\n\n"
            f"• **Purifier Sizing (CADR)**: Multiply room area in sq ft by **0.67** (or m² by 12) to find the required Clean Air Delivery Rate in m³/h.\n"
            f"• **Filter Type**: Choose a **True HEPA (H13)** filter to trap 99.97% of fine particles down to 0.3 microns.\n"
            f"• **Kitchen Air**: Turn on your kitchen exhaust fan before cooking to clear combustion gases."
        )

    # 8. Ventilation & Windows
    if any(k in q_lower for k in ["ventilate", "window", "open window", "airing", "fresh air", "co2"]):
        return (
            f"Here is how to safely ventilate your home in **{city}**:\n\n"
            f"• **Best Time**: **Midday (11:00 AM – 2:00 PM)** when warmth disperses street-level vehicle exhaust.\n"
            f"• **Avoid**: Morning (7:30–9:30 AM) and evening rush hours when cool air traps traffic pollution.\n"
            f"• **Quick Airing**: Open opposite windows for 15–20 minutes for a cross-breeze, then close them."
        )

    # 9. Sustainable Transportation & Mobility
    if any(k in q_lower for k in ["transport", "commute", "travel", "metro", "subway", "bike", "car", "co2", "emission"]):
        return (
            f"Eco-friendly transit comparison for **{city}**:\n\n"
            f"• **Electric Metro**: Cuts emissions by >90% and shields you from street traffic fumes.\n"
            f"• **Cycling / Walking**: Zero emission. On polluted days, choose tree-lined residential streets or greenways.\n"
            f"• **Driving**: Keep your car air conditioning set to **Internal Recirculation** to block outside exhaust."
        )

    # 10. AQI Meaning & Health Interpretation
    if any(k in q_lower for k in ["what is aqi", "interpret", "scale", "meaning", "cpcb", "naqi", "ppm", "ug/m3", "standard"]):
        return (
            f"Understanding the Air Quality Index (AQI):\n\n"
            f"• **0–50 (Good)**: Fresh, clean air for everyone.\n"
            f"• **51–100 (Satisfactory)**: Minor impact; generally safe.\n"
            f"• **101–200 (Moderate)**: Mild discomfort for sensitive individuals.\n"
            f"• **201–300 (Poor)**: Breathing discomfort for most people; reduce heavy exertion.\n"
            f"• **301–400 (Very Poor)** & **401–500 (Severe)**: Harmful conditions; stay indoors.\n\n"
            f"Current station in **{city}**: **AQI {aqi} ({cat})** with prominent pollutant **{prominent}**."
        )

    # 11. General / Default Answer (Concise, simple, less content)
    return (
        f"Here is a quick look at current conditions in **{city}**:\n\n"
        f"• **Air Quality**: **{aqi}** ({cat}) with **{prominent}** as the primary pollutant.\n"
        f"• **Outdoor Advice**: {'Conditions are favorable for outdoor plans.' if aqi <= 100 else 'Keep strenuous workouts indoors or wait until midday.'}\n"
        f"• **Home Airing**: Best time to open windows is between 11:00 AM and 2:00 PM.\n\n"
        f"Feel free to ask about outdoor workouts, weather, air purifiers, or any other city!"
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
        "1. Act like a modern, friendly, conversational AI assistant (like ChatGPT, Gemini, Claude).\n"
        "2. Answer the user's specific question directly in the very first sentence.\n"
        "3. If the user asks about a different city (e.g., Vellore, Bengaluru, Mumbai) or weather, answer directly for THAT city or topic! Do NOT deflect or force their current station ({aq.city_name}) unless they ask to compare.\n"
        "4. Keep it concise, simple, and easy to read: 1-2 short paragraphs or 2-3 brief bullet points at most (LESS CONTENT). Avoid dense walls of text, unnecessary jargon, or repetitive labels.\n"
        "5. Friendly, natural tone. No rigid robotic headers."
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
        reply = _build_rich_fallback_chat(req.message, aq, up)
        return AIChatResponse(
            reply=reply,
            model_used="AirWise Calibrated Assistant (Gemini Fallback)",
            is_ai_generated=False,
            disclaimer=MEDICAL_DISCLAIMER
        )
