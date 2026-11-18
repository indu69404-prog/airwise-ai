import React, { useState } from 'react';
import { 
  Bike, 
  Train, 
  Footprints, 
  Car, 
  Zap, 
  Leaf, 
  ShieldCheck, 
  Award, 
  ArrowRight,
  TrendingDown,
  Sparkles
} from 'lucide-react';
import { ECO_TRAVEL_MODES } from '../../data/mockAirQualityData';

export default function EcoTravelSection({ selectedCity }) {
  const [selectedMode, setSelectedMode] = useState(ECO_TRAVEL_MODES[0]);

  const getModeIcon = (iconName) => {
    switch (iconName) {
      case 'Train': return Train;
      case 'Bike': return Bike;
      case 'Footprints': return Footprints;
      case 'Zap': return Zap;
      default: return Car;
    }
  };

  return (
    <div id="section-travel" className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-card hover:shadow-card-hover transition-all space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div className="flex items-center space-x-2.5">
          <div className="w-8 h-8 rounded-lg bg-teal-50 text-brand-teal flex items-center justify-center">
            <Bike className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-navy-900">Eco-Friendly Mobility & Exposure Comparison</h2>
            <p className="text-xs text-navy-500 font-medium">
              Compare transit modes for standard 8km urban commute: inhalation exposure risk vs carbon footprint
            </p>
          </div>
        </div>

        <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold">
          <Leaf className="w-3.5 h-3.5 text-emerald-600" />
          <span>Active Mobility Reduces Emissions by 100%</span>
        </div>
      </div>

      {/* Modes Grid Selector */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {ECO_TRAVEL_MODES.map((mode, idx) => {
          const Icon = getModeIcon(mode.icon);
          const isSelected = selectedMode.mode === mode.mode;
          return (
            <button
              key={idx}
              onClick={() => setSelectedMode(mode)}
              className={`p-3.5 rounded-2xl border text-left transition-all space-y-2 relative group ${
                isSelected 
                  ? 'bg-gradient-to-b from-teal-50/70 to-emerald-50/40 border-brand-teal shadow-sm ring-1 ring-brand-teal/30' 
                  : 'bg-slatebg-50/60 border-slate-200 hover:bg-white hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                  isSelected ? 'bg-brand-teal text-white shadow-sm' : 'bg-white text-navy-600 border border-slate-200'
                }`}>
                  <Icon className="w-4 h-4" />
                </div>
                <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-full ${
                  mode.ecoScore >= 90 ? 'bg-emerald-100 text-emerald-800' :
                  mode.ecoScore >= 70 ? 'bg-teal-100 text-teal-800' : 'bg-amber-100 text-amber-800'
                }`}>
                  {mode.ecoScore}/100
                </span>
              </div>

              <div>
                <h4 className="font-bold text-xs text-navy-900 truncate">{mode.mode.split('/')[0]}</h4>
                <p className="text-[10px] text-navy-400 font-mono mt-0.5">{mode.travelTime}</p>
              </div>

              {isSelected && (
                <span className="absolute -bottom-1 left-1/2 transform -translate-x-1/2 w-4 h-1 bg-brand-teal rounded-full" />
              )}
            </button>
          );
        })}
      </div>

      {/* Detailed Mode Comparison Box & Environmental Impact Highlight */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 p-5 rounded-2xl bg-slatebg-50 border border-slate-200/80">
        
        {/* Left 2 Cols: Selected Mode Deep Dive */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-brand-tealDark">Selected Commute Mode</span>
              <h3 className="text-base font-bold text-navy-900">{selectedMode.mode}</h3>
            </div>
            <span className={`text-xs px-2.5 py-1 rounded-full font-bold ${
              selectedMode.exposureColor === 'emerald' ? 'bg-emerald-100 text-emerald-800' :
              selectedMode.exposureColor === 'teal' ? 'bg-teal-100 text-teal-800' : 'bg-amber-100 text-amber-800'
            }`}>
              {selectedMode.exposureRisk}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="bg-white p-3 rounded-xl border border-slate-200 text-center">
              <span className="text-[10px] text-navy-400 font-semibold uppercase">Estimated Time</span>
              <p className="text-lg font-black text-navy-900 mt-0.5">{selectedMode.travelTime}</p>
              <span className="text-[9px] text-navy-500 font-mono">8km urban route</span>
            </div>
            <div className="bg-white p-3 rounded-xl border border-slate-200 text-center">
              <span className="text-[10px] text-navy-400 font-semibold uppercase">Direct Carbon</span>
              <p className="text-lg font-black text-navy-900 mt-0.5">{selectedMode.co2Emissions}</p>
              <span className="text-[9px] text-emerald-600 font-bold">{selectedMode.savingsVsCar}</span>
            </div>
            <div className="bg-white p-3 rounded-xl border border-slate-200 text-center">
              <span className="text-[10px] text-navy-400 font-semibold uppercase">AI Eco-Score</span>
              <p className="text-lg font-black text-brand-tealDark mt-0.5">{selectedMode.ecoScore}/100</p>
              <span className="text-[9px] text-navy-500">Environmental grade</span>
            </div>
          </div>

          <p className="text-xs text-navy-700 leading-relaxed bg-white p-3 rounded-xl border border-slate-200">
            <strong className="text-navy-900">Environmental & Exposure Verdict:</strong> {selectedMode.verdict}
          </p>
        </div>

        {/* Right Col: Cumulative Impact Banner */}
        <div className="bg-gradient-to-br from-navy-900 to-navy-950 text-white p-5 rounded-2xl flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <div className="flex items-center space-x-2 text-teal-300 font-bold text-xs uppercase tracking-wider">
              <Award className="w-4 h-4 text-emerald-400" />
              <span>Urban Impact Multiplier</span>
            </div>
            <h4 className="text-sm font-bold text-white leading-snug">
              Every sustainable transit switch removes ~1.3 kg of vehicle exhaust daily.
            </h4>
            <p className="text-xs text-navy-200 leading-relaxed">
              If 15% of commuters in {selectedCity.name} choose Metro or Cycling today, localized urban PM2.5 drops by 8.4%.
            </p>
          </div>

          <div className="p-3 rounded-xl bg-white/10 border border-white/15 text-xs text-navy-100 space-y-1">
            <span className="text-[10px] uppercase font-bold text-teal-300">Sustainable Habit Bonus:</span>
            <p>Save ~470 kg CO2 annually while achieving recommended cardiovascular cardio targets.</p>
          </div>
        </div>

      </div>

    </div>
  );
}
