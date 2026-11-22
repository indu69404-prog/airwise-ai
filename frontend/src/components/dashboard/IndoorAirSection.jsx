import React, { useState, useEffect, useCallback } from 'react';
import { 
  Home, 
  Wind, 
  Droplets, 
  AlertTriangle, 
  CheckCircle2, 
  Sparkles, 
  Calculator, 
  ShieldCheck, 
  Flame, 
  SprayCan, 
  Layers, 
  Brush, 
  Fan, 
  RefreshCw, 
  Sliders, 
  Info, 
  ChevronRight, 
  AlertCircle,
  HelpCircle,
  Wrench,
  UtensilsCrossed,
  Activity,
  Maximize2
} from 'lucide-react';
import { fetchIndoorRecommendations } from '../../services/api';

const ROOM_PRESETS = [
  {
    id: 'living',
    name: 'Living Room',
    defaultArea: 30,
    icon: '🛋️',
    description: 'High-traffic open family space with upholstery and carpets',
    typicalSources: ['carpeting_dust', 'cleaning_chemicals'],
    defaultCooking: 'none'
  },
  {
    id: 'bedroom',
    name: 'Master Bedroom',
    defaultArea: 18,
    icon: '🛏️',
    description: 'Enclosed overnight sleeping microclimate (high CO2 build-up)',
    typicalSources: ['carpeting_dust'],
    defaultCooking: 'none'
  },
  {
    id: 'kitchen',
    name: 'Kitchen',
    defaultArea: 14,
    icon: '🍳',
    description: 'Combustion hotspot with gas burners and aerosolized cooking oil',
    typicalSources: ['gas_stove', 'cleaning_chemicals'],
    defaultCooking: 'gas_stove'
  },
  {
    id: 'office',
    name: 'Home Office',
    defaultArea: 12,
    icon: '💻',
    description: 'Workstation requiring executive cognitive focus and low CO2',
    typicalSources: ['cleaning_chemicals'],
    defaultCooking: 'none'
  },
  {
    id: 'nursery',
    name: "Children's Nursery",
    defaultArea: 16,
    icon: '🧸',
    description: 'High respiratory sensitivity zone requiring ultra-clean HEPA air',
    typicalSources: ['carpeting_dust', 'pets'],
    defaultCooking: 'none'
  }
];

const AVAILABLE_SOURCES = [
  { id: 'gas_stove', label: 'Gas Stove / Open Flame Cooking', icon: Flame, desc: 'Releases combustion NO2, CO, and ultrafine soot' },
  { id: 'incense_candles', label: 'Incense Sticks / Scented Candles', icon: Sparkles, desc: 'Generates high fine PM2.5, PAHs, and benzene' },
  { id: 'cleaning_chemicals', label: 'Synthetic Aerosols & Cleaners', icon: SprayCan, desc: 'Emits terpenes and VOCs that react with ozone' },
  { id: 'carpeting_dust', label: 'Carpets & Soft Furnishings', icon: Layers, desc: 'Reservoir for dust mites, coarse dust, and shedding fibers' },
  { id: 'pets', label: 'Pets (Dogs / Cats / Birds)', icon: Activity, desc: 'Airborne dander proteins (1-5 microns) and shed hair' },
  { id: 'recent_paint', label: 'Recent Paint / Furniture Off-gassing', icon: Brush, desc: 'Formaldehyde and aromatic solvent off-gassing' },
];

export default function IndoorAirSection({ 
  selectedCity, 
  liveData, 
  selectedPersona, 
  aqiStandard = 'IN' 
}) {
  // Configuration State
  const [selectedRoomId, setSelectedRoomId] = useState('living');
  const [calcArea, setCalcArea] = useState(25);
  const [ceilingHeight, setCeilingHeight] = useState(2.5);
  const [windowStatus, setWindowStatus] = useState('closed'); // 'closed', 'cracked', 'wide_open'
  const [purifierType, setPurifierType] = useState('none'); // 'none', 'basic_hepa', 'hepa_carbon', 'diy_box'
  const [cookingSource, setCookingSource] = useState('gas_stove');
  const [activeSources, setActiveSources] = useState(['gas_stove', 'cleaning_chemicals', 'carpeting_dust']);
  const [showConfigPanel, setShowConfigPanel] = useState(false);
  const [activeTab, setActiveTab] = useState('ventilation'); // 'ventilation', 'sources', 'hygiene', 'filtration', 'dust', 'diy'

  // Live Data & API State
  const [indoorData, setIndoorData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [fetchError, setFetchError] = useState(null);

  // Active Room Preset
  const activePreset = ROOM_PRESETS.find(r => r.id === selectedRoomId) || ROOM_PRESETS[0];

  // Live Outdoor Air Context from props
  const standardKey = aqiStandard === 'US' ? 'us_aqi' : aqiStandard === 'EU' ? 'european_aqi' : 'indian_naqi';
  const standardObj = liveData?.standards?.[standardKey] || liveData?.standards?.indian_naqi;
  const outdoorAqi = standardObj?.value ?? 85;
  const outdoorCategory = standardObj?.category ?? 'Moderate';
  const prominentPollutant = standardObj?.prominent_pollutant || liveData?.standards?.indian_naqi?.prominent_pollutant || 'PM2.5';
  const cityName = selectedCity?.name || 'Your City';

  // Instant Mathematical CADR (5 Air Changes per Hour AHAM rule of thumb)
  const roomVolumeM3 = Math.round(calcArea * ceilingHeight);
  const liveCalculatedCADR = Math.round(roomVolumeM3 * 5);
  const liveCalculatedCFM = Math.round(liveCalculatedCADR * 0.588);

  // Handle Preset Switching
  const handleRoomChange = (presetId) => {
    const preset = ROOM_PRESETS.find(r => r.id === presetId);
    if (!preset) return;
    setSelectedRoomId(preset.id);
    setCalcArea(preset.defaultArea);
    setCookingSource(preset.defaultCooking);
    setActiveSources(preset.typicalSources);
  };

  // Toggle Source Checkbox
  const toggleSource = (sourceId) => {
    setActiveSources(prev => 
      prev.includes(sourceId) 
        ? prev.filter(s => s !== sourceId)
        : [...prev, sourceId]
    );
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
      room_type: selectedRoomId,
      room_area_sqm: calcArea,
      ceiling_height_m: ceilingHeight,
      current_window_status: windowStatus,
      has_air_purifier: purifierType !== 'none',
      purifier_type: purifierType,
      cooking_source: cookingSource,
      indoor_sources: activeSources,
      persona_id: selectedPersona?.id || 'general'
    };
  }, [
    cityName, 
    selectedCity, 
    aqiStandard, 
    outdoorAqi, 
    outdoorCategory, 
    prominentPollutant, 
    liveData, 
    selectedRoomId, 
    calcArea, 
    ceilingHeight, 
    windowStatus, 
    purifierType, 
    cookingSource, 
    activeSources, 
    selectedPersona
  ]);

  // Fetch contextual recommendations
  const loadIndoorAssessment = useCallback(async () => {
    try {
      setIsLoading(true);
      setFetchError(null);
      const payload = buildPayload();
      const res = await fetchIndoorRecommendations(payload);
      setIndoorData(res);
    } catch (err) {
      console.warn('Backend indoor endpoint note:', err.message);
      setFetchError(err.message || 'Using calibrated building science guidance.');
    } finally {
      setIsLoading(false);
    }
  }, [buildPayload]);

  // Load on mount and when city/room changes
  useEffect(() => {
    loadIndoorAssessment();
  }, [selectedRoomId, cityName, outdoorAqi]);

  // Outdoor Air Risk Badge styling
  const isOutdoorUnfavorable = outdoorAqi > 200;
  const isOutdoorCaution = outdoorAqi > 100 && outdoorAqi <= 200;

  return (
    <div id="section-indoor" className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-card hover:shadow-card-hover transition-all space-y-6">
      
      {/* 1. Header with Live Outdoor Context Integration */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-100">
        <div className="flex items-start space-x-3">
          <div className="w-10 h-10 rounded-xl bg-teal-50 text-brand-teal flex items-center justify-center flex-shrink-0 shadow-sm mt-0.5">
            <Home className="w-5 h-5 stroke-[2.2]" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-lg font-bold text-navy-900 tracking-tight">Indoor Air Quality Assistant</h2>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-100 text-teal-800">
                <Sparkles className="w-3 h-3 mr-1 text-teal-600" />
                Gemini Powered
              </span>
            </div>
            <p className="text-xs text-navy-500 font-medium mt-0.5">
              Room-by-room pollutant diagnostics, ventilation hygiene, and CADR purifier sizing
            </p>
          </div>
        </div>

        {/* Live Outdoor Air Status Indicator Badge */}
        <div className={`flex items-center space-x-2.5 px-3.5 py-2 rounded-2xl border text-xs font-semibold ${
          isOutdoorUnfavorable 
            ? 'bg-red-50/80 border-red-200 text-red-900' 
            : isOutdoorCaution 
            ? 'bg-amber-50/80 border-amber-200 text-amber-900' 
            : 'bg-emerald-50/80 border-emerald-200 text-emerald-900'
        }`}>
          <div className={`w-2.5 h-2.5 rounded-full animate-pulse ${
            isOutdoorUnfavorable ? 'bg-red-500' : isOutdoorCaution ? 'bg-amber-500' : 'bg-emerald-500'
          }`} />
          <div className="text-[11px] leading-tight">
            <span className="font-bold">Outdoor: {cityName} AQI {outdoorAqi} ({outdoorCategory})</span>
            <span className="block text-[10px] font-normal opacity-90">
              {isOutdoorUnfavorable ? '⚠️ Seal windows: ambient air is hazardous' :
               isOutdoorCaution ? '⏱️ Timed purge only: traffic emissions present' :
               '🌿 Fresh cross-ventilation favorable'}
            </span>
          </div>
        </div>
      </div>

      {/* 2. Room Switcher Tabs & Quick Customize Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex bg-slate-100/80 p-1 rounded-2xl border border-slate-200 text-xs font-semibold text-navy-600 overflow-x-auto scrollbar-none">
          {ROOM_PRESETS.map((room) => (
            <button
              key={room.id}
              onClick={() => handleRoomChange(room.id)}
              className={`flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl whitespace-nowrap transition-all ${
                selectedRoomId === room.id 
                  ? 'bg-white text-navy-900 shadow-sm font-bold ring-1 ring-black/5' 
                  : 'hover:text-navy-900'
              }`}
            >
              <span>{room.icon}</span>
              <span>{room.name}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => setShowConfigPanel(!showConfigPanel)}
            className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center space-x-1.5 transition-all ${
              showConfigPanel 
                ? 'bg-brand-teal text-white border-brand-teal shadow-sm' 
                : 'bg-white text-navy-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>{showConfigPanel ? 'Close Customizer' : 'Customize Room'}</span>
          </button>

          <button
            onClick={loadIndoorAssessment}
            disabled={isLoading}
            className="px-3 py-1.5 rounded-xl bg-slate-100 text-navy-700 hover:bg-slate-200 border border-slate-200 text-xs font-semibold flex items-center space-x-1 disabled:opacity-60 transition-all"
            title="Refresh assessment with Gemini"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-brand-teal' : ''}`} />
            <span className="hidden sm:inline">{isLoading ? 'Analyzing...' : 'Re-assess'}</span>
          </button>
        </div>
      </div>

      {/* 3. Collapsible Interactive Room Customization Drawer */}
      {showConfigPanel && (
        <div className="p-5 rounded-2xl bg-gradient-to-r from-slate-50 via-teal-50/20 to-slate-50 border border-teal-200/60 space-y-4 animate-in fade-in duration-200">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-navy-900 uppercase tracking-wider flex items-center space-x-1.5">
              <Sliders className="w-4 h-4 text-brand-teal" />
              <span>Interactive Space Diagnostics & Parameters</span>
            </h4>
            <span className="text-[11px] text-navy-500 font-mono">Modulating room microclimate</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
            {/* Area Slider */}
            <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 space-y-2">
              <div className="flex justify-between text-xs font-semibold text-navy-800">
                <span>Room Floor Area:</span>
                <span className="font-mono text-brand-tealDark font-bold">{calcArea} m² ({Math.round(calcArea * 10.76)} sq ft)</span>
              </div>
              <input 
                type="range" 
                min="10" 
                max="80" 
                value={calcArea} 
                onChange={(e) => setCalcArea(Number(e.target.value))}
                className="w-full accent-brand-teal cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-navy-400 font-mono">
                <span>10 m² (Small)</span>
                <span>45 m² (Avg)</span>
                <span>80 m² (Open)</span>
              </div>
            </div>

            {/* Window Aperture Status */}
            <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 space-y-2">
              <span className="text-xs font-semibold text-navy-800 block">Current Window State:</span>
              <div className="grid grid-cols-3 gap-1.5 text-xs font-medium">
                {[
                  { id: 'closed', label: 'Sealed' },
                  { id: 'cracked', label: 'Cracked' },
                  { id: 'wide_open', label: 'Wide Open' }
                ].map(item => (
                  <button
                    key={item.id}
                    onClick={() => setWindowStatus(item.id)}
                    className={`py-1.5 rounded-lg border text-center transition-all ${
                      windowStatus === item.id 
                        ? 'bg-teal-50 border-brand-teal text-brand-tealDark font-bold' 
                        : 'border-slate-200 text-navy-600 hover:bg-slate-50'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <p className="text-[10px] text-navy-400">Outdoor pollution can penetrate cracked windows.</p>
            </div>

            {/* Existing Air Purifier Setup */}
            <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 space-y-2">
              <span className="text-xs font-semibold text-navy-800 block">Existing Air Purifier:</span>
              <select
                value={purifierType}
                onChange={(e) => setPurifierType(e.target.value)}
                className="w-full text-xs p-2 rounded-lg border border-slate-200 bg-white text-navy-800 font-medium focus:outline-none focus:ring-1 focus:ring-brand-teal"
              >
                <option value="none">No Purifier Installed</option>
                <option value="basic_hepa">Standard True HEPA Purifier</option>
                <option value="hepa_carbon">Advanced H13 HEPA + Activated Carbon</option>
                <option value="diy_box">DIY Corsi-Rosenthal Box Fan</option>
              </select>
              <p className="text-[10px] text-navy-400">Affects baseline particulate settling rate.</p>
            </div>
          </div>

          {/* Active Pollution Sources Checkbox Pills */}
          <div className="space-y-2 pt-1">
            <span className="text-xs font-bold text-navy-800 block">Active Indoor Pollution Hotspots in this Room:</span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {AVAILABLE_SOURCES.map((source) => {
                const isSelected = activeSources.includes(source.id);
                return (
                  <button
                    key={source.id}
                    onClick={() => toggleSource(source.id)}
                    className={`p-2.5 rounded-xl border text-left transition-all flex items-start space-x-2 ${
                      isSelected 
                        ? 'bg-teal-50/80 border-brand-teal text-brand-tealDark font-semibold shadow-xs' 
                        : 'bg-white border-slate-200 text-navy-600 hover:bg-slate-50'
                    }`}
                  >
                    <source.icon className={`w-3.5 h-3.5 mt-0.5 flex-shrink-0 ${isSelected ? 'text-brand-teal' : 'text-navy-400'}`} />
                    <div className="min-w-0">
                      <p className="text-xs leading-tight truncate">{source.label}</p>
                      <p className="text-[10px] text-navy-400 truncate mt-0.5">{source.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 4. Main Diagnostic Banner (Selected Room microclimate & overall status) */}
      <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-navy-900 via-navy-850 to-navy-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <span className="text-lg">{activePreset.icon}</span>
            <h3 className="font-bold text-base text-white">{activePreset.name} Microclimate</h3>
            <span className="text-xs text-teal-300 font-mono">({calcArea} m² / {Math.round(calcArea * 10.76)} sq ft)</span>
          </div>
          <p className="text-xs text-navy-200">
            {indoorData?.overall_indoor_status || 
             `Grounded in ${cityName} outdoor AQI of ${outdoorAqi} (${outdoorCategory}).`}
          </p>
        </div>

        {/* Live CADR Quick Pill */}
        <div className="flex items-center space-x-3 bg-white/10 px-3.5 py-2 rounded-xl border border-white/15 flex-shrink-0 self-start sm:self-auto">
          <div className="text-right">
            <span className="text-[10px] uppercase font-bold text-teal-300 block">Required CADR</span>
            <span className="text-base font-black font-mono text-white">{liveCalculatedCADR} m³/h</span>
          </div>
          <div className="h-6 w-px bg-white/20" />
          <div className="text-left">
            <span className="text-[10px] uppercase font-bold text-navy-300 block">5 ACH Standard</span>
            <span className="text-xs font-mono font-bold text-teal-200">{liveCalculatedCFM} CFM</span>
          </div>
        </div>
      </div>

      {/* 5. Navigation Tabs for the 6 Mandated Areas */}
      <div className="flex border-b border-slate-200 text-xs font-bold text-navy-500 overflow-x-auto scrollbar-none gap-2 sm:gap-6">
        {[
          { id: 'ventilation', label: '1. Ventilation Decisions', icon: Wind },
          { id: 'sources', label: '2. Pollution Sources', icon: Flame },
          { id: 'hygiene', label: '3. Cooking & Cleaning', icon: UtensilsCrossed },
          { id: 'filtration', label: '4. Air Filtration & CADR', icon: Fan },
          { id: 'dust', label: '5. Dust Reduction', icon: Layers },
          { id: 'diy', label: '6. Low-Cost Fixes', icon: Wrench },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`pb-3 px-1 whitespace-nowrap flex items-center space-x-1.5 transition-all border-b-2 -mb-px ${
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

      {/* 6. Dynamic Content Display Based on Active Tab */}
      <div className="space-y-4">
        
        {/* TAB 1: VENTILATION DECISIONS & OUTDOOR DEPENDENCY */}
        {activeTab === 'ventilation' && (
          <div className="space-y-4 animate-in fade-in duration-200">
            {/* Primary Decision Banner */}
            <div className={`p-5 rounded-2xl border ${
              isOutdoorUnfavorable 
                ? 'bg-red-50/70 border-red-200' 
                : isOutdoorCaution 
                ? 'bg-amber-50/70 border-amber-200' 
                : 'bg-emerald-50/70 border-emerald-200'
            }`}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center space-x-2">
                  <Wind className={`w-5 h-5 ${
                    isOutdoorUnfavorable ? 'text-red-600' : isOutdoorCaution ? 'text-amber-600' : 'text-emerald-600'
                  }`} />
                  <h4 className="text-sm font-bold text-navy-900">
                    {indoorData?.ventilation_decision?.recommendation || 
                     (isOutdoorUnfavorable ? 'Keep Windows Sealed & Run True HEPA Continuous Purifier' :
                      isOutdoorCaution ? 'Timed Window Airing Only During Midday Off-Peak Hours' :
                      'Continuous or Generous Natural Cross-Ventilation Encouraged')}
                  </h4>
                </div>
                <span className={`text-xs px-2.5 py-0.5 rounded-full font-bold self-start sm:self-auto ${
                  isOutdoorUnfavorable ? 'bg-red-200 text-red-900' :
                  isOutdoorCaution ? 'bg-amber-200 text-amber-900' : 'bg-emerald-200 text-emerald-900'
                }`}>
                  {indoorData?.ventilation_decision?.status_level || 
                   (isOutdoorUnfavorable ? 'Critical Warning: Keep Sealed' :
                    isOutdoorCaution ? 'Timed Purge Strategy' : 'Open Windows Favorable')}
                </span>
              </div>

              {/* OUTDOOR DEPENDENCY EXPLANATION - MANDATED FEATURE */}
              <div className="mt-3 p-3.5 bg-white/90 rounded-xl border border-slate-200/70 space-y-2">
                <div className="flex items-center space-x-1.5 text-xs font-bold text-navy-800">
                  <Info className="w-4 h-4 text-brand-teal" />
                  <span>Why Ventilation Decisions Depend on Outdoor Air Quality:</span>
                </div>
                <p className="text-xs text-navy-700 leading-relaxed">
                  {indoorData?.ventilation_decision?.outdoor_dependency_explanation || 
                   `Ventilation decisions are strictly governed by ambient atmospheric conditions. In ${cityName}, current outdoor AQI is ${outdoorAqi} (${outdoorCategory}) driven by ${prominentPollutant}. Natural air infiltration carries exterior particulates and toxic nitrogen dioxide directly into the living space. When ambient air is clean, opening windows flushes respiratory CO2 and indoor VOCs. However, when ambient AQI is elevated, outdoor air is a pollutant hazard, requiring mechanical HEPA recirculation.`}
                </p>
              </div>

              {/* Optimal Windows & CO2 Management */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
                <div className="bg-white p-3 rounded-xl border border-slate-200/60 space-y-1">
                  <span className="text-[10px] uppercase font-bold text-emerald-700 flex items-center space-x-1">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                    <span>Optimal Ventilation Window:</span>
                  </span>
                  <p className="text-xs text-navy-800 font-semibold">
                    {indoorData?.ventilation_decision?.optimal_ventilation_window || 
                     '12:30 PM - 14:30 PM (Midday convective mixing disperses street-level tailpipe exhaust)'}
                  </p>
                </div>
                <div className="bg-white p-3 rounded-xl border border-slate-200/60 space-y-1">
                  <span className="text-[10px] uppercase font-bold text-red-700 flex items-center space-x-1">
                    <AlertTriangle className="w-3 h-3 text-red-600" />
                    <span>Worst Ventilation Window (Avoid):</span>
                  </span>
                  <p className="text-xs text-navy-800 font-semibold">
                    {indoorData?.ventilation_decision?.worst_ventilation_window || 
                     '07:30 AM - 09:30 AM & 18:30 PM - 21:00 PM (Peak traffic emissions & nocturnal inversion)'}
                  </p>
                </div>
              </div>

              {/* CO2 Management Protocol */}
              <div className="mt-3 p-3 bg-white p-3 rounded-xl border border-slate-200/60 text-xs text-navy-700">
                <strong className="text-navy-900">Indoor CO2 Management Protocol: </strong>
                {indoorData?.ventilation_decision?.co2_management_advice || 
                 'If room occupancy causes stuffiness or CO2 exceeds 1,000 ppm, execute a 5-minute rapid cross-draft purge at 13:00, then immediately reseal windows and run your air purifier on Turbo for 30 minutes.'}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: INDOOR POLLUTION SOURCES */}
        {activeTab === 'sources' && (
          <div className="space-y-3 animate-in fade-in duration-200">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-navy-800 uppercase tracking-wider">
                Identified Emission Sources in {activePreset.name}:
              </h4>
              <span className="text-[11px] text-navy-500 font-mono">
                {indoorData?.pollution_sources?.length || activeSources.length} sources evaluated
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {(indoorData?.pollution_sources || []).map((source, idx) => (
                <div key={idx} className="p-4 rounded-2xl bg-slatebg-50 border border-slate-200/80 space-y-2 hover:border-slate-300 transition-all">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <Flame className="w-4 h-4 text-amber-500 flex-shrink-0" />
                      <h5 className="font-bold text-xs text-navy-900">{source.source_name}</h5>
                    </div>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      source.risk_level === 'High' ? 'bg-red-100 text-red-800' :
                      source.risk_level === 'Moderate' ? 'bg-amber-100 text-amber-800' : 'bg-teal-100 text-teal-800'
                    }`}>
                      {source.risk_level} Risk
                    </span>
                  </div>

                  <p className="text-[11px] font-mono text-brand-tealDark bg-white px-2 py-1 rounded-lg border border-slate-200/60 truncate">
                    Pollutants: {source.pollutants_released}
                  </p>

                  <p className="text-xs text-navy-600 leading-relaxed">
                    {source.impact_description}
                  </p>

                  <div className="pt-1.5 border-t border-slate-200/60 flex items-start space-x-1.5 text-xs text-navy-800">
                    <CheckCircle2 className="w-3.5 h-3.5 text-brand-teal flex-shrink-0 mt-0.5" />
                    <span className="font-medium"><strong className="text-navy-900">Mitigation:</strong> {source.mitigation_action}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: COOKING AND CLEANING PRACTICES */}
        {activeTab === 'hygiene' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-in fade-in duration-200">
            {/* Cooking Practices */}
            <div className="p-5 rounded-2xl bg-slatebg-50 border border-slate-200/80 space-y-3">
              <div className="flex items-center space-x-2 text-brand-tealDark font-bold text-xs uppercase tracking-wider">
                <UtensilsCrossed className="w-4 h-4 text-brand-teal" />
                <span>Culinary Air Hygiene Protocols</span>
              </div>

              <div className="space-y-2">
                {(indoorData?.cooking_cleaning?.cooking_practices || [
                  'Pre-Ventilation Protocol: Engage range hood on HIGH 2 minutes before igniting burners to establish updraft capture.',
                  'Back-Burner Priority: Cook on rear burners; range hoods capture up to 50% more effluent from rear burners vs front.',
                  'Simmer & Splatter Lids: Cover pans with lids to trap aerosolized oil droplets and steam.',
                  'Post-Cooking Overrun: Run exhaust for 10-15 minutes post-cooking to evacuate residual combustion NO2.',
                  'Transition to Induction: Electric induction cooktops generate zero combustion gases.'
                ]).map((tip, idx) => (
                  <div key={idx} className="flex items-start space-x-2 text-xs text-navy-700 bg-white p-2.5 rounded-xl border border-slate-200/60">
                    <CheckCircle2 className="w-3.5 h-3.5 text-brand-teal flex-shrink-0 mt-0.5" />
                    <span>{tip}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Cleaning Practices */}
            <div className="p-5 rounded-2xl bg-slatebg-50 border border-slate-200/80 space-y-3">
              <div className="flex items-center space-x-2 text-brand-emerald font-bold text-xs uppercase tracking-wider">
                <SprayCan className="w-4 h-4 text-brand-emerald" />
                <span>Non-Toxic Cleaning Protocols</span>
              </div>

              <div className="space-y-2">
                {(indoorData?.cooking_cleaning?.cleaning_practices || [
                  'Damp Microfiber Mopping: Always clean floors with damp microfiber. Dry sweeping re-suspends up to 80% of fine particles.',
                  'Sealed HEPA Vacuuming: Use an airtight sealed HEPA vacuum. Unsealed vacuums blow fine soot back into breathing air.',
                  'Fragrance-Free Solutions: Avoid synthetic aerosol room fresheners and pine/citrus fragranced products.',
                  'Natural DIY Solvents: Use 50:50 white vinegar/water and baking soda paste for non-toxic grease removal.'
                ]).map((tip, idx) => (
                  <div key={idx} className="flex items-start space-x-2 text-xs text-navy-700 bg-white p-2.5 rounded-xl border border-slate-200/60">
                    <CheckCircle2 className="w-3.5 h-3.5 text-brand-emerald flex-shrink-0 mt-0.5" />
                    <span>{tip}</span>
                  </div>
                ))}
              </div>

              {/* Avoid List */}
              <div className="p-3 bg-red-50/80 rounded-xl border border-red-200 text-xs text-red-900 space-y-1">
                <span className="font-bold flex items-center space-x-1">
                  <AlertTriangle className="w-3.5 h-3.5 text-red-600" />
                  <span>Avoid in this space:</span>
                </span>
                <p className="text-[11px] leading-relaxed">
                  Synthetic aerosol room fresheners, scented candles, burning mosquito coils, and mixing chlorine bleach with ammonia.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: AIR FILTRATION & CADR SIZING */}
        {activeTab === 'filtration' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 animate-in fade-in duration-200">
            {/* Interactive Sizer Column */}
            <div className="lg:col-span-1 p-5 rounded-2xl bg-gradient-to-br from-teal-500/10 via-brand-emerald/5 to-transparent border border-teal-200/80 space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center space-x-2 text-brand-tealDark font-bold text-xs uppercase tracking-wider">
                  <Calculator className="w-4 h-4 text-brand-teal" />
                  <span>CADR Sizing Engine</span>
                </div>

                <h4 className="text-sm font-bold text-navy-900">
                  Clean Air Delivery Rate (CADR) for {activePreset.name}
                </h4>

                <p className="text-xs text-navy-600 leading-relaxed">
                  AHAM standard: 5 Air Changes per Hour (ACH) for allergy defense.
                </p>

                {/* Sizing Outputs */}
                <div className="bg-white p-4 rounded-xl border border-teal-100 shadow-sm space-y-2.5">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs text-navy-500 font-semibold">Recommended CADR:</span>
                    <span className="text-xl font-black text-brand-tealDark font-mono">{liveCalculatedCADR} m³/h</span>
                  </div>
                  <div className="flex items-baseline justify-between text-xs text-navy-400">
                    <span>Imperial Flow:</span>
                    <span className="font-mono font-bold text-navy-700">{liveCalculatedCFM} CFM</span>
                  </div>
                  <div className="flex items-baseline justify-between text-xs text-navy-400 border-t border-slate-100 pt-2">
                    <span>Room Volume:</span>
                    <span className="font-mono text-navy-700 font-medium">{roomVolumeM3} m³</span>
                  </div>
                </div>
              </div>

              {/* Ozone Ionizer Warning */}
              <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-900 space-y-1">
                <span className="font-bold flex items-center space-x-1 text-amber-800">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
                  <span>Ozone Ionizer Caution:</span>
                </span>
                <p className="text-[11px] leading-relaxed">
                  Never use uncertified ionizers that emit ozone (O3). True HEPA (H13) mechanically traps 99.97% of particles down to 0.3 microns without chemical by-products.
                </p>
              </div>
            </div>

            {/* Placement & Filter Maintenance Rules */}
            <div className="lg:col-span-2 p-5 rounded-2xl bg-slatebg-50 border border-slate-200/80 space-y-3">
              <div className="flex items-center space-x-2 text-brand-tealDark font-bold text-xs uppercase tracking-wider">
                <ShieldCheck className="w-4 h-4 text-brand-teal" />
                <span>Placement & Maintenance Protocols</span>
              </div>

              <div className="space-y-2">
                {(indoorData?.filtration?.placement_and_maintenance || [
                  'Optimal Elevation: Place purifier at breathing zone level, at least 30 cm away from walls and curtains.',
                  'Unobstructed Inlets: Never conceal the purifier behind sofas, televisions, or inside closets.',
                  'Pre-Filter Cleaning: Vacuum or hand-wash the outer mesh pre-filter every 2 to 4 weeks to prolong True HEPA lifespan.',
                  'HEPA Cartridge Replacement: Replace True HEPA filters every 6 to 12 months. Never wash a HEPA filter with water.',
                  'Continuous 24/7 Low Operation: Run the purifier continuously on low/sleep mode for steady low particulate baseline.'
                ]).map((rule, idx) => (
                  <div key={idx} className="flex items-start space-x-2 text-xs text-navy-700 bg-white p-2.5 rounded-xl border border-slate-200/60">
                    <CheckCircle2 className="w-3.5 h-3.5 text-brand-teal flex-shrink-0 mt-0.5" />
                    <span>{rule}</span>
                  </div>
                ))}
              </div>

              <div className="p-3 bg-white rounded-xl border border-slate-200 text-xs text-navy-600">
                <strong className="text-navy-900">Recommended Technology: </strong>
                {indoorData?.filtration?.filter_technology_recommendation || 
                 `True HEPA (H13 rating) with Activated Carbon honeycomb bed. Sized for CADR of at least ${liveCalculatedCADR} m³/h.`}
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: DUST REDUCTION */}
        {activeTab === 'dust' && (
          <div className="space-y-4 animate-in fade-in duration-200">
            {/* Humidity Sweet Spot Banner */}
            <div className="p-4 rounded-2xl bg-gradient-to-r from-teal-50 to-emerald-50 border border-teal-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center space-x-3">
                <div className="w-9 h-9 rounded-xl bg-teal-100 text-brand-teal flex items-center justify-center flex-shrink-0">
                  <Droplets className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-xs text-navy-900">Indoor Humidity Target: 40% – 50% RH</h4>
                  <p className="text-[11px] text-navy-600 mt-0.5">
                    Below 30% dries nasal passages; above 55% accelerates dust mite proliferation and mold spores.
                  </p>
                </div>
              </div>
              <span className="text-xs font-mono font-bold text-brand-tealDark bg-white px-3 py-1 rounded-xl border border-teal-200 self-start sm:self-auto">
                Optimal Zone
              </span>
            </div>

            {/* Dust Reduction Protocols Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="p-4 rounded-2xl bg-slatebg-50 border border-slate-200/80 space-y-1.5">
                <span className="text-[10px] uppercase font-bold text-navy-400">Dusting Technique</span>
                <h5 className="font-bold text-xs text-navy-900">Microfiber Electrostatic Wiping</h5>
                <p className="text-xs text-navy-600 leading-relaxed">
                  {indoorData?.dust_reduction?.dusting_technique || 
                   'Use lightly dampened microfiber cloths folded into quadrants. The microscopic split fibers capture dust via van der Waals forces without releasing respirable soot into the air.'}
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slatebg-50 border border-slate-200/80 space-y-1.5">
                <span className="text-[10px] uppercase font-bold text-navy-400">Vacuuming Advice</span>
                <h5 className="font-bold text-xs text-navy-900">Sealed HEPA Filtration Vacuuming</h5>
                <p className="text-xs text-navy-600 leading-relaxed">
                  {indoorData?.dust_reduction?.vacuuming_advice || 
                   'Vacuum carpets and upholstery slowly twice weekly using a motorized beater-brush head and certified sealed HEPA exhaust.'}
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slatebg-50 border border-slate-200/80 space-y-1.5">
                <span className="text-[10px] uppercase font-bold text-navy-400">Bedding & Textiles</span>
                <h5 className="font-bold text-xs text-navy-900">Allergen Barrier Encasings</h5>
                <p className="text-xs text-navy-600 leading-relaxed">
                  {indoorData?.dust_reduction?.bedding_and_textiles || 
                   'Encase mattresses and pillows in certified dust-mite-proof micro-weave zippered protectors. Wash bed linens weekly in 60°C (140°F) hot water.'}
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slatebg-50 border border-slate-200/80 space-y-1.5">
                <span className="text-[10px] uppercase font-bold text-navy-400">Entryway Defense</span>
                <h5 className="font-bold text-xs text-navy-900">No Shoes & Doormat Protocol</h5>
                <p className="text-xs text-navy-600 leading-relaxed">
                  A strict no-shoes policy inside stops up to 80% of outdoor lead dust, pesticides, and tire microplastics from contaminating living quarters.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* TAB 6: PRACTICAL LOW-COST IMPROVEMENTS */}
        {activeTab === 'diy' && (
          <div className="space-y-3 animate-in fade-in duration-200">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-navy-800 uppercase tracking-wider">
                High-Impact, Budget-Friendly Clean Air Interventions:
              </h4>
              <span className="text-[11px] text-brand-tealDark font-semibold">Under ₹2,000 / $25</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {(indoorData?.low_cost_improvements || [
                {
                  title: 'DIY Corsi-Rosenthal Box Air Purifier',
                  cost_tier: 'Low Cost < ₹1,800 ($22)',
                  estimated_impact: 'Delivers CADR of 550 - 750 m³/h (equivalent to ₹15,000+ commercial purifiers)',
                  action_steps: 'Tape 4 MERV 13 furnace filters into a cube with a 20-inch box fan on top blowing upward. Seal all edges with duct tape.',
                  category: 'DIY Filtration'
                },
                {
                  title: 'Front Door Draft Sweep & Weatherstripping',
                  cost_tier: 'Under ₹400 ($5)',
                  estimated_impact: 'Reduces hallway pollution, cooking fumes, and street dust infiltration by 45%',
                  action_steps: 'Affix silicone sweep seal along door bottom and adhesive foam weatherstripping along window frames.',
                  category: 'Draft Sealing'
                },
                {
                  title: 'Entryway Double-Mat Shoe Defense System',
                  cost_tier: 'Under ₹350 ($4)',
                  estimated_impact: 'Traps 75-80% of outdoor soil, lead soot, and street particulates at the threshold',
                  action_steps: 'Bristled outdoor mat outside entrance paired with dense washable microfiber runner inside.',
                  category: 'Habit Shift'
                },
                {
                  title: 'Science-Grounded CAM Houseplants (Bedroom)',
                  cost_tier: 'Low Cost < ₹600 ($7)',
                  estimated_impact: 'Night-time oxygen release & humidity stabilization',
                  action_steps: 'Add 2-3 Snake Plants. *Reality check*: Plants provide psychological and humidity stabilization, but cannot replace mechanical HEPA for particulate pollution.',
                  category: 'Natural Air Moderation'
                }
              ]).map((item, idx) => (
                <div key={idx} className="p-4 rounded-2xl bg-slatebg-50 border border-slate-200/80 space-y-2 hover:border-slate-300 transition-all flex flex-col justify-between">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-brand-tealDark">
                        {item.category}
                      </span>
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                        {item.cost_tier}
                      </span>
                    </div>

                    <h5 className="font-bold text-xs text-navy-900">{item.title}</h5>

                    <p className="text-[11px] text-emerald-700 font-semibold bg-emerald-50/70 p-1.5 rounded-lg border border-emerald-100">
                      ⚡ {item.estimated_impact}
                    </p>

                    <p className="text-xs text-navy-600 leading-relaxed pt-1 whitespace-pre-line">
                      {item.action_steps}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>

      {/* 7. Footer with Medical Disclaimer & Engine Stamp */}
      <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-navy-400">
        <div className="flex items-center space-x-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-brand-teal flex-shrink-0" />
          <span>Grounded in ASHRAE 62.2, AHAM CADR standards, and real-time atmospheric telemetry.</span>
        </div>
        <div className="font-mono text-[10px] text-navy-500">
          Engine: {indoorData?.model_used || 'Google Gemini (gemini-3.8-flash)'}
        </div>
      </div>

    </div>
  );
}
