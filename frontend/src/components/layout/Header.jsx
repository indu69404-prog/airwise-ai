import React, { useState, useRef, useEffect } from 'react';
import { 
  Menu, 
  MapPin, 
  ChevronDown, 
  Check, 
  User, 
  Search,
  RefreshCw, 
  Info, 
  Globe2,
  HeartPulse,
  Flame,
  Baby,
  ShieldCheck,
  Sparkles,
  HelpCircle,
  Radio,
  Loader2
} from 'lucide-react';
import { USER_PERSONAS } from '../../data/mockAirQualityData';
import { searchCities } from '../../services/api';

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
  isRefreshing,
  liveData,
  curatedCities = []
}) {
  const [cityDropdownOpen, setCityDropdownOpen] = useState(false);
  const [personaDropdownOpen, setPersonaDropdownOpen] = useState(false);
  const [provenanceModalOpen, setProvenanceModalOpen] = useState(false);

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState(null);
  
  const cityRef = useRef(null);
  const personaRef = useRef(null);

  // Debounced live city search
  useEffect(() => {
    if (!searchQuery || searchQuery.trim().length < 2) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setIsSearching(true);
        setSearchError(null);
        const results = await searchCities(searchQuery);
        setSearchResults(results);
      } catch (err) {
        console.error('Failed to search cities:', err);
        setSearchError('Search failed. Using curated cities list.');
      } finally {
        setIsSearching(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Close dropdowns on click outside or Escape key
  useEffect(() => {
    function handleClickOutside(event) {
      if (cityRef.current && !cityRef.current.contains(event.target)) {
        setCityDropdownOpen(false);
      }
      if (personaRef.current && !personaRef.current.contains(event.target)) {
        setPersonaDropdownOpen(false);
      }
    }
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setCityDropdownOpen(false);
        setPersonaDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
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

        {/* City Dropdown & Live Geocoding Search */}
        <div className="relative" ref={cityRef}>
          <button
            onClick={() => setCityDropdownOpen(!cityDropdownOpen)}
            aria-haspopup="listbox"
            aria-expanded={cityDropdownOpen}
            aria-label="Select city"
            className="flex items-center space-x-2 px-3 py-1.5 rounded-xl border border-slate-200 bg-slatebg-50 hover:bg-white hover:border-slate-300 transition-all text-left shadow-sm group"
          >
            <MapPin className="w-4 h-4 text-brand-teal flex-shrink-0 group-hover:scale-110 transition-transform" />
            <div className="leading-none">
              <span className="text-xs font-bold text-navy-900 block truncate max-w-[130px] sm:max-w-[180px]">
                {selectedCity.name}
              </span>
              <span className="text-[10px] text-navy-400 font-medium hidden sm:inline">
                {selectedCity.region ? selectedCity.region.split(',')[0] : 'India'}
              </span>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-navy-400" />
          </button>

          {/* City Selection Dropdown Menu */}
          {cityDropdownOpen && (
            <div className="absolute left-0 mt-2 w-80 bg-white rounded-2xl shadow-xl border border-slate-200 p-2 z-50 animate-in fade-in slide-in-from-top-1 duration-150 space-y-2">
              
              {/* Search Input */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-navy-400 absolute left-3 top-3" />
                <input
                  type="text"
                  placeholder="Search Indian or world city..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  aria-label="Search Indian or world city"
                  className="w-full pl-8 pr-8 py-2 rounded-xl bg-slatebg-50 border border-slate-200 text-xs text-navy-900 focus:outline-none focus:ring-1 focus:ring-brand-teal focus:border-brand-teal"
                  autoFocus
                />
                {isSearching && (
                  <Loader2 className="w-3.5 h-3.5 text-brand-teal animate-spin absolute right-3 top-3" />
                )}
              </div>

              {/* Search Results if query exists */}
              {searchQuery.trim().length >= 2 ? (
                <div className="max-h-60 overflow-y-auto space-y-1">
                  <div className="px-2 py-1 text-[10px] uppercase font-bold text-navy-400">
                    Live Geocoding Matches
                  </div>
                  {searchResults.length > 0 ? (
                    searchResults.map((result, idx) => (
                      <button
                        key={idx}
                        onClick={() => {
                          setSelectedCity({
                            name: result.name,
                            region: result.region,
                            latitude: result.latitude,
                            longitude: result.longitude,
                            country: result.country
                          });
                          setCityDropdownOpen(false);
                          setSearchQuery('');
                        }}
                        className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-left text-xs text-navy-800 hover:bg-slate-50 transition-colors"
                      >
                        <div>
                          <div className="font-semibold text-navy-900">{result.name}</div>
                          <div className="text-[10px] text-navy-400">{result.region}</div>
                        </div>
                        <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-navy-500">
                          {result.country_code || 'IN'}
                        </span>
                      </button>
                    ))
                  ) : !isSearching ? (
                    <div className="px-3 py-4 text-center text-xs text-navy-500">
                      No matching stations found for "{searchQuery}".
                    </div>
                  ) : null}
                </div>
              ) : (
                /* Curated Major Indian Centers */
                <div className="max-h-60 overflow-y-auto space-y-1">
                  <div className="px-2 py-1 flex items-center justify-between text-[10px] uppercase font-bold text-navy-400">
                    <span>Curated Indian Stations</span>
                    <span className="text-brand-teal font-mono">Real-Time</span>
                  </div>
                  {curatedCities.map((city, idx) => {
                    const isSelected = selectedCity.name === city.name;
                    return (
                      <button
                        key={idx}
                        onClick={() => {
                          setSelectedCity({
                            name: city.name,
                            region: city.region,
                            latitude: city.latitude,
                            longitude: city.longitude
                          });
                          setCityDropdownOpen(false);
                        }}
                        className={`
                          w-full flex items-center justify-between px-3 py-2 rounded-xl text-left text-xs transition-colors
                          ${isSelected ? 'bg-brand-teal/10 text-brand-tealDark font-semibold' : 'text-navy-700 hover:bg-slate-50'}
                        `}
                      >
                        <div>
                          <div className="font-semibold">{city.name}</div>
                          <div className="text-[10px] text-navy-400 font-normal">{city.region}</div>
                        </div>
                        {isSelected && <Check className="w-3.5 h-3.5 text-brand-teal" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Provenance Status Badge */}
        <div className="relative">
          <button
            onClick={() => setProvenanceModalOpen(!provenanceModalOpen)}
            className={`hidden md:inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors ${
              liveData?.is_live_data 
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100' 
                : 'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100'
            }`}
            title="Click for full API provenance and data verification"
          >
            <span className={`w-1.5 h-1.5 rounded-full ${liveData?.is_live_data ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
            <span>{liveData?.is_live_data ? 'Live Atmospheric Feed' : 'Connecting to API...'}</span>
            <HelpCircle className="w-3 h-3 opacity-60" />
          </button>

          {provenanceModalOpen && (
            <div className="absolute left-0 mt-2 w-84 bg-white rounded-2xl shadow-xl border border-slate-200 p-4 z-50 text-xs text-navy-700 space-y-2">
              <div className="flex items-center justify-between text-navy-900 font-bold">
                <span className="flex items-center space-x-1.5">
                  <Info className="w-4 h-4 text-brand-teal" />
                  <span>Telemetry Provenance</span>
                </span>
                <button onClick={() => setProvenanceModalOpen(false)} className="text-navy-400 hover:text-navy-700">✕</button>
              </div>
              <p className="text-[11px] leading-relaxed text-navy-600">
                Source: <strong>{liveData?.observation?.data_source || 'Copernicus Atmosphere Monitoring Service (CAMS) / Open-Meteo'}</strong>.
              </p>
              <div className="p-2 rounded-lg bg-slatebg-50 text-[10px] text-navy-800 font-mono space-y-0.5">
                <div>Model Resolution: {liveData?.observation?.model_resolution || '0.4° (~40km global coverage)'}</div>
                <div>Observation Time: {liveData?.observation?.time || 'Live Synchronized'}</div>
                <div>Retrieved: {liveData?.observation?.retrieved_at || 'Just now'}</div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right Controls: Persona, Standards, Refresh */}
      <div className="flex items-center space-x-2 sm:space-x-3">

        {/* Persona Selector */}
        <div className="relative" ref={personaRef}>
          <button
            onClick={() => setPersonaDropdownOpen(!personaDropdownOpen)}
            aria-haspopup="listbox"
            aria-expanded={personaDropdownOpen}
            aria-label="Select health persona profile"
            className="flex items-center space-x-2 px-3 py-1.5 rounded-xl border border-slate-200 bg-slatebg-50 hover:bg-white transition-all text-xs font-semibold text-navy-800 shadow-sm"
            title="Select health persona profile"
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

        {/* 3-Way AQI Standard Switcher: Indian NAQI (CPCB), US EPA, European CAQI */}
        <div className="hidden md:flex items-center bg-slate-100 p-0.5 rounded-xl border border-slate-200 text-[11px] font-semibold text-navy-600">
          <button
            onClick={() => setAqiStandard('IN')}
            className={`px-2.5 py-1 rounded-lg transition-all ${
              aqiStandard === 'IN' ? 'bg-white text-brand-tealDark shadow-sm font-bold' : 'hover:text-navy-900'
            }`}
            title="Indian National Air Quality Index (CPCB Standard 0-500)"
          >
            Indian NAQI
          </button>
          <button
            onClick={() => setAqiStandard('US')}
            className={`px-2.5 py-1 rounded-lg transition-all ${
              aqiStandard === 'US' ? 'bg-white text-navy-900 shadow-sm font-bold' : 'hover:text-navy-900'
            }`}
            title="United States EPA AQI Standard (0-500)"
          >
            US AQI
          </button>
          <button
            onClick={() => setAqiStandard('EU')}
            className={`px-2.5 py-1 rounded-lg transition-all ${
              aqiStandard === 'EU' ? 'bg-white text-navy-900 shadow-sm font-bold' : 'hover:text-navy-900'
            }`}
            title="European Common Air Quality Index (0-100+)"
          >
            EU CAQI
          </button>
        </div>

        {/* Refresh Action */}
        <button
          onClick={onRefresh}
          disabled={isRefreshing}
          className="p-2 rounded-xl border border-slate-200 text-navy-600 hover:text-navy-900 hover:bg-slate-100 transition-colors shadow-sm"
          title="Refresh live atmospheric telemetry"
          aria-label="Refresh live atmospheric telemetry"
        >
          <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-brand-teal' : ''}`} />
        </button>

      </div>
    </header>
  );
}
