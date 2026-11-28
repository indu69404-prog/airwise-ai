import React, { useState } from 'react';
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid, 
  BarChart, 
  Bar,
  ReferenceLine 
} from 'recharts';
import { Calendar, Clock, BarChart3, TrendingUp, Info, AlertCircle, ShieldAlert } from 'lucide-react';

export default function AQITrendChart({ liveData, selectedCity }) {
  const [viewMode, setViewMode] = useState('hourly'); // 'hourly' or 'weekly'
  const [selectedMetric, setSelectedMetric] = useState('aqi'); // 'aqi', 'pm25', 'pm10', 'o3', 'no2'

  const metricConfig = {
    aqi: { label: 'Air Quality Index', key: 'aqi', unit: 'AQI', color: '#0d9488', threshold: 50 },
    pm25: { label: 'PM2.5 (Fine)', key: 'pm25', unit: 'µg/m³', color: '#059669', threshold: 15 },
    pm10: { label: 'PM10 (Dust)', key: 'pm10', unit: 'µg/m³', color: '#0284c7', threshold: 45 },
    o3: { label: 'Ozone (O3)', key: 'o3', unit: 'µg/m³', color: '#d97706', threshold: 100 },
    no2: { label: 'Nitrogen Dioxide', key: 'no2', unit: 'µg/m³', color: '#ea580c', threshold: 25 },
  };

  const activeMetric = metricConfig[selectedMetric] || metricConfig.aqi;

  // Use strictly live hourly series from backend; never fabricate synthetic forecasts
  const hasLiveHourly = Boolean(liveData?.hourly_trend && liveData.hourly_trend.length > 0);
  const chartData = hasLiveHourly ? liveData.hourly_trend : [];

  // Custom Recharts Tooltip
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-navy-900 text-white p-3 rounded-xl shadow-xl border border-navy-700 text-xs space-y-1">
          <p className="font-bold text-slate-200">
            {viewMode === 'hourly' ? `Time: ${data.iso_time || label}` : `Day: ${label}`}
          </p>
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: activeMetric.color }} />
            <span className="font-medium text-navy-200">{activeMetric.label}:</span>
            <span className="font-black text-white">{payload[0].value ?? '—'} {activeMetric.unit}</span>
          </div>
          {viewMode === 'hourly' && (
            <div className="text-xs text-navy-400 space-y-0.5 pt-1 border-t border-navy-800">
              <div>PM2.5: {data.pm25 ?? '—'} µg/m³ • PM10: {data.pm10 ?? '—'} µg/m³</div>
              <div>Ozone: {data.o3 ?? '—'} µg/m³ • NO2: {data.no2 ?? '—'} µg/m³</div>
            </div>
          )}
          {viewMode === 'weekly' && data.weather && (
            <p className="text-xs text-teal-300">
              Condition: {data.weather} • Wind: {data.wind}
            </p>
          )}
        </div>
      );
    }
    return null;
  };

  return (
    <div id="section-trends" className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-card hover:shadow-card-hover transition-all space-y-6">
      
      {/* Chart Top Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-lg bg-teal-50 text-brand-teal flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-base font-bold text-navy-900">Environmental Forecast Trends</h2>
                {hasLiveHourly && (
                  <span className="text-xs font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                    Copernicus CAMS 24h
                  </span>
                )}
              </div>
              <p className="text-xs text-navy-500 font-medium">
                {viewMode === 'hourly' ? '24-Hour continuous hourly projection' : '7-Day synoptic outlook'} for {selectedCity.name}
              </p>
            </div>
          </div>
        </div>

        {/* View Switchers */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Timeframe Toggle */}
          <div className="inline-flex bg-slate-100 p-0.5 rounded-xl border border-slate-200 text-xs font-semibold text-navy-600">
            <button
              onClick={() => setViewMode('hourly')}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg transition-all ${
                viewMode === 'hourly' ? 'bg-white text-navy-900 shadow-sm font-bold' : 'hover:text-navy-900'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>24h Hourly</span>
            </button>
            <button
              onClick={() => setViewMode('weekly')}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg transition-all ${
                viewMode === 'weekly' ? 'bg-white text-navy-900 shadow-sm font-bold' : 'hover:text-navy-900'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>7-Day Outlook</span>
            </button>
          </div>

          {/* Metric Selector (Only on hourly) */}
          {viewMode === 'hourly' && (
            <div className="inline-flex bg-slate-100 p-0.5 rounded-xl border border-slate-200 text-xs font-semibold text-navy-600">
              {Object.keys(metricConfig).map((key) => (
                <button
                  key={key}
                  onClick={() => setSelectedMetric(key)}
                  className={`px-2.5 py-1.5 rounded-lg uppercase tracking-wider text-xs transition-all ${
                    selectedMetric === key ? 'bg-white text-brand-tealDark shadow-sm font-bold' : 'hover:text-navy-900'
                  }`}
                >
                  {key}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Chart Canvas */}
      <div className="h-72 w-full pt-2">
        {viewMode === 'hourly' ? (
          hasLiveHourly ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={activeMetric.color} stopOpacity={0.35} />
                    <stop offset="95%" stopColor={activeMetric.color} stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis 
                  dataKey="time" 
                  tickLine={false} 
                  axisLine={false} 
                  tick={{ fontSize: 11, fill: '#64748b' }} 
                />
                <YAxis 
                  tickLine={false} 
                  axisLine={false} 
                  tick={{ fontSize: 11, fill: '#64748b' }} 
                />
                <Tooltip content={<CustomTooltip />} />
                <ReferenceLine 
                  y={activeMetric.threshold} 
                  stroke="#d97706" 
                  strokeDasharray="4 4" 
                  label={{ value: 'WHO Safe Limit', fill: '#d97706', fontSize: 10, position: 'insideTopRight' }} 
                />
                <Area 
                  type="monotone" 
                  dataKey={activeMetric.key} 
                  stroke={activeMetric.color} 
                  strokeWidth={2.5} 
                  fillOpacity={1} 
                  fill="url(#areaGradient)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-3">
              <div className="w-10 h-10 rounded-full bg-slate-200/70 flex items-center justify-center text-slate-500">
                <Clock className="w-5 h-5" />
              </div>
              <div className="space-y-1 max-w-sm">
                <p className="text-sm font-bold text-navy-900">24-Hour Forecast Unavailable</p>
                <p className="text-xs text-navy-500 leading-relaxed">
                  Continuous hourly projections are not currently published by the local station for this observation cycle. AirWise AI never displays fabricated forecast numbers.
                </p>
              </div>
            </div>
          )
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-3">
            <div className="w-10 h-10 rounded-full bg-teal-50 flex items-center justify-center text-teal-600 border border-teal-200">
              <Calendar className="w-5 h-5" />
            </div>
            <div className="space-y-1 max-w-md">
              <p className="text-sm font-bold text-navy-900">7-Day Synoptic Outlook Offline</p>
              <p className="text-xs text-navy-500 leading-relaxed">
                Multi-day chemical dispersion runs require dedicated regional photochemical grids. To avoid misleading health decisions, AirWise AI visualizes only verified Copernicus CAMS telemetry.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Chart Legend / Footnote */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between text-xs text-navy-500 pt-2 border-t border-slate-100 gap-2">
        <div className="flex items-center space-x-3">
          <span className="flex items-center space-x-1.5">
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: activeMetric.color }} />
            <span className="font-medium text-navy-700">{activeMetric.label}</span>
          </span>
          <span className="flex items-center space-x-1.5">
            <span className="w-2.5 h-0.5 bg-amber-500" />
            <span className="text-xs text-amber-700 font-medium">Safe Benchmark Limit</span>
          </span>
        </div>
        <p className="text-xs text-navy-400">
          * Atmospheric model combines chemical transport with surface turbulence and solar radiance.
        </p>
      </div>

    </div>
  );
}
