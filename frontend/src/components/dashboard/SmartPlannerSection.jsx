import React, { useState, useEffect, useCallback } from 'react';
import { 
  CalendarClock, 
  Sparkles, 
  Clock, 
  Activity, 
  Home, 
  Train, 
  ShieldCheck, 
  AlertCircle, 
  CheckCircle2, 
  Sliders, 
  RefreshCw, 
  ChevronDown, 
  ChevronUp, 
  Info, 
  Leaf, 
  MapPin, 
  Zap,
  ArrowRight
} from 'lucide-react';
import { fetchSmartRoutinePlan } from '../../services/api';

const PRESET_PROFILES = [
  {
    id: 'runner-commuter',
    name: 'Morning Runner & Office Commuter',
    icon: '🏃‍♂️',
    prefs: {
      preferred_activities: ['Outdoor Running / Walking', 'Window Airing', 'Commute'],
      exercise_intensity: 'Vigorous',
      preferred_exercise_time: 'Early Morning',
      work_mode: 'In-Office',
      work_start_time: '09:00',
      work_end_time: '18:00',
      travel_mode: 'Electric Metro / Subway',
      commute_distance_km: 8.0,
      time_available_minutes: 60
    }
  },
  {
    id: 'cyclist-student',
    name: 'Evening Cyclist & Student',
    icon: '🚴‍♀️',
    prefs: {
      preferred_activities: ['Cycling', 'Outdoor Sports', 'Commute'],
      exercise_intensity: 'Moderate',
      preferred_exercise_time: 'Evening',
      work_mode: 'Student / School',
      work_start_time: '08:30',
      work_end_time: '15:30',
      travel_mode: 'Bicycle / E-Bike',
      commute_distance_km: 5.0,
      time_available_minutes: 45
    }
  },
  {
    id: 'remote-sensitive',
    name: 'Remote Worker (Asthmatic / Sensitive)',
    icon: '🏡',
    prefs: {
      preferred_activities: ['Yoga / Flexibility', 'Window Airing', 'Walking / Errands'],
      exercise_intensity: 'Light',
      preferred_exercise_time: 'Midday',
      work_mode: 'Remote / Work From Home',
      work_start_time: '09:00',
      work_end_time: '17:30',
      travel_mode: 'Walking',
      commute_distance_km: 2.0,
      time_available_minutes: 30
    }
  },
  {
    id: 'parent-hybrid',
    name: 'Busy Parent & Hybrid Worker',
    icon: '👨‍👩‍👧',
    prefs: {
      preferred_activities: ['Walking / Stroller', 'Window Airing', 'Grocery / Errands'],
      exercise_intensity: 'Moderate',
      preferred_exercise_time: 'Early Morning',
      work_mode: 'Hybrid',
      work_start_time: '09:30',
      work_end_time: '17:00',
      travel_mode: 'Electric Vehicle',
      commute_distance_km: 10.0,
      time_available_minutes: 45
    }
  }
];

export default function SmartPlannerSection({ 
  selectedCity, 
  liveData, 
  selectedPersona, 
  aqiStandard = 'IN' 
}) {
  const [showPreferences, setShowPreferences] = useState(false);
  const [activePreset, setActivePreset] = useState(PRESET_PROFILES[0].id);
  const [preferences, setPreferences] = useState(PRESET_PROFILES[0].prefs);
  
  const [planData, setPlanData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  // Available activity choices for multi-select
  const ACTIVITY_OPTIONS = [
    'Outdoor Running / Walking',
    'Cycling',
    'Window Airing',
    'Yoga / Flexibility',
    'Grocery / Errands',
    'Outdoor Sports',
    'Gym Workout'
  ];

  const currentAQI = liveData?.standards?.indian_naqi?.value ?? liveData?.standards?.us_aqi?.value ?? 85;
  const category = liveData?.standards?.indian_naqi?.category ?? 'Moderate';
  const prominent = liveData?.standards?.indian_naqi?.prominent_pollutant ?? 'PM2.5';

  const generatePlan = useCallback(async (customPrefs = null) => {
    setIsLoading(true);
    setError(null);

    const prefsToUse = customPrefs || preferences;

    const stdKey = aqiStandard === 'US' ? 'us_aqi' : aqiStandard === 'EU' ? 'european_aqi' : 'indian_naqi';
    const stdObj = liveData?.standards?.[stdKey] || liveData?.standards?.indian_naqi;

    const pollutantsMap = {};
    if (liveData?.pollutants) {
      Object.keys(liveData.pollutants).forEach(k => {
        pollutantsMap[k] = liveData.pollutants[k]?.value ?? null;
      });
    }

    const airQualityContext = {
      city_name: selectedCity.name,
      region: selectedCity.region || '',
      aqi_standard: aqiStandard,
      aqi_value: stdObj?.value ?? null,
      category: stdObj?.category || 'Moderate',
      prominent_pollutant: liveData?.standards?.indian_naqi?.prominent_pollutant || 'PM2.5',
      pollutants: pollutantsMap,
      observation_time: liveData?.observation?.time || 'Current cycle',
      data_source: liveData?.observation?.data_source || 'Copernicus Atmosphere Monitoring Service (CAMS) / Open-Meteo'
    };

    const hourlyForecast = liveData?.hourly_trend || [];

    try {
      const response = await fetchSmartRoutinePlan(
        selectedCity.name,
        airQualityContext,
        hourlyForecast,
        prefsToUse,
        selectedPersona?.id || 'general'
      );
      setPlanData(response);
    } catch (err) {
      console.error('Failed to generate smart routine plan:', err);
      setError(err.message || 'Could not reach planner service.');
    } finally {
      setIsLoading(false);
    }
  }, [selectedCity, liveData, selectedPersona, aqiStandard, preferences]);

  // Regenerate plan when city or liveData changes
  useEffect(() => {
    generatePlan();
  }, [selectedCity.name, liveData?.observation?.time]);

  const handleApplyPreset = (preset) => {
    setActivePreset(preset.id);
    setPreferences(preset.prefs);
    generatePlan(preset.prefs);
  };

  const toggleActivity = (act) => {
    setPreferences(prev => {
      const exists = prev.preferred_activities.includes(act);
      const updated = exists 
        ? prev.preferred_activities.filter(a => a !== act)
        : [...prev.preferred_activities, act];
      return { ...prev, preferred_activities: updated.length ? updated : [act] };
    });
  };

  return (
    <div id="section-planner" className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-card hover:shadow-card-hover transition-all space-y-6">
      
      {/* 1. Top Section Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-100">
        <div className="flex items-start sm:items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-brand-teal to-brand-emerald flex items-center justify-center text-white shadow-xs flex-shrink-0">
            <CalendarClock className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-base sm:text-lg font-bold text-navy-900 tracking-tight">Smart Daily Routine Planner</h2>
              <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-teal-50 text-brand-teal border border-teal-200 flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-brand-teal" />
                Gemini Powered
              </span>
            </div>
            <p className="text-xs text-navy-500 font-medium mt-0.5">
              Personalized schedule balancing outdoor exercise, work/school hours, low-emission commute, and midday window airing
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2 flex-wrap gap-y-2">
          <button
            onClick={() => setShowPreferences(prev => !prev)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all flex items-center space-x-1.5 ${
              showPreferences 
                ? 'bg-navy-900 text-white border-navy-900 shadow-sm' 
                : 'bg-slatebg-50 hover:bg-slate-100 text-navy-700 border-slate-200'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Customize Preferences</span>
            {showPreferences ? <ChevronUp className="w-3.5 h-3.5 ml-1" /> : <ChevronDown className="w-3.5 h-3.5 ml-1" />}
          </button>

          <button
            onClick={() => generatePlan()}
            disabled={isLoading}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-brand-teal hover:bg-brand-tealLight disabled:opacity-50 text-white shadow-xs transition-colors flex items-center space-x-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>{isLoading ? 'Optimizing...' : 'Regenerate Plan'}</span>
          </button>
        </div>
      </div>

      {/* 2. Quick Persona Preset Pills */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs text-navy-500 font-medium">
          <span>Quick Routine Presets:</span>
          <span className="text-[11px] text-navy-400">Select to load pre-configured schedules</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {PRESET_PROFILES.map((preset) => {
            const isSelected = activePreset === preset.id;
            return (
              <button
                key={preset.id}
                onClick={() => handleApplyPreset(preset)}
                className={`p-2.5 rounded-xl text-left border text-xs transition-all flex items-center space-x-2 ${
                  isSelected 
                    ? 'bg-teal-50/70 border-brand-teal text-brand-tealDark font-semibold shadow-xs ring-1 ring-brand-teal/20' 
                    : 'bg-slatebg-50/60 hover:bg-slate-100/80 border-slate-200/80 text-navy-700'
                }`}
              >
                <span className="text-base">{preset.icon}</span>
                <span className="truncate">{preset.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Collapsible Customizer Drawer/Form */}
      {showPreferences && (
        <div className="p-5 bg-slatebg-50 rounded-2xl border border-slate-200 space-y-4 animate-in fade-in duration-200">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-navy-900 flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-brand-teal" />
              Tailor Your Daily Schedule Parameters
            </h3>
            <span className="text-[11px] text-navy-500">All fields are editable</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            {/* Preferred Activities */}
            <div className="space-y-1.5 lg:col-span-3">
              <label className="font-semibold text-navy-800">Preferred Activities Today:</label>
              <div className="flex flex-wrap gap-1.5">
                {ACTIVITY_OPTIONS.map((act) => {
                  const isChecked = preferences.preferred_activities.includes(act);
                  return (
                    <button
                      type="button"
                      key={act}
                      onClick={() => toggleActivity(act)}
                      className={`px-3 py-1.5 rounded-xl border text-[11px] font-medium transition-colors ${
                        isChecked 
                          ? 'bg-navy-900 text-white border-navy-900' 
                          : 'bg-white text-navy-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {act} {isChecked && '✓'}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Exercise Intensity & Preferred Time */}
            <div className="space-y-1.5">
              <label className="font-semibold text-navy-800">Outdoor Exercise Intensity:</label>
              <select
                value={preferences.exercise_intensity}
                onChange={(e) => setPreferences({ ...preferences, exercise_intensity: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-navy-900 focus:outline-none focus:ring-1 focus:ring-brand-teal"
              >
                <option value="Light">Light (Walking, gentle mobility)</option>
                <option value="Moderate">Moderate (Brisk walk, steady jogging)</option>
                <option value="Vigorous">Vigorous (Fast running, interval sprints)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="font-semibold text-navy-800">Preferred Exercise Window:</label>
              <select
                value={preferences.preferred_exercise_time}
                onChange={(e) => setPreferences({ ...preferences, preferred_exercise_time: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-navy-900 focus:outline-none focus:ring-1 focus:ring-brand-teal"
              >
                <option value="Early Morning">Early Morning (06:00 - 08:30)</option>
                <option value="Morning">Morning (08:30 - 11:00)</option>
                <option value="Midday">Midday (11:30 - 14:00)</option>
                <option value="Evening">Evening (17:30 - 20:00)</option>
                <option value="Night">Night (20:00 - 22:30)</option>
              </select>
            </div>

            {/* Work Mode */}
            <div className="space-y-1.5">
              <label className="font-semibold text-navy-800">Work / Study Mode:</label>
              <select
                value={preferences.work_mode}
                onChange={(e) => setPreferences({ ...preferences, work_mode: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-navy-900 focus:outline-none focus:ring-1 focus:ring-brand-teal"
              >
                <option value="In-Office">In-Office (Daily Commuter)</option>
                <option value="Remote / Work From Home">Remote / Work From Home</option>
                <option value="Hybrid">Hybrid (Occasional Office)</option>
                <option value="Student / School">Student / School</option>
              </select>
            </div>

            {/* Work Hours */}
            <div className="space-y-1.5">
              <label className="font-semibold text-navy-800">Schedule Hours (Start - End):</label>
              <div className="flex items-center space-x-2">
                <input
                  type="text"
                  value={preferences.work_start_time}
                  onChange={(e) => setPreferences({ ...preferences, work_start_time: e.target.value })}
                  placeholder="09:00"
                  className="w-1/2 px-3 py-2 rounded-xl border border-slate-200 bg-white text-navy-900 focus:outline-none focus:ring-1 focus:ring-brand-teal"
                />
                <span className="text-navy-400">to</span>
                <input
                  type="text"
                  value={preferences.work_end_time}
                  onChange={(e) => setPreferences({ ...preferences, work_end_time: e.target.value })}
                  placeholder="18:00"
                  className="w-1/2 px-3 py-2 rounded-xl border border-slate-200 bg-white text-navy-900 focus:outline-none focus:ring-1 focus:ring-brand-teal"
                />
              </div>
            </div>

            {/* Commute Mode */}
            <div className="space-y-1.5">
              <label className="font-semibold text-navy-800">Primary Travel Mode:</label>
              <select
                value={preferences.travel_mode}
                onChange={(e) => setPreferences({ ...preferences, travel_mode: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-navy-900 focus:outline-none focus:ring-1 focus:ring-brand-teal"
              >
                <option value="Electric Metro / Subway">Electric Metro / Subway</option>
                <option value="Bicycle / E-Bike">Bicycle / E-Bike</option>
                <option value="Walking">Walking</option>
                <option value="Electric Vehicle">Electric Vehicle (EV)</option>
                <option value="Bus">Bus</option>
                <option value="Gasoline Car">Gasoline Private Car</option>
                <option value="Two-wheeler">Motorcycle / Scooter</option>
              </select>
            </div>

            {/* Commute Distance & Free Time */}
            <div className="space-y-1.5">
              <label className="font-semibold text-navy-800">Commute Distance & Free Time:</label>
              <div className="flex items-center space-x-2">
                <div className="w-1/2 flex items-center space-x-1 bg-white border border-slate-200 rounded-xl px-2 py-1.5">
                  <input
                    type="number"
                    min="1"
                    max="50"
                    value={preferences.commute_distance_km}
                    onChange={(e) => setPreferences({ ...preferences, commute_distance_km: parseFloat(e.target.value) || 5 })}
                    className="w-12 text-center text-xs focus:outline-none"
                  />
                  <span className="text-[10px] text-navy-500">km</span>
                </div>
                <div className="w-1/2 flex items-center space-x-1 bg-white border border-slate-200 rounded-xl px-2 py-1.5">
                  <input
                    type="number"
                    min="15"
                    max="180"
                    step="15"
                    value={preferences.time_available_minutes}
                    onChange={(e) => setPreferences({ ...preferences, time_available_minutes: parseInt(e.target.value) || 45 })}
                    className="w-12 text-center text-xs focus:outline-none"
                  />
                  <span className="text-[10px] text-navy-500">mins free</span>
                </div>
              </div>
            </div>

          </div>

          <div className="pt-2 flex justify-end">
            <button
              onClick={() => {
                setShowPreferences(false);
                generatePlan();
              }}
              className="px-4 py-2 bg-navy-900 hover:bg-navy-800 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors"
            >
              Apply & Re-optimize Routine
            </button>
          </div>
        </div>
      )}

      {/* 4. Forecast Transparency Notice Banner */}
      {planData && (
        <div className={`p-3.5 rounded-2xl border text-xs flex items-start space-x-3 transition-colors ${
          planData.forecast_used 
            ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950' 
            : 'bg-teal-50/60 border-teal-200 text-teal-950'
        }`}>
          <Info className={`w-4 h-4 flex-shrink-0 mt-0.5 ${
            planData.forecast_used ? 'text-emerald-700' : 'text-brand-teal'
          }`} />
          <div className="flex-1 space-y-0.5">
            <div className="flex items-center space-x-2">
              <span className="font-bold text-[11px] tracking-tight uppercase">
                {planData.forecast_status_label}
              </span>
              <span className="text-[10px] text-slate-500">•</span>
              <span className="text-[10px] text-slate-600 font-mono">
                Station AQI: {planData.aqi_value ?? currentAQI} ({planData.aqi_category}) • Driver: {planData.prominent_pollutant}
              </span>
            </div>
            <p className="text-[11px] leading-relaxed opacity-90">
              {planData.forecast_used 
                ? "Routine slots are synchronized with hourly meteorological models. Time blocks reflect specific forecasted air quality levels."
                : "General guidance mode: Recommendations reflect standard planetary boundary layer dynamics (morning thermal inversions and midday solar convective mixing). Future hours are not claimed as guaranteed cleaner."}
            </p>
          </div>
        </div>
      )}

      {/* 5. Error Notice if service fails */}
      {error && (
        <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* 6. Routine Timeline Cards */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-navy-800 flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-brand-teal" />
            Optimized Daily Routine Slots
          </h3>
          <span className="text-[11px] text-navy-400 font-medium">
            {planData?.routine_slots?.length || 5} scheduled blocks
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {(planData?.routine_slots || []).map((slot, idx) => {
            const isOptimal = slot.suitability === 'Optimal';
            const isCaution = slot.suitability === 'Caution';
            const isAvoid = slot.suitability === 'Avoid';

            return (
              <div 
                key={slot.slot_id || idx}
                className={`p-4 rounded-2xl border transition-all space-y-3 flex flex-col justify-between shadow-xs ${
                  isOptimal 
                    ? 'bg-gradient-to-b from-emerald-50/40 to-white border-emerald-200' 
                    : isCaution 
                    ? 'bg-gradient-to-b from-amber-50/30 to-white border-amber-200'
                    : isAvoid 
                    ? 'bg-gradient-to-b from-red-50/30 to-white border-red-200'
                    : 'bg-slatebg-50/50 border-slate-200/80'
                }`}
              >
                {/* Time & Badges */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center space-x-1.5 text-xs font-mono font-bold text-navy-900">
                      <Clock className="w-3.5 h-3.5 text-brand-teal" />
                      <span>{slot.time_window}</span>
                    </span>
                    <div className="flex items-center space-x-1">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-navy-600 border border-slate-200">
                        {slot.setting}
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        slot.color === 'emerald' ? 'bg-emerald-100 text-emerald-800' :
                        slot.color === 'amber' ? 'bg-amber-100 text-amber-800' :
                        slot.color === 'red' ? 'bg-red-100 text-red-800' :
                        'bg-teal-100 text-teal-800'
                      }`}>
                        {slot.badge}
                      </span>
                    </div>
                  </div>

                  <h4 className="font-bold text-sm text-navy-900 leading-tight">{slot.title}</h4>
                  <p className="text-xs text-navy-700 font-medium">{slot.activity}</p>
                </div>

                {/* Practical Advice & Science */}
                <div className="pt-2 border-t border-slate-200/60 space-y-2 text-[11px]">
                  <div className="bg-white/90 p-2.5 rounded-xl border border-slate-200/60 space-y-1">
                    <p className="font-medium text-navy-900 leading-relaxed">
                      <strong className="text-brand-tealDark">Guidance: </strong>
                      {slot.guidance}
                    </p>
                    <p className="text-navy-500 leading-normal text-[10px]">
                      <strong className="text-navy-700">Science: </strong>
                      {slot.scientific_explanation}
                    </p>
                  </div>
                  
                  <div className="flex items-center justify-between text-[10px] text-navy-400">
                    <span>Forecast: {slot.forecast_note}</span>
                    <span className="font-semibold text-navy-700">{slot.suitability}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 7. Outdoor Recommendations & Indoor Contingencies Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-2">
        
        {/* Outdoor Activity Card */}
        {planData?.outdoor_recommendation && (
          <div className="p-5 rounded-2xl border border-slate-200 bg-slatebg-50/70 space-y-3.5 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-navy-900 flex items-center gap-1.5">
                  <Activity className="w-4 h-4 text-brand-teal" />
                  Outdoor Activity Safety
                </span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  planData.outdoor_recommendation.is_outdoor_exercise_recommended
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-amber-100 text-amber-800'
                }`}>
                  {planData.outdoor_recommendation.safety_level}
                </span>
              </div>

              <p className="text-xs text-navy-700 leading-relaxed">
                {planData.outdoor_recommendation.explanation}
              </p>

              <div className="p-3 bg-white rounded-xl border border-slate-200/80 space-y-1 text-xs">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-navy-500">Best Outdoor Window:</span>
                  <strong className="text-brand-tealDark">{planData.outdoor_recommendation.best_window}</strong>
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-navy-500">Recommended Routing:</span>
                  <span className="text-navy-800 font-medium truncate max-w-[220px]">{planData.outdoor_recommendation.recommended_locations}</span>
                </div>
              </div>
            </div>

            {/* Precautions */}
            <div className="space-y-1 text-xs pt-1 border-t border-slate-200/60">
              <span className="text-[10px] font-bold uppercase tracking-wider text-navy-500">Safety Precautions:</span>
              <ul className="space-y-1">
                {planData.outdoor_recommendation.precautions.map((prec, i) => (
                  <li key={i} className="flex items-start space-x-1.5 text-[11px] text-navy-700">
                    <ShieldCheck className="w-3.5 h-3.5 text-brand-teal flex-shrink-0 mt-0.5" />
                    <span>{prec}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {/* Indoor Contingency Alternatives */}
        {planData?.indoor_alternatives && (
          <div className="p-5 rounded-2xl border border-slate-200 bg-slatebg-50/70 space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-navy-900 flex items-center gap-1.5">
                <Home className="w-4 h-4 text-brand-teal" />
                Indoor Contingency Alternatives
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-teal-50 text-brand-teal border border-teal-200">
                HEPA Shielded
              </span>
            </div>

            <p className="text-xs text-navy-600">
              Protected exercise protocols when outdoor ambient particulate concentrations are elevated:
            </p>

            <div className="space-y-2.5">
              {planData.indoor_alternatives.map((alt, i) => (
                <div key={i} className="p-3 bg-white rounded-xl border border-slate-200/80 space-y-1 text-xs shadow-2xs">
                  <div className="flex items-center justify-between">
                    <strong className="text-navy-900">{alt.activity_name}</strong>
                    <span className="text-[9px] uppercase px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold">
                      Zero Inhaled Tailpipe
                    </span>
                  </div>
                  <p className="text-[11px] text-navy-600 leading-relaxed">
                    <strong className="text-navy-700">Room Setup: </strong>{alt.indoor_setup_tip}
                  </p>
                  <p className="text-[10px] text-brand-tealDark font-medium">
                    ✦ Benefit: {alt.air_quality_benefit}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>

      {/* 8. Low-Emission Transportation Suggestion Banner */}
      {planData?.transport_suggestion && (
        <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-navy-900 via-navy-850 to-navy-900 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
          <div className="flex items-start space-x-3.5">
            <div className="w-10 h-10 rounded-xl bg-teal-500/20 text-brand-teal border border-teal-500/30 flex items-center justify-center flex-shrink-0 mt-0.5">
              <Train className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center space-x-2">
                <h4 className="font-bold text-sm tracking-tight text-white">
                  Clean Transit: {planData.transport_suggestion.recommended_mode}
                </h4>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  {planData.transport_suggestion.emission_reduction_pct}
                </span>
              </div>
              <p className="text-xs text-navy-200 leading-relaxed">
                {planData.transport_suggestion.exposure_comparison}
              </p>
              <p className="text-[11px] text-teal-300">
                ✦ Commute Tip: {planData.transport_suggestion.commute_tip}
              </p>
            </div>
          </div>

          <div className="flex-shrink-0 bg-white/10 backdrop-blur-xs px-4 py-2.5 rounded-xl border border-white/10 text-center w-full sm:w-auto">
            <span className="text-[10px] uppercase font-semibold text-teal-300 tracking-wider block">Carbon Avoided</span>
            <span className="text-lg font-mono font-bold text-white">
              {planData.transport_suggestion.co2_saved_kg} <span className="text-xs font-normal">kg CO₂</span>
            </span>
            <span className="text-[10px] text-navy-300 block">vs solo petrol car</span>
          </div>
        </div>
      )}

      {/* 9. Scientific Rationale & Medical Disclaimer */}
      {planData && (
        <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between text-[11px] text-navy-400 gap-2">
          <div className="flex items-center space-x-2">
            <Leaf className="w-3.5 h-3.5 text-brand-emerald" />
            <span>AI Model: <strong className="text-navy-700">{planData.model_used}</strong></span>
          </div>
          <p className="text-center sm:text-right text-[10px] text-navy-400 max-w-xl">
            {planData.medical_disclaimer}
          </p>
        </div>
      )}

    </div>
  );
}
