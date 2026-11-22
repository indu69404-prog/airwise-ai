import React, { useState } from 'react';
import { 
  Activity, 
  Wind, 
  Clock, 
  ChevronDown, 
  ChevronUp, 
  ShieldCheck, 
  AlertCircle, 
  Layers, 
  Sparkles,
  Info,
  Scale
} from 'lucide-react';
import { getAQIInfoByStandard } from '../../utils/aqiUtils';
import PollutantGrid from './PollutantGrid';

export default function EssentialAQICard({ 
  liveData, 
  aqiStandard = 'IN', 
  isLoading, 
  error,
  selectedPersona 
}) {
  const [isExpanded, setIsExpanded] = useState(false);

  if (isLoading) {
    return (
      <div className="bg-white rounded-3xl border border-slate-200/90 p-8 shadow-card flex flex-col items-center justify-center min-h-[260px] space-y-3">
        <div className="w-8 h-8 rounded-full border-2 border-teal-500 border-t-transparent animate-spin" />
        <p className="text-xs text-navy-800 font-semibold">Retrieving verified Copernicus atmospheric telemetry...</p>
        <p className="text-[11px] text-slate-400">Computing official AQI category breakpoints and concentrations.</p>
      </div>
    );
  }

  if (error || !liveData) {
    return (
      <div className="bg-white rounded-3xl border border-red-200 p-8 shadow-card space-y-3 text-red-900">
        <div className="flex items-center space-x-2 font-bold text-sm">
          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
          <span>Real-time Atmospheric Telemetry Standby</span>
        </div>
        <p className="text-xs text-red-700 leading-relaxed">
          {error || "Could not retrieve live air quality observations for this coordinate at this moment."}
        </p>
        <p className="text-[11px] text-red-600">
          AirWise AI adheres strictly to data honesty: verified real measurements are used exclusively without artificial simulation.
        </p>
      </div>
    );
  }

  // Active Standard Details
  let standardObj = liveData.standards?.indian_naqi;
  let maxScale = 500;
  let standardTitle = 'Indian NAQI (CPCB)';

  if (aqiStandard === 'US') {
    standardObj = liveData.standards?.us_aqi;
    maxScale = 500;
    standardTitle = 'US EPA AQI';
  } else if (aqiStandard === 'EU') {
    standardObj = liveData.standards?.european_aqi;
    maxScale = 100;
    standardTitle = 'European CAQI';
  }

  const currentAQI = standardObj?.value ?? null;
  const aqiInfo = getAQIInfoByStandard(currentAQI, aqiStandard);
  const aqiCategory = standardObj?.category || (currentAQI !== null ? aqiInfo.label : 'Standby');
  const prominent = liveData.standards?.indian_naqi?.prominent_pollutant || 'PM2.5';
  const dominantKey = prominent.toLowerCase().replace('.', '_');
  const dominantPol = liveData.pollutants?.[dominantKey] || liveData.pollutants?.pm2_5;

  // SVG Gauge calculations (240 degree arc)
  const radius = 75;
  const strokeWidth = 12;
  const angle = 240;
  const arcLength = (2 * Math.PI * radius) * (angle / 360);
  const percentage = currentAQI !== null ? Math.min(Math.max(currentAQI, 0), maxScale) / maxScale : 0;
  const strokeDashoffset = arcLength - (arcLength * percentage);

  return (
    <div className="bg-white rounded-3xl border border-slate-200/90 shadow-card hover:shadow-card-hover transition-all duration-300 overflow-hidden">
      
      {/* 1. Essential View (Always Visible) */}
      <div className="p-6 sm:p-8 space-y-6">
        
        {/* Header: Standard, Observation Time, Live Pill */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center flex-shrink-0">
              <Activity className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-base font-bold text-navy-900">Current Air Quality Telemetry</h2>
                <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                  Live
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium">
                Standard: <strong className="text-navy-800">{standardTitle}</strong> (Scale: 0 - {maxScale})
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2 text-xs text-slate-500">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            <span>Updated: <strong className="text-navy-800 font-mono">{liveData?.observation?.time ? liveData.observation.time.replace('T', ' ') : 'Just now'}</strong></span>
          </div>
        </div>

        {/* Essential Core Content: Gauge + Health Guidance */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          
          {/* Animated Gauge & Metric Numbers */}
          <div className="lg:col-span-5 flex flex-col items-center justify-center p-4 bg-slate-50/80 rounded-2xl border border-slate-100">
            <div className="relative w-48 h-44 flex items-center justify-center">
              <svg className="w-48 h-48 -rotate-[210deg] transform" viewBox="0 0 200 200">
                {/* Background Track */}
                <circle
                  cx="100"
                  cy="100"
                  r={radius}
                  fill="transparent"
                  stroke="#E2E8F0"
                  strokeWidth={strokeWidth}
                  strokeDasharray={arcLength}
                  strokeDashoffset={0}
                  strokeLinecap="round"
                />
                {/* Animated Value Arc */}
                <circle
                  cx="100"
                  cy="100"
                  r={radius}
                  fill="transparent"
                  stroke={aqiInfo.color || '#0D9F8C'}
                  strokeWidth={strokeWidth}
                  strokeDasharray={arcLength}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  className="transition-all duration-1000 ease-out"
                />
              </svg>

              {/* Center Gauge Readout */}
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center mt-3">
                <span className="text-4xl sm:text-5xl font-extrabold tracking-tight text-navy-900 font-mono">
                  {currentAQI !== null ? currentAQI : '—'}
                </span>
                <span 
                  className="text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full mt-1 border"
                  style={{ 
                    backgroundColor: `${aqiInfo.color}15`, 
                    color: aqiInfo.color,
                    borderColor: `${aqiInfo.color}30` 
                  }}
                >
                  {aqiCategory}
                </span>
              </div>
            </div>

            {/* Prominent Pollutant Badge */}
            <div className="mt-2 text-center text-xs">
              <span className="text-slate-500">Primary Driving Pollutant: </span>
              <strong className="text-navy-900 font-bold">{prominent}</strong>
              {dominantPol?.value !== undefined && (
                <span className="text-slate-500 font-mono ml-1">
                  ({dominantPol.value} {dominantPol.unit})
                </span>
              )}
            </div>
          </div>

          {/* Health Guidance & Recommendations Summary */}
          <div className="lg:col-span-7 space-y-4">
            
            <div className="space-y-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-teal-700 bg-teal-50 px-2.5 py-1 rounded-md">
                Official Health Guidance
              </span>
              <p className="text-sm sm:text-base font-semibold text-navy-900 leading-snug">
                {aqiInfo.description}
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
              <div className="flex items-center space-x-2 text-xs font-bold text-navy-900">
                <ShieldCheck className="w-4 h-4 text-teal-600" />
                <span>Recommended Precaution</span>
              </div>
              <p className="text-xs text-charcoal-600 leading-relaxed">
                {aqiInfo.action}
              </p>
            </div>

            {/* Quick Context Highlights */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-[10px] text-slate-500 uppercase font-semibold block">Active Profile</span>
                <span className="font-bold text-navy-900">{selectedPersona?.name || 'General Public'}</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-[10px] text-slate-500 uppercase font-semibold block">Data Source</span>
                <span className="font-bold text-navy-900 truncate block">Copernicus CAMS</span>
              </div>
            </div>

          </div>

        </div>

        {/* Expandable Section Toggle Button */}
        <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="inline-flex items-center space-x-2 text-xs font-bold text-teal-700 hover:text-teal-800 transition-colors py-1 focus:outline-none"
            aria-expanded={isExpanded}
          >
            <span>{isExpanded ? 'Hide Detailed Pollutant Breakdown' : 'View Detailed Pollutant Breakdown (PM2.5, PM10, O3, NO2, SO2, CO)'}</span>
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          <span className="text-[11px] text-slate-400 font-mono">
            WHO Guidelines Benchmark
          </span>
        </div>

      </div>

      {/* 2. Expandable Detailed Breakdown Section */}
      {isExpanded && (
        <div className="border-t border-slate-200 bg-slate-50/50 p-6 sm:p-8 animate-in fade-in duration-200 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-navy-900">Individual Pollutant Concentrations</h3>
              <p className="text-xs text-slate-500">
                Benchmarked against World Health Organization (WHO) 2021 air quality guidelines.
              </p>
            </div>
          </div>

          <PollutantGrid liveData={liveData} isLoading={isLoading} />
        </div>
      )}

    </div>
  );
}
