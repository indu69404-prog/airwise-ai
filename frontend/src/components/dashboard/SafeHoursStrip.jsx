import React from 'react';
import { Clock, Sun, CheckCircle2, Wind, Sparkles } from 'lucide-react';

export default function SafeHoursStrip({ liveData, aqiStandard = 'IN' }) {
  const hourly = liveData?.hourly_trend || [];
  
  // Calculate lowest AQI window if hourly data is present
  let bestWindow = { start: '11:00 AM', end: '02:30 PM', minAqi: null, reason: 'Midday thermal dispersion lifts ground-level tailpipe exhaust' };
  
  if (hourly.length > 0) {
    let minAqi = Infinity;
    let minIdx = -1;
    
    hourly.forEach((item, idx) => {
      if (item.aqi !== null && item.aqi !== undefined && item.aqi < minAqi) {
        minAqi = item.aqi;
        minIdx = idx;
      }
    });

    if (minIdx !== -1 && minAqi !== Infinity) {
      const startTime = hourly[Math.max(0, minIdx - 1)]?.time || hourly[minIdx]?.time;
      const endTime = hourly[Math.min(hourly.length - 1, minIdx + 2)]?.time || hourly[minIdx]?.time;
      bestWindow = {
        start: startTime || '11:00 AM',
        end: endTime || '02:30 PM',
        minAqi: minAqi,
        reason: 'Lowest modeled particulate concentration in 24h cycle'
      };
    }
  }

  return (
    <div className="bg-gradient-to-r from-teal-50 via-mint-50 to-emerald-50 rounded-2xl border border-teal-200/80 p-4 sm:p-5 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-teal-600 text-white flex items-center justify-center flex-shrink-0 shadow-sm shadow-teal-600/30">
            <Sun className="w-5 h-5 text-mint-100" />
          </div>
          <div className="space-y-0.5">
            <div className="flex items-center space-x-2">
              <span className="text-xs uppercase font-extrabold tracking-wider text-teal-800 bg-teal-100/80 px-2 py-0.5 rounded-md">
                Safe Hours Strip
              </span>
              <span className="text-xs font-bold text-navy-900">
                Safest Outdoor Window Today
              </span>
            </div>
            <p className="text-xs text-slate-700">
              Optimal time for outdoor running, cycling, walks, or opening home windows for fresh air.
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3 self-end sm:self-auto bg-white/80 backdrop-blur-sm border border-teal-200 px-3.5 py-2 rounded-xl text-xs">
          <Clock className="w-4 h-4 text-teal-700 flex-shrink-0" />
          <div className="text-right">
            <div className="font-extrabold text-navy-950 font-mono text-xs sm:text-sm text-teal-800">
              {bestWindow.start} – {bestWindow.end}
            </div>
            <div className="text-xs text-slate-500">
              {bestWindow.minAqi !== null ? `Forecast AQI ~${bestWindow.minAqi}` : 'Solar thermal uplift'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
