import React, { useState, useEffect } from 'react';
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
  AlertTriangle,
  Home,
  Leaf,
  Clock,
  Send,
  Loader2,
  Info,
  CalendarCheck
} from 'lucide-react';
import { fetchAIRecommendations } from '../../services/api';
import { PERSONA_RECOMMENDATIONS } from '../../data/mockAirQualityData';

export default function AIRecommendationsSection({ 
  selectedPersona, 
  selectedCity, 
  liveData, 
  aqiStandard = 'IN',
  onOpenChat 
}) {
  const [aiData, setAiData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  // Custom user outdoor activity input
  const [customPlan, setCustomPlan] = useState('');
  const [activePlan, setActivePlan] = useState('Daily urban commute and routine exercise');

  // Trigger recommendation generation
  useEffect(() => {
    if (!liveData) return;

    let isMounted = true;
    setIsLoading(true);
    setError(null);

    // Build measured air quality context payload
    const stdKey = aqiStandard === 'US' ? 'us_aqi' : aqiStandard === 'EU' ? 'european_aqi' : 'indian_naqi';
    const stdObj = liveData.standards?.[stdKey] || liveData.standards?.indian_naqi;

    const pollutantsMap = {};
    if (liveData.pollutants) {
      Object.keys(liveData.pollutants).forEach(k => {
        pollutantsMap[k] = liveData.pollutants[k]?.value ?? null;
      });
    }

    const airQualityContext = {
      city_name: selectedCity.name,
      region: selectedCity.region || '',
      aqi_standard: aqiStandard,
      aqi_value: stdObj?.value ?? null,
      category: stdObj?.category || 'Moderate',
      prominent_pollutant: liveData.standards?.indian_naqi?.prominent_pollutant || 'PM2.5',
      pollutants: pollutantsMap,
      observation_time: liveData.observation?.time || 'Current cycle',
      data_source: liveData.observation?.data_source || 'Copernicus CAMS / Open-Meteo'
    };

    const userProfile = {
      persona_id: selectedPersona.id,
      age_group: selectedPersona.id === 'parent' ? 'child' : selectedPersona.id === 'elderly' ? 'senior' : 'adult',
      health_sensitivities: selectedPersona.id === 'asthmatic' ? ['asthma', 'respiratory_sensitivity'] : [],
      activity_preferences: selectedPersona.id === 'athlete' ? ['running', 'cycling'] : ['commute', 'walking'],
      outdoor_plans_today: activePlan,
      transport_preference: 'metro',
      indoor_environment: 'apartment_with_purifier'
    };

    fetchAIRecommendations(airQualityContext, userProfile)
      .then(res => {
        if (isMounted) {
          setAiData(res);
          setIsLoading(false);
        }
      })
      .catch(err => {
        console.error('AI Recommendation fetch error:', err);
        if (isMounted) {
          setError(err.message);
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [selectedCity, selectedPersona, liveData, aqiStandard, activePlan]);

  const handlePlanSubmit = (e) => {
    e.preventDefault();
    if (customPlan.trim()) {
      setActivePlan(customPlan.trim());
    }
  };

  const rec = aiData?.recommendations;
  const isAIGenerated = aiData?.is_ai_generated;
  const modelUsed = aiData?.model_used || 'Google Gemini';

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
              <h2 className="text-base font-bold text-navy-900">Personalized AI Health & Lifestyle Advisory</h2>
              <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full border ${
                isAIGenerated 
                  ? 'bg-sky-50 text-sky-700 border-sky-200' 
                  : 'bg-emerald-50 text-emerald-800 border-emerald-200'
              }`}>
                {isAIGenerated ? 'Google Gemini Live' : 'CPCB/WHO Calibrated'}
              </span>
            </div>
            <p className="text-xs text-navy-500 font-medium">
              Profile: <strong className="text-navy-800">{selectedPersona.name}</strong> • City: <strong className="text-navy-800">{selectedCity.name}</strong>
            </p>
          </div>
        </div>

        {/* Engine Attribution Pill */}
        <div className="flex items-center space-x-2 text-xs text-navy-600 bg-slatebg-50 px-3 py-1.5 rounded-2xl border border-slate-200">
          <Bot className="w-3.5 h-3.5 text-brand-teal" />
          <span className="font-medium truncate max-w-[220px]">{modelUsed}</span>
        </div>
      </div>

      {/* Loading State Skeleton */}
      {isLoading ? (
        <div className="p-8 rounded-2xl bg-slatebg-50 border border-slate-200 text-center space-y-3">
          <Loader2 className="w-6 h-6 text-brand-teal animate-spin mx-auto" />
          <p className="text-xs font-semibold text-navy-800">
            Synthesizing personalized advice with Google Gemini based on {selectedCity.name} telemetry...
          </p>
          <p className="text-[11px] text-navy-500">
            Grounding recommendations in verified physical pollutant levels.
          </p>
        </div>
      ) : rec ? (
        <div className="space-y-6">
          
          {/* 1. Air Quality Summary & Plain-Language Interpretation */}
          <div className="p-5 rounded-2xl bg-gradient-to-r from-teal-500/10 via-emerald-500/10 to-transparent border border-teal-200/70 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-brand-tealDark">
                Executive Environmental Synthesis
              </span>
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-white text-navy-900 border border-slate-200 shadow-sm">
                Risk Level: {rec.summary?.health_risk_level || 'Moderate'}
              </span>
            </div>
            <h3 className="text-base font-bold text-navy-900 leading-snug">
              {rec.summary?.headline}
            </h3>
            <p className="text-xs text-navy-700 leading-relaxed">
              {rec.summary?.plain_language_interpretation}
            </p>
            {rec.summary?.dominant_pollutant_impact && (
              <p className="text-[11px] text-brand-tealDark font-medium pt-1">
                • {rec.summary.dominant_pollutant_impact}
              </p>
            )}
          </div>

          {/* Custom Outdoor Plan Input */}
          <div className="p-4 rounded-2xl bg-slatebg-50 border border-slate-200 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-navy-900 flex items-center space-x-1.5">
                <CalendarCheck className="w-4 h-4 text-brand-teal" />
                <span>Tailor to Your Specific Outdoor Plans Today:</span>
              </span>
              <span className="text-[10px] text-navy-400 font-mono hidden sm:inline">Active: "{activePlan}"</span>
            </div>

            <form onSubmit={handlePlanSubmit} className="flex gap-2">
              <input
                type="text"
                placeholder="e.g. 5km morning run at 7 AM, or Cycling to office via Ring Road..."
                value={customPlan}
                onChange={(e) => setCustomPlan(e.target.value)}
                className="flex-1 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs text-navy-900 focus:outline-none focus:ring-1 focus:ring-brand-teal"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-navy-900 hover:bg-navy-800 text-white font-bold text-xs transition-colors shadow-sm"
              >
                Update Advice
              </button>
            </form>
          </div>

          {/* 2. Personalized Exposure-Reduction Suggestions */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-navy-700 flex items-center space-x-1.5">
                <ShieldCheck className="w-4 h-4 text-brand-emerald" />
                <span>Targeted Exposure-Reduction Measures</span>
              </h4>
              <span className="text-[10px] text-navy-400 font-mono">3 Recommendations</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {rec.exposure_reduction?.map((item, idx) => (
                <div 
                  key={idx}
                  className="p-4 rounded-2xl border border-slate-200/90 bg-white hover:border-slate-300 transition-all space-y-2 shadow-sm flex flex-col justify-between"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-navy-900">{item.action}</span>
                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase ${
                        item.priority === 'High' ? 'bg-red-50 text-red-700 border border-red-200' :
                        item.priority === 'Medium' ? 'bg-amber-50 text-amber-700 border border-amber-200' : 'bg-slate-100 text-slate-700'
                      }`}>
                        {item.priority}
                      </span>
                    </div>
                    <p className="text-xs text-navy-600 leading-relaxed">{item.rationale}</p>
                  </div>

                  {item.timing && (
                    <div className="pt-2 border-t border-slate-100 flex items-center space-x-1.5 text-[11px] text-brand-tealDark font-medium">
                      <Clock className="w-3 h-3 text-brand-teal flex-shrink-0" />
                      <span className="truncate">{item.timing}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* 3. Practical Activity Alternatives */}
          {rec.activity_alternatives && rec.activity_alternatives.length > 0 && (
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-navy-700 flex items-center space-x-1.5">
                <Activity className="w-4 h-4 text-brand-teal" />
                <span>Optimized Activity & Timing Alternatives</span>
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {rec.activity_alternatives.map((alt, idx) => (
                  <div key={idx} className="p-4 rounded-2xl bg-slatebg-50 border border-slate-200/80 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-navy-400 line-through truncate max-w-[180px]">{alt.original_activity}</span>
                      <span className="font-mono text-brand-tealDark font-semibold text-[10px] bg-white px-2 py-0.5 rounded border border-slate-200">
                        {alt.suggested_time_window}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-navy-900">
                      → {alt.recommended_alternative}
                    </p>
                    <p className="text-[11px] text-navy-600 leading-relaxed">
                      {alt.reason}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. Indoor Air Improvement & Sustainable Lifestyle Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* Indoor Air Tips */}
            <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-sm space-y-3">
              <div className="flex items-center space-x-2 text-xs font-bold text-navy-900 uppercase tracking-wider">
                <Home className="w-4 h-4 text-brand-teal" />
                <span>Indoor Environment Actions</span>
              </div>
              <div className="space-y-2">
                {rec.indoor_improvement?.map((tip, idx) => (
                  <div key={idx} className="p-2.5 rounded-xl bg-slatebg-50 text-xs space-y-0.5 border border-slate-100">
                    <div className="flex items-center justify-between font-semibold text-navy-900">
                      <span>{tip.area}</span>
                      <span className="text-[10px] text-brand-tealDark font-normal">Impact</span>
                    </div>
                    <p className="text-navy-700">{tip.tip}</p>
                    <p className="text-[10px] text-navy-400">{tip.impact}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Sustainable Lifestyle */}
            <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-sm space-y-3">
              <div className="flex items-center space-x-2 text-xs font-bold text-navy-900 uppercase tracking-wider">
                <Leaf className="w-4 h-4 text-brand-emerald" />
                <span>Sustainable Lifestyle & Carbon Reductions</span>
              </div>
              <div className="space-y-2">
                {rec.sustainable_lifestyle?.map((life, idx) => (
                  <div key={idx} className="p-2.5 rounded-xl bg-emerald-50/40 text-xs space-y-0.5 border border-emerald-100">
                    <div className="flex items-center justify-between font-semibold text-emerald-950">
                      <span>{life.category}</span>
                      <span className="text-[10px] text-emerald-700 font-medium">Eco Benefit</span>
                    </div>
                    <p className="text-navy-800">{life.recommendation}</p>
                    <p className="text-[10px] text-emerald-800 font-medium">{life.carbon_benefit}</p>
                  </div>
                ))}
              </div>
            </div>

          </div>

          {/* Uncertainty Footnote if data is missing */}
          {rec.uncertainty_notes && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900 flex items-start space-x-2">
              <Info className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
              <span>{rec.uncertainty_notes}</span>
            </div>
          )}

          {/* Medical Disclaimer Banner */}
          <div className="p-3 rounded-xl bg-slatebg-50 border border-slate-200 text-[10px] text-navy-500 leading-relaxed">
            <strong>Medical Disclaimer:</strong> {rec.medical_disclaimer}
          </div>

        </div>
      ) : null}

    </div>
  );
}
