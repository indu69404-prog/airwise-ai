import React, { useState, useEffect, useCallback } from 'react';
import Sidebar from './components/layout/Sidebar';
import Header from './components/layout/Header';
import HeroBanner from './components/dashboard/HeroBanner';
import AQIMainGauge from './components/dashboard/AQIMainGauge';
import PollutantGrid from './components/dashboard/PollutantGrid';
import AQITrendChart from './components/dashboard/AQITrendChart';
import AIRecommendationsSection from './components/dashboard/AIRecommendationsSection';
import SmartPlannerSection from './components/dashboard/SmartPlannerSection';
import IndoorAirSection from './components/dashboard/IndoorAirSection';
import EcoTravelSection from './components/dashboard/EcoTravelSection';
import AIChatDrawer from './components/dashboard/AIChatDrawer';
import SettingsModal from './components/dashboard/SettingsModal';
import { USER_PERSONAS } from './data/mockAirQualityData';
import { fetchHealth, fetchCurrentAirQuality, fetchCuratedCities } from './services/api';
import { AlertCircle, RefreshCw, Bot, Sparkles } from 'lucide-react';

// Default initial city: New Delhi, India
const DEFAULT_INITIAL_CITY = {
  name: "New Delhi",
  region: "National Capital Territory of Delhi, India",
  latitude: 28.6139,
  longitude: 77.2090
};

export default function App() {
  // Navigation & View State
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  // Environmental Context State
  const [selectedCity, setSelectedCity] = useState(DEFAULT_INITIAL_CITY);
  const [selectedPersona, setSelectedPersona] = useState(USER_PERSONAS[0]); // General Public default
  const [aqiStandard, setAqiStandard] = useState('IN'); // Default to Indian NAQI (CPCB)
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

  // Load curated Indian cities on mount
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
    <div className="min-h-screen bg-slatebg-50 text-navy-900 flex antialiased selection:bg-brand-teal/20 selection:text-brand-tealDark font-sans">
      
      {/* 1. Responsive Sidebar Navigation */}
      <Sidebar 
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isCollapsed={isCollapsed}
        setIsCollapsed={setIsCollapsed}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
        onOpenChat={() => setChatDrawerOpen(true)}
        onOpenSettings={() => setSettingsModalOpen(true)}
      />

      {/* Main Content Area */}
      <div className={`
        flex-1 flex flex-col min-w-0 transition-all duration-300 ease-in-out
        ${isCollapsed ? 'lg:pl-20' : 'lg:pl-64'}
      `}>
        
        {/* 2. Header with City Selection, Persona, & Controls */}
        <Header 
          selectedCity={selectedCity}
          setSelectedCity={setSelectedCity}
          selectedPersona={selectedPersona}
          setSelectedPersona={setSelectedPersona}
          aqiStandard={aqiStandard}
          setAqiStandard={setAqiStandard}
          setMobileOpen={setMobileOpen}
          backendConnected={backendConnected}
          onRefresh={handleRefresh}
          isRefreshing={isRefreshing}
          liveData={liveData}
          curatedCities={curatedCities}
        />

        {/* Scrollable Dashboard Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-8">
          
          {/* Honest Error State Alert if Backend/API is unavailable */}
          {airQualityError && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-4 flex items-start space-x-3 text-red-900 shadow-sm animate-in fade-in duration-200">
              <AlertCircle className="w-5 h-5 flex-shrink-0 text-red-600 mt-0.5" />
              <div className="flex-1 space-y-1 text-xs">
                <p className="font-bold text-sm">Real-time Telemetry Service Notice</p>
                <p>{airQualityError}</p>
                <p className="text-red-700">
                  Ensure the FastAPI backend is running on <code className="bg-red-100 px-1 py-0.5 rounded font-mono">http://127.0.0.1:8000</code>. AirWise AI will not generate simulated or fabricated numbers in place of verified atmospheric telemetry.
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

          {/* 3. Hero Section introducing AirWise AI */}
          <section id="section-dashboard">
            <HeroBanner 
              selectedCity={selectedCity}
              selectedPersona={selectedPersona}
              onOpenChat={() => setChatDrawerOpen(true)}
              setActiveTab={setActiveTab}
              liveData={liveData}
              aqiStandard={aqiStandard}
            />
          </section>

          {/* 4. Main AQI Gauge Card */}
          <section>
            <AQIMainGauge 
              liveData={liveData}
              aqiStandard={aqiStandard}
              isLoading={isLoadingAirQuality}
              error={airQualityError}
            />
          </section>

          {/* 5. Pollutant Information Cards */}
          <section>
            <PollutantGrid 
              liveData={liveData}
              isLoading={isLoadingAirQuality}
            />
          </section>

          {/* 6. Air Quality Trend Chart */}
          <section>
            <AQITrendChart 
              liveData={liveData}
              selectedCity={selectedCity}
            />
          </section>

          {/* 7. Personalized AI Health Recommendations */}
          <section>
            <AIRecommendationsSection 
              selectedPersona={selectedPersona}
              selectedCity={selectedCity}
              liveData={liveData}
              aqiStandard={aqiStandard}
              onOpenChat={() => setChatDrawerOpen(true)}
            />
          </section>

          {/* 8. Smart Activity Planner */}
          <section>
            <SmartPlannerSection 
              selectedCity={selectedCity}
              liveData={liveData}
              selectedPersona={selectedPersona}
              aqiStandard={aqiStandard}
            />
          </section>

          {/* 9. Indoor Air Quality Assistant */}
          <section>
            <IndoorAirSection />
          </section>

          {/* 10. Eco-Friendly Travel Suggestions */}
          <section>
            <EcoTravelSection 
              selectedCity={selectedCity}
            />
          </section>

        </main>

        {/* Footer */}
        <footer className="border-t border-slate-200/80 bg-white py-6 mt-12 text-center text-xs text-navy-500">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center space-x-2">
              <span className="font-bold text-navy-900">AirWise AI</span>
              <span className="text-slate-300">•</span>
              <span>PromptWars Virtual Challenge 06</span>
            </div>
            <p className="text-navy-400 text-[11px]">
              Organized by <strong className="text-navy-600">Hack2skill</strong> in collaboration with <strong className="text-navy-600">Google for Developers</strong>.
            </p>
          </div>
        </footer>

      </div>

      {/* Floating AirWise Assistant Action Button */}
      <div className="fixed bottom-6 right-6 z-40">
        <button
          onClick={() => setChatDrawerOpen(true)}
          className="flex items-center space-x-2.5 bg-gradient-to-r from-navy-900 via-navy-800 to-navy-900 hover:from-navy-850 hover:to-navy-800 text-white px-4 py-3 rounded-full shadow-xl hover:shadow-2xl border border-slate-700/60 transition-all duration-200 group transform hover:-translate-y-0.5 active:translate-y-0"
          aria-label="Open AirWise Assistant"
        >
          <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-brand-teal to-brand-emerald flex items-center justify-center text-white relative shadow-xs">
            <Bot className="w-3.5 h-3.5" />
            <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-brand-teal animate-ping" />
          </div>
          <span className="text-xs font-semibold tracking-tight">Ask AirWise Assistant</span>
          <Sparkles className="w-3.5 h-3.5 text-brand-teal group-hover:rotate-12 transition-transform" />
        </button>
      </div>

      {/* Floating Chat Drawer */}
      <AIChatDrawer 
        isOpen={chatDrawerOpen}
        onClose={() => setChatDrawerOpen(false)}
        selectedCity={selectedCity}
        selectedPersona={selectedPersona}
        liveData={liveData}
        aqiStandard={aqiStandard}
      />

      {/* Preferences / Settings Modal */}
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
