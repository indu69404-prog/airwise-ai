import React from 'react';
import { 
  Sparkles, 
  Wind, 
  ShieldCheck, 
  AlertTriangle, 
  Activity, 
  Compass, 
  Bot, 
  CheckCircle2,
  ArrowRight
} from 'lucide-react';
import { getAQIInfo } from '../../utils/aqiUtils';

export default function HeroBanner({ selectedCity, selectedPersona, onOpenChat, setActiveTab }) {
  const currentAQI = selectedCity.current.aqi;
  const aqiInfo = getAQIInfo(currentAQI);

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
            Real-time environmental intelligence meets Google Gemini Generative AI to safeguard respiratory health, optimize indoor airflow, and inspire low-emission urban lifestyle choices.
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
              <span>Persona Advice: <strong className="text-teal-300 font-semibold">{selectedPersona.name}</strong></span>
              <ArrowRight className="w-3.5 h-3.5 text-teal-300" />
            </button>

            <button
              onClick={() => {
                const el = document.getElementById('section-planner');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }}
              className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-medium text-white transition-colors border border-white/10"
            >
              <span>Best Ventilation Time</span>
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
            <span>Atmospheric State</span>
            <span className="font-mono text-white font-medium">{selectedCity.current.updatedAt}</span>
          </div>

          <div className="flex items-center space-x-4">
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center font-extrabold text-2xl text-white shadow-inner ${
              currentAQI <= 50 ? 'bg-emerald-500' : currentAQI <= 100 ? 'bg-teal-500' : 'bg-amber-500'
            }`}>
              {currentAQI}
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-base font-bold text-white">{aqiInfo.label}</span>
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
              </div>
              <p className="text-xs text-navy-300 mt-0.5">Primary: {selectedCity.current.primaryPollutant} ({selectedCity.current.primaryValue})</p>
            </div>
          </div>

          <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs text-navy-200">
            <span>Temp: {selectedCity.current.temperature}°C</span>
            <span>Humidity: {selectedCity.current.humidity}%</span>
            <span>Wind: {selectedCity.current.windSpeed} km/h</span>
          </div>
        </div>

      </div>
    </div>
  );
}
