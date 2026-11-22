import React, { useState } from 'react';
import { 
  TrendingUp, 
  Layers, 
  Scale, 
  Activity, 
  Info, 
  CheckCircle2, 
  Clock, 
  ShieldCheck 
} from 'lucide-react';
import PollutantGrid from './PollutantGrid';
import AQITrendChart from './AQITrendChart';
import { getAQIInfoByStandard } from '../../utils/aqiUtils';

export default function AirInsightsView({
  liveData,
  selectedCity,
  aqiStandard = 'IN',
  isLoading
}) {
  const [subTab, setSubTab] = useState('pollutants'); // 'pollutants' | 'trends' | 'standards'

  let standardObj = liveData?.standards?.indian_naqi;
  let standardTitle = 'Indian NAQI (CPCB Standard)';
  if (aqiStandard === 'US') {
    standardObj = liveData?.standards?.us_aqi;
    standardTitle = 'US EPA AQI Standard';
  } else if (aqiStandard === 'EU') {
    standardObj = liveData?.standards?.european_aqi;
    standardTitle = 'European CAQI Standard';
  }

  const currentAQI = standardObj?.value ?? null;
  const aqiInfo = getAQIInfoByStandard(currentAQI, aqiStandard);

  return (
    <div className="space-y-6">
      
      {/* View Header with Sub-Tabs */}
      <div className="bg-white rounded-3xl border border-slate-200/90 p-6 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-lg font-bold text-navy-900 tracking-tight">Air Insights & Analysis</h2>
            <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200/60">
              Copernicus CAMS
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Deep-dive into atmospheric chemistry, 24-hour historical curves, and international standards.
          </p>
        </div>

        {/* Sub-tabs selector */}
        <div className="flex items-center p-1 rounded-2xl bg-slate-100 border border-slate-200/80 text-xs font-semibold">
          <button
            onClick={() => setSubTab('pollutants')}
            className={`px-3 py-1.5 rounded-xl transition-all ${
              subTab === 'pollutants' 
                ? 'bg-white text-navy-900 shadow-xs font-bold' 
                : 'text-slate-600 hover:text-navy-900'
            }`}
          >
            Pollutants Breakdown
          </button>
          <button
            onClick={() => setSubTab('trends')}
            className={`px-3 py-1.5 rounded-xl transition-all ${
              subTab === 'trends' 
                ? 'bg-white text-navy-900 shadow-xs font-bold' 
                : 'text-slate-600 hover:text-navy-900'
            }`}
          >
            Historical & Forecast Trends
          </button>
          <button
            onClick={() => setSubTab('standards')}
            className={`px-3 py-1.5 rounded-xl transition-all ${
              subTab === 'standards' 
                ? 'bg-white text-navy-900 shadow-xs font-bold' 
                : 'text-slate-600 hover:text-navy-900'
            }`}
          >
            Standards Comparison
          </button>
        </div>
      </div>

      {/* Content depending on selected sub-tab */}
      {subTab === 'pollutants' && (
        <div className="space-y-6">
          <PollutantGrid liveData={liveData} isLoading={isLoading} />
        </div>
      )}

      {subTab === 'trends' && (
        <div className="space-y-6">
          <AQITrendChart liveData={liveData} selectedCity={selectedCity} />
        </div>
      )}

      {subTab === 'standards' && (
        <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-card space-y-6">
          <div className="space-y-1">
            <h3 className="text-base font-bold text-navy-900">International AQI Standards Comparison</h3>
            <p className="text-xs text-slate-500">
              AirWise AI calculates and labels real air quality according to three official global regulatory standards.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            
            {/* Indian NAQI */}
            <div className={`p-5 rounded-2xl border transition-all ${aqiStandard === 'IN' ? 'bg-teal-50/50 border-teal-500 ring-2 ring-teal-500/20' : 'bg-slate-50 border-slate-200/80'}`}>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-teal-800">Indian NAQI (CPCB)</span>
                {aqiStandard === 'IN' && <span className="text-[10px] font-bold bg-teal-600 text-white px-2 py-0.5 rounded-full">Active</span>}
              </div>
              <div className="text-2xl font-extrabold text-navy-900 font-mono mb-1">
                {liveData?.standards?.indian_naqi?.value ?? '—'}
              </div>
              <p className="text-xs font-semibold text-slate-700 mb-2">
                Category: {liveData?.standards?.indian_naqi?.category || '—'}
              </p>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Official scale 0 - 500 based on Central Pollution Control Board (CPCB) breakpoints. Uses 24-hour mean concentrations of PM2.5, PM10, NO2, SO2, CO, and 8-hour O3.
              </p>
            </div>

            {/* US EPA AQI */}
            <div className={`p-5 rounded-2xl border transition-all ${aqiStandard === 'US' ? 'bg-teal-50/50 border-teal-500 ring-2 ring-teal-500/20' : 'bg-slate-50 border-slate-200/80'}`}>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-teal-800">United States EPA AQI</span>
                {aqiStandard === 'US' && <span className="text-[10px] font-bold bg-teal-600 text-white px-2 py-0.5 rounded-full">Active</span>}
              </div>
              <div className="text-2xl font-extrabold text-navy-900 font-mono mb-1">
                {liveData?.standards?.us_aqi?.value ?? '—'}
              </div>
              <p className="text-xs font-semibold text-slate-700 mb-2">
                Category: {liveData?.standards?.us_aqi?.category || '—'}
              </p>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Scale 0 - 500 regulated under the US Clean Air Act. Key categories include Good (0-50), Moderate (51-100), Unhealthy for Sensitive Groups (101-150), and Unhealthy (151-200).
              </p>
            </div>

            {/* European CAQI */}
            <div className={`p-5 rounded-2xl border transition-all ${aqiStandard === 'EU' ? 'bg-teal-50/50 border-teal-500 ring-2 ring-teal-500/20' : 'bg-slate-50 border-slate-200/80'}`}>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-teal-800">European CAQI</span>
                {aqiStandard === 'EU' && <span className="text-[10px] font-bold bg-teal-600 text-white px-2 py-0.5 rounded-full">Active</span>}
              </div>
              <div className="text-2xl font-extrabold text-navy-900 font-mono mb-1">
                {liveData?.standards?.european_aqi?.value ?? '—'}
              </div>
              <p className="text-xs font-semibold text-slate-700 mb-2">
                Category: {liveData?.standards?.european_aqi?.category || '—'}
              </p>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Scale 0 - 100+ (Common Air Quality Index) designed by European Environment Agency. Focuses on hourly roadside and background urban exposure.
              </p>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
