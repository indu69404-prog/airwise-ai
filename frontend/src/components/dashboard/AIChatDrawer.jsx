import React, { useState, useRef, useEffect } from 'react';
import { 
  X, 
  Send, 
  Bot, 
  User, 
  Sparkles, 
  HelpCircle, 
  CheckCircle2,
  Wind,
  Loader2,
  Database
} from 'lucide-react';
import { SAMPLE_CHAT_QUESTIONS } from '../../data/mockAirQualityData';
import { sendAIChatMessage } from '../../services/api';

export default function AIChatDrawer({ 
  isOpen, 
  onClose, 
  selectedCity, 
  selectedPersona, 
  liveData, 
  aqiStandard = 'IN' 
}) {
  const currentAQI = liveData?.standards?.indian_naqi?.value ?? liveData?.standards?.us_aqi?.value ?? '—';
  const category = liveData?.standards?.indian_naqi?.category ?? 'Moderate';
  const prominent = liveData?.standards?.indian_naqi?.prominent_pollutant ?? 'PM2.5';

  const [messages, setMessages] = useState([
    {
      sender: 'assistant',
      text: `Hello! I'm AirWise AI, powered by Google Gemini. I am grounded in live atmospheric readings for **${selectedCity.name}** (AQI: **${currentAQI}**, Prominent: **${prominent}**) calibrated for your **${selectedPersona.name}** profile. \n\nHow can I help you safely schedule outdoor exercise, improve indoor air, or plan eco-friendly travel today?`,
      time: 'Just now',
      model: 'AirWise Grounded Assistant'
    }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen]);

  const handleSendMessage = async (textToSend) => {
    const query = textToSend || inputValue;
    if (!query.trim()) return;

    // Append user message
    const userMsg = {
      sender: 'user',
      text: query,
      time: 'Just now'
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

    const historyPayload = messages.slice(-4).map(m => ({
      sender: m.sender,
      text: m.text
    }));

    try {
      const response = await sendAIChatMessage(query, airQualityContext, userProfile, historyPayload);
      setMessages(prev => [...prev, {
        sender: 'assistant',
        text: response.reply,
        time: 'Just now',
        model: response.model_used
      }]);
    } catch (err) {
      console.error('AI chat failed:', err);
      setMessages(prev => [...prev, {
        sender: 'assistant',
        text: `In **${selectedCity.name}**, the AQI is currently **${currentAQI}** (${category}). Please prioritize filtered indoor spaces during heavy traffic hours.`,
        time: 'Just now',
        model: 'Offline Safe Mode'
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
      />

      {/* Drawer Container */}
      <div className="relative w-full max-w-lg bg-white h-full shadow-2xl flex flex-col z-10 animate-in slide-in-from-right duration-250">
        
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-slate-200/90 flex items-center justify-between bg-gradient-to-r from-navy-900 to-navy-800 text-white">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-brand-teal to-brand-emerald flex items-center justify-center text-white shadow-sm">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="font-bold text-sm tracking-tight text-white">AirWise AI Assistant</h3>
                <span className="text-[9px] uppercase px-1.5 py-0.5 rounded bg-brand-teal/30 text-teal-200 font-bold">
                  Google GenAI
                </span>
              </div>
              <p className="text-[11px] text-navy-200">
                Grounding: {selectedCity.name} • {selectedPersona.name}
              </p>
            </div>
          </div>

          <button 
            onClick={onClose}
            className="p-1.5 rounded-lg text-navy-300 hover:text-white hover:bg-white/10 transition-colors"
            aria-label="Close assistant"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick Sample Prompts Pills */}
        <div className="p-3 bg-slatebg-50 border-b border-slate-200/80 overflow-x-auto flex space-x-2">
          {SAMPLE_CHAT_QUESTIONS.map((q, idx) => (
            <button
              key={idx}
              onClick={() => handleSendMessage(q)}
              className="text-[11px] font-medium bg-white hover:bg-slate-100 text-navy-700 px-3 py-1.5 rounded-xl border border-slate-200 whitespace-nowrap shadow-sm transition-colors flex-shrink-0"
            >
              {q}
            </button>
          ))}
        </div>

        {/* Message Thread */}
        <div className="flex-1 p-5 overflow-y-auto space-y-4">
          {messages.map((msg, index) => {
            const isUser = msg.sender === 'user';
            return (
              <div 
                key={index}
                className={`flex items-start space-x-2.5 ${isUser ? 'flex-row-reverse space-x-reverse' : ''}`}
              >
                <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 text-xs ${
                  isUser ? 'bg-navy-900 text-white' : 'bg-teal-50 text-brand-teal border border-teal-200'
                }`}>
                  {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                </div>

                <div className={`max-w-[85%] rounded-2xl p-3.5 text-xs leading-relaxed space-y-1.5 shadow-sm ${
                  isUser 
                    ? 'bg-navy-900 text-white rounded-tr-none' 
                    : 'bg-slatebg-50 text-navy-800 border border-slate-200/80 rounded-tl-none whitespace-pre-line'
                }`}>
                  <p>{msg.text}</p>
                  
                  <div className={`flex items-center justify-between text-[9px] pt-1 border-t ${
                    isUser ? 'border-navy-800 text-navy-300' : 'border-slate-200/60 text-navy-400'
                  }`}>
                    <span>{msg.model || 'AirWise AI'}</span>
                    <span>{msg.time}</span>
                  </div>
                </div>
              </div>
            );
          })}

          {isTyping && (
            <div className="flex items-center space-x-2 text-navy-400 text-xs pl-9">
              <span className="w-2 h-2 rounded-full bg-brand-teal animate-bounce" />
              <span className="w-2 h-2 rounded-full bg-brand-teal animate-bounce [animation-delay:0.2s]" />
              <span className="w-2 h-2 rounded-full bg-brand-teal animate-bounce [animation-delay:0.4s]" />
              <span className="text-[11px] text-navy-500 font-medium">Gemini is reasoning with telemetry...</span>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <div className="p-4 border-t border-slate-200 bg-white">
          <form 
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="flex items-center space-x-2"
          >
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder={`Ask Gemini about air quality in ${selectedCity.name}...`}
              className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-xs text-navy-900 focus:outline-none focus:ring-2 focus:ring-brand-teal/30 focus:border-brand-teal bg-slatebg-50"
            />
            <button
              type="submit"
              disabled={!inputValue.trim() || isTyping}
              className="p-2.5 rounded-xl bg-brand-teal hover:bg-brand-tealLight disabled:opacity-50 text-white transition-colors shadow-sm"
              aria-label="Send message"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
          <p className="text-[10px] text-navy-400 text-center mt-2">
            AirWise AI combines public air telemetry with Google Gemini contextual intelligence. Does not provide clinical diagnoses.
          </p>
        </div>

      </div>
    </div>
  );
}
