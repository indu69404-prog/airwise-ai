import React, { useState } from 'react';
import { 
  CalendarClock, 
  Home, 
  Bike, 
  HeartHandshake, 
  Sparkles 
} from 'lucide-react';
import SmartPlannerSection from './SmartPlannerSection';
import IndoorAirSection from './IndoorAirSection';
import EcoTravelSection from './EcoTravelSection';
import AIRecommendationsSection from './AIRecommendationsSection';

export default function DailyPlanView({
  selectedCity,
  liveData,
  selectedPersona,
  aqiStandard = 'IN',
  onOpenChat,
  initialSubTab = 'routine'
}) {
  const [subTab, setSubTab] = useState(initialSubTab); // 'routine' | 'indoor' | 'mobility' | 'health'

  const subNavs = [
    { id: 'routine', label: 'Routine Planner', icon: CalendarClock },
    { id: 'indoor', label: 'Indoor Assistant', icon: Home },
    { id: 'mobility', label: 'Green Mobility', icon: Bike },
    { id: 'health', label: 'Personalized Health', icon: HeartHandshake }
  ];

  return (
    <div className="space-y-6">
      
      {/* Top Contextual Tab Selector */}
      <div className="bg-white rounded-3xl border border-slate-200/90 p-5 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-lg font-bold text-navy-900 tracking-tight">My Daily Plan & Sustainable Living</h2>
            <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200/60 flex items-center gap-1">
              <Sparkles className="w-2.5 h-2.5" />
              Gemini AI
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Optimize your daily routines, indoor ventilation windows, and low-exposure transit choices.
          </p>
        </div>

        {/* Sub-Nav Pills */}
        <div className="flex flex-wrap items-center p-1 rounded-2xl bg-slate-100 border border-slate-200/80 text-xs font-semibold gap-1">
          {subNavs.map((nav) => {
            const Icon = nav.icon;
            const isActive = subTab === nav.id;
            return (
              <button
                key={nav.id}
                onClick={() => setSubTab(nav.id)}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl transition-all ${
                  isActive 
                    ? 'bg-white text-navy-900 shadow-xs font-bold' 
                    : 'text-slate-600 hover:text-navy-900'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-teal-600' : 'text-slate-400'}`} />
                <span>{nav.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Render selected view */}
      {subTab === 'routine' && (
        <SmartPlannerSection 
          selectedCity={selectedCity} 
          liveData={liveData} 
          selectedPersona={selectedPersona} 
          aqiStandard={aqiStandard} 
        />
      )}

      {subTab === 'indoor' && (
        <IndoorAirSection 
          selectedCity={selectedCity} 
          liveData={liveData} 
          selectedPersona={selectedPersona} 
          aqiStandard={aqiStandard} 
        />
      )}

      {subTab === 'mobility' && (
        <EcoTravelSection 
          selectedCity={selectedCity} 
          liveData={liveData} 
          selectedPersona={selectedPersona} 
          aqiStandard={aqiStandard} 
        />
      )}

      {subTab === 'health' && (
        <AIRecommendationsSection 
          selectedPersona={selectedPersona} 
          selectedCity={selectedCity} 
          liveData={liveData} 
          aqiStandard={aqiStandard} 
          onOpenChat={onOpenChat} 
        />
      )}

    </div>
  );
}
