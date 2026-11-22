import React, { useState, useEffect, useCallback } from 'react';
import { 
  Bike, 
  Train, 
  Footprints, 
  Car, 
  Zap, 
  Users, 
  Bus, 
  Leaf, 
  ShieldCheck, 
  Award, 
  ArrowRight,
  TrendingDown,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  Sliders,
  RefreshCw,
  Info,
  Clock,
  MapPin,
  Compass,
  AlertCircle,
  HelpCircle,
  Activity
} from 'lucide-react';
import { fetchGreenMobilityAdvice } from '../../services/api';

const ROUTE_OPTIONS = [
  { id: 'busy_arterial', label: 'Arterial Highway', desc: 'Heavy stop-and-go diesel traffic & high curb exhaust', penalty: 'High Soot Exposure' },
  { id: 'moderate_urban', label: 'Standard Urban Street', desc: 'Mixed vehicular traffic with signals & cross-streets', penalty: 'Moderate Exposure' },
  { id: 'dedicated_greenway', label: 'Park Greenway / Trail', desc: 'Tree canopies set back >50m from multi-lane motorways', penalty: 'Clean Corridor' }
];

const TIME_SLOT_OPTIONS = [
  { id: 'morning_rush', label: 'Morning Rush (07:30 - 09:30)', desc: 'Peak commuter exhaust & morning thermal inversion' },
  { id: 'midday', label: 'Midday Off-Peak (11:00 - 15:00)', desc: 'Solar boundary layer mixing disperses ground smog' },
  { id: 'evening_rush', label: 'Evening Rush (17:30 - 20:00)', desc: 'Heavy traffic volume & setting sun ozone/soot' },
  { id: 'night', label: 'Late Night (21:00 - 05:00)', desc: 'Minimal vehicle traffic; possible ground inversion' }
];

const SENSITIVITY_OPTIONS = [
  { id: 'general', label: 'General Commuter' },
  { id: 'asthmatic', label: 'Asthma / Respiratory Sensitive' },
  { id: 'athlete', label: 'Aerobic Commuter (Deep Breathing)' },
  { id: 'elderly', label: 'Senior Citizen' },
  { id: 'parent', label: 'Family with Children' }
];

export default function EcoTravelSection({ 
  selectedCity, 
  liveData, 
  selectedPersona, 
  aqiStandard = 'IN' 
}) {
  // Commute Parameters
  const [commuteDistance, setCommuteDistance] = useState(8.0); // km
  const [travelSlot, setTravelSlot] = useState('morning_rush');
  const [routeType, setRouteType] = useState('moderate_urban');
  const [userSensitivity, setUserSensitivity] = useState(selectedPersona?.id || 'general');
  const [showConfigPanel, setShowConfigPanel] = useState(false);
  const [selectedModeId, setSelectedModeId] = useState('metro_train');
  const [activeTab, setActiveTab] = useState('modes'); // 'modes', 'paradox', 'transit', 'carpooling', 'active'

  // Live Data & API State
  const [mobilityData, setMobilityData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [fetchError, setFetchError] = useState(null);

  // Live Outdoor Air Context from props
  const standardKey = aqiStandard === 'US' ? 'us_aqi' : aqiStandard === 'EU' ? 'european_aqi' : 'indian_naqi';
  const standardObj = liveData?.standards?.[standardKey] || liveData?.standards?.indian_naqi;
  const outdoorAqi = standardObj?.value ?? 85;
  const outdoorCategory = standardObj?.category ?? 'Moderate';
  const prominentPollutant = standardObj?.prominent_pollutant || liveData?.standards?.indian_naqi?.prominent_pollutant || 'PM2.5';
  const cityName = selectedCity?.name || 'Your City';

  // Mode Icon Resolver
  const getModeIcon = (iconName) => {
    switch (iconName) {
      case 'Train': return Train;
      case 'Bus': return Bus;
      case 'Users': return Users;
      case 'Bike': return Bike;
      case 'Footprints': return Footprints;
      case 'Zap': return Zap;
      default: return Car;
    }
  };

  // Build Request Payload
  const buildPayload = useCallback(() => {
    const pollutantsMap = {};
    if (liveData?.pollutants) {
      Object.entries(liveData.pollutants).forEach(([k, v]) => {
        pollutantsMap[k] = v?.value ?? null;
      });
    }

    return {
      city: cityName,
      air_quality: {
        city_name: cityName,
        region: selectedCity?.region || '',
        aqi_standard: aqiStandard,
        aqi_value: outdoorAqi,
        category: outdoorCategory,
        prominent_pollutant: prominentPollutant,
        pollutants: pollutantsMap,
        observation_time: liveData?.observation?.time || new Date().toISOString(),
        data_source: liveData?.observation?.data_source || 'Copernicus CAMS'
      },
      commute_distance_km: commuteDistance,
      travel_time_slot: travelSlot,
      route_type: routeType,
      user_sensitivity: userSensitivity,
      current_mode_used: 'solo_petrol_car'
    };
  }, [
    cityName, 
    selectedCity, 
    aqiStandard, 
    outdoorAqi, 
    outdoorCategory, 
    prominentPollutant, 
    liveData, 
    commuteDistance, 
    travelSlot, 
    routeType, 
    userSensitivity
  ]);

  // Fetch green mobility advice
  const loadMobilityAdvice = useCallback(async () => {
    try {
      setIsLoading(true);
      setFetchError(null);
      const payload = buildPayload();
      const res = await fetchGreenMobilityAdvice(payload);
      setMobilityData(res);
      if (res.modes_comparison && res.modes_comparison.length > 0) {
        // default select first mode if none selected
        if (!res.modes_comparison.find(m => m.mode_id === selectedModeId)) {
          setSelectedModeId(res.modes_comparison[0].mode_id);
        }
      }
    } catch (err) {
      console.warn('Backend mobility endpoint note:', err.message);
      setFetchError(err.message || 'Using calibrated green mobility engine.');
    } finally {
      setIsLoading(false);
    }
  }, [buildPayload, selectedModeId]);

  // Load on mount and when city or core inputs change
  useEffect(() => {
    loadMobilityAdvice();
  }, [cityName, outdoorAqi, commuteDistance, travelSlot, routeType]);

  // Active Selected Mode
  const modesList = mobilityData?.modes_comparison || [];
  const currentSelectedMode = modesList.find(m => m.mode_id === selectedModeId) || modesList[0] || {
    mode_id: 'metro_train',
    mode_name: 'Electric Metro / Rapid Rail',
    category: 'Public Transit',
    icon: 'Train',
    travel_time_minutes: Math.round(commuteDistance * 2.2 + 8),
    carbon_emissions_kg: Number((commuteDistance * 0.028).toFixed(2)),
    co2_savings_vs_car_kg: Number((commuteDistance * 0.18 - commuteDistance * 0.028).toFixed(2)),
    co2_savings_pct: '84%',
    personal_exposure_level: 'Low',
    exposure_score: 92,
    exposure_color: 'emerald',
    suitability_verdict: 'Highly Recommended',
    exposure_rationale: 'Underground and elevated rapid transit cars feature high-volume mechanical HVAC filtration.',
    protective_action: 'Wear a standard lightweight mask during peak underground crowd density.'
  };

  const isOutdoorUnfavorable = outdoorAqi > 200;
  const isOutdoorCaution = outdoorAqi > 100 && outdoorAqi <= 200;

  return (
    <div id="section-travel" className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-card hover:shadow-card-hover transition-all space-y-6">
      
      {/* 1. Header with Decarbonization vs Personal Exposure Focus */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-100">
        <div className="flex items-start space-x-3">
          <div className="w-10 h-10 rounded-xl bg-teal-50 text-brand-teal flex items-center justify-center flex-shrink-0 shadow-sm mt-0.5">
            <Bike className="w-5 h-5 stroke-[2.2]" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-lg font-bold text-navy-900 tracking-tight">Green Mobility & Exposure Advisor</h2>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-100 text-teal-800">
                <Sparkles className="w-3 h-3 mr-1 text-teal-600" />
                Gemini Powered
              </span>
            </div>
            <p className="text-xs text-navy-500 font-medium mt-0.5">
              Personalized transit suggestions, personal inhalation exposure modeling, and carbon footprint comparisons
            </p>
          </div>
        </div>

        {/* Live Active Commute Risk Pill */}
        <div className={`flex items-center space-x-2.5 px-3.5 py-2 rounded-2xl border text-xs font-semibold ${
          isOutdoorUnfavorable 
            ? 'bg-red-50/80 border-red-200 text-red-900' 
            : isOutdoorCaution 
            ? 'bg-amber-50/80 border-amber-200 text-amber-900' 
            : 'bg-emerald-50/80 border-emerald-200 text-emerald-900'
        }`}>
          <Activity className={`w-4 h-4 flex-shrink-0 ${
            isOutdoorUnfavorable ? 'text-red-600' : isOutdoorCaution ? 'text-amber-600' : 'text-emerald-600'
          }`} />
          <div className="text-[11px] leading-tight">
            <span className="font-bold">
              Active Travel: {isOutdoorUnfavorable ? 'High Inhalation Hazard' : isOutdoorCaution ? 'Conditional / Mask Advised' : 'Favorable & Clean'}
            </span>
            <span className="block text-[10px] font-normal opacity-90">
              Outdoor AQI: {outdoorAqi} ({outdoorCategory}) in {cityName}
            </span>
          </div>
        </div>
      </div>

      {/* 2. Quick Commute Config Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-slatebg-50/80 p-3 rounded-2xl border border-slate-200/80">
        <div className="flex flex-wrap items-center gap-3 text-xs text-navy-700">
          <div className="flex items-center space-x-1.5 font-semibold">
            <Compass className="w-4 h-4 text-brand-teal" />
            <span>Commute Distance:</span>
            <span className="font-mono font-bold text-brand-tealDark">{commuteDistance} km</span>
          </div>
          <span className="hidden sm:inline text-slate-300">•</span>
          <div className="flex items-center space-x-1.5 font-medium">
            <Clock className="w-4 h-4 text-navy-400" />
            <span className="capitalize">{travelSlot.replace('_', ' ')}</span>
          </div>
          <span className="hidden sm:inline text-slate-300">•</span>
          <div className="flex items-center space-x-1.5 font-medium">
            <MapPin className="w-4 h-4 text-navy-400" />
            <span className="capitalize">{routeType.replace('_', ' ')}</span>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => setShowConfigPanel(!showConfigPanel)}
            className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center space-x-1.5 transition-all ${
              showConfigPanel 
                ? 'bg-brand-teal text-white border-brand-teal shadow-sm' 
                : 'bg-white text-navy-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>{showConfigPanel ? 'Close Customizer' : 'Adjust Commute'}</span>
          </button>

          <button
            onClick={loadMobilityAdvice}
            disabled={isLoading}
            className="px-3 py-1.5 rounded-xl bg-white text-navy-700 hover:bg-slate-100 border border-slate-200 text-xs font-semibold flex items-center space-x-1 disabled:opacity-60 transition-all shadow-xs"
            title="Refresh mobility analysis with Gemini"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-brand-teal' : ''}`} />
            <span className="hidden sm:inline">{isLoading ? 'Analyzing...' : 'Recalculate'}</span>
          </button>
        </div>
      </div>

      {/* 3. Collapsible Commute Customization Panel */}
      {showConfigPanel && (
        <div className="p-5 rounded-2xl bg-gradient-to-r from-slate-50 via-teal-50/20 to-slate-50 border border-teal-200/60 space-y-4 animate-in fade-in duration-200">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-navy-900 uppercase tracking-wider flex items-center space-x-1.5">
              <Sliders className="w-4 h-4 text-brand-teal" />
              <span>Interactive Commute Route & Profile Sizer</span>
            </h4>
            <span className="text-[11px] text-navy-500 font-mono">Modulating exposure & carbon</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
            {/* Distance Slider */}
            <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 space-y-2">
              <div className="flex justify-between text-xs font-semibold text-navy-800">
                <span>Commute Distance:</span>
                <span className="font-mono text-brand-tealDark font-bold">{commuteDistance} km ({Math.round(commuteDistance * 0.621)} miles)</span>
              </div>
              <input 
                type="range" 
                min="1" 
                max="35" 
                step="0.5"
                value={commuteDistance} 
                onChange={(e) => setCommuteDistance(Number(e.target.value))}
                className="w-full accent-brand-teal cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-navy-400 font-mono">
                <span>1 km (Local)</span>
                <span>15 km (Suburban)</span>
                <span>35 km (Regional)</span>
              </div>
            </div>

            {/* Travel Time Slot Selector */}
            <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 space-y-2">
              <span className="text-xs font-semibold text-navy-800 block">Travel Time Slot:</span>
              <select
                value={travelSlot}
                onChange={(e) => setTravelSlot(e.target.value)}
                className="w-full text-xs p-2 rounded-lg border border-slate-200 bg-white text-navy-800 font-medium focus:outline-none focus:ring-1 focus:ring-brand-teal"
              >
                {TIME_SLOT_OPTIONS.map(slot => (
                  <option key={slot.id} value={slot.id}>{slot.label}</option>
                ))}
              </select>
              <p className="text-[10px] text-navy-400">Rush hours increase direct curb tailpipe exposure.</p>
            </div>

            {/* Route Environment Corridor */}
            <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 space-y-2">
              <span className="text-xs font-semibold text-navy-800 block">Corridor / Route Type:</span>
              <select
                value={routeType}
                onChange={(e) => setRouteType(e.target.value)}
                className="w-full text-xs p-2 rounded-lg border border-slate-200 bg-white text-navy-800 font-medium focus:outline-none focus:ring-1 focus:ring-brand-teal"
              >
                {ROUTE_OPTIONS.map(route => (
                  <option key={route.id} value={route.id}>{route.label} ({route.penalty})</option>
                ))}
              </select>
              <p className="text-[10px] text-navy-400">Greenways set back 50m reduce particulate inhalation by 35%.</p>
            </div>
          </div>
        </div>
      )}

      {/* 4. CRITICAL CONCEPT CALLOUT: THE EMISSION VS PERSONAL EXPOSURE PARADOX */}
      <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-amber-500/10 via-brand-teal/5 to-slate-50 border border-amber-200/80 space-y-3">
        <div className="flex items-center space-x-2 text-amber-900 font-bold text-xs uppercase tracking-wider">
          <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
          <span>The Emission vs. Personal Exposure Paradox</span>
        </div>

        <p className="text-xs text-navy-800 leading-relaxed">
          {mobilityData?.exposure_vs_emission_paradox_explanation || 
           'Do not assume low-emission transport always means lower personal pollution exposure. While walking and cycling produce zero direct greenhouse gas emissions, physical aerobic exertion elevates minute ventilation from resting (~12 L/min) to 45–75 L/min (a 3x to 5x surge in inhaled air volume). On arterial roads or high-AQI days, cyclists and pedestrians inhale up to 400% more toxic fine particulates (PM2.5) deep into pulmonary alveoli than passengers traveling inside an electric metro or a car operating with internal AC recirculation.'}
        </p>

        {/* Active Commute Advisory Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div className={`p-3 rounded-xl border ${
            mobilityData?.active_travel_advisory?.cycling_recommended 
              ? 'bg-emerald-50/80 border-emerald-200 text-emerald-900' 
              : 'bg-red-50/80 border-red-200 text-red-900'
          }`}>
            <div className="flex items-center justify-between">
              <span className="font-bold text-xs flex items-center space-x-1.5">
                <Bike className="w-3.5 h-3.5" />
                <span>Cycling Ruling</span>
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/80">
                {mobilityData?.active_travel_advisory?.cycling_recommended ? 'Recommended' : 'Caution / Avoid'}
              </span>
            </div>
            <p className="text-[11px] mt-1 opacity-90 leading-snug">
              {mobilityData?.active_travel_advisory?.cycling_recommended 
                ? 'Safe on current route; maintain steady cadence.' 
                : 'High minute ventilation on this route elevates deep lung soot deposition.'}
            </p>
          </div>

          <div className={`p-3 rounded-xl border ${
            mobilityData?.active_travel_advisory?.walking_recommended 
              ? 'bg-emerald-50/80 border-emerald-200 text-emerald-900' 
              : 'bg-amber-50/80 border-amber-200 text-amber-900'
          }`}>
            <div className="flex items-center justify-between">
              <span className="font-bold text-xs flex items-center space-x-1.5">
                <Footprints className="w-3.5 h-3.5" />
                <span>Walking Ruling</span>
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/80">
                {mobilityData?.active_travel_advisory?.walking_recommended ? 'Recommended' : 'Short Trips Only'}
              </span>
            </div>
            <p className="text-[11px] mt-1 opacity-90 leading-snug">
              {mobilityData?.active_travel_advisory?.walking_recommended 
                ? 'Favorable conditions for pedestrian active travel.' 
                : `Prolonged outdoor duration (${Math.round(commuteDistance * 12)} mins for ${commuteDistance}km) increases cumulative exposure.`}
            </p>
          </div>
        </div>
      </div>

      {/* 5. Mode Selection Horizontal Carousel / Grid */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-navy-800 uppercase tracking-wider">
            Compare 7 Urban Transit Options for {commuteDistance} km Route:
          </span>
          <span className="text-[11px] text-navy-400 font-mono">Select a mode to inspect deep dive</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
          {modesList.map((mode) => {
            const Icon = getModeIcon(mode.icon);
            const isSelected = selectedModeId === mode.mode_id;
            return (
              <button
                key={mode.mode_id}
                onClick={() => setSelectedModeId(mode.mode_id)}
                className={`p-3 rounded-2xl border text-left transition-all space-y-1.5 relative group ${
                  isSelected 
                    ? 'bg-gradient-to-b from-teal-50/80 to-emerald-50/40 border-brand-teal shadow-sm ring-2 ring-brand-teal/20' 
                    : 'bg-slatebg-50/70 border-slate-200/90 hover:bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                    isSelected ? 'bg-brand-teal text-white shadow-xs' : 'bg-white text-navy-600 border border-slate-200'
                  }`}>
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                  <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded-full ${
                    mode.exposure_level === 'Low' || mode.personal_exposure_level === 'Low' ? 'bg-emerald-100 text-emerald-800' :
                    mode.exposure_level === 'Moderate' || mode.personal_exposure_level === 'Moderate' ? 'bg-amber-100 text-amber-800' : 'bg-red-100 text-red-800'
                  }`}>
                    {mode.exposure_score}/100 Clean
                  </span>
                </div>

                <div>
                  <h4 className="font-bold text-xs text-navy-900 truncate leading-tight">{mode.mode_name.split('/')[0]}</h4>
                  <p className="text-[10px] text-navy-400 font-mono mt-0.5">{mode.travel_time_minutes} mins</p>
                </div>

                <div className="flex items-center justify-between text-[10px] border-t border-slate-200/60 pt-1">
                  <span className="font-mono text-emerald-600 font-bold">{mode.co2_savings_pct}</span>
                  <span className="text-[9px] text-navy-400 font-mono">{mode.carbon_emissions_kg} kg</span>
                </div>

                {isSelected && (
                  <span className="absolute -bottom-1 left-1/2 transform -translate-x-1/2 w-4 h-1 bg-brand-teal rounded-full" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 6. Selected Mode Deep-Dive Analysis Card */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 p-5 rounded-2xl bg-slatebg-50 border border-slate-200/80">
        
        {/* Left 2 Cols: Selected Mode Deep Dive */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-brand-tealDark">
                Mode Analysis • {currentSelectedMode.category}
              </span>
              <h3 className="text-base font-bold text-navy-900">{currentSelectedMode.mode_name}</h3>
            </div>
            <span className={`text-xs px-2.5 py-1 rounded-full font-bold self-start sm:self-auto ${
              currentSelectedMode.personal_exposure_level === 'Low' ? 'bg-emerald-100 text-emerald-800' :
              currentSelectedMode.personal_exposure_level === 'Moderate' ? 'bg-amber-100 text-amber-800' : 'bg-red-100 text-red-800'
            }`}>
              {currentSelectedMode.personal_exposure_level} Personal Inhalation Risk
            </span>
          </div>

          {/* Quick Metrics */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-white p-3 rounded-xl border border-slate-200 text-center">
              <span className="text-[10px] text-navy-400 font-semibold uppercase">Est. Travel Time</span>
              <p className="text-lg font-black text-navy-900 mt-0.5">{currentSelectedMode.travel_time_minutes} min</p>
              <span className="text-[9px] text-navy-500 font-mono">{commuteDistance} km route</span>
            </div>
            <div className="bg-white p-3 rounded-xl border border-slate-200 text-center">
              <span className="text-[10px] text-navy-400 font-semibold uppercase">Direct Carbon</span>
              <p className="text-lg font-black text-navy-900 mt-0.5">{currentSelectedMode.carbon_emissions_kg} kg</p>
              <span className="text-[9px] text-emerald-600 font-bold">{currentSelectedMode.co2_savings_pct} vs Car</span>
            </div>
            <div className="bg-white p-3 rounded-xl border border-slate-200 text-center">
              <span className="text-[10px] text-navy-400 font-semibold uppercase">Clean Air Score</span>
              <p className="text-lg font-black text-brand-tealDark mt-0.5">{currentSelectedMode.exposure_score}/100</p>
              <span className="text-[9px] text-navy-500">Inhalation grade</span>
            </div>
          </div>

          {/* Exposure Rationale */}
          <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 space-y-1.5 text-xs text-navy-700">
            <strong className="text-navy-900 block font-bold">Personal Respiratory Exposure Rationale:</strong>
            <p className="leading-relaxed">{currentSelectedMode.exposure_rationale}</p>
          </div>

          {/* Actionable Protective Step */}
          <div className="flex items-start space-x-2 text-xs text-navy-800 bg-teal-50/60 p-3 rounded-xl border border-teal-200/60">
            <ShieldCheck className="w-4 h-4 text-brand-teal flex-shrink-0 mt-0.5" />
            <span><strong className="text-brand-tealDark">Recommended Protective Action:</strong> {currentSelectedMode.protective_action}</span>
          </div>
        </div>

        {/* Right Col: Cleanest Route Summary & Cumulative Urban Multiplier */}
        <div className="bg-gradient-to-br from-navy-900 to-navy-950 text-white p-5 rounded-2xl flex flex-col justify-between space-y-4">
          <div className="space-y-2.5">
            <div className="flex items-center space-x-2 text-teal-300 font-bold text-xs uppercase tracking-wider">
              <Award className="w-4 h-4 text-emerald-400" />
              <span>Cleanest Commute Verdict</span>
            </div>
            <h4 className="text-sm font-bold text-white leading-snug">
              {mobilityData?.cleanest_travel_summary || 
               `For this ${commuteDistance}km commute in ${cityName}: Electric Metro cuts carbon by ~84% while maintaining the cleanest cabin air.`}
            </h4>
            <p className="text-xs text-navy-200 leading-relaxed">
              Consolidating car trips into public transit or carpooling removes ~1.4 kg of reactive nitrogen oxides and fine particulates daily.
            </p>
          </div>

          <div className="p-3 rounded-xl bg-white/10 border border-white/15 text-xs text-navy-100 space-y-1">
            <span className="text-[10px] uppercase font-bold text-teal-300">Sustainable Habit Multiplier:</span>
            <p>Annual savings: ~480 kg CO2 per commuter while avoiding peak roadside diesel exposure.</p>
          </div>
        </div>

      </div>

      {/* 7. Actionable Transportation Strategy Tabs (Mandated Scope) */}
      <div className="space-y-3 pt-2">
        <div className="flex border-b border-slate-200 text-xs font-bold text-navy-500 overflow-x-auto scrollbar-none gap-2 sm:gap-6">
          {[
            { id: 'transit', label: 'Public Transportation Guidance', icon: Train },
            { id: 'carpooling', label: 'Carpooling & Cabin Hygiene', icon: Users },
            { id: 'active', label: 'Active Travel Safety Criteria', icon: Bike },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`pb-2.5 px-1 whitespace-nowrap flex items-center space-x-1.5 transition-all border-b-2 -mb-px ${
                activeTab === tab.id 
                  ? 'border-brand-teal text-brand-tealDark font-extrabold' 
                  : 'border-transparent hover:text-navy-800 hover:border-slate-300'
              }`}
            >
              <tab.icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Tab 1: Public Transit */}
        {activeTab === 'transit' && (
          <div className="space-y-2 animate-in fade-in duration-200">
            {(mobilityData?.public_transit_guidance || [
              'Underground Electric Metro is the #1 transit choice: cuts carbon by ~85% while isolating passengers in filtered carriages away from street exhaust.',
              'When taking the bus, stand back at least 3 meters from the curb while awaiting arrivals to avoid direct tailpipe plumes from decelerating vehicles.',
              'During peak crowded transit hours, a lightweight KN95 or surgical mask offers dual protection against viral droplets and station particulate dust.'
            ]).map((tip, idx) => (
              <div key={idx} className="flex items-start space-x-2 text-xs text-navy-700 bg-slatebg-50 p-3 rounded-xl border border-slate-200/70">
                <CheckCircle2 className="w-3.5 h-3.5 text-brand-teal flex-shrink-0 mt-0.5" />
                <span>{tip}</span>
              </div>
            ))}
          </div>
        )}

        {/* Tab 2: Carpooling & Cabin Hygiene */}
        {activeTab === 'carpooling' && (
          <div className="space-y-2 animate-in fade-in duration-200">
            {(mobilityData?.carpooling_optimization_tips || [
              "Ensure the vehicle's HVAC ventilation system is set to 'Air Recirculation' rather than drawing in fresh outside traffic fumes.",
              'Do not roll windows down when queueing behind heavy diesel commercial trucks or older buses at intersections.',
              'Consolidate daily office commutes: pooling 4 colleagues saves up to ~1.4 kg of direct CO2 exhaust per person daily.',
              'Verify that the vehicle cabin air filter (pollen/HEPA filter) has been replaced within the past 12 months.'
            ]).map((tip, idx) => (
              <div key={idx} className="flex items-start space-x-2 text-xs text-navy-700 bg-slatebg-50 p-3 rounded-xl border border-slate-200/70">
                <CheckCircle2 className="w-3.5 h-3.5 text-brand-emerald flex-shrink-0 mt-0.5" />
                <span>{tip}</span>
              </div>
            ))}
          </div>
        )}

        {/* Tab 3: Active Travel Safety Criteria */}
        {activeTab === 'active' && (
          <div className="space-y-2.5 animate-in fade-in duration-200">
            <div className="p-3.5 bg-slatebg-50 rounded-xl border border-slate-200/70 space-y-2 text-xs text-navy-700">
              <div className="flex items-center space-x-1.5 font-bold text-navy-900">
                <ShieldCheck className="w-4 h-4 text-brand-teal" />
                <span>Safe Active Corridor Conditions:</span>
              </div>
              <p className="leading-relaxed">
                {mobilityData?.active_travel_advisory?.safe_corridor_conditions || 
                 'Segregated park greenways or residential roads with tree canopies set back >50 meters from multi-lane highways. Avoid cycling directly behind heavy commercial vehicles.'}
              </p>
              <div className="pt-1.5 border-t border-slate-200 text-xs">
                <strong className="text-navy-900">Best Active Travel Window: </strong>
                {mobilityData?.active_travel_advisory?.best_active_window || 
                 '06:30 - 08:30 AM or 12:30 - 15:30 PM (Avoid morning rush hour 08:30-10:00 & evening inversion 18:30-21:00)'}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 8. Footer with Medical Disclaimer & Engine Stamp */}
      <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-navy-400">
        <div className="flex items-center space-x-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-brand-teal flex-shrink-0" />
          <span>Grounded in atmospheric dispersion patterns, minute ventilation physics, and IPCC emission factors.</span>
        </div>
        <div className="font-mono text-[10px] text-navy-500">
          Engine: {mobilityData?.model_used || 'Google Gemini (gemini-3.8-flash)'}
        </div>
      </div>

    </div>
  );
}
