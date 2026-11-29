import React, { useState, useRef, useEffect } from 'react';
import { 
  X, 
  Send, 
  Bot, 
  User, 
  Sparkles, 
  RotateCcw, 
  Copy, 
  Check, 
  AlertCircle, 
  Activity, 
  Home, 
  ShieldCheck, 
  Train, 
  Gauge, 
  Leaf, 
  Info
} from 'lucide-react';
import { sendAIChatMessage } from '../../services/api';
import AnimatedAIOrb from './AnimatedAIOrb';
import { resolveActiveAQI } from '../../utils/aqiUtils';
import robotAvatar from '../../assets/ai-robot-avatar.png';

// Categorized suggested questions covering the 7 core domains
const CATEGORIZED_SUGGESTIONS = [
  {
    category: 'Exercise',
    icon: Activity,
    questions: [
      "Is it safe to run or exercise outdoors right now?",
      "What is the best time today for an outdoor workout?"
    ]
  },
  {
    category: 'Indoor Air',
    icon: Home,
    questions: [
      "What air purifier CADR is needed for a 25m² bedroom?",
      "When is the best time of day to ventilate and open windows?"
    ]
  },
  {
    category: 'Protection',
    icon: ShieldCheck,
    questions: [
      "What type of mask actually filters PM2.5 effectively?",
      "Do cloth masks protect against vehicle exhaust particles?"
    ]
  },
  {
    category: 'Mobility',
    icon: Train,
    questions: [
      "How much CO2 and exhaust exposure do I save taking the metro vs car?",
      "What is the lowest-exposure route for my daily commute?"
    ]
  },
  {
    category: 'AQI Scale',
    icon: Gauge,
    questions: [
      "How does Indian NAQI differ from US EPA AQI?",
      "What health risks does the current prominent pollutant pose?"
    ]
  },
  {
    category: 'Greenery',
    icon: Leaf,
    questions: [
      "Which indoor houseplants scientifically remove VOCs and CO2?",
      "Can plants replace a mechanical HEPA air purifier?"
    ]
  }
];

export default function AIChatDrawer({ 
  isOpen, 
  onClose, 
  selectedCity, 
  selectedPersona, 
  liveData, 
  aqiStandard = 'IN' 
}) {
  const resolved = resolveActiveAQI(liveData, aqiStandard);
  const currentAQI = resolved.value ?? '—';
  const category = resolved.category;
  const prominent = resolved.prominent;
  const stdLabel = resolved.standardLabel;

  const createInitialMessage = () => ({
    id: `init-${selectedCity.name}`,
    sender: 'assistant',
    city: selectedCity.name,
    text: `Hello! I'm **AirWise Assistant**, your environmental intelligence guide.

I am grounded in live atmospheric readings for **${selectedCity.name}**:
• **Air Quality Index**: **${currentAQI}** (${category})
• **Standard**: ${stdLabel}
• **Prominent Active Pollutant**: **${prominent}**
• **User Profile**: ${selectedPersona.name} (${selectedPersona.description || 'Standard profile'})

How can I help you safely schedule outdoor exercise, choose clean transit, or optimize your indoor air quality in **${selectedCity.name}** today?`,
    time: 'Just now',
    model: 'AirWise Assistant (Grounded)'
  });

  const [messages, setMessages] = useState([createInitialMessage()]);

  // Synchronize welcome message or notify conversation when city or telemetry changes
  useEffect(() => {
    setMessages(prev => {
      // If there is only the welcome message (user hasn't chatted yet), refresh it for the new city
      if (prev.length <= 1) {
        return [createInitialMessage()];
      }
      // If chat is ongoing and city changed, post a clear transition marker
      const hasCityMarker = prev.some(m => m.city === selectedCity.name);
      if (!hasCityMarker) {
        return [
          ...prev,
          {
            id: `station-switch-${Date.now()}`,
            sender: 'assistant',
            city: selectedCity.name,
            text: `📍 *Active station switched to **${selectedCity.name}*** (AQI: **${currentAQI}**, ${category}). Subsequent recommendations are now personalized for ${selectedCity.name}.`,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            model: 'AirWise Grounding Engine'
          }
        ];
      }
      return prev;
    });
  }, [selectedCity.name, currentAQI, category, prominent, stdLabel, selectedPersona.id]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);
  const [activeCategory, setActiveCategory] = useState('All');
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
      setTimeout(() => inputRef.current?.focus(), 150);
    }
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [messages, isOpen, onClose]);

  // Handle Clear Chat
  const handleClearChat = () => {
    setMessages([createInitialMessage()]);
    setErrorMessage(null);
  };

  // Copy message text to clipboard
  const handleCopy = (id, text) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleSendMessage = async (textToSend) => {
    const query = textToSend || inputValue;
    if (!query.trim() || isTyping) return;

    setErrorMessage(null);
    const userMsgId = `user-${Date.now()}`;
    const userMsg = {
      id: userMsgId,
      sender: 'user',
      text: query.trim(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    setInputValue('');
    setIsTyping(true);

    // Format air quality context
    const stdKey = aqiStandard === 'US' ? 'us_aqi' : aqiStandard === 'EU' ? 'european_aqi' : 'indian_naqi';
    const stdObj = liveData?.standards?.[stdKey] || liveData?.standards?.indian_naqi;

    const pollutantsMap = {};
    if (liveData?.pollutants) {
      Object.keys(liveData.pollutants).forEach(k => {
        pollutantsMap[k] = liveData.pollutants[k]?.value ?? null;
      });
    }

    const airQualityContext = {
      city_name: selectedCity.name,
      region: selectedCity.region || '',
      aqi_standard: aqiStandard,
      aqi_value: stdObj?.value ?? null,
      category: stdObj?.category || 'Moderate',
      prominent_pollutant: liveData?.standards?.indian_naqi?.prominent_pollutant || 'PM2.5',
      pollutants: pollutantsMap,
      observation_time: liveData?.observation?.time || 'Current cycle',
      data_source: liveData?.observation?.data_source || 'Copernicus Atmosphere Monitoring Service (CAMS) / Open-Meteo'
    };

    const userProfile = {
      persona_id: selectedPersona.id,
      age_group: selectedPersona.id === 'parent' ? 'child' : selectedPersona.id === 'elderly' ? 'senior' : 'adult',
      health_sensitivities: selectedPersona.id === 'asthmatic' ? ['asthma'] : [],
      activity_preferences: selectedPersona.id === 'athlete' ? ['running', 'cycling'] : ['walking']
    };

    const historyPayload = messages.slice(-6).map(m => ({
      sender: m.sender,
      text: m.text
    }));

    try {
      const response = await sendAIChatMessage(query, airQualityContext, userProfile, historyPayload);
      const aiMsgId = `ai-${Date.now()}`;
      setMessages(prev => [...prev, {
        id: aiMsgId,
        sender: 'assistant',
        text: response.reply,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        model: response.model_used
      }]);
    } catch (err) {
      console.error('AI chat failed:', err);
      setErrorMessage('Could not reach the AI service. Showing calibrated atmospheric guidance below.');
      const fallbackId = `ai-fallback-${Date.now()}`;
      setMessages(prev => [...prev, {
        id: fallbackId,
        sender: 'assistant',
        text: `In **${selectedCity.name}**, the AQI is currently **${currentAQI}** (${category}).\n\n• **Prominent Pollutant**: **${prominent}**\n• **Guidance**: For your profile (${selectedPersona.name}), prioritize filtered indoor areas during peak vehicle commute hours. Consider using the electric metro to eliminate street-level tailpipe inhalation.`,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        model: 'AirWise Calibrated Fallback'
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-navy-950/40 backdrop-blur-sm transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer Container */}
      <div 
        className="relative w-full max-w-xl bg-white h-full shadow-2xl flex flex-col z-10 animate-in slide-in-from-right duration-250"
        role="dialog" 
        aria-modal="true" 
        aria-labelledby="chat-drawer-title"
      >
        
        {/* 1. Header */}
        <div className="px-5 py-4 border-b border-slate-200 bg-gradient-to-r from-navy-900 via-navy-850 to-navy-900 text-white flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 rounded-xl bg-teal-950/70 border border-teal-500/40 p-1 flex items-center justify-center flex-shrink-0 shadow-sm">
                <img src={robotAvatar} alt="AirWise AI" className="w-7 h-7 object-contain" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <h3 id="chat-drawer-title" className="font-bold text-sm tracking-tight text-white">AirWise Assistant</h3>
                  {messages.some(m => m.model && m.model.includes('Google Gemini')) ? (
                    <span className="text-xs uppercase tracking-wider px-2 py-0.5 rounded-full bg-teal-500/20 text-teal-300 border border-teal-500/40 font-semibold flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-teal-300" />
                      Gemini AI
                    </span>
                  ) : (
                    <span className="text-xs uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-700/60 text-slate-300 border border-slate-600/50 font-semibold flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3 text-teal-400" />
                      Calibrated Guide
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-300">
                  Interactive Urban Air Quality & Sustainable Living Copilot
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-1">
              <button 
                onClick={handleClearChat}
                title="Clear conversation history"
                className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
                aria-label="Clear conversation"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button 
                onClick={onClose}
                className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
                aria-label="Close assistant"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Active Telemetry Context Banner */}
          <div className="flex items-center justify-between bg-navy-800/80 rounded-lg px-3 py-1.5 text-xs border border-navy-700/60">
            <div className="flex items-center space-x-2 truncate">
              <span className="w-2 h-2 rounded-full bg-teal-400 animate-pulse" />
              <span className="text-slate-200 truncate">
                Station: <strong className="text-white">{selectedCity.name}</strong> • AQI: <strong className="text-teal-300">{currentAQI}</strong> ({category})
              </span>
            </div>
            <span className="text-xs text-slate-300 ml-2 flex-shrink-0">
              Profile: <strong>{selectedPersona.name}</strong>
            </span>
          </div>
        </div>

        {/* 2. Quick Suggestion Pills */}
        <div className="px-4 py-2.5 bg-slatebg-50 border-b border-slate-200/90 flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs text-navy-500">
            <span className="font-semibold flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-brand-teal" />
              Suggested questions:
            </span>
            <div className="flex space-x-1">
              {['All', 'Exercise', 'Indoor Air', 'Transit'].map(cat => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`px-2 py-0.5 rounded text-xs font-medium transition-colors ${
                    activeCategory === cat 
                      ? 'bg-navy-900 text-white' 
                      : 'text-navy-600 hover:bg-slate-200/60'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="flex space-x-2 overflow-x-auto pb-1 scrollbar-thin">
            {CATEGORIZED_SUGGESTIONS
              .filter(group => activeCategory === 'All' || group.category === activeCategory)
              .flatMap(group => group.questions)
              .slice(0, 6)
              .map((q, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSendMessage(q)}
                  disabled={isTyping}
                  className="text-xs font-medium bg-white hover:bg-teal-50 hover:text-brand-teal text-navy-700 px-3 py-1.5 rounded-xl border border-slate-200 whitespace-nowrap shadow-xs transition-colors flex-shrink-0 disabled:opacity-50"
                >
                  {q}
                </button>
              ))}
          </div>
        </div>

        {/* 3. Message Thread */}
        <div className="flex-1 p-4 sm:p-5 overflow-y-auto space-y-4">
          {messages.map((msg) => {
            const isUser = msg.sender === 'user';
            const isCopied = copiedId === msg.id;

            return (
              <div 
                key={msg.id || msg.time}
                className={`flex items-start space-x-2.5 ${isUser ? 'flex-row-reverse space-x-reverse' : ''}`}
              >
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 text-xs shadow-xs ${
                  isUser 
                    ? 'bg-navy-900 text-white' 
                    : 'bg-teal-50 text-brand-teal border border-teal-200 p-0.5'
                }`}>
                  {isUser ? (
                    <User className="w-4 h-4" />
                  ) : (
                    <img src={robotAvatar} alt="AirWise AI" className="w-5 h-5 object-contain" />
                  )}
                </div>

                <div className={`max-w-[85%] rounded-2xl p-4 text-xs leading-relaxed space-y-2.5 shadow-xs relative group ${
                  isUser 
                    ? 'bg-navy-900 text-white rounded-tr-none' 
                    : 'bg-white text-navy-900 border border-slate-200/90 rounded-tl-none'
                }`}>
                  <div className="space-y-2 leading-relaxed text-xs sm:text-[13px]">
                    {msg.text.split('\n\n').map((paragraph, pIdx) => {
                      const lines = paragraph.split('\n');
                      return (
                        <div key={pIdx} className="space-y-1">
                          {lines.map((line, lIdx) => {
                            const trimmed = line.trim();
                            const isBullet = trimmed.startsWith('•') || trimmed.startsWith('-');
                            const isNumbered = /^\d+\.\s/.test(trimmed);
                            const parts = line.split(/(\*\*.*?\*\*)/g);

                            return (
                              <div 
                                key={lIdx} 
                                className={isBullet || isNumbered ? 'pl-2 flex items-start space-x-1.5' : ''}
                              >
                                {isBullet && (
                                  <span className={isUser ? 'text-teal-300 font-bold mr-1' : 'text-teal-600 font-bold mr-1'}>•</span>
                                )}
                                <span className="flex-1">
                                  {parts.map((part, partIdx) => {
                                    if (part.startsWith('**') && part.endsWith('**')) {
                                      return (
                                        <strong 
                                          key={partIdx} 
                                          className={isUser ? 'text-teal-300 font-bold' : 'text-navy-950 font-bold'}
                                        >
                                          {part.slice(2, -2)}
                                        </strong>
                                      );
                                    }
                                    let cleanPart = part;
                                    if (isBullet && partIdx === 0) {
                                      cleanPart = cleanPart.replace(/^[•\-]\s*/, '');
                                    }
                                    return cleanPart;
                                  })}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                  
                  {/* Footer metadata & copy action */}
                  <div className={`flex items-center justify-between text-xs pt-2 border-t ${
                    isUser ? 'border-navy-800 text-navy-300' : 'border-slate-200 text-navy-500'
                  }`}>
                    <div className="flex items-center space-x-2">
                      <span className="font-semibold">{msg.model || 'You'}</span>
                      <span>•</span>
                      <span>{msg.time}</span>
                    </div>

                    {!isUser && (
                      <button
                        onClick={() => handleCopy(msg.id, msg.text)}
                        title="Copy response"
                        className="p-1 rounded hover:bg-slate-200/60 text-navy-500 hover:text-navy-800 transition-colors flex items-center space-x-1"
                        aria-label="Copy to clipboard"
                      >
                        {isCopied ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-600" />
                            <span className="text-xs text-emerald-600 font-bold">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span className="text-xs">Copy</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {/* Typing Indicator */}
          {isTyping && (
            <div className="flex items-center space-x-2.5 pl-2 animate-in fade-in duration-200">
              <div className="w-8 h-8 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-center text-brand-teal">
                <Bot className="w-4 h-4 animate-pulse" />
              </div>
              <div className="bg-slatebg-50 border border-slate-200 rounded-2xl rounded-tl-none p-3.5 shadow-xs flex items-center space-x-2">
                <span className="w-2 h-2 rounded-full bg-brand-teal animate-bounce" />
                <span className="w-2 h-2 rounded-full bg-brand-teal animate-bounce [animation-delay:0.2s]" />
                <span className="w-2 h-2 rounded-full bg-brand-teal animate-bounce [animation-delay:0.4s]" />
                <span className="text-xs text-navy-600 font-medium ml-1">
                  Gemini is synthesizing atmospheric guidance...
                </span>
              </div>
            </div>
          )}

          {/* Error Banner */}
          {errorMessage && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* 4. Input & Medical Grounding Disclaimer */}
        <div className="p-4 border-t border-slate-200 bg-white">
          <form 
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="flex items-center space-x-2"
          >
            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Ask about workouts, weather, masks, purifiers, or any city (e.g. Vellore)..."
              disabled={isTyping}
              className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-xs text-navy-900 focus:outline-none focus:ring-2 focus:ring-brand-teal/30 focus:border-brand-teal bg-slatebg-50 disabled:bg-slate-100"
            />
            <button
              type="submit"
              disabled={!inputValue.trim() || isTyping}
              className="px-4 py-2.5 rounded-xl bg-brand-teal hover:bg-brand-tealLight disabled:opacity-50 text-white font-medium text-xs transition-colors shadow-sm flex items-center space-x-1.5"
              aria-label="Send message"
            >
              <span>Send</span>
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>

          <div className="flex items-center justify-center space-x-1.5 text-xs text-navy-400 text-center mt-2.5">
            <Info className="w-3 h-3 text-navy-400 flex-shrink-0" />
            <span>
              Grounded in live telemetry & Google Gemini AI. Does not constitute clinical medical diagnosis.
            </span>
          </div>
        </div>

      </div>
    </div>
  );
}
