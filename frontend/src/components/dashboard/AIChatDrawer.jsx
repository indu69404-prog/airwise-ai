import React, { useState, useRef, useEffect } from 'react';
import { 
  X, 
  Send, 
  Bot, 
  User, 
  Sparkles, 
  RefreshCw, 
  HelpCircle, 
  CheckCircle2,
  Wind
} from 'lucide-react';
import { SAMPLE_CHAT_QUESTIONS } from '../../data/mockAirQualityData';

export default function AIChatDrawer({ isOpen, onClose, selectedCity, selectedPersona }) {
  const [messages, setMessages] = useState([
    {
      sender: 'assistant',
      text: `Hello! I'm AirWise AI, powered by Google Gemini. I have analyzed real-time conditions for **${selectedCity.name}** (AQI: ${selectedCity.current.aqi}) tailored to your **${selectedPersona.name}** profile. How can I help you optimize your health or daily schedule today?`,
      time: 'Just now'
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

  const handleSendMessage = (textToSend) => {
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

    // Simulate intelligent context-grounded response
    setTimeout(() => {
      let responseText = '';
      const qLower = query.toLowerCase();

      if (qLower.includes('run') || qLower.includes('jog') || qLower.includes('exercise')) {
        responseText = `In **${selectedCity.name}**, the current AQI is **${selectedCity.current.aqi}** (${selectedCity.current.primaryPollutant}: ${selectedCity.current.primaryValue}). \n\nFor your **${selectedPersona.name}** profile:\n• **Verdict**: Outdoor aerobic running is **SAFE and RECOMMENDED** right now.\n• **Optimal Hours**: Early morning between 06:00 and 08:30 AM exhibits the lowest particulate concentration.\n• **Route Suggestion**: Stick to parks and coastal corridors to avoid micro-spikes from roadway diesel traffic.`;
      } else if (qLower.includes('mask')) {
        responseText = `Under the current AQI of **${selectedCity.current.aqi}** in ${selectedCity.name}:\n• **General Population**: No mask is required today.\n• **Asthmatics / Sensitive Groups**: A standard particulate mask is not urgently necessary unless exercising within 20 meters of congested highway traffic.\n• **When to Upgrade**: If PM2.5 crosses 35 µg/m³ (AQI > 100), an **N95 or FFP2 certified respirator** is recommended for cyclists and outdoor workers.`;
      } else if (qLower.includes('purifier') || qLower.includes('cadr') || qLower.includes('indoor')) {
        responseText = `For indoor spaces in **${selectedCity.name}**:\n• **Rule of Thumb**: Multiply your room floor area (m²) by 12 to find the minimum recommended Clean Air Delivery Rate (CADR in m³/h).\n• For an average 25 m² bedroom or office, look for a CADR of **~250-300 m³/h** with a **True HEPA (H13)** filter.\n• Avoid ozone-generating ionizers; mechanical HEPA filtration is safest for asthma and pulmonary defense.`;
      } else if (qLower.includes('ozone') || qLower.includes('o3')) {
        responseText = `Ground-level Ozone (O3) behaves differently from dust particulates like PM2.5. \n\nOzone is a **secondary photochemical pollutant** formed when nitrogen oxides from car exhausts react with volatile organic compounds (VOCs) under strong UV sunlight. Therefore, ozone peaks in the **early to mid-afternoon (13:00 - 16:00)** even when morning air felt fresh.`;
      } else {
        responseText = `Thank you for asking! Based on telemetry in **${selectedCity.name}**:\n\n• **AQI**: ${selectedCity.current.aqi} (${selectedCity.current.condition})\n• **Profile Context**: ${selectedPersona.name} (${selectedPersona.description})\n• **Primary Advice**: Weather and air dispersal are currently favorable. Keep windows open during midday for natural cross-ventilation, and stay hydrated. \n\nWould you like recommendations on commuting routes or indoor plant filtration?`;
      }

      setMessages(prev => [...prev, {
        sender: 'assistant',
        text: responseText,
        time: 'Just now'
      }]);
      setIsTyping(false);
    }, 750);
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
                  Gemini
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
          {SAMPLE_CHAT_QUESTIONS.slice(0, 4).map((q, idx) => (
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

                <div className={`max-w-[85%] rounded-2xl p-3.5 text-xs leading-relaxed space-y-1 shadow-sm ${
                  isUser 
                    ? 'bg-navy-900 text-white rounded-tr-none' 
                    : 'bg-slatebg-50 text-navy-800 border border-slate-200/80 rounded-tl-none whitespace-pre-line'
                }`}>
                  <p>{msg.text}</p>
                  <span className={`text-[9px] block text-right ${isUser ? 'text-navy-300' : 'text-navy-400'}`}>
                    {msg.time}
                  </span>
                </div>
              </div>
            );
          })}

          {isTyping && (
            <div className="flex items-center space-x-2 text-navy-400 text-xs pl-9">
              <span className="w-2 h-2 rounded-full bg-brand-teal animate-bounce" />
              <span className="w-2 h-2 rounded-full bg-brand-teal animate-bounce [animation-delay:0.2s]" />
              <span className="w-2 h-2 rounded-full bg-brand-teal animate-bounce [animation-delay:0.4s]" />
              <span className="text-[11px] text-navy-500 font-medium">Gemini is reasoning...</span>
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
            AirWise AI combines public air quality telemetry with Google Gemini contextual intelligence.
          </p>
        </div>

      </div>
    </div>
  );
}
