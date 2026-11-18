import React from 'react';
import { 
  Sparkles, 
  HeartHandshake, 
  ShieldCheck, 
  Activity, 
  Wind, 
  Bot, 
  ArrowRight,
  Flame,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';
import { PERSONA_RECOMMENDATIONS } from '../../data/mockAirQualityData';

export default function AIRecommendationsSection({ selectedPersona, selectedCity, onOpenChat }) {
  const recommendations = PERSONA_RECOMMENDATIONS[selectedPersona.id] || PERSONA_RECOMMENDATIONS.general;

  const getBadgeStyle = (color) => {
    switch (color) {
      case 'emerald': return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'amber': return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'teal': return 'bg-teal-50 text-teal-700 border-teal-200';
      case 'sky': return 'bg-sky-50 text-sky-700 border-sky-200';
      default: return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <div id="section-recommendations" className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-card hover:shadow-card-hover transition-all space-y-6">
      
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div className="flex items-center space-x-2.5">
          <div className="w-8 h-8 rounded-lg bg-teal-50 text-brand-teal flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-brand-teal" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-base font-bold text-navy-900">Personalized Health & Lifestyle Advisory</h2>
              <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200">
                Google Gemini
              </span>
            </div>
            <p className="text-xs text-navy-500 font-medium">
              Calibrated for: <strong className="text-navy-800">{selectedPersona.name}</strong> • Station: {selectedCity.name}
            </p>
          </div>
        </div>

        {/* Outdoor Score Pill */}
        <div className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-2xl bg-slatebg-50 border border-slate-200 text-xs font-semibold text-navy-800">
          <span className="text-navy-400 font-normal">Outdoor Safety Score:</span>
          <span className="font-extrabold text-brand-tealDark font-mono">{recommendations.outdoorScore}</span>
        </div>
      </div>

      {/* Persona Headline Banner */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-teal-500/10 via-emerald-500/10 to-transparent border border-teal-200/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-brand-tealDark">
            {recommendations.badge}
          </span>
          <h3 className="text-sm font-bold text-navy-900">
            {recommendations.headline}
          </h3>
          <p className="text-xs text-navy-600">
            {selectedPersona.profileNotes}
          </p>
        </div>

        <button
          onClick={onOpenChat}
          className="inline-flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-50 text-xs font-bold text-brand-tealDark border border-teal-200 shadow-sm transition-colors flex-shrink-0"
        >
          <Bot className="w-4 h-4 text-brand-teal" />
          <span>Ask Gemini to Tailor</span>
        </button>
      </div>

      {/* Actionable Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {recommendations.actions.map((act, index) => (
          <div 
            key={index}
            className="p-4 rounded-2xl border border-slate-200/80 bg-slatebg-50/50 hover:bg-white hover:border-slate-300 transition-all space-y-2.5 flex flex-col justify-between"
          >
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-xs text-navy-900">{act.title}</h4>
                <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${getBadgeStyle(act.badgeColor)}`}>
                  {act.status}
                </span>
              </div>
              <p className="text-xs text-navy-600 leading-relaxed">
                {act.desc}
              </p>
            </div>

            <div className="pt-2 border-t border-slate-200/50 flex items-center justify-between text-[11px] text-navy-400">
              <span>Risk: Minimized</span>
              <CheckCircle2 className="w-3.5 h-3.5 text-brand-emerald" />
            </div>
          </div>
        ))}
      </div>

    </div>
  );
}
