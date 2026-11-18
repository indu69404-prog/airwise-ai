import React from 'react';
import { 
  CalendarClock, 
  Sun, 
  Wind, 
  Bike, 
  Home, 
  Car, 
  Sparkles, 
  CheckCircle2, 
  Star,
  Clock
} from 'lucide-react';
import { DAILY_ROUTINE_SLOTS } from '../../data/mockAirQualityData';

export default function SmartPlannerSection({ selectedCity }) {
  return (
    <div id="section-planner" className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-card hover:shadow-card-hover transition-all space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div className="flex items-center space-x-2.5">
          <div className="w-8 h-8 rounded-lg bg-teal-50 text-brand-teal flex items-center justify-center">
            <CalendarClock className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-navy-900">Smart Daily Routine & Activity Planner</h2>
            <p className="text-xs text-navy-500 font-medium">
              AI-calculated time slots for exercise, home window airing, and commute exposure mitigation
            </p>
          </div>
        </div>

        <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold">
          <Star className="w-3.5 h-3.5 text-emerald-600 fill-emerald-600" />
          <span>Prime Airing Window: 10:00 - 13:00</span>
        </div>
      </div>

      {/* Routine Timeline Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {DAILY_ROUTINE_SLOTS.map((slot, idx) => (
          <div 
            key={idx}
            className={`p-4 rounded-2xl border transition-all space-y-3 flex flex-col justify-between ${
              slot.status === 'Optimal' 
                ? 'bg-gradient-to-b from-emerald-50/40 to-white border-emerald-200 shadow-sm' 
                : 'bg-slatebg-50/50 border-slate-200/80 hover:bg-white'
            }`}
          >
            {/* Top Time & Badge */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="flex items-center space-x-1.5 text-xs font-mono font-bold text-navy-900">
                  <Clock className="w-3.5 h-3.5 text-brand-teal" />
                  <span>{slot.time}</span>
                </span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  slot.color === 'emerald' ? 'bg-emerald-100 text-emerald-800' :
                  slot.color === 'amber' ? 'bg-amber-100 text-amber-800' : 'bg-teal-100 text-teal-800'
                }`}>
                  {slot.badge}
                </span>
              </div>

              <h4 className="font-bold text-sm text-navy-900">{slot.title}</h4>
              <p className="text-xs text-navy-600 leading-relaxed">{slot.details}</p>
            </div>

            {/* Bottom Advice & Rating */}
            <div className="pt-2 border-t border-slate-200/60 space-y-2">
              <p className="text-[11px] font-medium text-navy-800 bg-white/80 p-2 rounded-xl border border-slate-200/50">
                <strong className="text-brand-tealDark">Guidance:</strong> {slot.recommendation}
              </p>
              <div className="flex items-center justify-between text-[11px] text-navy-500">
                <span>Suitability: <strong className="text-navy-800">{slot.rating}</strong></span>
                <span className="font-mono text-navy-700">Avg AQI: {slot.aqi}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

    </div>
  );
}
