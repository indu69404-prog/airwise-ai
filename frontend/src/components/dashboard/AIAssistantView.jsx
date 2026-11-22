import React, { useState, useRef, useEffect } from 'react';
import { 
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
  Info,
  MapPin
} from 'lucide-react';
import AnimatedAIOrb from './AnimatedAIOrb';
import { sendAIChatMessage } from '../../services/api';

const CATEGORIZED_SUGGESTIONS = [
  {
    category: 'Exercise & Outdoor',
    icon: Activity,
    questions: [
      "Is it safe to run or exercise outdoors right now?",
      "What is the best time today for an outdoor workout?"
    ]
  },
  {
    category: 'Indoor Air Quality',
    icon: Home,
    questions: [
      "What air purifier CADR is needed for my bedroom?",
      "When is the best time of day to ventilate and open windows?"
    ]
  },
  {
    category: 'Clean Transit',
    icon: Train,
    questions: [
      "How much personal pollution exposure do I save taking the metro vs open biking?",
      "What is the lowest-exposure route for my daily commute?"
    ]
  },
  {
    category: 'Respiratory Protection',
    icon: ShieldCheck,
    questions: [
      "What type of mask actually filters PM2.5 particles effectively?",
      "How does my selected persona affect my pollution sensitivity?"
    ]
  }
];

export default function AIAssistantView({ 
  selectedCity, 
  selectedPersona, 
  liveData, 
  aqiStandard = 'IN' 
}) {
  const currentAQI = liveData?.standards?.indian_naqi?.value ?? liveData?.standards?.us_aqi?.value ?? '—';
  const category = liveData?.standards?.indian_naqi?.category ?? 'Moderate';
  const prominent = liveData?.standards?.indian_naqi?.prominent_pollutant ?? 'PM2.5';
  const stdLabel = aqiStandard === 'US' ? 'US EPA AQI' : aqiStandard === 'EU' ? 'European CAQI' : 'Indian NAQI (CPCB)';

  const createInitialMessage = () => ({
    id: 'init-1',
    sender: 'assistant',
    text: `Hello! I'm **AirWise Assistant**, your environmental intelligence guide powered by **Google Gemini**.

I am grounded in live atmospheric readings for **${selectedCity.name}**:
• **Air Quality Index**: **${currentAQI}** (${category})
• **Standard**: ${stdLabel}
• **Primary Active Pollutant**: **${prominent}**
• **Active Profile**: ${selectedPersona.name} (${selectedPersona.description || 'Standard profile'})

How can I help you safely schedule outdoor exercise, choose clean transit, or optimize your indoor air quality today?`,
    time: 'Just now',
    model: 'AirWise Assistant (Grounded)'
  });

  const [messages, setMessages] = useState([createInitialMessage()]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);

  const messagesEndRef = useRef(null);

  // Auto-scroll on new message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  // Handle Send Message
  const handleSendMessage = async (textToSend = null) => {
    const text = (textToSend || inputText).trim();
    if (!text || isTyping) return;

    setErrorMessage(null);
    const userMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: text,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages((prev) => [...prev, userMessage]);
    if (!textToSend) setInputText('');
    setIsTyping(true);

    try {
      const airQualityContext = {
        city: selectedCity.name,
        country: selectedCity.region || 'India',
        aqi: currentAQI !== '—' ? Number(currentAQI) : 100,
        category: category,
        prominent_pollutant: prominent,
        pollutants: liveData?.pollutants || {},
        weather: liveData?.weather || {}
      };

      const userProfile = {
        persona_id: selectedPersona.id,
        persona_name: selectedPersona.name,
        health_profile: selectedPersona.description
      };

      const conversationHistory = messages.map((m) => ({
        role: m.sender === 'user' ? 'user' : 'assistant',
        content: m.text
      }));

      const res = await sendAIChatMessage(text, airQualityContext, userProfile, conversationHistory);

      const aiResponse = {
        id: `assistant-${Date.now()}`,
        sender: 'assistant',
        text: res.response || "Here are personalized recommendations based on your current air quality.",
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        model: res.model_used || 'Gemini 3.8 Flash'
      };

      setMessages((prev) => [...prev, aiResponse]);
    } catch (err) {
      console.error('AI chat failed:', err);
      setErrorMessage(err.message || 'Failed to communicate with AirWise AI service.');
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: 'assistant',
          text: `⚠️ **Service Notice**: I encountered a temporary connection issue. Please check that the FastAPI backend is running on \`http://127.0.0.1:8000\`.`,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          isError: true
        }
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleCopyMessage = (id, text) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleReset = () => {
    setMessages([createInitialMessage()]);
    setErrorMessage(null);
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200/90 shadow-card overflow-hidden flex flex-col h-[700px] max-w-5xl mx-auto">
      
      {/* 1. Header with Animated AI Orb & Context */}
      <div className="px-6 py-5 border-b border-slate-100 bg-gradient-to-r from-navy-900 via-navy-800 to-navy-950 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        
        <div className="flex items-center space-x-4">
          <AnimatedAIOrb state={isTyping ? 'thinking' : 'idle'} size="sm" />
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-base font-bold text-white">AirWise AI Assistant</h2>
              <span className="text-[10px] uppercase font-extrabold px-2 py-0.5 rounded-full bg-teal-500/20 text-teal-300 border border-teal-400/30">
                Gemini Powered
              </span>
            </div>
            <p className="text-xs text-slate-300">
              Grounded in live telemetry for <strong className="text-white">{selectedCity.name}</strong> • Profile: <strong className="text-teal-300">{selectedPersona.name}</strong>
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2 self-end sm:self-center">
          <button
            onClick={handleReset}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs text-slate-200 hover:text-white transition-colors border border-white/10"
            title="Clear Chat History"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>New Chat</span>
          </button>
        </div>

      </div>

      {/* 2. Messages Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-6 space-y-5 bg-slate-50/50">
        
        {messages.map((message) => {
          const isUser = message.sender === 'user';
          return (
            <div
              key={message.id}
              className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
            >
              {/* Avatar */}
              <div 
                className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 text-white shadow-xs ${
                  isUser 
                    ? 'bg-navy-900' 
                    : 'bg-gradient-to-tr from-teal-500 to-teal-700'
                }`}
              >
                {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>

              {/* Message Bubble */}
              <div 
                className={`max-w-[85%] sm:max-w-[75%] rounded-2xl p-4 text-xs sm:text-sm leading-relaxed shadow-xs relative group ${
                  isUser
                    ? 'bg-navy-900 text-white rounded-tr-none'
                    : message.isError
                    ? 'bg-red-50 text-red-950 border border-red-200 rounded-tl-none'
                    : 'bg-white text-navy-900 border border-slate-200/80 rounded-tl-none'
                }`}
              >
                {/* Text Content */}
                <div className="whitespace-pre-wrap space-y-2">
                  {message.text.split('\n\n').map((paragraph, pIdx) => (
                    <p key={pIdx}>
                      {paragraph.split('\n').map((line, lIdx) => {
                        // Simple inline formatting for bold text
                        const parts = line.split(/(\*\*.*?\*\*)/g);
                        return (
                          <span key={lIdx} className="block">
                            {parts.map((part, partIdx) => {
                              if (part.startsWith('**') && part.endsWith('**')) {
                                return (
                                  <strong key={partIdx} className={isUser ? 'text-teal-300' : 'text-navy-900 font-bold'}>
                                    {part.slice(2, -2)}
                                  </strong>
                                );
                              }
                              return part;
                            })}
                          </span>
                        );
                      })}
                    </p>
                  ))}
                </div>

                {/* Footer: Timestamp, Model, Copy button */}
                <div className={`mt-2 pt-2 border-t flex items-center justify-between text-[10px] ${
                  isUser ? 'border-navy-800 text-slate-300' : 'border-slate-100 text-slate-400'
                }`}>
                  <span>{message.time} {message.model ? `• ${message.model}` : ''}</span>
                  
                  {!isUser && (
                    <button
                      onClick={() => handleCopyMessage(message.id, message.text)}
                      className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:text-navy-900 flex items-center space-x-1"
                      title="Copy response"
                    >
                      {copiedId === message.id ? <Check className="w-3 h-3 text-teal-600" /> : <Copy className="w-3 h-3" />}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {/* Loading / Thinking State */}
        {isTyping && (
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-teal-500 to-teal-700 flex items-center justify-center text-white flex-shrink-0 shadow-xs">
              <Bot className="w-4 h-4" />
            </div>
            <div className="bg-white border border-slate-200/80 rounded-2xl rounded-tl-none p-4 shadow-xs flex items-center space-x-3">
              <div className="flex space-x-1.5">
                <span className="w-2 h-2 rounded-full bg-teal-500 animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-2 h-2 rounded-full bg-teal-500 animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-2 h-2 rounded-full bg-teal-500 animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
              <span className="text-xs text-slate-500 font-medium">
                Gemini is synthesizing air quality recommendations...
              </span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* 3. Suggested Question Chips */}
      <div className="px-6 py-3 border-t border-slate-100 bg-white">
        <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2">
          Suggested Questions
        </p>
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIZED_SUGGESTIONS.flatMap((c) => c.questions).slice(0, 4).map((q, idx) => (
            <button
              key={idx}
              onClick={() => handleSendMessage(q)}
              disabled={isTyping}
              className="text-left px-3 py-1.5 rounded-full bg-slate-50 hover:bg-teal-50 hover:text-teal-900 text-slate-700 text-xs border border-slate-200 hover:border-teal-300 transition-colors"
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* 4. Bottom Input Bar */}
      <div className="p-4 border-t border-slate-200 bg-white">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={`Ask AirWise AI about air quality in ${selectedCity.name}...`}
            disabled={isTyping}
            className="flex-1 px-4 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-navy-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-500 focus:bg-white transition-all"
          />
          <button
            type="submit"
            disabled={!inputText.trim() || isTyping}
            className="px-5 py-3 rounded-2xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white font-bold text-xs sm:text-sm flex items-center space-x-1.5 transition-all flex-shrink-0"
          >
            <span>Send</span>
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
        <p className="text-[10px] text-slate-400 text-center mt-2">
          Grounded directly in European Copernicus CAMS telemetry & CPCB breakpoints. Gemini API key remains secure on backend.
        </p>
      </div>

    </div>
  );
}
