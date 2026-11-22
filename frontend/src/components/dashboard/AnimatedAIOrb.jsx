import React from 'react';
import { Sparkles, Bot } from 'lucide-react';

export default function AnimatedAIOrb({ state = 'idle', size = 'md' }) {
  // state: 'idle' | 'thinking' | 'speaking'
  // size: 'sm' (48px) | 'md' (80px) | 'lg' (120px)

  const sizeClasses = {
    sm: 'w-12 h-12',
    md: 'w-20 h-20',
    lg: 'w-28 h-28'
  }[size] || 'w-20 h-20';

  const isThinking = state === 'thinking';

  return (
    <div className={`relative flex items-center justify-center ${sizeClasses} select-none`}>
      {/* Outer ambient glow ring */}
      <div 
        className={`absolute inset-0 rounded-full bg-gradient-to-tr from-teal-500/30 via-mint-400/20 to-teal-600/40 blur-xl transition-all duration-700 ${
          isThinking ? 'scale-125 opacity-100 animate-pulse' : 'scale-105 opacity-70'
        }`} 
      />

      {/* Secondary undulating aura */}
      <div 
        className={`absolute inset-1 rounded-full bg-gradient-to-br from-teal-400/40 via-teal-600/30 to-navy-900/60 blur-md transition-transform duration-500 ${
          isThinking ? 'rotate-180 scale-110' : 'animate-spin-slow'
        }`}
        style={{ animationDuration: isThinking ? '3s' : '12s' }}
      />

      {/* Main Core Luminous Orb */}
      <div className="relative w-full h-full rounded-full bg-gradient-to-tr from-navy-900 via-teal-700 to-teal-400 shadow-orb p-0.5 flex items-center justify-center overflow-hidden border border-white/20">
        
        {/* Core highlight reflection */}
        <div className="absolute top-1 left-2 w-1/3 h-1/3 rounded-full bg-white/40 blur-[2px] pointer-events-none" />

        {/* Dynamic inner energy wave */}
        <div 
          className={`w-full h-full rounded-full bg-gradient-to-b from-teal-300/30 via-transparent to-navy-950/80 flex items-center justify-center transition-all ${
            isThinking ? 'animate-pulse' : ''
          }`}
        >
          {isThinking ? (
            <Sparkles className="w-1/3 h-1/3 text-white animate-spin text-opacity-90" style={{ animationDuration: '4s' }} />
          ) : (
            <Bot className="w-1/3 h-1/3 text-white drop-shadow-sm" />
          )}
        </div>

      </div>

      {/* Subtle orbital particles */}
      <span className="absolute -top-1 right-2 w-1.5 h-1.5 rounded-full bg-mint-300 animate-ping opacity-75" />
    </div>
  );
}
