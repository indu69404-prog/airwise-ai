import React, { useState, useEffect, useCallback } from 'react';
import Navbar from './components/layout/Navbar';
import BottomNav from './components/layout/BottomNav';
import HeroSection from './components/dashboard/HeroSection';
import EssentialAQICard from './components/dashboard/EssentialAQICard';
import AirInsightsView from './components/dashboard/AirInsightsView';
import DailyPlanView from './components/dashboard/DailyPlanView';
import AIAssistantView from './components/dashboard/AIAssistantView';
import AIChatDrawer from './components/dashboard/AIChatDrawer';
import SettingsModal from './components/dashboard/SettingsModal';
import { USER_PERSONAS } from './data/mockAirQualityData';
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

  useEffect(() => {
    loadAirQuality();
  }, [loadAirQuality]);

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
        
        {/* Real-time Telemetry Service Notice (Shown only if API is unavailable) */}
        {airQualityError && (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 flex items-start space-x-3 text-red-900 shadow-sm animate-in fade-in duration-200">
            <AlertCircle className="w-5 h-5 flex-shrink-0 text-red-600 mt-0.5" />
            <div className="flex-1 space-y-1 text-xs">
              <p className="font-bold text-sm">Real-time Telemetry Service Notice</p>
              <p>{airQualityError}</p>
              <p className="text-red-700">
                Ensure the FastAPI backend is running on <code className="bg-red-100 px-1 py-0.5 rounded font-mono">http://127.0.0.1:8000</code>. AirWise AI adheres strictly to data honesty and never fabricates simulated air quality figures.
              </p>
            </div>
            <button 
              onClick={handleRefresh}
              className="px-3 py-1.5 rounded-xl bg-white text-red-700 border border-red-200 hover:bg-red-100 font-semibold text-xs flex items-center space-x-1"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {/* View Routing */}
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

            {/* Essential AQI Telemetry Card with Expandable Drill-downs */}
            <EssentialAQICard
              liveData={liveData}
              aqiStandard={aqiStandard}
              isLoading={isLoadingAirQuality}
              error={airQualityError}
              selectedPersona={selectedPersona}
            />

            {/* Platform Quick Exploration Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              
              <button
                onClick={() => setActiveTab('insights')}
                className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-card hover:shadow-card-hover transition-all text-left group flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center group-hover:scale-105 transition-transform">
                    <TrendingUp className="w-4 h-4" />
                  </div>
                  <h3 className="font-bold text-sm text-navy-900 group-hover:text-teal-700 transition-colors">
                    Air Insights & Trends
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    24-hour historical curves, WHO benchmark comparisons, and atmospheric particulate breakdown.
                  </p>
                </div>
                <div className="pt-4 flex items-center text-xs font-bold text-teal-600">
                  <span>Explore insights</span>
                  <ArrowRight className="w-3.5 h-3.5 ml-1 group-hover:translate-x-1 transition-transform" />
                </div>
              </button>

              <button
                onClick={() => setActiveTab('plan')}
                className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-card hover:shadow-card-hover transition-all text-left group flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center group-hover:scale-105 transition-transform">
                    <CalendarClock className="w-4 h-4" />
                  </div>
                  <h3 className="font-bold text-sm text-navy-900 group-hover:text-teal-700 transition-colors">
                    My Daily Plan
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Smart daily routine timeline, indoor ventilation optimizer, and green transit advisor.
                  </p>
                </div>
                <div className="pt-4 flex items-center text-xs font-bold text-teal-600">
                  <span>View daily plan</span>
                  <ArrowRight className="w-3.5 h-3.5 ml-1 group-hover:translate-x-1 transition-transform" />
                </div>
              </button>

              <button
                onClick={() => setActiveTab('assistant')}
                className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-card hover:shadow-card-hover transition-all text-left group flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center group-hover:scale-105 transition-transform">
                    <Bot className="w-4 h-4" />
                  </div>
                  <h3 className="font-bold text-sm text-navy-900 group-hover:text-teal-700 transition-colors">
                    AI Assistant
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Gemini-powered conversational advisor with animated AI orb and telemetry grounding.
                  </p>
                </div>
                <div className="pt-4 flex items-center text-xs font-bold text-teal-600">
                  <span>Chat with Gemini</span>
                  <ArrowRight className="w-3.5 h-3.5 ml-1 group-hover:translate-x-1 transition-transform" />
                </div>
              </button>

            </div>
          </div>
        )}

        {activeTab === 'insights' && (
          <div className="animate-in fade-in duration-200">
            <AirInsightsView
              liveData={liveData}
              selectedCity={selectedCity}
              aqiStandard={aqiStandard}
              isLoading={isLoadingAirQuality}
            />
          </div>
        )}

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
            <span className="font-bold text-navy-900">AirWise AI</span>
            <span className="text-slate-300">•</span>
            <span>PromptWars Virtual Challenge 06</span>
          </div>
          <p className="text-slate-400 text-[11px]">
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
          <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-teal-500 to-teal-700 flex items-center justify-center text-white relative shadow-xs">
            <Bot className="w-3.5 h-3.5" />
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
