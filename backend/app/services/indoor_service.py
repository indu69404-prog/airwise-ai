"""
AirWise AI - Indoor Air Quality & Purification Intelligence Service
Powered by Google Gemini 3.8 Flash via the official google-genai SDK.

Provides interactive recommendations covering:
1. Ventilation decisions (conditioned on outdoor air quality & diurnal dispersion)
2. Indoor pollution sources (combustion, chemicals, bio-allergens)
3. Cooking and cleaning practices (exhaust ventilation, back-burner physics, damp mopping)
4. Air filtration & CADR sizing (AHAM 5-ACH standard, True HEPA H13 vs ionizers)
5. Dust reduction (microfiber electrostatic capture, HEPA vacuuming, humidity control)
6. Practical low-cost improvements (DIY Corsi-Rosenthal boxes, draft sealing, window screens)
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
    IndoorAnalysisRequest,
    IndoorAnalysisResponse,
    VentilationDecision,
    IndoorPollutionSourceAssessment,
    CookingCleaningHygiene,
    FiltrationGuidance,
    DustReductionProtocol,
    LowCostImprovement
)

# In-memory cache for indoor analyses
_INDOOR_CACHE: Dict[str, Dict[str, Any]] = {}
INDOOR_CACHE_TTL = 600  # 10 minutes

INDOOR_MEDICAL_DISCLAIMER = (
    "Environmental Health Notice: Indoor air recommendations are grounded in building science, "
    "ASHRAE standards, and measured atmospheric telemetry. They provide preventive exposure reduction "
    "and indoor hygiene guidelines and do not constitute medical or clinical treatment. "
    "Individuals with chronic respiratory conditions should follow their physician's medical directives."
)

INDOOR_SYSTEM_INSTRUCTION = f"""You are AirWise Indoor Air Quality Specialist, an expert in indoor environmental engineering, building physics, building hygiene, and aerobiology.
Your mission is to provide rigorous, actionable, and interactive indoor air recommendations grounded in real measured outdoor atmospheric conditions and specific room characteristics.

CRITICAL INSTRUCTIONS & GROUNDING RULES:
1. OUTDOOR AIR DEPENDENCY:
   - Always evaluate outdoor air quality (AQI, PM2.5, prominent pollutant, category) before advising on ventilation!
   - Explicitly explain WHEN and WHY ventilation decisions depend on outdoor conditions:
     * When outdoor AQI is Poor (>200) or Unhealthy (>150), opening windows brings toxic PM2.5 and nitrogen dioxide indoors. Advise keeping windows sealed and relying on mechanical True HEPA filtration.
     * When outdoor AQI is Moderate (101-200), advise timed purge ventilation only during the lowest-pollution window (typically 12:00-14:00 PM when thermal inversion has broken) followed immediately by high-speed air purifier operation.
     * When outdoor AQI is Good or Satisfactory (<=100), actively encourage natural cross-ventilation to disperse indoor carbon dioxide (CO2), volatile organic compounds (VOCs), and moisture.
2. INDOOR POLLUTION SOURCES:
   - Analyze specific sources present: Gas stove combustion (NO2, CO, ultrafine particles), incense/candles (PM2.5, benzene, PAHs), cleaning chemicals (VOCs, aerosolized terpenes), carpeting/dust (dust mites, endotoxins), pet dander.
3. COOKING & CLEANING HYGIENE:
   - Specific actionable protocols: Turn on range hood exhaust 2 minutes BEFORE igniting burners and leave on for 10-15 minutes AFTER; cook on back burners where range hood capture efficiency is 30-50% higher; wet mop/damp microfiber wipe instead of dry sweeping (dry sweeping re-suspends respirable dust); avoid aerosolized fragranced cleaners.
4. AIR FILTRATION & CADR SIZING:
   - Apply the AHAM standard: 5 Air Changes per Hour (ACH) for allergy and particulate defense.
   - CADR (m³/h) = Room Area (m²) * Ceiling Height (m) * 5.
   - Emphasize True HEPA (H13 rating or higher: 99.97% removal down to 0.3 µm) and activated carbon for gaseous VOCs.
   - Strictly warn against uncertified ozone-generating ionizers which produce lung-irritating ozone and secondary aerosols.
5. DUST REDUCTION:
   - Microfiber electrostatic capture, sealed HEPA vacuuming, weekly hot washing of bedding (>55°C / 130°F), and target indoor relative humidity between 40% and 50% (prevents mold proliferation above 60% and dust mite expansion).
6. PRACTICAL LOW-COST IMPROVEMENTS:
   - DIY Corsi-Rosenthal box (box fan + MERV 13 filters: high CADR at 70% lower cost), door sweeps/draft stoppers, window mesh screens, and scientifically grounded plant recommendations (clarifying that while plants support humidity and well-being, mechanical HEPA is essential for fine PM2.5).
7. SAFETY DISCLAIMER:
   - Always include the environmental health notice.

{INDOOR_MEDICAL_DISCLAIMER}
"""


def _get_cache_key(req: IndoorAnalysisRequest) -> str:
    key_dict = {
        "city": req.city.strip().lower(),
        "aqi": req.air_quality.aqi_value,
        "cat": req.air_quality.category,
        "std": req.air_quality.aqi_standard,
        "room": req.room_type,
        "area": req.room_area_sqm,
        "height": req.ceiling_height_m,
        "window": req.current_window_status,
        "purifier": req.purifier_type,
        "cooking": req.cooking_source,
        "sources": sorted(req.indoor_sources or []),
        "persona": req.persona_id
    }
    raw = json.dumps(key_dict, sort_keys=True)
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()


def _get_cached_indoor_analysis(key: str) -> Optional[IndoorAnalysisResponse]:
    if key in _INDOOR_CACHE:
        entry = _INDOOR_CACHE[key]
        if time.time() < entry["expires_at"]:
            return entry["response"]
        else:
            del _INDOOR_CACHE[key]
    return None


def _set_cached_indoor_analysis(key: str, response: IndoorAnalysisResponse):
    _INDOOR_CACHE[key] = {
        "response": response,
        "expires_at": time.time() + INDOOR_CACHE_TTL
    }


def _generate_calibrated_indoor_analysis(req: IndoorAnalysisRequest) -> IndoorAnalysisResponse:
    """
    Calibrated deterministic indoor air quality engine grounded in ASHRAE 62.2,
    AHAM CADR specifications, and atmospheric boundary layer interaction.
    """
    aq = req.air_quality
    aqi = aq.aqi_value if aq.aqi_value is not None else 85
    cat = aq.category
    prominent = aq.prominent_pollutant or "PM2.5"
    city = req.city
    area = req.room_area_sqm or 25.0
    height = req.ceiling_height_m or 2.5
    room = req.room_type or "living"
    sources = set(req.indoor_sources or [])

    # CADR calculations: 5 Air Changes per Hour (ACH)
    volume_m3 = area * height
    target_ach = 5
    cadr_m3h = int(round(volume_m3 * target_ach))
    cadr_cfm = int(round(cadr_m3h * 0.588))

    # Ventilation Decision grounded in outdoor AQI
    if aqi > 200:
        v_rec = "Keep Windows Sealed & Run True HEPA Continuous Purifier"
        v_status = "Critical Warning: Keep Sealed"
        v_color = "red"
        v_action = (
            f"Outdoor air in {city} is {cat} (AQI {aqi}). External {prominent} concentrations are toxic. "
            "Opening windows will rapidly pollute indoor air, creating fine particulate levels up to 70% of outdoor air."
        )
        v_dep = (
            f"Ventilation decisions are strictly governed by outdoor pollution. With outdoor AQI at {aqi} ({cat}), "
            "natural ventilation is a hazard rather than a benefit. Keep all exterior apertures sealed. "
            "Rely exclusively on mechanical HEPA air filtration with recirculating internal airflow."
        )
        v_optimal = "No natural ventilation recommended under current ambient conditions"
        v_worst = "Morning and evening rush hours (07:00 - 10:00 & 18:00 - 22:00) during surface boundary layer trapping"
        v_co2 = (
            "If room occupancy causes stuffiness or CO2 rises above 1,000 ppm, execute a 5-minute rapid cross-draft purge "
            "at 13:00 (midday thermal dispersion peak), then immediately reseal windows and run your purifier on Turbo/Max for 30 minutes."
        )
    elif aqi > 100:
        v_rec = "Timed Window Airing Only During Midday Off-Peak Hours"
        v_status = "Timed Purge Strategy"
        v_color = "amber"
        v_action = (
            f"Outdoor AQI is {aqi} ({cat}). Outdoor air quality is suboptimal. Avoid continuous open windows, "
            "especially during morning and evening vehicular traffic spikes."
        )
        v_dep = (
            f"Because outdoor air quality is Moderate ({aqi} AQI), full-day ventilation will allow {prominent} to build up indoors. "
            "However, closed rooms accumulate respiratory CO2 (leading to cognitive fatigue above 1,000 ppm) and moisture. "
            "The safe strategy is timed midday purge airing when solar heating lifts the urban boundary layer."
        )
        v_optimal = "12:30 PM - 14:30 PM (Midday convective mixing disperses street-level tailpipe exhaust)"
        v_worst = "07:30 AM - 09:30 AM & 18:30 PM - 21:00 PM (Peak traffic emissions & nocturnal inversion)"
        v_co2 = (
            "Crack opposite windows for 10-15 minutes during the midday window to create a cross-breeze, "
            "flushing indoor CO2. Reseal windows and turn on air filtration to scrub any introduced particulates."
        )
    else:
        v_rec = "Continuous or Generous Natural Cross-Ventilation Encouraged"
        v_status = "Open Windows Favorable"
        v_color = "emerald"
        v_action = (
            f"Outdoor air in {city} is {cat} (AQI {aqi}). Ambient air is fresh and safe. "
            "Open windows across opposite sides of the residence to establish natural cross-ventilation."
        )
        v_dep = (
            f"When outdoor AQI is clean ({aqi} - {cat}), outdoor air is your greatest asset. "
            "Outdoor air flushes volatile organic compounds (VOCs) from furniture, formaldehyde, cooking moisture, "
            "and carbon dioxide out of the home naturally at zero energetic cost."
        )
        v_optimal = "08:00 AM - 18:00 PM (Take full advantage of clean ambient conditions)"
        v_worst = "Late night if localized humidity exceeds 85% or nearby wood burning occurs"
        v_co2 = (
            "Keep bedroom and living area windows cracked 5-10 cm to maintain indoor CO2 levels below 650 ppm, "
            "ensuring optimal sleep quality and mental clarity."
        )

    vent_decision = VentilationDecision(
        recommendation=v_rec,
        status_level=v_status,
        badge_color=v_color,
        action_summary=v_action,
        outdoor_dependency_explanation=v_dep,
        optimal_ventilation_window=v_optimal,
        worst_ventilation_window=v_worst,
        co2_management_advice=v_co2
    )

    # Pollution Sources Assessment
    pollution_sources: List[IndoorPollutionSourceAssessment] = []
    
    if "gas_stove" in sources or req.cooking_source == "gas_stove" or room == "kitchen":
        pollution_sources.append(IndoorPollutionSourceAssessment(
            source_name="Gas Cooking Burners & Combustion",
            pollutants_released="Nitrogen Dioxide (NO2), Carbon Monoxide (CO), Ultrafine Particulate Matter (UFP)",
            risk_level="High",
            impact_description="Gas flame combustion without high-efficiency exhaust exposes indoor occupants to NO2 levels that frequently exceed WHO 1-hour outdoor limits (200 µg/m³), exacerbating pediatric asthma.",
            mitigation_action="Always activate range exhaust hood on HIGH 2 minutes before igniting burners, cook on back burners, and cover pots with lids."
        ))

    if "incense_candles" in sources:
        pollution_sources.append(IndoorPollutionSourceAssessment(
            source_name="Incense Sticks, Scented Candles & Dhoop",
            pollutants_released="Fine PM2.5, Polycyclic Aromatic Hydrocarbons (PAHs), Benzene, Formaldehyde",
            risk_level="High",
            impact_description="Burning a single incense stick generates indoor PM2.5 peaks up to 450 µg/m³ in typical rooms, alongside carcinogenic aromatic hydrocarbons.",
            mitigation_action="Substitute combustion fragrance with electric reed diffusers, pure essential oil cold ultrasonic nebulizers, or dry potpourri."
        ))

    if "cleaning_chemicals" in sources:
        pollution_sources.append(IndoorPollutionSourceAssessment(
            source_name="Synthetic Aerosols & Fragranced Cleaning Agents",
            pollutants_released="Volatile Organic Compounds (VOCs), Terpenes, Formaldehyde secondary by-products",
            risk_level="Moderate",
            impact_description="Aerosol cleaners and pine/citrus fragranced products release terpenes that react with ambient ozone to form secondary organic aerosols and airborne formaldehyde.",
            mitigation_action="Switch to certified fragrance-free, plant-based cleaning solutions, diluted white vinegar, and baking soda. Avoid synthetic aerosol sprays."
        ))

    if "carpeting_dust" in sources or room in ["living", "bedroom"]:
        pollution_sources.append(IndoorPollutionSourceAssessment(
            source_name="Carpeting, Upholstery & Settled Dust Reservoir",
            pollutants_released="Der p 1 Dust Mite Allergens, Endotoxins, Coarse PM10, Shed Fibers",
            risk_level="Moderate",
            impact_description="Carpets act as pollutant sinks. Walking over carpets re-suspends up to 10,000 particles per liter of air, triggering allergic rhinitis and morning congestion.",
            mitigation_action="Vacuum twice weekly using a sealed HEPA vacuum cleaner with a motorized brush roll. Maintain indoor relative humidity below 50% to dehydrate dust mite colonies."
        ))

    if "pets" in sources:
        pollution_sources.append(IndoorPollutionSourceAssessment(
            source_name="Pet Dander & Salivary Proteins (Can f 1 / Fel d 1)",
            pollutants_released="Microscopic protein flakes (1-5 microns), Sebaceous secretions",
            risk_level="Moderate",
            impact_description="Pet dander remains airborne for hours due to microscopic particle size and easily adheres to clothing, bedding, and soft furnishings.",
            mitigation_action="Establish pet-free sleep zones, wash pet bedding weekly in hot water (>60°C), and position an air purifier near pet resting areas."
        ))

    if not pollution_sources:
        pollution_sources.append(IndoorPollutionSourceAssessment(
            source_name="General Indoor Microclimate & Surface Off-Gassing",
            pollutants_released="Settled dust, moisture, skin flakes, mild VOC off-gassing",
            risk_level="Low",
            impact_description="Standard residential rooms continuously shed human epithelial cells and off-gas trace VOCs from furniture laminates.",
            mitigation_action="Maintain routine damp microfiber dusting and run continuous low-speed air circulation with HEPA filtration."
        ))

    # Cooking and Cleaning Practices
    cooking_cleaning = CookingCleaningHygiene(
        cooking_practices=[
            "Pre-Ventilation Protocol: Switch the range exhaust hood to HIGH at least 2 minutes prior to lighting gas burners or heating oil to establish thermal updraft capture.",
            "Back-Burner Priority: Prioritize the rear burners of the stovetop. Range hoods capture up to 50% more effluent from rear burners compared to front burners.",
            "Simmer & Splatter Control: Cover skillets and pots with fitted lids to trap aerosolized grease droplets, steam, and volatile organic food acids.",
            "Post-Cooking Exhaust Overrun: Keep the kitchen exhaust running for 10 to 15 minutes after extinguishing the burners to flush residual combustion nitrogen dioxide.",
            "Cooktop Upgrade Pathway: Plan a transition to electric induction cooktops, which produce zero combustion gases (NO2, CO, or formaldehyde)."
        ],
        cleaning_practices=[
            "Damp Microfiber Mopping: Always clean floors and hard surfaces with damp microfiber cloths. Dry sweeping and feather dusters re-suspend up to 80% of fine settling particles into the breathing zone.",
            "HEPA Vacuum Exhaust: Ensure the vacuum cleaner utilizes an airtight, sealed HEPA filter. Non-HEPA vacuums act as aerosol dispersal devices, venting respirable soot back into the room.",
            "Fragrance-Free Formulations: Select unfragranced, eco-certified detergents. Avoid scented bleach, ammonia-containing floor cleaners, and plug-in artificial fragrance devices.",
            "Natural Solvent Solutions: Use 50:50 white vinegar and water for glass and descaling, and sodium bicarbonate (baking soda) paste for grease scrubbing without chemical VOC emission."
        ],
        products_to_avoid=[
            "Synthetic aerosol room fresheners and deodorizing sprays",
            "Scented candles, paraffin wax diffusers, and mosquito coils",
            "Chlorine bleach mixed with ammonia or acidic detergents (generates toxic chloramine gas)",
            "Uncertified ozone-emitting 'air freshener' plug-in devices"
        ],
        safe_alternatives=[
            "Pure white distilled vinegar and warm water for surface cleaning",
            "Baking soda for non-toxic odor absorption and grease scouring",
            "Cold ultrasonic water diffusers with 100% natural pure plant extracts (intermittent use)",
            "Active charcoal odor absorbers for enclosed closets and shoe storage"
        ]
    )

    # Air Filtration Guidance
    filtration = FiltrationGuidance(
        recommended_ach=target_ach,
        recommended_cadr_m3h=cadr_m3h,
        recommended_cadr_cfm=cadr_cfm,
        filter_technology_recommendation=(
            f"True HEPA (H13 or H14 rating) paired with an Activated Carbon honeycomb bed. "
            f"For this {area} m² room, select a unit with a certified Clean Air Delivery Rate (CADR) of at least "
            f"{cadr_m3h} m³/h ({cadr_cfm} CFM) to achieve 5 clean air exchanges per hour."
        ),
        placement_and_maintenance=[
            "Optimal Elevation: Place the purifier on the floor or low shelf at human breathing zone level, at least 30 cm (1 foot) away from walls and heavy curtains.",
            "Unobstructed Airflow: Avoid placing purifiers behind sofas, television consoles, or inside wardrobes where inlet airflow is restricted.",
            "Pre-Filter Cleaning: Vacuum or hand-wash the outer mesh pre-filter every 2 to 4 weeks to remove coarse hair and fibers, protecting the delicate HEPA layer.",
            "HEPA Replacement Cycle: Replace True HEPA cartridges every 6 to 12 months depending on ambient city pollution levels. Never wash a HEPA filter with water.",
            "Continuous 24/7 Low Operation: Run the purifier continuously on low/sleep mode rather than switching it on and off. Continuous operation maintains steady low particulate baselines."
        ],
        ozone_ionizer_warning=(
            "CRITICAL WARNING: Avoid ionic purifiers, electrostatic precipitators without ozone shields, "
            "or 'air ionizers' that emit ozone (O3). Ozone is a potent pulmonary irritant that scars lung tissue "
            "and reacts with household cleaning chemicals to create secondary toxic aldehydes."
        )
    )

    # Dust Reduction Protocol
    dust_reduction = DustReductionProtocol(
        dusting_technique="Microfiber Electrostatic Wiping: Use lightly dampened microfiber cloths folded into quadrants. The microscopic split fibers hold dust via van der Waals forces rather than releasing it into the air.",
        vacuuming_advice="Sealed HEPA Filtration Vacuuming: Vacuum carpets and upholstery slowly (approximately 20 seconds per square meter) twice weekly using a motorized beater-brush head.",
        bedding_and_textiles="Allergen Barrier Encasings: Encase mattresses, duvets, and pillows in certified dust-mite-proof micro-weave zippered protectors. Wash pillowcases and bedsheets weekly at 60°C (140°F) to eliminate mite allergens.",
        humidity_sweet_spot="Maintain Indoor Relative Humidity between 40% and 50%. Relative humidity below 30% causes nasal mucosal drying, while humidity above 55% stimulates rapid dust mite propagation and fungal mold sporulation.",
        action_checklist=[
            "Deploy a wash-and-wipe entry doormat to trap up to 80% of outdoor soil and street soot at the front entrance.",
            "Establish a strict 'No Shoes Indoors' policy to prevent tracking heavy metals, pesticides, and tire microplastics inside.",
            "Wash synthetic curtains and soft window furnishings every 3 months in warm water.",
            "Clean ceiling fan blades using a pillowcase trick (slide pillowcase over blade to capture dust inside) before running fans."
        ]
    )

    # Practical Low-Cost Improvements
    low_cost = [
        LowCostImprovement(
            title="DIY Corsi-Rosenthal Box Air Purifier",
            cost_tier="Low Cost < ₹1,800 ($22)",
            estimated_impact="Delivers CADR of 550 - 750 m³/h (equivalent to commercial purifiers costing ₹15,000+)",
            action_steps=(
                "1. Procure a standard 20-inch box fan and 4 MERV 13 (or F7) furnace HVAC filters (20x20 inches).\n"
                "2. Tape the 4 filters into a cube structure with airflow arrows pointing inward.\n"
                "3. Secure a cardboard bottom and tape the box fan on top blowing upward.\n"
                "4. Seal all joints with duct tape. Provides massive clean air delivery at ultra-low energy and build cost."
            ),
            category="DIY Filtration"
        ),
        LowCostImprovement(
            title="Front Door Draft Sweep & Weatherstripping",
            cost_tier="Under ₹400 ($5)",
            estimated_impact="Reduces hallway pollution, corridor cooking fumes, and outdoor draft infiltration by 45%",
            action_steps=(
                "Affix a silicone or rubber sweep seal along the bottom edge of the entry door. "
                "Apply self-adhesive foam weatherstripping along window frames to block street dust from leaking in."
            ),
            category="Draft Sealing"
        ),
        LowCostImprovement(
            title="Entryway Shoe Disinfection & Microfiber Mat System",
            cost_tier="Under ₹350 ($4)",
            estimated_impact="Stops 75-80% of outdoor lead dust, polycyclic hydrocarbons, and microbial pathogens at the door",
            action_steps=(
                "Place a bristled outdoor mat outside the entrance and a dense microfiber washable runner inside. "
                "Store footwear in an enclosed shoe rack immediately upon entering."
            ),
            category="Habit Shift"
        ),
        LowCostImprovement(
            title="Science-Grounded CAM Plant Integration (Bedroom NASA Plants)",
            cost_tier="Low Cost < ₹600 ($7)",
            estimated_impact="Supplements night-time oxygenation, humidity moderation, and mild VOC scavenging",
            action_steps=(
                "Introduce 2-3 Snake Plants (Sansevieria trifasciata) or Spider Plants into sleeping areas. "
                "Snake plants utilize Crassulacean Acid Metabolism to absorb CO2 and release oxygen at night. "
                "*Reality check*: Plants provide psychological and humidity stabilization, but cannot replace mechanical HEPA for particulate pollution."
            ),
            category="Natural Air Moderation"
        )
    ]

    overall_status = (
        f"Outdoor air is {cat} (AQI {aqi}). "
        + ("Keep windows sealed and run continuous HEPA purification." if aqi > 150 else
           "Timed midday purge ventilation is recommended." if aqi > 100 else
           "Natural cross-ventilation is highly favorable and recommended.")
    )

    scientific_summary = (
        f"Indoor air assessment for {room.title()} in {city} calibrated against current outdoor AQI of {aqi} ({cat}) "
        f"with dominant pollutant {prominent}. Mechanical filtration target is {cadr_m3h} m³/h based on "
        f"AHAM 5-ACH standards for {area} m² volume. Ventilation hygiene is strictly modulated by ambient diurnal dispersion."
    )

    return IndoorAnalysisResponse(
        city=city,
        room_type=room,
        outdoor_aqi=aqi,
        outdoor_category=cat,
        prominent_pollutant=prominent,
        overall_indoor_status=overall_status,
        ventilation_decision=vent_decision,
        pollution_sources=pollution_sources,
        cooking_cleaning=cooking_cleaning,
        filtration=filtration,
        dust_reduction=dust_reduction,
        low_cost_improvements=low_cost,
        scientific_summary=scientific_summary,
        medical_disclaimer=INDOOR_MEDICAL_DISCLAIMER,
        model_used="AirWise Calibrated Building Science Engine (CPCB/ASHRAE/AHAM)",
        is_ai_generated=False
    )


def _build_indoor_prompt(req: IndoorAnalysisRequest) -> str:
    aq = req.air_quality
    area = req.room_area_sqm
    height = req.ceiling_height_m
    volume = area * height
    recommended_cadr = int(round(volume * 5))

    pollutants_str = ", ".join(f"{k.upper()}: {v}" for k, v in aq.pollutants.items() if v is not None) or "Not individual reported"

    return f"""MEASURED OUTDOOR AIR TELEMETRY:
- City/Station: {req.city} ({aq.region or 'India / World'})
- Outdoor AQI: {aq.aqi_value} ({aq.category}) [Standard: {aq.aqi_standard}]
- Prominent Pollutant: {aq.prominent_pollutant or 'PM2.5'}
- Concentrations: {pollutants_str}

TARGET INDOOR ROOM PARAMETERS:
- Room Type: {req.room_type}
- Floor Area: {area} m² ({round(area * 10.76)} sq ft)
- Ceiling Height: {height} m
- Room Air Volume: {volume} m³
- Calculated AHAM 5-ACH Required CADR: {recommended_cadr} m³/h ({round(recommended_cadr * 0.588)} CFM)
- Current Window State: {req.current_window_status}
- Existing Purifier Setup: {req.purifier_type} (Has Purifier: {req.has_air_purifier})
- Primary Cooking Source: {req.cooking_source}
- Active Indoor Pollution Sources Declared: {', '.join(req.indoor_sources or ['None specified'])}
- User Health Persona: {req.persona_id or 'General Public'}
- Specific Resident Concern: {req.custom_concern or 'Optimize clean air and respiratory hygiene'}

TASK:
Produce a rigorous, structured indoor air analysis complying strictly with the JSON schema:
1. Ventilation Decision: Detailed recommendation on whether windows should be opened or sealed, EXPLICITLY explaining when and why the decision depends on current outdoor air quality and diurnal patterns. Provide optimal and worst time windows and CO2 management advice.
2. Indoor Pollution Sources: Evaluate the active sources (gas stove combustion, incense/candles, cleaning chemicals, carpeting/dust, etc.) with pollutant types, risk level, and mitigation actions.
3. Cooking & Cleaning Practices: Precise actionable protocols (exhaust hood timing, back-burner usage, damp microfiber wiping, safe cleaning formulations).
4. Filtration Guidance: Specify CADR (target ~{recommended_cadr} m³/h), True HEPA vs ozone-emitting ionizers, placement rules, and maintenance schedules.
5. Dust Reduction: Microfiber techniques, sealed HEPA vacuuming, bedding hygiene, and target relative humidity range (40-50%).
6. Practical Low-Cost Improvements: Low-cost and DIY interventions including DIY Corsi-Rosenthal boxes, door draft sweeps, window screens, and realistic plant advice.
"""


async def generate_indoor_recommendations(req: IndoorAnalysisRequest) -> IndoorAnalysisResponse:
    """
    Generate contextual indoor air quality recommendations using Google Gemini (gemini-3.8-flash)
    with automated fallback to calibrated building science engine.
    """
    cache_key = _get_cache_key(req)
    cached = _get_cached_indoor_analysis(cache_key)
    if cached:
        return cached

    api_key = settings.GEMINI_API_KEY.strip()
    model_name = settings.GEMINI_MODEL.strip() or "gemini-3.8-flash"

    # If no Gemini API key configured, use calibrated engine
    if not api_key:
        fallback = _generate_calibrated_indoor_analysis(req)
        _set_cached_indoor_analysis(cache_key, fallback)
        return fallback

    prompt = _build_indoor_prompt(req)

    try:
        client = genai.Client(api_key=api_key, http_options={"timeout": 30})
        config = types.GenerateContentConfig(
            system_instruction=INDOOR_SYSTEM_INSTRUCTION,
            temperature=0.2,
            response_mime_type="application/json",
            response_schema=IndoorAnalysisResponse
        )

        response = await client.aio.models.generate_content(
            model=model_name,
            contents=prompt,
            config=config
        )

        response_text = response.text
        parsed_json = json.loads(response_text)
        result = IndoorAnalysisResponse.model_validate(parsed_json)
        result.is_ai_generated = True
        result.model_used = f"Google Gemini ({model_name})"
        result.outdoor_aqi = req.air_quality.aqi_value
        result.outdoor_category = req.air_quality.category
        result.prominent_pollutant = req.air_quality.prominent_pollutant or "PM2.5"

        _set_cached_indoor_analysis(cache_key, result)
        return result

    except APIError as e:
        print(f"[Indoor Service] Gemini API error: {e}. Falling back to calibrated engine.")
    except Exception as e:
        print(f"[Indoor Service] Unexpected indoor generation error: {e}. Falling back to calibrated engine.")

    fallback = _generate_calibrated_indoor_analysis(req)
    _set_cached_indoor_analysis(cache_key, fallback)
    return fallback
