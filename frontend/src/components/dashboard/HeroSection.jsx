import React, { useState, lazy, Suspense } from 'react';
import { 
  Sparkles, 
  Bot, 
  MapPin, 
  ShieldCheck, 
  AlertTriangle, 
  CheckCircle2, 
  ArrowRight, 
  Clock, 
  Wind, 
  Activity, 
  ChevronDown, 
  Search, 
  Check, 
  Compass,
  Loader2
} from 'lucide-react';
import { getAQIInfoByStandard } from '../../utils/aqiUtils';

// Lazy loading the interactive 3D city experience for optimal bundle & load performance
const City3DExperience = lazy(() => import('./City3DExperience'));

export default function HeroSection({ 
  selectedCity, 
  setSelectedCity, 
  selectedPersona, 
  setSelectedPersona,
  curatedCities = [],
  liveData, 
  aqiStandard = 'IN', 
  onOpenChat,
  onOpenPlanner
}) {
  const [citySelectorOpen, setCitySelectorOpen] = useState(false);

  // Standard calculation
  let standardObj = liveData?.standards?.indian_naqi;
  let standardLabel = 'Indian NAQI';
  if (aqiStandard === 'US') {
    standardObj = liveData?.standards?.us_aqi;
    standardLabel = 'US EPA AQI';
  } else if (aqiStandard === 'EU') {
    standardObj = liveData?.standards?.european_aqi;
    standardLabel = 'EU CAQI';
  }

  const currentAQI = standardObj?.value ?? null;
  const aqiInfo = getAQIInfoByStandard(currentAQI, aqiStandard);
  const aqiCategory = standardObj?.category || (currentAQI !== null ? aqiInfo.label : 'Standby');
  const prominent = liveData?.standards?.indian_naqi?.prominent_pollutant || 'PM2.5';
  const dominantPol = liveData?.pollutants?.[prominent.toLowerCase().replace('.', '_')] || liveData?.pollutants?.pm2_5;

  // 1. Answer: How clean is the air?
  const getAirCleanlinessSummary = () => {
    if (currentAQI === null) return "Atmospheric telemetry standby.";
    if (currentAQI <= 50) return "Air quality is pristine and within safe health benchmarks.";
    if (currentAQI <= 100) return "Air quality is acceptable; minor haze observed.";
    if (currentAQI <= 200) return "Elevated particulate concentrations present in urban air.";
    if (currentAQI <= 300) return "Significant pollution levels causing respiratory irritation.";
    return "Severe particulate pollution. Extreme atmospheric haze.";
  };

  // 2. Answer: Is it safe for me?
  const getSafetyVerdict = () => {
    if (currentAQI === null) return { safe: null, message: "Awaiting local sensor telemetry." };
    const isSensitive = selectedPersona?.id === 'asthmatic' || selectedPersona?.id === 'senior' || selectedPersona?.id === 'child_parent';
    
    if (currentAQI <= 50) {
      return { safe: true, message: `Completely safe for ${selectedPersona.name}. No restrictions.` };
    }
    if (currentAQI <= 100) {
      if (isSensitive) {
        return { safe: 'caution', message: `Mild caution for ${selectedPersona.name}: limit heavy exertion during peak hours.` };
      }
      return { safe: true, message: `Safe for ${selectedPersona.name} outdoor activities.` };
    }
    if (currentAQI <= 200) {
      if (isSensitive) {
        return { safe: false, message: `Unhealthy for ${selectedPersona.name}: avoid outdoor cardio, wear N95 mask.` };
      }
      return { safe: 'caution', message: `Moderate exposure: wear mask in heavy traffic corridors.` };
    }
    return { safe: false, message: `Unsafe for everyone including ${selectedPersona.name}. Remain indoors with air purifiers.` };
  };

  // 3. Answer: What should I do today?
  const getActionToday = () => {
    if (currentAQI === null) return "Consult routine planner once telemetry loads.";
    if (currentAQI <= 100) return "Ideal for outdoor running, cycling, and natural home ventilation.";
    if (currentAQI <= 200) return "Schedule workouts mid-afternoon; use metro instead of open two-wheeler.";
    return "Keep windows sealed, run True HEPA purifiers, and wear N95 masks outdoors.";
  };

  const safety = getSafetyVerdict();

  return (
    <section aria-labelledby="hero-heading" className="space-y-6">
      
      {/* Premium Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-navy-900 via-navy-800 to-navy-950 text-white p-6 sm:p-8 lg:p-10 shadow-glass border border-navy-700/60">
        
        {/* Subtle Ambient Radial Lighting */}
        <div className="absolute right-0 top-0 -mt-16 -mr-16 w-96 h-96 rounded-full bg-teal-500/10 blur-3xl pointer-events-none" />
        <div className="absolute left-1/3 bottom-0 -mb-20 w-80 h-80 rounded-full bg-mint-500/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          
          {/* Left Hero Messaging & Primary Actions */}
          <div className="lg:col-span-7 space-y-5">
            
            {/* Meta Pill: Location Selector & Live Status */}
            <div className="flex flex-wrap items-center gap-2.5">
              
              {/* Location Selector Pill */}
              <div className="relative">
                <button
                  onClick={() => setCitySelectorOpen(!citySelectorOpen)}
                  className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/15 text-xs font-semibold text-white border border-white/15 backdrop-blur-md transition-colors"
                  aria-expanded={citySelectorOpen}
                  aria-haspopup="listbox"
                >
                  <MapPin className="w-3.5 h-3.5 text-teal-400" />
                  <span>{selectedCity.name}</span>
                  <ChevronDown className={`w-3 h-3 text-slate-300 transition-transform ${citySelectorOpen ? 'rotate-180' : ''}`} />
                </button>

                {/* Dropdown Menu */}
                {citySelectorOpen && (
                  <div className="absolute top-full left-0 mt-2 w-64 bg-navy-900/95 backdrop-blur-xl border border-navy-700/80 rounded-2xl shadow-2xl py-2 z-50 text-xs">
                    <p className="px-3 py-1 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                      Select City
                    </p>
                    <div className="max-h-60 overflow-y-auto space-y-0.5 px-1">
                      {curatedCities.map((city) => (
                        <button
                          key={city.name}
                          onClick={() => {
                            setSelectedCity(city);
                            setCitySelectorOpen(false);
                          }}
                          className={`w-full text-left px-3 py-2 rounded-xl flex items-center justify-between transition-colors ${
                            selectedCity.name === city.name ? 'bg-teal-500/20 text-teal-300 font-bold' : 'text-slate-200 hover:bg-white/10'
                          }`}
                        >
                          <div className="truncate">
                            <span className="block truncate">{city.name}</span>
                            <span className="text-[10px] text-slate-400 truncate block">{city.region}</span>
                          </div>
                          {selectedCity.name === city.name && <Check className="w-3.5 h-3.5 text-teal-400 flex-shrink-0" />}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Compact Live AQI Indicator */}
              <div className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-full bg-navy-950/60 border border-white/10 text-xs backdrop-blur-md">
                <span className="w-2 h-2 rounded-full bg-teal-400 animate-pulse" />
                <span className="text-slate-300 font-medium">Live AQI:</span>
                <span className="font-mono font-bold text-teal-300">
                  {currentAQI !== null ? currentAQI : '—'}
                </span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/10 text-slate-200">
                  {aqiCategory}
                </span>
              </div>

              {/* Persona Tag */}
              <span className="text-xs text-slate-300 hidden sm:inline-flex items-center space-x-1 px-2.5 py-1 rounded-full bg-white/5 border border-white/10">
                <span>Profile:</span>
                <strong className="text-teal-300 font-semibold">{selectedPersona.name}</strong>
              </span>

            </div>

            {/* Headline & Concise Supporting Sentence */}
            <div className="space-y-2">
              <h1 id="hero-heading" className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-tight">
                Breathe smarter.<br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-300 via-mint-300 to-teal-400">
                  Live better.
                </span>
              </h1>
              <p className="text-slate-300 text-sm sm:text-base leading-relaxed max-w-xl">
                Real-time urban atmospheric intelligence and Gemini AI guidance personalized for your health, commute, and home.
              </p>
            </div>

            {/* Prominent Action Button: "Ask AirWise AI" */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                onClick={onOpenChat}
                className="inline-flex items-center space-x-2.5 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-400 hover:to-teal-500 text-white font-bold text-sm shadow-lg shadow-teal-500/25 transition-all transform hover:-translate-y-0.5 active:translate-y-0 border border-teal-400/30 group"
              >
                <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center text-white">
                  <Bot className="w-4 h-4 group-hover:scale-110 transition-transform" />
                </div>
                <span>Ask AirWise AI</span>
                <Sparkles className="w-4 h-4 text-mint-200 group-hover:rotate-12 transition-transform" />
              </button>

              <button
                onClick={onOpenPlanner}
                className="inline-flex items-center space-x-2 px-5 py-3.5 rounded-2xl bg-white/10 hover:bg-white/15 text-slate-200 hover:text-white font-semibold text-sm border border-white/10 backdrop-blur-md transition-colors"
              >
                <Compass className="w-4 h-4 text-teal-300" />
                <span>Plan Today's Routine</span>
              </button>
            </div>

          </div>

          {/* Right Hero: Compact 3D Miniature City Preview */}
          <div className="lg:col-span-5">
            <Suspense fallback={
              <div className="w-full h-[420px] sm:h-[480px] rounded-3xl bg-navy-900/90 border border-navy-700/60 flex flex-col items-center justify-center p-6 text-center space-y-3">
                <Loader2 className="w-8 h-8 text-teal-400 animate-spin" />
                <span className="text-xs font-semibold text-slate-300">Initializing 3D Miniature City Canvas...</span>
              </div>
            }>
              <City3DExperience 
                liveData={liveData} 
                aqiStandard={aqiStandard} 
                selectedCity={selectedCity} 
              />
            </Suspense>
          </div>

        </div>

      </div>

      {/* The 3 Immediate Answers Card Trio */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        
        {/* Card 1: How clean is the air? */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-card hover:shadow-card-hover transition-all space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-teal-600 bg-teal-50 px-2.5 py-1 rounded-md">
              1. Atmosphere Status
            </span>
            <Wind className="w-4 h-4 text-slate-400" />
          </div>
          <h2 className="text-sm font-bold text-navy-900">
            How clean is the air?
          </h2>
          <div className="flex items-baseline space-x-2">
            <span className="text-3xl font-extrabold text-navy-900 font-mono">
              {currentAQI !== null ? currentAQI : '—'}
            </span>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-navy-700">
              {aqiCategory}
            </span>
          </div>
          <p className="text-xs text-charcoal-500 leading-relaxed">
            {getAirCleanlinessSummary()}
          </p>
          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
            <span>Primary: <strong className="text-navy-800">{prominent}</strong></span>
            <span>Standard: <strong className="text-navy-800">{standardLabel}</strong></span>
          </div>
        </div>

        {/* Card 2: Is it safe for me? */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-card hover:shadow-card-hover transition-all space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-teal-600 bg-teal-50 px-2.5 py-1 rounded-md">
              2. Health Safety
            </span>
            <ShieldCheck className="w-4 h-4 text-slate-400" />
          </div>
          <h2 className="text-sm font-bold text-navy-900">
            Is it safe for me?
          </h2>
          <div className="flex items-center space-x-2">
            {safety.safe === true && (
              <span className="inline-flex items-center space-x-1 text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Safe</span>
              </span>
            )}
            {safety.safe === 'caution' && (
              <span className="inline-flex items-center space-x-1 text-xs font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Moderate Caution</span>
              </span>
            )}
            {safety.safe === false && (
              <span className="inline-flex items-center space-x-1 text-xs font-bold text-red-700 bg-red-50 px-2.5 py-1 rounded-full border border-red-200">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Unhealthy Exposure</span>
              </span>
            )}
            {safety.safe === null && (
              <span className="text-xs text-slate-500">Telemetry Standby</span>
            )}
          </div>
          <p className="text-xs text-charcoal-500 leading-relaxed">
            {safety.message}
          </p>
          <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-500">
            Personalized for: <strong className="text-navy-800">{selectedPersona.name}</strong>
          </div>
        </div>

        {/* Card 3: What should I do today? */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-card hover:shadow-card-hover transition-all space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-teal-600 bg-teal-50 px-2.5 py-1 rounded-md">
              3. Recommended Action
            </span>
            <Clock className="w-4 h-4 text-slate-400" />
          </div>
          <h2 className="text-sm font-bold text-navy-900">
            What should I do today?
          </h2>
          <p className="text-xs text-charcoal-600 font-medium leading-relaxed">
            {getActionToday()}
          </p>
          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
            <button
              onClick={onOpenPlanner}
              className="font-bold text-teal-600 hover:text-teal-700 flex items-center space-x-1"
            >
              <span>Explore timeline</span>
              <ArrowRight className="w-3 h-3" />
            </button>
            <span className="text-slate-400">Gemini Grounded</span>
          </div>
        </div>

      </div>

    </section>
  );
}
