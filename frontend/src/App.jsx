import React, { useState, useEffect } from 'react';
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
import { CITIES_DATA, USER_PERSONAS } from './data/mockAirQualityData';
import { fetchHealth } from './services/api';

export default function App() {
  // Navigation & View State
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  // Environmental Context State
  const [selectedCity, setSelectedCity] = useState(CITIES_DATA[0]); // San Francisco default
  const [selectedPersona, setSelectedPersona] = useState(USER_PERSONAS[0]); // General Public default
  const [aqiStandard, setAqiStandard] = useState('US'); // 'US' or 'EU'
  const [tempUnit, setTempUnit] = useState('C');
  const [alertThreshold, setAlertThreshold] = useState(100);

  // Interactive Modals / Drawers
  const [chatDrawerOpen, setChatDrawerOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Backend Health Ping
  const [backendConnected, setBackendConnected] = useState(false);

  useEffect(() => {
    fetchHealth()
      .then(() => setBackendConnected(true))
      .catch(() => setBackendConnected(false));
  }, []);

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
    }, 600);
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
        />

        {/* Scrollable Dashboard Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-8">
          
          {/* 3. Hero Section introducing AirWise AI */}
          <section id="section-dashboard">
            <HeroBanner 
              selectedCity={selectedCity}
              selectedPersona={selectedPersona}
              onOpenChat={() => setChatDrawerOpen(true)}
              setActiveTab={setActiveTab}
            />
          </section>

          {/* 4. Main AQI Gauge Card */}
          <section>
            <AQIMainGauge 
              selectedCity={selectedCity}
              aqiStandard={aqiStandard}
            />
          </section>

          {/* 5. Pollutant Information Cards */}
          <section>
            <PollutantGrid 
              selectedCity={selectedCity}
            />
          </section>

          {/* 6. Air Quality Trend Chart */}
          <section>
            <AQITrendChart 
              selectedCity={selectedCity}
            />
          </section>

          {/* 7. Personalized AI Health Recommendations */}
          <section>
            <AIRecommendationsSection 
              selectedPersona={selectedPersona}
              selectedCity={selectedCity}
              onOpenChat={() => setChatDrawerOpen(true)}
            />
          </section>

          {/* 8. Smart Activity Planner */}
          <section>
            <SmartPlannerSection 
              selectedCity={selectedCity}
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

      {/* Floating Chat Drawer */}
      <AIChatDrawer 
        isOpen={chatDrawerOpen}
        onClose={() => setChatDrawerOpen(false)}
        selectedCity={selectedCity}
        selectedPersona={selectedPersona}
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
