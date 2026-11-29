import React, { useState, useEffect, useCallback } from 'react';
import Navbar from './components/layout/Navbar';
import BottomNav from './components/layout/BottomNav';
import HeroSection from './components/dashboard/HeroSection';
import EssentialAQICard from './components/dashboard/EssentialAQICard';
import SafeHoursStrip from './components/dashboard/SafeHoursStrip';
import AQITrendChart from './components/dashboard/AQITrendChart';
import DailyPlanView from './components/dashboard/DailyPlanView';
import AIAssistantView from './components/dashboard/AIAssistantView';
import AIChatDrawer from './components/dashboard/AIChatDrawer';
import SettingsModal from './components/dashboard/SettingsModal';
import { USER_PERSONAS } from './data/mockAirQualityData';
import airwiseLogo from './assets/airwise-logo.png';
import robotAvatar from './assets/ai-robot-avatar.png';
import { fetchHealth, fetchCurrentAirQuality, fetchCuratedCities } from './services/api';
import { 
  AlertCircle, 
  RefreshCw, 
  Bot, 
  Sparkles, 
  TrendingUp, 
  CalendarClock, 
  Home, 
  Bike, 
  ArrowRight,
  ShieldCheck
} from 'lucide-react';

const DEFAULT_INITIAL_CITY = {
  name: "New Delhi",
  region: "National Capital Territory of Delhi, India",
  latitude: 28.6139,
  longitude: 77.2090
};

export default function App() {
  // Navigation State: 'overview' | 'insights' | 'plan' | 'assistant'
  const [activeTab, setActiveTab] = useState('overview');

  // Environmental Context State
  const [selectedCity, setSelectedCity] = useState(DEFAULT_INITIAL_CITY);
  const [selectedPersona, setSelectedPersona] = useState(USER_PERSONAS[0]); // General Public default
  const [aqiStandard, setAqiStandard] = useState('IN'); // Indian NAQI default
  const [tempUnit, setTempUnit] = useState('C');
  const [alertThreshold, setAlertThreshold] = useState(100);

  // Live Telemetry & API State
  const [liveData, setLiveData] = useState(null);
  const [isLoadingAirQuality, setIsLoadingAirQuality] = useState(true);
  const [airQualityError, setAirQualityError] = useState(null);
  const [curatedCities, setCuratedCities] = useState([DEFAULT_INITIAL_CITY]);
  const [backendConnected, setBackendConnected] = useState(false);

  // Interactive Modals / Drawers
  const [chatDrawerOpen, setChatDrawerOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Fetch real atmospheric data whenever selectedCity coordinates change
  const loadAirQuality = useCallback(async () => {
    if (!selectedCity || selectedCity.latitude === undefined || selectedCity.longitude === undefined) {
      return;
    }

    try {
      setIsLoadingAirQuality(true);
      setAirQualityError(null);
      const data = await fetchCurrentAirQuality(
        selectedCity.latitude,
        selectedCity.longitude,
        selectedCity.name,
        selectedCity.region
      );
      setLiveData(data);
      setBackendConnected(true);
    } catch (err) {
      console.error('Error fetching live air quality:', err);
      setAirQualityError(err.message || 'Failed to retrieve real-time air quality observations.');
    } finally {
      setIsLoadingAirQuality(false);
    }
  }, [selectedCity]);

  // Load curated Indian cities & verify backend connectivity on mount
  useEffect(() => {
    fetchHealth()
      .then(() => setBackendConnected(true))
      .catch(() => setBackendConnected(false));

    fetchCuratedCities()
      .then(res => {
        if (res.cities && res.cities.length > 0) {
          setCuratedCities(res.cities);
        }
      })
      .catch(err => {
        console.warn('Could not fetch curated cities from backend:', err);
      });
  }, []);

  // Fetch air quality when selected city coordinates change
  useEffect(() => {
    loadAirQuality();
  }, [loadAirQuality]);

  // Automatic reconnection poll when backend is disconnected
  useEffect(() => {
    if (backendConnected) return;

    const timer = setInterval(() => {
      fetchHealth()
        .then(() => {
          setBackendConnected(true);
          setAirQualityError(null);
          loadAirQuality();
        })
        .catch(() => {});
    }, 4000);

    return () => clearInterval(timer);
  }, [backendConnected, loadAirQuality]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await loadAirQuality();
    setIsRefreshing(false);
  };

  return (
    <div className="min-h-screen bg-slatebg-50 text-charcoal font-sans antialiased flex flex-col selection:bg-teal-500/20 selection:text-teal-900 pb-16 md:pb-0">
      
      {/* Skip Link for Accessibility */}
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* 1. Elegant Responsive Top Navigation */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        selectedCity={selectedCity}
        setSelectedCity={setSelectedCity}
        selectedPersona={selectedPersona}
        setSelectedPersona={setSelectedPersona}
        aqiStandard={aqiStandard}
        setAqiStandard={setAqiStandard}
        backendConnected={backendConnected}
        onRefresh={handleRefresh}
        isRefreshing={isRefreshing}
        onOpenSettings={() => setSettingsModalOpen(true)}
        onOpenChat={() => setChatDrawerOpen(true)}
        curatedCities={curatedCities}
      />

      {/* 2. Main Landmark Content */}
      <main id="main-content" tabIndex={-1} className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-8 focus:outline-none">
        
        {/* Real-time Telemetry Service Notice */}
        {airQualityError && (
          <div className="rounded-2xl border border-amber-200/90 bg-amber-50/90 p-4 flex items-start space-x-3 text-amber-950 shadow-sm animate-in fade-in duration-200">
            <AlertCircle className="w-5 h-5 flex-shrink-0 text-amber-600 mt-0.5" />
            <div className="flex-1 space-y-1 text-xs">
              <div className="flex items-center space-x-2">
                <span className="font-bold text-sm text-amber-900">
                  {!backendConnected ? 'Backend Server Standby' : 'Telemetry Service Notice'}
                </span>
                {!backendConnected && (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-200">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse mr-1" />
                    Auto-reconnecting
                  </span>
                )}
              </div>
              <p className="text-amber-800 leading-relaxed">
                {!backendConnected 
                  ? 'The local FastAPI server is not responding at http://127.0.0.1:8000. In PowerShell, run: python run.py (or py run.py). Once started, this page connects automatically.'
                  : airQualityError}
              </p>
            </div>
            <button 
              onClick={handleRefresh}
              className="px-3 py-1.5 rounded-xl bg-white text-amber-800 border border-amber-300 hover:bg-amber-100 font-semibold text-xs flex items-center space-x-1 shadow-2xs transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span>Retry</span>
            </button>
          </div>
        )}

        {/* View Routing */}
        {/* View 1: Today (Overview, Live Telemetry, Safe Hours Strip, and Forecast Trends) */}
        {activeTab === 'overview' && (
          <div className="space-y-8 animate-in fade-in duration-200">
            {/* Redesigned Premium Hero Section */}
            <HeroSection
              selectedCity={selectedCity}
              setSelectedCity={setSelectedCity}
              selectedPersona={selectedPersona}
              setSelectedPersona={setSelectedPersona}
              curatedCities={curatedCities}
              liveData={liveData}
              aqiStandard={aqiStandard}
              onOpenChat={() => setChatDrawerOpen(true)}
              onOpenPlanner={() => setActiveTab('plan')}
            />

            {/* Safe Hours Summary Strip */}
            <SafeHoursStrip 
              liveData={liveData} 
              aqiStandard={aqiStandard} 
            />

            {/* Essential AQI Telemetry Card with Expandable Drill-downs */}
            <EssentialAQICard
              liveData={liveData}
              aqiStandard={aqiStandard}
              isLoading={isLoadingAirQuality}
              error={airQualityError}
              selectedPersona={selectedPersona}
            />

            {/* Environmental 24-Hour Trends Chart */}
            <AQITrendChart 
              liveData={liveData} 
              selectedCity={selectedCity} 
            />

            {/* Navigation Cards to Modules */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <button
                onClick={() => setActiveTab('plan')}
                className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-card hover:shadow-card-hover transition-all text-left group flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center group-hover:scale-105 transition-transform">
                    <CalendarClock className="w-4 h-4" />
                  </div>
                  <h3 className="font-bold text-sm text-navy-900 group-hover:text-teal-700 transition-colors">
                    My Daily Routine & Mobility Plan
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Customized timeline, indoor air ventilation, and green commuting advisor calibrated for your profile.
                  </p>
                </div>
                <div className="pt-4 flex items-center text-xs font-bold text-teal-600">
                  <span>Open routine planner</span>
                  <ArrowRight className="w-3.5 h-3.5 ml-1 group-hover:translate-x-1 transition-transform" />
                </div>
              </button>

              <button
                onClick={() => setChatDrawerOpen(true)}
                className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-card hover:shadow-card-hover transition-all text-left group flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="w-9 h-9 rounded-xl bg-teal-50 flex items-center justify-center p-1.5 group-hover:scale-105 transition-transform">
                    <img src={robotAvatar} alt="AI" className="w-6 h-6 object-contain" />
                  </div>
                  <h3 className="font-bold text-sm text-navy-900 group-hover:text-teal-700 transition-colors">
                    Ask AirWise AI
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Conversational guidance on workouts, weather, air purifiers, and eco-friendly commuting.
                  </p>
                </div>
                <div className="pt-4 flex items-center text-xs font-bold text-teal-600">
                  <span>Chat with AI assistant</span>
                  <ArrowRight className="w-3.5 h-3.5 ml-1 group-hover:translate-x-1 transition-transform" />
                </div>
              </button>
            </div>
          </div>
        )}

        {/* View 2: My Plan (Routine Planner, Indoor Air, Green Mobility) */}
        {activeTab === 'plan' && (
          <div className="animate-in fade-in duration-200">
            <DailyPlanView
              selectedCity={selectedCity}
              liveData={liveData}
              selectedPersona={selectedPersona}
              aqiStandard={aqiStandard}
              onOpenChat={() => setChatDrawerOpen(true)}
            />
          </div>
        )}

        {/* View 3: Ask AirWise (Conversational Intelligence) */}
        {activeTab === 'assistant' && (
          <div className="animate-in fade-in duration-200">
            <AIAssistantView
              selectedCity={selectedCity}
              selectedPersona={selectedPersona}
              liveData={liveData}
              aqiStandard={aqiStandard}
            />
          </div>
        )}

      </main>

      {/* 3. Footer */}
      <footer className="border-t border-slate-200/80 bg-white py-6 mt-12 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center space-x-2">
            <img src={airwiseLogo} alt="AirWise Logo" className="w-6 h-6 object-contain" />
            <span className="font-bold text-navy-900">AirWise AI</span>
            <span className="text-slate-300">•</span>
            <span>PromptWars Virtual Challenge 06</span>
          </div>
          <p className="text-slate-400 text-xs">
            Organized by <strong className="text-navy-700">Hack2skill</strong> in collaboration with <strong className="text-navy-700">Google for Developers</strong>.
          </p>
        </div>
      </footer>

      {/* 4. Floating Action Button for Quick AI Assistant */}
      <div className="fixed bottom-20 md:bottom-6 right-6 z-40">
        <button
          onClick={() => setChatDrawerOpen(true)}
          className="flex items-center space-x-2.5 bg-gradient-to-r from-navy-900 via-navy-800 to-navy-900 hover:from-navy-800 hover:to-navy-700 text-white px-4 py-3 rounded-full shadow-xl hover:shadow-2xl border border-slate-700/60 transition-all duration-200 group transform hover:-translate-y-0.5 active:translate-y-0"
          aria-label="Open AirWise Assistant"
        >
          <div className="w-7 h-7 rounded-full bg-teal-950 border border-teal-400/50 flex items-center justify-center p-0.5 relative shadow-xs">
            <img src={robotAvatar} alt="Ask AI" className="w-5 h-5 object-contain" />
            <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-teal-400 animate-ping" />
          </div>
          <span className="text-xs font-semibold tracking-tight">Ask AirWise AI</span>
          <Sparkles className="w-3.5 h-3.5 text-teal-400 group-hover:rotate-12 transition-transform" />
        </button>
      </div>

      {/* 5. Mobile Bottom Navigation Dock */}
      <BottomNav
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenChat={() => setChatDrawerOpen(true)}
      />

      {/* 6. Contextual Chat Drawer */}
      <AIChatDrawer 
        isOpen={chatDrawerOpen}
        onClose={() => setChatDrawerOpen(false)}
        selectedCity={selectedCity}
        selectedPersona={selectedPersona}
        liveData={liveData}
        aqiStandard={aqiStandard}
      />

      {/* 7. System Preferences & Standards Modal */}
      <SettingsModal 
        isOpen={settingsModalOpen}
        onClose={() => setSettingsModalOpen(false)}
        aqiStandard={aqiStandard}
        setAqiStandard={setAqiStandard}
        tempUnit={tempUnit}
        setTempUnit={setTempUnit}
        alertThreshold={alertThreshold}
        setAlertThreshold={setAlertThreshold}
      />

    </div>
  );
}
