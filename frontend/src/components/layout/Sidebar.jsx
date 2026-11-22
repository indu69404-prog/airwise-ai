import React from 'react';
import { 
  Wind, 
  LayoutDashboard, 
  TrendingUp, 
  HeartHandshake, 
  CalendarClock, 
  Home, 
  Bike, 
  Settings, 
  ChevronLeft, 
  ChevronRight,
  X,
  ExternalLink,
  ShieldCheck,
  Sparkles
} from 'lucide-react';

export default function Sidebar({ 
  activeTab, 
  setActiveTab, 
  isCollapsed, 
  setIsCollapsed, 
  mobileOpen, 
  setMobileOpen,
  onOpenChat,
  onOpenSettings
}) {
  const navItems = [
    { id: 'dashboard', label: 'AQI Overview', icon: LayoutDashboard, badge: 'Live' },
    { id: 'trends', label: 'Trends & Forecasts', icon: TrendingUp },
    { id: 'recommendations', label: 'AI Health Guidance', icon: HeartHandshake, badge: 'Gemini' },
    { id: 'planner', label: 'Routine Planner', icon: CalendarClock },
    { id: 'indoor', label: 'Indoor Assistant', icon: Home },
    { id: 'travel', label: 'Eco-Mobility', icon: Bike },
  ];

  const handleNavClick = (id) => {
    setActiveTab(id);
    setMobileOpen(false);
    
    // Smooth scroll to the corresponding section if on the main page
    const element = document.getElementById(`section-${id}`);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  React.useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && mobileOpen) {
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileOpen, setMobileOpen]);

  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div 
          className="fixed inset-0 bg-navy-950/50 backdrop-blur-sm z-40 lg:hidden transition-opacity"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar Container */}
      <aside className={`
        fixed top-0 bottom-0 left-0 z-50 bg-white border-r border-slate-200/90 flex flex-col transition-all duration-300 ease-in-out
        ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        ${isCollapsed ? 'lg:w-20' : 'lg:w-64'}
        w-64
      `}>
        {/* Brand Logo & Header */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-slate-100">
          <div className="flex items-center space-x-3 overflow-hidden">
            <div className="w-10 h-10 flex-shrink-0 rounded-xl bg-gradient-to-tr from-brand-teal to-brand-emerald flex items-center justify-center text-white shadow-sm shadow-brand-teal/25">
              <Wind className="w-5 h-5 stroke-[2.2]" />
            </div>
            {(!isCollapsed || mobileOpen) && (
              <div className="min-w-0">
                <div className="flex items-center space-x-1.5">
                  <span className="font-bold text-base tracking-tight text-navy-900 truncate">AirWise</span>
                  <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-brand-teal/10 text-brand-teal">AI</span>
                </div>
                <p className="text-[11px] text-navy-400 font-medium truncate">Urban Air Intelligence</p>
              </div>
            )}
          </div>

          {/* Mobile Close Button */}
          <button 
            onClick={() => setMobileOpen(false)} 
            className="p-1.5 rounded-lg text-navy-400 hover:text-navy-700 hover:bg-slate-100 lg:hidden"
            aria-label="Close menu"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Desktop Collapse Toggle */}
          <button 
            onClick={() => setIsCollapsed(!isCollapsed)} 
            className="hidden lg:flex p-1.5 rounded-lg text-navy-400 hover:text-navy-700 hover:bg-slate-100 transition-colors"
            title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* Navigation Items */}
        <div className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
          {(!isCollapsed || mobileOpen) && (
            <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-navy-400 mb-2">
              Pillars & Navigation
            </p>
          )}

          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                className={`
                  w-full flex items-center px-3 py-2.5 rounded-xl font-medium text-xs transition-all duration-150 group relative
                  ${isActive 
                    ? 'bg-gradient-to-r from-brand-teal/15 to-brand-emerald/10 text-brand-tealDark font-semibold shadow-sm' 
                    : 'text-navy-600 hover:bg-slate-50 hover:text-navy-900'}
                  ${isCollapsed && !mobileOpen ? 'justify-center' : 'justify-between'}
                `}
                title={isCollapsed ? item.label : undefined}
              >
                <div className="flex items-center space-x-3 min-w-0">
                  <Icon className={`w-4 h-4 flex-shrink-0 transition-transform group-hover:scale-110 ${isActive ? 'text-brand-teal' : 'text-navy-500'}`} />
                  {(!isCollapsed || mobileOpen) && (
                    <span className="truncate">{item.label}</span>
                  )}
                </div>

                {item.badge && (!isCollapsed || mobileOpen) && (
                  <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold uppercase ${
                    item.badge === 'Gemini' ? 'bg-sky-50 text-sky-700 border border-sky-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  }`}>
                    {item.badge}
                  </span>
                )}

                {/* Left Active Accent Bar */}
                {isActive && (
                  <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-brand-teal" />
                )}
              </button>
            );
          })}

          {/* Quick AI Assistant Button in Nav */}
          <div className="pt-3 border-t border-slate-100">
            <button
              onClick={() => {
                setMobileOpen(false);
                onOpenChat();
              }}
              className={`
                w-full flex items-center px-3 py-2.5 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-navy-900 to-navy-800 hover:from-navy-800 hover:to-navy-900 shadow-sm transition-all group
                ${isCollapsed && !mobileOpen ? 'justify-center' : 'justify-between'}
              `}
              title="Launch Gemini Assistant"
            >
              <div className="flex items-center space-x-2.5">
                <Sparkles className="w-4 h-4 text-brand-tealLight animate-pulse" />
                {(!isCollapsed || mobileOpen) && <span>Ask Gemini AI</span>}
              </div>
              {(!isCollapsed || mobileOpen) && (
                <span className="text-[9px] bg-white/20 px-1.5 py-0.5 rounded font-mono">Chat</span>
              )}
            </button>
          </div>
        </div>

        {/* Footer Area with Challenge Attribution & Settings */}
        <div className="p-3 border-t border-slate-100 space-y-2">
          {(!isCollapsed || mobileOpen) && (
            <div className="p-2.5 rounded-xl bg-slatebg-50 border border-slate-200/70 text-[11px] space-y-1">
              <div className="flex items-center space-x-1.5 text-navy-800 font-semibold">
                <ShieldCheck className="w-3.5 h-3.5 text-brand-teal" />
                <span>PromptWars 06</span>
              </div>
              <p className="text-[10px] text-navy-500 leading-tight">
                Hack2skill × Google for Developers
              </p>
            </div>
          )}

          <button
            onClick={() => {
              setMobileOpen(false);
              onOpenSettings();
            }}
            className={`
              w-full flex items-center px-3 py-2 rounded-xl text-xs font-medium text-navy-600 hover:text-navy-900 hover:bg-slate-100 transition-colors
              ${isCollapsed && !mobileOpen ? 'justify-center' : 'space-x-3'}
            `}
            title="Settings & Standards"
          >
            <Settings className="w-4 h-4 text-navy-500 flex-shrink-0" />
            {(!isCollapsed || mobileOpen) && <span>Preferences</span>}
          </button>
        </div>
      </aside>
    </>
  );
}
