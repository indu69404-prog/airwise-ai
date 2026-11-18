import React, { useState, useEffect } from 'react';
import { 
  Wind, 
  Activity, 
  Sparkles, 
  CheckCircle2, 
  AlertCircle, 
  Server, 
  Layers, 
  Globe2, 
  Cpu, 
  ShieldCheck, 
  ArrowRight,
  RefreshCw,
  Compass,
  Home,
  Bike,
  MessageSquare
} from 'lucide-react';
import { fetchHealth, fetchSystemStatus } from './services/api';

export default function App() {
  const [healthData, setHealthData] = useState(null);
  const [systemStatus, setSystemStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('dashboard');

  const loadStatus = async () => {
    try {
      setLoading(true);
      setError(null);
      const [health, status] = await Promise.all([
        fetchHealth(),
        fetchSystemStatus()
      ]);
      setHealthData(health);
      setSystemStatus(status);
    } catch (err) {
      console.error('Failed to connect to AirWise AI Backend:', err);
      setError(err.message || 'Could not connect to FastAPI server');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStatus();
  }, []);

  return (
    <div className="min-h-screen bg-slatebg-50 text-navy-900 flex flex-col antialiased">
      {/* Top Header / Navigation */}
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-brand-teal to-brand-emerald flex items-center justify-center text-white shadow-sm shadow-brand-teal/20">
              <Wind className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-bold text-lg tracking-tight text-navy-900">AirWise <span className="text-brand-teal">AI</span></span>
                <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Challenge 06
                </span>
              </div>
              <p className="text-xs text-navy-500 hidden sm:block">Smart Urban Air Quality Assistant</p>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <div className="flex items-center space-x-2 px-3 py-1.5 rounded-full bg-slate-100 text-xs font-medium text-navy-700 border border-slate-200">
              <span className={`w-2 h-2 rounded-full ${healthData?.status === 'healthy' ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`}></span>
              <span>Backend: {healthData?.status === 'healthy' ? 'Connected' : 'Connecting...'}</span>
            </div>
            <button 
              onClick={loadStatus} 
              disabled={loading}
              className="p-2 text-navy-600 hover:text-navy-900 hover:bg-slate-100 rounded-lg transition-colors"
              title="Refresh connection status"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        
        {/* Hero Section */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-navy-900 via-navy-800 to-navy-950 text-white p-8 sm:p-10 shadow-glass">
          <div className="absolute right-0 top-0 -mt-12 -mr-12 w-96 h-96 rounded-full bg-brand-teal/10 blur-3xl pointer-events-none"></div>
          <div className="relative z-10 max-w-3xl space-y-4">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-brand-teal/20 text-brand-tealLight border border-brand-teal/30 text-xs font-semibold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              <span>PromptWars Challenge 06 • Hack2skill × Google for Developers</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
              Actionable Intelligence for Cleaner, Healthier Urban Living.
            </h1>
            <p className="text-navy-200 text-base sm:text-lg leading-relaxed">
              Combining real-time public air quality data with Google Gemini to empower citizens with personalized health recommendations, indoor air diagnostics, smart routines, and low-emission urban mobility.
            </p>
          </div>
        </div>

        {/* Foundation Status Alert */}
        {error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 flex items-start space-x-3 text-red-800">
            <AlertCircle className="w-5 h-5 flex-shrink-0 text-red-600 mt-0.5" />
            <div className="space-y-1 text-sm">
              <p className="font-semibold">Backend Connection Alert</p>
              <p>{error}</p>
              <p className="text-xs text-red-600">Ensure the FastAPI backend is running on <code className="bg-red-100 px-1 py-0.5 rounded">http://127.0.0.1:8000</code>.</p>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 flex items-center justify-between">
            <div className="flex items-center space-x-3 text-emerald-900">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              <div>
                <p className="text-sm font-semibold">Foundation Successfully Initialized</p>
                <p className="text-xs text-emerald-700">FastAPI backend and React Vite frontend are communicating over the unified API bridge.</p>
              </div>
            </div>
            <span className="hidden sm:inline-flex items-center text-xs font-medium text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-full">
              Ready for Phase 2
            </span>
          </div>
        )}

        {/* Architectural Overview Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Card 1: Backend & Service Engine */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-card hover:shadow-card-hover transition-shadow space-y-4">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-lg bg-teal-50 text-brand-teal flex items-center justify-center">
                <Server className="w-5 h-5" />
              </div>
              <span className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 text-navy-700">FastAPI</span>
            </div>
            <div>
              <h3 className="font-semibold text-navy-900 text-base">Core Backend Service</h3>
              <p className="text-xs text-navy-500 mt-1">Python 3.11 asynchronous microservice delivering API endpoints and data orchestration.</p>
            </div>
            <div className="space-y-2 pt-2 border-t border-slate-100 text-xs">
              <div className="flex justify-between text-navy-600">
                <span>Status:</span>
                <span className="font-medium text-emerald-600 capitalize">{healthData?.status || 'Active'}</span>
              </div>
              <div className="flex justify-between text-navy-600">
                <span>Environment:</span>
                <span className="font-mono text-navy-800">{healthData?.environment || 'development'}</span>
              </div>
              <div className="flex justify-between text-navy-600">
                <span>API Version:</span>
                <span className="font-mono text-navy-800">{healthData?.version || '1.0.0'}</span>
              </div>
            </div>
          </div>

          {/* Card 2: AI & LLM Integration */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-card hover:shadow-card-hover transition-shadow space-y-4">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-lg bg-sky-50 text-brand-sky flex items-center justify-center">
                <Cpu className="w-5 h-5" />
              </div>
              <span className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 text-navy-700">Google Gemini</span>
            </div>
            <div>
              <h3 className="font-semibold text-navy-900 text-base">Generative Intelligence</h3>
              <p className="text-xs text-navy-500 mt-1">Contextual recommendations, personalized health advice, and natural language assistant.</p>
            </div>
            <div className="space-y-2 pt-2 border-t border-slate-100 text-xs">
              <div className="flex justify-between text-navy-600">
                <span>Target Model:</span>
                <span className="font-mono text-navy-800">gemini-2.5-flash</span>
              </div>
              <div className="flex justify-between text-navy-600">
                <span>SDK:</span>
                <span className="font-mono text-navy-800">google-genai v3.5.0</span>
              </div>
              <div className="flex justify-between text-navy-600">
                <span>Key Setup:</span>
                <span className="font-medium text-navy-700">{healthData?.gemini_configured ? 'Configured' : 'Ready (.env configured)'}</span>
              </div>
            </div>
          </div>

          {/* Card 3: Data & Environmental Intelligence */}
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-card hover:shadow-card-hover transition-shadow space-y-4">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-lg bg-emerald-50 text-brand-emerald flex items-center justify-center">
                <Globe2 className="w-5 h-5" />
              </div>
              <span className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 text-navy-700">Open-Meteo</span>
            </div>
            <div>
              <h3 className="font-semibold text-navy-900 text-base">Public Air Quality API</h3>
              <p className="text-xs text-navy-500 mt-1">Worldwide hourly & daily particulate matter, ozone, nitrogen dioxide, and AQI indices.</p>
            </div>
            <div className="space-y-2 pt-2 border-t border-slate-100 text-xs">
              <div className="flex justify-between text-navy-600">
                <span>Indices:</span>
                <span className="font-medium text-navy-800">US AQI & European AQI</span>
              </div>
              <div className="flex justify-between text-navy-600">
                <span>Pollutants:</span>
                <span className="font-mono text-navy-800">PM2.5, PM10, NO2, O3, CO, SO2</span>
              </div>
              <div className="flex justify-between text-navy-600">
                <span>Coverage:</span>
                <span className="font-medium text-navy-800">Worldwide (Zero API limits)</span>
              </div>
            </div>
          </div>
        </div>

        {/* Feature Modules Roadmap */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-card space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-lg font-bold text-navy-900">AirWise AI Core Capabilities Roadmap</h2>
              <p className="text-xs text-navy-500 mt-0.5">8 Planned pillars to be incrementally implemented upon your signal</p>
            </div>
            <span className="text-xs font-semibold px-3 py-1 rounded-full bg-slate-100 text-navy-700">
              Foundation Active
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
            {[
              { title: "1. AQI Dashboard", icon: Activity, desc: "Real-time metrics, dial gauges & 24h trend lines." },
              { title: "2. Global Geocoding", icon: Compass, desc: "Search any world city or use coordinates." },
              { title: "3. AI Health Guidance", icon: ShieldCheck, desc: "Personalized advice for vulnerable groups & athletes." },
              { title: "4. Routine Planner", icon: Layers, desc: "AI optimal window ventilation & exercise slots." },
              { title: "5. Indoor AQI Assistant", icon: Home, desc: "Room-by-room risk scores, purifier sizing & plants." },
              { title: "6. Eco-Transit Optimizer", icon: Bike, desc: "Transit vs cycling vs walking exposure & carbon savings." },
              { title: "7. AI Chat Assistant", icon: MessageSquare, desc: "Conversational Google Gemini assistant with quick queries." },
              { title: "8. Responsive SaaS UI", icon: Sparkles, desc: "Tailwind CSS typography, accessible and mobile-first." }
            ].map((f, i) => (
              <div key={i} className="p-4 rounded-xl border border-slate-100 bg-slatebg-50/60 hover:bg-white hover:border-slate-200 transition-all space-y-2">
                <div className="w-8 h-8 rounded-lg bg-teal-50 text-brand-teal flex items-center justify-center">
                  <f.icon className="w-4 h-4" />
                </div>
                <h4 className="font-semibold text-navy-900 text-sm">{f.title}</h4>
                <p className="text-xs text-navy-600 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>

      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-6 mt-12 text-center text-xs text-navy-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>
            <span className="font-semibold text-navy-800">AirWise AI</span> – Built for PromptWars Virtual Challenge 06 (Hack2skill × Google for Developers).
          </p>
          <p className="text-navy-400">
            Powered by React, FastAPI, Tailwind CSS, Recharts & Google Gemini.
          </p>
        </div>
      </footer>
    </div>
  );
}
