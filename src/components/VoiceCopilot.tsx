import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Send, Volume2, VolumeX } from 'lucide-react';
import { processGeminiCommand } from '../utils/aiEngine';
import type { VehicleState, CopilotResponse } from '../utils/aiEngine';

interface VoiceCopilotProps {
  vehicleState: VehicleState;
  onStateUpdate: (updates: Partial<VehicleState>) => void;
  onAddLog: (log: string) => void;
  geminiApiKey?: string;
}

interface Message {
  sender: 'driver' | 'aura';
  text: string;
  time: string;
}

export const VoiceCopilot: React.FC<VoiceCopilotProps> = ({
  vehicleState,
  onStateUpdate,
  onAddLog,
  geminiApiKey = '',
}) => {
  const [messages, setMessages] = useState<Message[]>([
    {
      sender: 'aura',
      text: "System initialized. I am Aura, your Generative AI Connected-Car Co-Pilot. Press the core or speak 'Aura' to calibrate vehicle state, set navigation, or run diagnostics.",
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [inputVal, setInputVal] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  // Speech Recognition Reference
  const recognitionRef = useRef<any>(null);

  // Auto-scroll messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Set up Speech Recognition on Mount
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.lang = 'en-US';
      rec.interimResults = false;
      rec.maxAlternatives = 1;

      rec.onstart = () => {
        setIsListening(true);
        onAddLog("INF: Aura voice recognition active - listening...");
      };

      rec.onresult = (event: any) => {
        const text = event.results[0][0].transcript;
        handleCommandSubmit(text);
      };

      rec.onerror = (event: any) => {
        console.error("Speech Recognition Error:", event.error);
        setIsListening(false);
        onAddLog(`WRN: Speech recognition error: ${event.error}`);
      };

      rec.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = rec;
    } else {
      onAddLog("WRN: Browser does not support Web Speech Recognition API");
    }
  }, []);

  // Text-To-Speech Synthesis
  const speakText = (text: string) => {
    if (!voiceEnabled) return;
    
    // Cancel any ongoing speaking
    window.speechSynthesis.cancel();
    
    const utterance = new SpeechSynthesisUtterance(text);
    
    // Attempt to pick a premium English voice
    const voices = window.speechSynthesis.getVoices();
    const selectVoice = voices.find(v => 
      v.name.includes('Google') && v.lang.startsWith('en') || 
      v.name.includes('Samantha') || 
      v.name.includes('Daniel')
    ) || voices[0];
    
    if (selectVoice) {
      utterance.voice = selectVoice;
    }
    
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    
    window.speechSynthesis.speak(utterance);
  };

  // Handle Voice button toggle
  const toggleListening = () => {
    if (!recognitionRef.current) {
      alert("Voice recognition is not fully supported in this browser. Please use the chat box input!");
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
    } else {
      // Cancel speech synthesis if speaking
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      
      try {
        recognitionRef.current.start();
      } catch (e) {
        console.error(e);
      }
    }
  };

  // Process Command (Submit)
  const handleCommandSubmit = async (commandText: string) => {
    if (!commandText.trim()) return;

    // 1. Add driver message
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const newDriverMsg: Message = {
      sender: 'driver',
      text: commandText,
      time: timestamp,
    };
    
    setMessages(prev => [...prev, newDriverMsg]);
    onAddLog(`CAN RX: User Voice Command: "${commandText}"`);

    setInputVal('');

    // 2. Process command using local/live AI engine
    try {
      const response: CopilotResponse = await processGeminiCommand(commandText, geminiApiKey, vehicleState);
      
      // Add Aura message
      const auraMsg: Message = {
        sender: 'aura',
        text: response.responseText,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages(prev => [...prev, auraMsg]);
      onAddLog(`AI Agent: Response computed - "${response.speakText}"`);

      // Update state
      if (response.stateUpdates) {
        onStateUpdate(response.stateUpdates);
        
        // Log telemetry change
        Object.keys(response.stateUpdates).forEach(key => {
          onAddLog(`CAN TX: Signal ${key.toUpperCase()} modified by AI Gateway`);
        });
      }

      // Voice read-out
      speakText(response.speakText);
    } catch (e) {
      console.error("Failed to process command:", e);
    }
  };

  return (
    <div className="glass-panel glass-panel-neon p-5 flex flex-col h-full gap-4" style={{ borderBottomRightRadius: '0px' }}>
      
      {/* Co-Pilot Header */}
      <div className="flex items-center justify-between border-b border-white border-opacity-5 pb-3">
        <div className="flex items-center gap-2">
          <span className="pulse-indicator pulse-nominal"></span>
          <h2 className="font-semibold text-base tracking-wide text-glow-cyan">AURA CO-PILOT</h2>
        </div>
        <div className="flex items-center gap-1">
          <button 
            onClick={() => setVoiceEnabled(!voiceEnabled)}
            className="btn-cyber btn-cyber-violet p-2"
            title={voiceEnabled ? "Mute Aura TTS" : "Unmute Aura TTS"}
          >
            {voiceEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
          </button>
        </div>
      </div>

      {/* Breathing Auditory Core */}
      <div className="flex flex-col items-center justify-center py-4 gap-2">
        <div 
          onClick={toggleListening}
          className={`aura-ring ${isListening ? 'aura-listening' : ''}`}
        >
          <div className="aura-pulse-glow"></div>
          <div className="relative z-10 flex flex-col items-center justify-center">
            {isListening ? (
              <Mic size={36} className="text-cyan-400 animate-pulse" />
            ) : isSpeaking ? (
              <Volume2 size={36} className="text-purple-400 animate-bounce" />
            ) : (
              <MicOff size={36} className="text-gray-500" />
            )}
            <span className="text-[10px] uppercase font-bold tracking-widest mt-2 text-gray-400">
              {isListening ? "Listening" : isSpeaking ? "Speaking" : "Tap to Speak"}
            </span>
          </div>
        </div>
        <p className="text-[11px] text-center text-text-muted mt-1 px-4 leading-normal">
          Suggest: <span className="text-cyan-400 cursor-pointer" onClick={() => handleCommandSubmit("Navigate to ACSIA Technologies")}>"Navigate to ACSIA"</span>, <span className="text-cyan-400 cursor-pointer" onClick={() => handleCommandSubmit("Run diagnostics")}>"Run diagnostics"</span> or <span className="text-cyan-400 cursor-pointer" onClick={() => handleCommandSubmit("Set sport drive mode")}>"Set sport mode"</span>
        </p>
      </div>

      {/* Cyber Chat Messages Logs */}
      <div className="flex-1 overflow-y-auto min-h-[160px] flex flex-col gap-3 pr-1 rounded bg-[#020617] bg-opacity-60 p-3 border border-white border-opacity-5">
        {messages.map((msg, index) => (
          <div 
            key={index}
            className={`flex flex-col max-w-[85%] ${msg.sender === 'driver' ? 'self-end items-end' : 'self-start items-start'}`}
          >
            <div className="flex items-center gap-1.5 mb-0.5">
              <span className={`text-[10px] font-bold tracking-wider uppercase ${msg.sender === 'driver' ? 'text-purple-400' : 'text-cyan-400'}`}>
                {msg.sender === 'driver' ? 'DRIVER' : 'AURA AI'}
              </span>
              <span className="text-[9px] text-text-muted">{msg.time}</span>
            </div>
            <div 
              className={`p-2.5 rounded-lg text-sm leading-relaxed ${
                msg.sender === 'driver' 
                  ? 'bg-purple-900 bg-opacity-30 border border-purple-500 border-opacity-35 text-purple-100 rounded-tr-none' 
                  : 'bg-cyan-900 bg-opacity-20 border border-cyan-500 border-opacity-25 text-cyan-50 rounded-tl-none'
              }`}
            >
              {msg.text}
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Interactive Command Input Box */}
      <form 
        onSubmit={(e) => { e.preventDefault(); handleCommandSubmit(inputVal); }}
        className="flex gap-2"
      >
        <input 
          type="text" 
          value={inputVal}
          onChange={(e) => setInputVal(e.target.value)}
          placeholder="Command Aura via text or speech..."
          className="flex-1 bg-black bg-opacity-40 border border-white border-opacity-10 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 font-medium"
        />
        <button 
          type="submit" 
          className="btn-cyber btn-cyber-active p-2 rounded-lg"
          title="Send Text Command"
        >
          <Send size={16} />
        </button>
      </form>

    </div>
  );
};
