import React, { useState } from 'react';
import { 
  Home, 
  Wind, 
  Droplets, 
  Gauge, 
  CheckCircle2, 
  AlertTriangle, 
  Sparkles, 
  Sprout, 
  Calculator,
  ChevronRight
} from 'lucide-react';
import { INDOOR_ROOMS_DATA } from '../../data/mockAirQualityData';

export default function IndoorAirSection() {
  const [activeRoomId, setActiveRoomId] = useState('living');
  const [calcArea, setCalcArea] = useState(25); // square meters

  const activeRoom = INDOOR_ROOMS_DATA.find(r => r.id === activeRoomId) || INDOOR_ROOMS_DATA[0];

  // CADR Rule of thumb: CADR (m³/h) = Room Area (m²) * Ceiling Height (2.5m) * 5 air changes/hour
  const recommendedCADR = Math.round(calcArea * 2.5 * 5);
  const recommendedCFM = Math.round(recommendedCADR * 0.588);

  return (
    <div id="section-indoor" className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-card hover:shadow-card-hover transition-all space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div className="flex items-center space-x-2.5">
          <div className="w-8 h-8 rounded-lg bg-teal-50 text-brand-teal flex items-center justify-center">
            <Home className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-navy-900">Indoor Air Quality & Purification Assistant</h2>
            <p className="text-xs text-navy-500 font-medium">
              Room-by-room pollutant diagnostics, ventilation hygiene, and CADR purifier sizing
            </p>
          </div>
        </div>

        {/* Room Tab Selector */}
        <div className="flex bg-slate-100 p-0.5 rounded-xl border border-slate-200 text-xs font-semibold text-navy-600 overflow-x-auto">
          {INDOOR_ROOMS_DATA.map((room) => (
            <button
              key={room.id}
              onClick={() => setActiveRoomId(room.id)}
              className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-all ${
                activeRoomId === room.id ? 'bg-white text-navy-900 shadow-sm font-bold' : 'hover:text-navy-900'
              }`}
            >
              {room.name}
            </button>
          ))}
        </div>
      </div>

      {/* Main Room Diagnostic Card & CADR Calculator Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left 2 Cols: Selected Room Analytics */}
        <div className="lg:col-span-2 p-5 rounded-2xl bg-slatebg-50 border border-slate-200/80 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="font-bold text-sm text-navy-900">{activeRoom.name}</h3>
                <span className="text-[11px] text-navy-500 font-mono">({activeRoom.area})</span>
              </div>
              <p className="text-xs text-navy-500 mt-0.5">Real-time room microclimate assessment</p>
            </div>

            <span className={`text-xs px-2.5 py-0.5 rounded-full font-bold self-start sm:self-auto ${
              activeRoom.riskColor === 'emerald' ? 'bg-emerald-100 text-emerald-800' :
              activeRoom.riskColor === 'amber' ? 'bg-amber-100 text-amber-800' : 'bg-teal-100 text-teal-800'
            }`}>
              {activeRoom.riskLevel}
            </span>
          </div>

          {/* Quick Metrics */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-white p-3 rounded-xl border border-slate-200 text-center">
              <span className="text-[10px] text-navy-400 uppercase font-semibold">Indoor AQI</span>
              <p className="text-xl font-black text-navy-900 mt-0.5">{activeRoom.indoorAqi}</p>
              <span className="text-[9px] text-emerald-600 font-semibold">HEPA Protected</span>
            </div>
            <div className="bg-white p-3 rounded-xl border border-slate-200 text-center">
              <span className="text-[10px] text-navy-400 uppercase font-semibold">CO2 Concentration</span>
              <p className="text-xl font-black text-navy-900 mt-0.5">{activeRoom.co2}</p>
              <span className="text-[9px] text-navy-500 font-medium">Ventilation metric</span>
            </div>
            <div className="bg-white p-3 rounded-xl border border-slate-200 text-center">
              <span className="text-[10px] text-navy-400 uppercase font-semibold">Relative Humidity</span>
              <p className="text-xl font-black text-navy-900 mt-0.5">{activeRoom.humidity}</p>
              <span className="text-[9px] text-teal-600 font-medium">Optimal 40-60%</span>
            </div>
          </div>

          {/* Specific Room Health Recommendations */}
          <div className="space-y-2 pt-1">
            <h4 className="text-xs font-bold text-navy-800">Actionable Space Guidance:</h4>
            <div className="space-y-1.5">
              {activeRoom.tips.map((tip, i) => (
                <div key={i} className="flex items-start space-x-2 text-xs text-navy-700 bg-white p-2.5 rounded-xl border border-slate-200/60">
                  <CheckCircle2 className="w-3.5 h-3.5 text-brand-teal flex-shrink-0 mt-0.5" />
                  <span>{tip}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Col: Interactive Air Purifier CADR Sizing Tool */}
        <div className="p-5 rounded-2xl bg-gradient-to-br from-teal-500/10 via-brand-emerald/5 to-transparent border border-teal-200/80 space-y-4 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center space-x-2 text-brand-tealDark font-bold text-xs uppercase tracking-wider">
              <Calculator className="w-4 h-4 text-brand-teal" />
              <span>Purifier CADR Sizer</span>
            </div>

            <h3 className="text-sm font-bold text-navy-900">
              Calculate Required Clean Air Delivery Rate (CADR)
            </h3>

            <p className="text-xs text-navy-600 leading-relaxed">
              AHAM recommends 5 complete air changes per hour (ACH) for allergy and particulate defense.
            </p>

            {/* Slider */}
            <div className="space-y-1.5 pt-1">
              <div className="flex justify-between text-xs font-semibold text-navy-800">
                <span>Room Floor Area:</span>
                <span className="font-mono text-brand-tealDark">{calcArea} m² ({Math.round(calcArea * 10.76)} sq ft)</span>
              </div>
              <input 
                type="range" 
                min="10" 
                max="80" 
                value={calcArea} 
                onChange={(e) => setCalcArea(Number(e.target.value))}
                className="w-full accent-brand-teal cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-navy-400 font-mono">
                <span>10 m² (Small)</span>
                <span>45 m² (Avg)</span>
                <span>80 m² (Open)</span>
              </div>
            </div>
          </div>

          {/* Sizing Output Box */}
          <div className="bg-white p-4 rounded-xl border border-teal-100 shadow-sm space-y-2">
            <div className="flex items-baseline justify-between">
              <span className="text-xs text-navy-500 font-semibold">Recommended CADR:</span>
              <span className="text-lg font-black text-brand-tealDark font-mono">{recommendedCADR} m³/h</span>
            </div>
            <div className="flex items-baseline justify-between text-xs text-navy-400">
              <span>Imperial Equivalent:</span>
              <span className="font-mono font-bold text-navy-700">{recommendedCFM} CFM</span>
            </div>
            <p className="text-[10px] text-navy-400 pt-1 border-t border-slate-100">
              * True HEPA (H13 rating or higher) filters 99.97% of particles down to 0.3 microns.
            </p>
          </div>

        </div>

      </div>

    </div>
  );
}
