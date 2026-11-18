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
  Scale
} from 'lucide-react';
import { getAQIInfo } from '../../utils/aqiUtils';

export default function AQIMainGauge({ selectedCity, aqiStandard }) {
  const currentAQI = aqiStandard === 'EU' ? selectedCity.current.europeanAqi : selectedCity.current.aqi;
  const maxScale = aqiStandard === 'EU' ? 100 : 500;
  const aqiInfo = getAQIInfo(selectedCity.current.aqi);

  // SVG Gauge calculations (semi-circle / 260 degree arc)
  const radius = 80;
  const strokeWidth = 14;
  const normalizedAQI = Math.min(Math.max(currentAQI, 0), maxScale);
  const percentage = normalizedAQI / maxScale;
  
  // Circumference for 260 degrees arc
  const angle = 260;
  const arcLength = (2 * Math.PI * radius) * (angle / 360);
  const strokeDashoffset = arcLength - (arcLength * percentage);

  const isBetterThanYesterday = selectedCity.current.change24h <= 0;

  return (
    <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-card hover:shadow-card-hover transition-all duration-300 space-y-6">
      
      {/* Card Header */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-100">
        <div className="flex items-center space-x-2.5">
          <div className="w-8 h-8 rounded-lg bg-teal-50 text-brand-teal flex items-center justify-center">
            <Activity className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-navy-900">Current Air Quality Index</h2>
            <p className="text-xs text-navy-500 font-medium">
              Standard: {aqiStandard === 'EU' ? 'European Common AQI (CAQI)' : 'United States EPA Standard'}
            </p>
          </div>
        </div>

        {/* Change relative to yesterday */}
        <div className={`inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
          isBetterThanYesterday ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-700 border border-amber-200'
        }`}>
          {isBetterThanYesterday ? (
            <ArrowDownRight className="w-3.5 h-3.5 text-emerald-600" />
          ) : (
            <ArrowUpRight className="w-3.5 h-3.5 text-amber-600" />
          )}
          <span>{Math.abs(selectedCity.current.change24h)} pts vs yesterday</span>
        </div>
      </div>

      {/* Main Gauge Visual & Numbers */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-6 py-2">
        
        {/* SVG Circular Progress Gauge */}
        <div className="relative w-52 h-52 flex items-center justify-center flex-shrink-0">
          <svg className="w-full h-full transform -rotate-130" viewBox="0 0 200 200">
            {/* Background Track */}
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
            {/* Progress Stroke */}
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
          </svg>

          {/* Central Values */}
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-[11px] font-semibold tracking-wider uppercase text-navy-400">
              {aqiStandard} AQI
            </span>
            <span className="text-5xl font-black tracking-tight text-navy-900 leading-none my-1">
              {currentAQI}
            </span>
            <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${aqiInfo.bgColor} ${aqiInfo.textColor}`}>
              {aqiInfo.label}
            </span>
          </div>
        </div>

        {/* Diagnostic Breakdown List */}
        <div className="flex-1 w-full space-y-4">
          
          <div className="p-3.5 rounded-2xl bg-slatebg-50 border border-slate-200/80 space-y-1.5">
            <div className="flex items-center justify-between text-xs font-semibold text-navy-700">
              <span className="flex items-center space-x-1.5">
                <Wind className="w-3.5 h-3.5 text-brand-teal" />
                <span>Primary Pollutant:</span>
              </span>
              <span className="font-mono text-navy-900 bg-white px-2 py-0.5 rounded-md border border-slate-200">
                {selectedCity.current.primaryPollutant} ({selectedCity.current.primaryValue})
              </span>
            </div>
            <p className="text-xs text-navy-600 leading-relaxed">
              {aqiInfo.description}
            </p>
          </div>

          {/* WHO Benchmark Comparison */}
          <div className="flex items-start space-x-2.5 p-3 rounded-2xl bg-teal-50/60 border border-teal-100 text-xs text-navy-800">
            <Scale className="w-4 h-4 text-brand-teal flex-shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-navy-900">WHO Guideline Benchmark: </span>
              <span className="text-navy-700">{selectedCity.current.whoComparison}</span>
            </div>
          </div>

          {/* Action Recommendation */}
          <div className="flex items-start space-x-2.5 p-3 rounded-2xl bg-emerald-50/60 border border-emerald-100 text-xs text-navy-800">
            <ShieldCheck className="w-4 h-4 text-brand-emerald flex-shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-emerald-900">Resident Action: </span>
              <span className="text-emerald-800">{aqiInfo.action}</span>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
