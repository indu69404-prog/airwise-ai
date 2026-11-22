import React from 'react';
import { 
  X, 
  Settings, 
  Sliders, 
  Bell, 
  Eye, 
  ShieldCheck, 
  Check, 
  Sparkles,
  Info
} from 'lucide-react';

export default function SettingsModal({ 
  isOpen, 
  onClose, 
  aqiStandard, 
  setAqiStandard,
  tempUnit,
  setTempUnit,
  alertThreshold,
  setAlertThreshold
}) {
  React.useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="settings-modal-title">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-navy-950/50 backdrop-blur-sm transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal Dialog */}
      <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden z-10 animate-in zoom-in-95 duration-150">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slatebg-50">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-teal-50 text-brand-teal flex items-center justify-center">
              <Settings className="w-4 h-4" />
            </div>
            <div>
              <h3 id="settings-modal-title" className="font-bold text-sm text-navy-900">Application Preferences</h3>
              <p className="text-[11px] text-navy-500">Environmental standards & display configuration</p>
            </div>
          </div>

          <button 
            onClick={onClose}
            className="p-1.5 rounded-lg text-navy-400 hover:text-navy-700 hover:bg-slate-100 transition-colors"
            aria-label="Close preferences"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-5 text-xs text-navy-700">
          
          {/* Air Quality Index Scale */}
          <div className="space-y-2">
            <label className="font-bold text-navy-900 block">Air Quality Index Standard</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setAqiStandard('US')}
                className={`p-3 rounded-2xl border text-left transition-all ${
                  aqiStandard === 'US' 
                    ? 'border-brand-teal bg-teal-50/50 ring-1 ring-brand-teal text-navy-900 font-semibold' 
                    : 'border-slate-200 hover:bg-slate-50 text-navy-600'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold">United States EPA</span>
                  {aqiStandard === 'US' && <Check className="w-3.5 h-3.5 text-brand-teal" />}
                </div>
                <p className="text-[10px] text-navy-400 mt-1">Scale 0 - 500. Standard globally.</p>
              </button>

              <button
                onClick={() => setAqiStandard('EU')}
                className={`p-3 rounded-2xl border text-left transition-all ${
                  aqiStandard === 'EU' 
                    ? 'border-brand-teal bg-teal-50/50 ring-1 ring-brand-teal text-navy-900 font-semibold' 
                    : 'border-slate-200 hover:bg-slate-50 text-navy-600'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold">European Common (CAQI)</span>
                  {aqiStandard === 'EU' && <Check className="w-3.5 h-3.5 text-brand-teal" />}
                </div>
                <p className="text-[10px] text-navy-400 mt-1">Scale 0 - 100. European Environment Agency.</p>
              </button>
            </div>
          </div>

          {/* Temperature Unit */}
          <div className="space-y-2">
            <label className="font-bold text-navy-900 block">Temperature Units</label>
            <div className="flex space-x-3">
              <button
                onClick={() => setTempUnit('C')}
                className={`flex-1 py-2 rounded-xl border text-center font-bold text-xs transition-all ${
                  tempUnit === 'C' ? 'bg-brand-teal text-white border-brand-teal shadow-sm' : 'border-slate-200 bg-white text-navy-600 hover:bg-slate-50'
                }`}
              >
                Celsius (°C)
              </button>
              <button
                onClick={() => setTempUnit('F')}
                className={`flex-1 py-2 rounded-xl border text-center font-bold text-xs transition-all ${
                  tempUnit === 'F' ? 'bg-brand-teal text-white border-brand-teal shadow-sm' : 'border-slate-200 bg-white text-navy-600 hover:bg-slate-50'
                }`}
              >
                Fahrenheit (°F)
              </button>
            </div>
          </div>

          {/* AQI Alert Threshold */}
          <div className="space-y-2">
            <div className="flex justify-between font-bold text-navy-900">
              <span>Proactive Exposure Alert Threshold</span>
              <span className="font-mono text-brand-tealDark">{alertThreshold} AQI</span>
            </div>
            <input 
              type="range"
              min="50"
              max="200"
              step="10"
              value={alertThreshold}
              onChange={(e) => setAlertThreshold(Number(e.target.value))}
              className="w-full accent-brand-teal cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-navy-400 font-mono">
              <span>50 (Moderate)</span>
              <span>100 (Sensitive)</span>
              <span>150 (Unhealthy)</span>
            </div>
          </div>

          {/* Hackathon Attribution Card */}
          <div className="p-3.5 rounded-2xl bg-slatebg-50 border border-slate-200/80 space-y-1">
            <div className="flex items-center space-x-2 text-navy-900 font-bold">
              <ShieldCheck className="w-4 h-4 text-brand-teal" />
              <span>PromptWars Virtual Challenge 06</span>
            </div>
            <p className="text-[11px] text-navy-500 leading-relaxed">
              AirWise AI was engineered in response to the Challenge 06 prompt organized by Hack2skill in collaboration with Google for Developers.
            </p>
          </div>

        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-slate-100 bg-slatebg-50 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-navy-900 hover:bg-navy-800 text-white font-bold text-xs transition-colors shadow-sm"
          >
            Apply & Close
          </button>
        </div>

      </div>
    </div>
  );
}
