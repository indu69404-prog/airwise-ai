import React from 'react';
import { 
  Sparkles, 
  Wind, 
  ShieldCheck, 
  AlertTriangle, 
  Activity, 
  Bot, 
  CheckCircle2,
  ArrowRight,
  Database
} from 'lucide-react';
import { getAQIInfoByStandard } from '../../utils/aqiUtils';

export default function HeroBanner({ selectedCity, selectedPersona, onOpenChat, setActiveTab, liveData, aqiStandard = 'IN' }) {
  // Determine displayed standard
  let standardObj = liveData?.standards?.indian_naqi;
  let standardLabel = 'Indian NAQI';
  if (aqiStandard === 'US') {
    standardObj = liveData?.standards?.us_aqi;
    standardLabel = 'US AQI';
  } else if (aqiStandard === 'EU') {
    standardObj = liveData?.standards?.european_aqi;
    standardLabel = 'EU CAQI';
  }

  const currentAQI = standardObj?.value ?? null;
  const aqiInfo = getAQIInfoByStandard(currentAQI, aqiStandard);
  const prominent = liveData?.standards?.indian_naqi?.prominent_pollutant || 'PM2.5';
  const dominantPol = liveData?.pollutants?.[prominent.toLowerCase().replace('.', '_')] || liveData?.pollutants?.pm2_5;

  return (
    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-navy-900 via-navy-800 to-navy-950 text-white p-6 sm:p-8 lg:p-10 shadow-glass border border-navy-800">
      {/* Decorative Glow Elements */}
      <div className="absolute right-0 top-0 -mt-16 -mr-16 w-96 h-96 rounded-full bg-brand-teal/15 blur-3xl pointer-events-none" />
      <div className="absolute left-1/2 bottom-0 -mb-16 w-80 h-80 rounded-full bg-brand-emerald/10 blur-3xl pointer-events-none" />

      <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
        
        {/* Left Copy & Context */}
        <div className="max-w-2xl space-y-3.5">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-white/10 text-brand-tealLight border border-white/15 text-xs font-semibold uppercase tracking-wider backdrop-blur-sm">
            <Sparkles className="w-3.5 h-3.5 text-brand-tealLight" />
            <span>PromptWars Challenge 06 • Hack2skill × Google for Developers</span>
          </div>

          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight leading-tight">
            Smart Urban Air Quality Assistant for <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-300 to-emerald-400">{selectedCity.name}</span>
          </h1>

          <p className="text-navy-200 text-sm sm:text-base leading-relaxed">
            Real-time environmental intelligence meets Google Gemini Generative AI to safeguard respiratory health, optimize indoor airflow, and inspire low-emission urban lifestyle choices across Indian and global cities.
          </p>

          {/* Quick Action Chips */}
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              onClick={() => {
                const el = document.getElementById('section-recommendations');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-medium text-white transition-colors border border-white/10"
            >
              <span>Persona Advisory: <strong className="text-teal-300 font-semibold">{selectedPersona.name}</strong></span>
              <ArrowRight className="w-3.5 h-3.5 text-teal-300" />
            </button>

            <button
              onClick={() => {
                const el = document.getElementById('section-planner');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-medium text-white transition-colors border border-white/10"
            >
              <span>Smart Routine Window</span>
            </button>

            <button
              onClick={onOpenChat}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-brand-teal hover:bg-brand-tealLight text-xs font-bold text-white transition-all shadow-sm shadow-brand-teal/30"
            >
              <Bot className="w-3.5 h-3.5" />
              <span>Ask AirWise AI</span>
            </button>
          </div>
        </div>

        {/* Right Status Snapshot Pill Card */}
        <div className="w-full lg:w-auto flex-shrink-0 bg-white/10 backdrop-blur-md rounded-2xl p-5 border border-white/15 space-y-3">
          <div className="flex items-center justify-between space-x-6 text-xs text-navy-200">
            <span className="flex items-center space-x-1.5">
              <Database className="w-3 h-3 text-brand-tealLight" />
              <span>{standardLabel} Telemetry</span>
            </span>
            <span className="font-mono text-white font-medium">
              {liveData?.observation?.time ? liveData.observation.time.replace('T', ' ') : 'Live'}
            </span>
          </div>

          <div className="flex items-center space-x-4">
            <div 
              className="w-14 h-14 rounded-2xl flex items-center justify-center font-extrabold text-2xl text-white shadow-inner"
              style={{ backgroundColor: aqiInfo.color }}
            >
              {currentAQI !== null ? currentAQI : '—'}
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-base font-bold text-white">{standardObj?.category || aqiInfo.label}</span>
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              </div>
              <p className="text-xs text-navy-300 mt-0.5">
                Primary: {prominent} {dominantPol?.value !== null && dominantPol?.value !== undefined ? `(${dominantPol.value} ${dominantPol.unit})` : ''}
              </p>
            </div>
          </div>

          <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs text-navy-200">
            <span>PM2.5: {liveData?.pollutants?.pm2_5?.value ?? '—'} µg/m³</span>
            <span>PM10: {liveData?.pollutants?.pm10?.value ?? '—'} µg/m³</span>
            <span>UV: {liveData?.pollutants?.uv_index?.value ?? '—'}</span>
          </div>
        </div>

      </div>
    </div>
  );
}
