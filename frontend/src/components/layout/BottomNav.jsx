import React from 'react';
import { Wind, TrendingUp, CalendarClock, Bot, Sparkles } from 'lucide-react';
import robotAvatar from '../../assets/ai-robot-avatar.png';

export default function BottomNav({ activeTab, setActiveTab, onOpenChat }) {
  const items = [
    { id: 'overview', label: 'Today', icon: Wind },
    { id: 'plan', label: 'My Plan', icon: CalendarClock },
    { id: 'assistant', label: 'Ask AI', icon: Bot, isAssistant: true }
  ];

  return (
    <nav 
      aria-label="Mobile Navigation" 
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-lg border-t border-slate-200/90 px-3 py-2 shadow-lg"
    >
      <div className="flex items-center justify-around max-w-md mx-auto">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;

          if (item.isAssistant) {
            return (
              <button
                key={item.id}
                onClick={onOpenChat}
                className="flex flex-col items-center justify-center p-1.5 rounded-xl text-teal-600 active:scale-95 transition-transform"
                aria-label="Open AirWise Assistant"
              >
                <div className="w-9 h-9 rounded-full bg-teal-950 border border-teal-400/50 flex items-center justify-center p-1 shadow-md shadow-teal-500/20">
                  <img src={robotAvatar} alt="Ask AI" className="w-6 h-6 object-contain" />
                </div>
                <span className="text-xs font-bold mt-1 text-teal-700">Ask AI</span>
              </button>
            );
          }

          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center min-w-[64px] min-h-[44px] p-1.5 rounded-xl transition-all ${
                isActive ? 'text-teal-700 font-bold' : 'text-slate-500 hover:text-navy-900 font-medium'
              }`}
              aria-current={isActive ? 'page' : undefined}
            >
              <div className="relative">
                <Icon className={`w-5 h-5 ${isActive ? 'text-teal-600 stroke-[2.3]' : 'text-slate-400'}`} />
                {isActive && (
                  <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-teal-500" />
                )}
              </div>
              <span className="text-xs mt-1 tracking-tight">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
