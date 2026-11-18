import React, { useState, useRef, useEffect } from 'react';
import { 
  Menu, 
  MapPin, 
  ChevronDown, 
  Check, 
  User, 
  SlidersHorizontal, 
  RefreshCw, 
  Info, 
  Globe2,
  HeartPulse,
  Flame,
  Baby,
  ShieldCheck,
  Sparkles,
  HelpCircle
} from 'lucide-react';
import { CITIES_DATA, USER_PERSONAS } from '../../data/mockAirQualityData';

export default function Header({
  selectedCity,
  setSelectedCity,
  selectedPersona,
  setSelectedPersona,
  aqiStandard,
  setAqiStandard,
  setMobileOpen,
  backendConnected,
  onRefresh,
  isRefreshing
}) {
  const [cityDropdownOpen, setCityDropdownOpen] = useState(false);
  const [personaDropdownOpen, setPersonaDropdownOpen] = useState(false);
  const [sampleInfoOpen, setSampleInfoOpen] = useState(false);
  
  const cityRef = useRef(null);
  const personaRef = useRef(null);

  // Close dropdowns on click outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (cityRef.current && !cityRef.current.contains(event.target)) {
        setCityDropdownOpen(false);
      }
      if (personaRef.current && !personaRef.current.contains(event.target)) {
        setPersonaDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getPersonaIcon = (iconName) => {
    switch (iconName) {
      case 'HeartPulse': return HeartPulse;
      case 'Flame': return Flame;
      case 'Baby': return Baby;
      case 'ShieldCheck': return ShieldCheck;
      default: return User;
    }
  };

  const CurrentPersonaIcon = getPersonaIcon(selectedPersona.icon);

  return (
    <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
      
      {/* Left: Mobile Menu Toggle & City Selector */}
      <div className="flex items-center space-x-3">
        <button
          onClick={() => setMobileOpen(true)}
          className="p-2 rounded-xl text-navy-600 hover:text-navy-900 hover:bg-slate-100 lg:hidden focus:outline-none"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* City Dropdown */}
        <div className="relative" ref={cityRef}>
          <button
            onClick={() => setCityDropdownOpen(!cityDropdownOpen)}
            className="flex items-center space-x-2 px-3 py-1.5 rounded-xl border border-slate-200 bg-slatebg-50 hover:bg-white hover:border-slate-300 transition-all text-left shadow-sm group"
          >
            <MapPin className="w-4 h-4 text-brand-teal flex-shrink-0 group-hover:scale-110 transition-transform" />
            <div className="leading-none">
              <span className="text-xs font-bold text-navy-900 block truncate max-w-[130px] sm:max-w-[180px]">
                {selectedCity.name}
              </span>
              <span className="text-[10px] text-navy-400 font-medium hidden sm:inline">
                {selectedCity.region.split(',')[0]}
              </span>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-navy-400" />
          </button>

          {/* City Selection Dropdown Menu */}
          {cityDropdownOpen && (
            <div className="absolute left-0 mt-2 w-72 bg-white rounded-2xl shadow-xl border border-slate-200 py-2 z-50 animate-in fade-in slide-in-from-top-1 duration-150">
              <div className="px-3 py-2 border-b border-slate-100 flex items-center justify-between text-xs text-navy-500 font-semibold">
                <span>Select Urban Station</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 font-mono">6 Cities</span>
              </div>
              <div className="max-h-64 overflow-y-auto p-1.5 space-y-1">
                {CITIES_DATA.map((city) => {
                  const isSelected = city.id === selectedCity.id;
                  return (
                    <button
                      key={city.id}
                      onClick={() => {
                        setSelectedCity(city);
                        setCityDropdownOpen(false);
                      }}
                      className={`
                        w-full flex items-center justify-between px-3 py-2 rounded-xl text-left text-xs transition-colors
                        ${isSelected ? 'bg-brand-teal/10 text-brand-tealDark font-semibold' : 'text-navy-700 hover:bg-slate-50'}
                      `}
                    >
                      <div>
                        <div className="flex items-center space-x-1.5">
                          <span>{city.name}</span>
                          <span className="text-[10px] text-navy-400 font-normal">({city.region.split(',')[1]?.trim() || city.region})</span>
                        </div>
                        <div className="text-[10px] text-navy-400 font-mono mt-0.5">
                          AQI: {city.current.aqi} • {city.current.primaryPollutant}
                        </div>
                      </div>
                      {isSelected && <Check className="w-4 h-4 text-brand-teal" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Prominent Sample Data Indicator Pill */}
        <div className="relative">
          <button
            onClick={() => setSampleInfoOpen(!sampleInfoOpen)}
            className="hidden md:inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-amber-50 text-amber-900 border border-amber-200/80 text-[11px] font-medium hover:bg-amber-100 transition-colors"
            title="Click to view data provenance notice"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
            <span>Sample Telemetry Mode</span>
            <HelpCircle className="w-3 h-3 text-amber-700" />
          </button>

          {sampleInfoOpen && (
            <div className="absolute left-0 mt-2 w-80 bg-white rounded-2xl shadow-xl border border-amber-200 p-4 z-50 text-xs text-navy-700 space-y-2">
              <div className="flex items-center justify-between text-amber-900 font-semibold">
                <span className="flex items-center space-x-1.5">
                  <Info className="w-4 h-4 text-amber-600" />
                  <span>Data Attribution Notice</span>
                </span>
                <button onClick={() => setSampleInfoOpen(false)} className="text-navy-400 hover:text-navy-700">✕</button>
              </div>
              <p className="text-[11px] leading-relaxed text-navy-600">
                You are currently viewing calibrated multi-pollutant environmental sample telemetry designed for UI testing and layout verification.
              </p>
              <div className="p-2 rounded-lg bg-amber-50 text-[10px] text-amber-950 font-medium">
                Live Open-Meteo Air Quality API connectivity and real-time Google Gemini AI reasoning are configured on the backend bridge.
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right Controls: Persona, Standards, Backend status, Refresh */}
      <div className="flex items-center space-x-2 sm:space-x-3">

        {/* User Persona Profile Selector */}
        <div className="relative" ref={personaRef}>
          <button
            onClick={() => setPersonaDropdownOpen(!personaDropdownOpen)}
            className="flex items-center space-x-2 px-3 py-1.5 rounded-xl border border-slate-200 bg-slatebg-50 hover:bg-white transition-all text-xs font-semibold text-navy-800 shadow-sm"
            title="Change active health persona for tailored AI advice"
          >
            <CurrentPersonaIcon className="w-3.5 h-3.5 text-brand-teal" />
            <span className="hidden sm:inline truncate max-w-[120px]">{selectedPersona.name}</span>
            <ChevronDown className="w-3.5 h-3.5 text-navy-400" />
          </button>

          {personaDropdownOpen && (
            <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-xl border border-slate-200 py-2 z-50 animate-in fade-in slide-in-from-top-1 duration-150">
              <div className="px-3 py-2 border-b border-slate-100 text-xs text-navy-500 font-semibold flex items-center justify-between">
                <span>Health Profile Persona</span>
                <Sparkles className="w-3.5 h-3.5 text-brand-teal" />
              </div>
              <div className="p-1.5 space-y-1">
                {USER_PERSONAS.map((p) => {
                  const Icon = getPersonaIcon(p.icon);
                  const isSelected = p.id === selectedPersona.id;
                  return (
                    <button
                      key={p.id}
                      onClick={() => {
                        setSelectedPersona(p);
                        setPersonaDropdownOpen(false);
                      }}
                      className={`
                        w-full flex items-start space-x-2.5 px-3 py-2 rounded-xl text-left text-xs transition-colors
                        ${isSelected ? 'bg-brand-teal/10 text-brand-tealDark font-semibold' : 'text-navy-700 hover:bg-slate-50'}
                      `}
                    >
                      <Icon className={`w-4 h-4 mt-0.5 flex-shrink-0 ${isSelected ? 'text-brand-teal' : 'text-navy-400'}`} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold">{p.name}</span>
                          {isSelected && <Check className="w-3.5 h-3.5 text-brand-teal" />}
                        </div>
                        <p className="text-[10px] text-navy-400 font-normal leading-tight mt-0.5">
                          {p.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* AQI Standard Toggle: US vs European */}
        <div className="hidden md:flex items-center bg-slate-100 p-0.5 rounded-xl border border-slate-200 text-[11px] font-semibold text-navy-600">
          <button
            onClick={() => setAqiStandard('US')}
            className={`px-2.5 py-1 rounded-lg transition-all ${
              aqiStandard === 'US' ? 'bg-white text-navy-900 shadow-sm' : 'hover:text-navy-900'
            }`}
            title="United States EPA AQI Standard (0-500 scale)"
          >
            US AQI
          </button>
          <button
            onClick={() => setAqiStandard('EU')}
            className={`px-2.5 py-1 rounded-lg transition-all ${
              aqiStandard === 'EU' ? 'bg-white text-navy-900 shadow-sm' : 'hover:text-navy-900'
            }`}
            title="European Air Quality Index (0-100 scale)"
          >
            EU AQI
          </button>
        </div>

        {/* Refresh Action */}
        <button
          onClick={onRefresh}
          disabled={isRefreshing}
          className="p-2 rounded-xl border border-slate-200 text-navy-600 hover:text-navy-900 hover:bg-slate-100 transition-colors shadow-sm"
          title="Refresh telemetry"
          aria-label="Refresh telemetry data"
        >
          <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-brand-teal' : ''}`} />
        </button>
      </div>
    </header>
  );
}
