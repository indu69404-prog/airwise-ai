import React, { useState, useRef, useEffect } from 'react';
import { 
  Wind, 
  MapPin, 
  User, 
  ChevronDown, 
  Search, 
  RefreshCw, 
  Settings, 
  Bot, 
  Sparkles, 
  Check, 
  Radio, 
  Layers, 
  Info,
  CalendarClock,
  TrendingUp,
  Activity
} from 'lucide-react';
import { USER_PERSONAS } from '../../data/mockAirQualityData';
import { searchCities } from '../../services/api';
import airwiseLogo from '../../assets/airwise-logo.png';
import robotAvatar from '../../assets/ai-robot-avatar.png';

export default function Navbar({
  activeTab,
  setActiveTab,
  selectedCity,
  setSelectedCity,
  selectedPersona,
  setSelectedPersona,
  aqiStandard,
  setAqiStandard,
  backendConnected,
  onRefresh,
  isRefreshing,
  onOpenSettings,
  onOpenChat,
  curatedCities = []
}) {
  const [cityDropdownOpen, setCityDropdownOpen] = useState(false);
  const [personaDropdownOpen, setPersonaDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);

  const cityRef = useRef(null);
  const personaRef = useRef(null);

  // Debounced search for global / Indian cities
  useEffect(() => {
    if (!searchQuery || searchQuery.trim().length < 2) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setIsSearching(true);
        const results = await searchCities(searchQuery);
        setSearchResults(results);
      } catch (e) {
        console.warn('Search error:', e);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Click outside to close dropdowns
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (cityRef.current && !cityRef.current.contains(e.target)) setCityDropdownOpen(false);
      if (personaRef.current && !personaRef.current.contains(e.target)) setPersonaDropdownOpen(false);
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setCityDropdownOpen(false);
        setPersonaDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const navItems = [
    { id: 'overview', label: 'Today', icon: Wind },
    { id: 'plan', label: 'My Plan', icon: CalendarClock }
  ];

  return (
    <header className="sticky top-0 z-40 w-full glass-panel border-b border-slate-200/80 transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        
        {/* Left: Brand Identity */}
        <div className="flex items-center space-x-6 flex-shrink-0">
          <button 
            onClick={() => setActiveTab('overview')} 
            className="flex items-center space-x-2.5 text-left group"
          >
            <div className="w-9 h-9 rounded-xl bg-white border border-slate-200/90 shadow-2xs flex items-center justify-center p-1 group-hover:scale-105 transition-transform">
              <img src={airwiseLogo} alt="AirWise Logo" className="w-8 h-8 object-contain" />
            </div>
            <div>
              <div className="flex items-center space-x-1.5 leading-none">
                <span className="font-extrabold text-base tracking-tight text-navy-900">AirWise</span>
                <span className="px-1.5 py-0.5 rounded text-xs font-bold bg-teal-50 text-teal-700 border border-teal-200/60">
                  AI
                </span>
              </div>
              <span className="text-xs text-slate-500 font-medium">Urban Air Intelligence</span>
            </div>
          </button>

          {/* Desktop Navigation Tabs */}
          <nav aria-label="Primary Navigation" className="hidden md:flex items-center space-x-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`relative px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center space-x-1.5 transition-all ${
                    isActive 
                      ? 'text-navy-900 bg-slate-100 font-bold shadow-xs' 
                      : 'text-slate-600 hover:text-navy-900 hover:bg-slate-50'
                  }`}
                  aria-current={isActive ? 'page' : undefined}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-teal-600' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                  {item.badge && (
                    <span className="text-xs font-extrabold px-1.5 py-0.2 rounded bg-teal-50 text-teal-700 border border-teal-200/50">
                      {item.badge}
                    </span>
                  )}
                  {isActive && (
                    <span className="absolute bottom-0 left-3 right-3 h-0.5 bg-teal-500 rounded-full" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Right: Controls & Selectors */}
        <div className="flex items-center space-x-2.5">
          
          {/* Location Selector Dropdown */}
          <div className="relative" ref={cityRef}>
            <button
              onClick={() => setCityDropdownOpen(!cityDropdownOpen)}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:border-slate-300 text-xs font-medium text-navy-900 shadow-2xs transition-colors"
              aria-label="Select City"
              aria-expanded={cityDropdownOpen}
            >
              <MapPin className="w-3.5 h-3.5 text-teal-600" />
              <span className="max-w-[100px] sm:max-w-[130px] truncate">{selectedCity.name}</span>
              <ChevronDown className="w-3 h-3 text-slate-400" />
            </button>

            {cityDropdownOpen && (
              <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-xl border border-slate-200/90 py-2 z-50 animate-in fade-in zoom-in-95 duration-150">
                <div className="px-3 pb-2 border-b border-slate-100">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Search any city worldwide (e.g. Vellore, London)..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-navy-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-500"
                    />
                  </div>
                </div>

                <div className="max-h-64 overflow-y-auto p-1 text-xs">
                  {isSearching && (
                    <div className="px-3 py-2 text-xs text-slate-400 animate-pulse">Searching global stations...</div>
                  )}

                  {!isSearching && searchQuery.trim().length >= 2 && searchResults.length === 0 && (
                    <div className="px-3 py-2 text-xs text-slate-500">No cities found. Try another spelling or city.</div>
                  )}

                  {searchResults.length > 0 ? (
                    searchResults.map((c) => (
                      <button
                        key={c.name + c.latitude}
                        onClick={() => {
                          setSelectedCity(c);
                          setCityDropdownOpen(false);
                          setSearchQuery('');
                        }}
                        className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-50 flex items-center justify-between"
                      >
                        <div className="truncate">
                          <span className="font-semibold text-navy-900 block truncate">{c.name}</span>
                          <span className="text-xs text-slate-500 block truncate">{c.region}</span>
                        </div>
                        {selectedCity.name === c.name && <Check className="w-3.5 h-3.5 text-teal-600" />}
                      </button>
                    ))
                  ) : (
                    <div>
                      <div className="px-3 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        Quick-Select Cities (or type any city above)
                      </div>
                      {curatedCities.map((c) => (
                        <button
                          key={c.name}
                          onClick={() => {
                            setSelectedCity(c);
                            setCityDropdownOpen(false);
                          }}
                          className={`w-full text-left px-3 py-2 rounded-lg flex items-center justify-between ${
                            selectedCity.name === c.name ? 'bg-teal-50 text-teal-900 font-semibold' : 'hover:bg-slate-50 text-navy-800'
                          }`}
                        >
                          <div className="truncate">
                            <span className="block truncate">{c.name}</span>
                            <span className="text-xs text-slate-400 block truncate">{c.region}</span>
                          </div>
                          {selectedCity.name === c.name && <Check className="w-3.5 h-3.5 text-teal-600" />}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Persona Selector Dropdown */}
          <div className="relative hidden sm:block" ref={personaRef}>
            <button
              onClick={() => setPersonaDropdownOpen(!personaDropdownOpen)}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:border-slate-300 text-xs font-medium text-navy-900 shadow-2xs transition-colors"
              aria-label="User Persona"
              aria-expanded={personaDropdownOpen}
            >
              <User className="w-3.5 h-3.5 text-slate-500" />
              <span className="max-w-[110px] truncate">{selectedPersona.name}</span>
              <ChevronDown className="w-3 h-3 text-slate-400" />
            </button>

            {personaDropdownOpen && (
              <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-xl border border-slate-200/90 py-2 z-50 animate-in fade-in zoom-in-95 duration-150">
                <div className="px-3 py-1.5 border-b border-slate-100 text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Health Persona Profile
                </div>
                <div className="max-h-64 overflow-y-auto p-1 text-xs">
                  {USER_PERSONAS.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => {
                        setSelectedPersona(p);
                        setPersonaDropdownOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-xl flex items-center justify-between ${
                        selectedPersona.id === p.id ? 'bg-teal-50 text-teal-900 font-bold' : 'hover:bg-slate-50 text-navy-800'
                      }`}
                    >
                      <div className="truncate">
                        <span className="block truncate">{p.name}</span>
                        <span className="text-xs text-slate-400 block truncate">{p.description}</span>
                      </div>
                      {selectedPersona.id === p.id && <Check className="w-3.5 h-3.5 text-teal-600 flex-shrink-0" />}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* AQI Standard Selector Pill */}
          <div className="hidden lg:flex items-center p-0.5 rounded-xl bg-slate-100 border border-slate-200 text-xs">
            {['IN', 'US', 'EU'].map((std) => (
              <button
                key={std}
                onClick={() => setAqiStandard(std)}
                className={`px-2.5 py-1 rounded-lg font-bold text-xs transition-all ${
                  aqiStandard === std 
                    ? 'bg-white text-navy-900 shadow-xs' 
                    : 'text-slate-500 hover:text-navy-900'
                }`}
                title={`Switch standard to ${std === 'IN' ? 'Indian NAQI (CPCB)' : std === 'US' ? 'US EPA AQI' : 'European CAQI'}`}
              >
                {std}
              </button>
            ))}
          </div>

          {/* Refresh Action Button */}
          <button
            onClick={onRefresh}
            disabled={isRefreshing}
            className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 hover:text-navy-900 transition-colors"
            title="Refresh Real-time Telemetry"
            aria-label="Refresh Telemetry"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-teal-600' : ''}`} />
          </button>

          {/* Preferences / Settings Action */}
          <button
            onClick={onOpenSettings}
            className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 hover:text-navy-900 transition-colors"
            title="System Preferences & Standards"
            aria-label="Open Settings"
          >
            <Settings className="w-3.5 h-3.5" />
          </button>

          {/* Prominent Ask AI Trigger */}
          <button
            onClick={onOpenChat}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-400 hover:to-teal-500 text-white font-bold text-xs shadow-sm shadow-teal-500/25 transition-transform active:scale-95"
            aria-label="Ask AirWise AI"
          >
            <img src={robotAvatar} alt="AI" className="w-4 h-4 object-contain" />
            <span className="hidden sm:inline">Ask AI</span>
          </button>

        </div>

      </div>
    </header>
  );
}
