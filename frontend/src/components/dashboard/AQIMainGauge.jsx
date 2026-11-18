import React from 'react';
import { 
  Wind, 
  Activity, 
  AlertCircle, 
  CheckCircle2, 
  ArrowUpRight, 
  ArrowDownRight, 
  ShieldCheck, 
  Info,
  Scale,
  Clock,
  Database,
  Loader2
} from 'lucide-react';
import { getAQIInfoByStandard } from '../../utils/aqiUtils';

export default function AQIMainGauge({ liveData, aqiStandard = 'IN', isLoading, error }) {
  if (isLoading) {
    return (
      <div className="bg-white rounded-3xl border border-slate-200/90 p-8 shadow-card flex flex-col items-center justify-center min-h-[300px] space-y-3">
        <Loader2 className="w-8 h-8 text-brand-teal animate-spin" />
        <p className="text-xs text-navy-600 font-semibold">Retrieving atmospheric telemetry from Copernicus CAMS model...</p>
        <p className="text-[10px] text-navy-400">Computing CPCB Indian NAQI breakpoints and raw pollutant concentrations.</p>
      </div>
    );
  }

  if (error || !liveData) {
    return (
      <div className="bg-white rounded-3xl border border-red-200 p-8 shadow-card space-y-3 text-red-900">
        <div className="flex items-center space-x-2 font-bold text-base">
          <AlertCircle className="w-5 h-5 text-red-600" />
          <span>Real-time Atmospheric Telemetry Unavailable</span>
        </div>
        <p className="text-xs text-red-700 leading-relaxed">
          {error || "Could not retrieve live air quality observations for this coordinate at this moment."}
        </p>
        <p className="text-[11px] text-red-600">
          AirWise AI adheres strictly to data honesty: we do not invent missing measurements or generate random AQI figures.
        </p>
      </div>
    );
  }

  // Determine active standard details
  let standardObj = liveData.standards?.indian_naqi;
  let maxScale = 500;
  let standardTitle = 'Indian National AQI (CPCB Standard)';

  if (aqiStandard === 'US') {
    standardObj = liveData.standards?.us_aqi;
    maxScale = 500;
    standardTitle = 'United States EPA Standard';
  } else if (aqiStandard === 'EU') {
    standardObj = liveData.standards?.european_aqi;
    maxScale = 100;
    standardTitle = 'European Common Air Quality Index (CAQI)';
  }

  const currentAQI = standardObj?.value ?? null;
  const aqiInfo = getAQIInfoByStandard(currentAQI, aqiStandard);

  // SVG Gauge calculations (260 degree arc)
  const radius = 80;
  const strokeWidth = 14;
  const angle = 260;
  const arcLength = (2 * Math.PI * radius) * (angle / 360);
  
  const percentage = currentAQI !== null ? Math.min(Math.max(currentAQI, 0), maxScale) / maxScale : 0;
  const strokeDashoffset = arcLength - (arcLength * percentage);

  // Prominent pollutant
  const prominent = liveData.standards?.indian_naqi?.prominent_pollutant || 'PM2.5';
  const dominantPollutantKey = prominent.toLowerCase().replace('.', '_');
  const dominantPol = liveData.pollutants?.[dominantPollutantKey] || liveData.pollutants?.pm2_5;

  return (
    <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-card hover:shadow-card-hover transition-all duration-300 space-y-6">
      
      {/* Card Header with Standard Label & Observation Time */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div className="flex items-center space-x-2.5">
          <div className="w-8 h-8 rounded-lg bg-teal-50 text-brand-teal flex items-center justify-center">
            <Activity className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-base font-bold text-navy-900">Current Air Quality Telemetry</h2>
              <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                Live Data
              </span>
            </div>
            <p className="text-xs text-navy-500 font-medium">
              Standard: <strong className="text-navy-800">{standardTitle}</strong> (Scale: 0 - {maxScale})
            </p>
          </div>
        </div>

        {/* Observation Timestamp Pill */}
        <div className="flex items-center space-x-3 text-xs text-navy-500">
          <span className="flex items-center space-x-1 font-mono text-navy-700 bg-slatebg-50 px-2.5 py-1 rounded-xl border border-slate-200">
            <Clock className="w-3.5 h-3.5 text-brand-teal" />
            <span>Observed: {liveData.observation?.time ? liveData.observation.time.replace('T', ' ') : 'Synchronized'}</span>
          </span>
        </div>
      </div>

      {/* Main Gauge Visual & Numbers */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-6 py-2">
        
        {/* SVG Circular Progress Gauge */}
        <div className="relative w-52 h-52 flex items-center justify-center flex-shrink-0">
          <svg className="w-full h-full transform -rotate-130" viewBox="0 0 200 200">
            <circle
              cx="100"
              cy="100"
              r={radius}
              fill="transparent"
              stroke="#f1f5f9"
              strokeWidth={strokeWidth}
              strokeDasharray={`${arcLength} 9999`}
              strokeLinecap="round"
            />
            {currentAQI !== null && (
              <circle
                cx="100"
                cy="100"
                r={radius}
                fill="transparent"
                stroke={aqiInfo.color}
                strokeWidth={strokeWidth}
                strokeDasharray={`${arcLength} 9999`}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                className="transition-all duration-1000 ease-out"
              />
            )}
          </svg>

          {/* Central Values */}
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-[11px] font-semibold tracking-wider uppercase text-navy-400">
              {aqiStandard === 'IN' ? 'Indian NAQI' : aqiStandard === 'US' ? 'US AQI' : 'EU CAQI'}
            </span>
            <span className="text-5xl font-black tracking-tight text-navy-900 leading-none my-1">
              {currentAQI !== null ? currentAQI : '—'}
            </span>
            <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${aqiInfo.bgColor} ${aqiInfo.textColor}`}>
              {standardObj?.category || aqiInfo.label}
            </span>
          </div>
        </div>

        {/* Diagnostic Breakdown List */}
        <div className="flex-1 w-full space-y-3.5">
          
          {/* Prominent Pollutant Row */}
          <div className="p-3.5 rounded-2xl bg-slatebg-50 border border-slate-200/80 space-y-1.5">
            <div className="flex items-center justify-between text-xs font-semibold text-navy-700">
              <span className="flex items-center space-x-1.5">
                <Wind className="w-3.5 h-3.5 text-brand-teal" />
                <span>Prominent Active Pollutant:</span>
              </span>
              <span className="font-mono text-navy-900 bg-white px-2.5 py-0.5 rounded-md border border-slate-200 font-bold">
                {prominent} {dominantPol?.value !== null && dominantPol?.value !== undefined ? `(${dominantPol.value} ${dominantPol.unit})` : ''}
              </span>
            </div>
            <p className="text-xs text-navy-600 leading-relaxed">
              {aqiInfo.description}
            </p>
          </div>

          {/* Resident Health Action */}
          <div className="flex items-start space-x-2.5 p-3 rounded-2xl bg-emerald-50/70 border border-emerald-200 text-xs text-navy-800">
            <ShieldCheck className="w-4 h-4 text-brand-emerald flex-shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-emerald-900">Health Advisory: </span>
              <span className="text-emerald-800">{aqiInfo.action}</span>
            </div>
          </div>

          {/* Model & Source Attribution Footnote */}
          <div className="flex items-center space-x-2 text-[11px] text-navy-500 pt-1">
            <Database className="w-3.5 h-3.5 text-navy-400" />
            <span>
              Source: <strong className="text-navy-700">{liveData.observation?.data_source}</strong> ({liveData.observation?.model_resolution})
            </span>
          </div>

        </div>

      </div>

    </div>
  );
}
