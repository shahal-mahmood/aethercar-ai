import { useState, useEffect } from 'react';
import { CockpitDashboard } from './components/CockpitDashboard';
import { VoiceCopilot } from './components/VoiceCopilot';
import { DeveloperConsole } from './components/DeveloperConsole';
import type { VehicleState } from './utils/aiEngine';
import { Gauge, Code, Split, Cpu, Wifi, Battery, Calendar, Settings, X, Key } from 'lucide-react';

function App() {
  // 1. Centralized vehicle telematics state
  const [vehicleState, setVehicleState] = useState<VehicleState>({
    speed: 0,
    rpm: 800,
    batterySoc: 88,
    batteryTemp: 34,
    cabinTemp: 22,
    headlights: false,
    hazardLights: false,
    driveMode: 'Comfort',
    autonomousMode: false,
    diagnosticStatus: 'Nominal',
    activeFaults: [],
    gpsTarget: '',
    gpsEta: 0
  });

  // 2. Active Screen Layout mode: 'COCKPIT' | 'DEVELOPER' | 'SPLIT'
  const [layoutMode, setLayoutMode] = useState<'COCKPIT' | 'DEVELOPER' | 'SPLIT'>('SPLIT');
  
  // 3. Slide-out Settings control
  const [showSettings, setShowSettings] = useState(false);
  const [geminiApiKey, setGeminiApiKey] = useState(() => localStorage.getItem('AETHERCAR_API_KEY') || '');

  // 4. System activity log stream
  const [systemLogs, setSystemLogs] = useState<string[]>([
    "SYS: AetherCar OS V2.0 Boot completed.",
    "SYS: All 18 powertrain electronic control units (ECUs) nominal.",
    "SYS: CAN Gateway online (120 Ohm termination active).",
    "SYS: Ready for connected-car voice controls..."
  ]);

  const addSystemLog = (log: string) => {
    setSystemLogs(prev => {
      const next = [...prev, `${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })} - ${log}`];
      if (next.length > 30) return next.slice(1);
      return next;
    });
  };

  const handleSaveApiKey = (key: string) => {
    setGeminiApiKey(key);
    localStorage.setItem('AETHERCAR_API_KEY', key);
    addSystemLog(key ? "SYS: Gemini Live API key saved and loaded." : "SYS: Gemini Live API key cleared.");
  };

  // 5. State updater callback
  const handleStateUpdate = (updates: Partial<VehicleState>) => {
    setVehicleState(prev => ({ ...prev, ...updates }));
  };

  // 6. Dynamic clock
  const [timeStr, setTimeStr] = useState(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeStr(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    }, 10000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="min-h-screen flex flex-col gap-4 p-4 md:p-6 pb-8">
      
      {/* Premium Glassmorphic Header / Vehicle HUD Status Bar */}
      <header className="glass-panel glass-panel-neon p-4 flex items-center justify-between flex-wrap gap-4 select-none">
        
        {/* Left Side: Brand Logo & Cloud Status */}
        <div className="flex items-center gap-3">
          <div className="bg-gradient-to-tr from-cyan-500 to-purple-600 p-2 rounded-xl border border-white border-opacity-15 shadow-lg">
            <Cpu size={22} className="text-cyan-400" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h1 className="text-lg font-black tracking-wider text-white">AETHER<span className="text-cyan-400">CAR</span></h1>
              <span className="text-[9px] font-bold bg-cyan-950 text-cyan-400 px-1.5 py-0.5 rounded border border-cyan-800 uppercase tracking-widest">OS v2.0</span>
            </div>
            <div className="flex items-center gap-1 mt-0.5">
              <span className="pulse-indicator pulse-nominal shrink-0"></span>
              <span className="text-[9px] text-text-secondary uppercase tracking-widest font-semibold">ACSIA Trivandrum Cloud Sync: Active</span>
            </div>
          </div>
        </div>

        {/* Center: Layout Toggles & Settings Gear */}
        <div className="flex items-center gap-3">
          <nav className="flex bg-black bg-opacity-40 p-1 rounded-xl border border-white border-opacity-5">
            <button 
              onClick={() => setLayoutMode('COCKPIT')}
              className={`btn-cyber px-4 py-1.5 rounded-lg border-0 text-xs ${layoutMode === 'COCKPIT' ? 'btn-cyber-active' : ''}`}
              title="Show Driver Cockpit"
            >
              <Gauge size={12} />
              <span>Cockpit View</span>
            </button>
            <button 
              onClick={() => setLayoutMode('DEVELOPER')}
              className={`btn-cyber px-4 py-1.5 rounded-lg border-0 text-xs ${layoutMode === 'DEVELOPER' ? 'btn-cyber-active' : ''}`}
              title="Show Developer Console"
            >
              <Code size={12} />
              <span>Developer View</span>
            </button>
            <button 
              onClick={() => setLayoutMode('SPLIT')}
              className={`btn-cyber px-4 py-1.5 rounded-lg border-0 text-xs ${layoutMode === 'SPLIT' ? 'btn-cyber-active' : ''}`}
              title="Split Mode (Dual Screen)"
            >
              <Split size={12} />
              <span>Split Screen</span>
            </button>
          </nav>
          
          <button 
            onClick={() => setShowSettings(!showSettings)}
            className={`btn-cyber p-2 rounded-xl ${showSettings ? 'btn-cyber-active' : ''}`}
            title="Open AI settings"
          >
            <Settings size={14} className={showSettings ? "animate-spin" : ""} />
          </button>
        </div>

        {/* Right Side: Environment HUD */}
        <div className="flex items-center gap-5 text-sm">
          {/* Time & Weather */}
          <div className="text-right border-r border-white border-opacity-10 pr-4 hidden sm:block">
            <span className="text-xs font-bold text-white block">{timeStr}</span>
            <span className="text-[10px] text-text-secondary uppercase tracking-wider font-semibold">Trivandrum • 31°C Sunny</span>
          </div>

          {/* Telematics stats */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 text-text-secondary" title="Network status">
              <Wifi size={14} className="text-cyan-400" />
              <span className="text-[11px] font-bold" style={{ fontFamily: 'var(--font-code)' }}>5G LTE</span>
            </div>
            <div className="flex items-center gap-1.5 text-text-secondary" title="Vehicle Key Charge">
              <Battery size={14} className="text-emerald-400" />
              <span className="text-[11px] font-bold" style={{ fontFamily: 'var(--font-code)' }}>98%</span>
            </div>
          </div>
        </div>

      </header>

      {/* Slide-out Settings Config Panel */}
      {showSettings && (
        <div className="glass-panel glass-panel-neon p-5 flex flex-col gap-4 max-w-md mx-auto w-full border-purple-500 border-opacity-35 relative animate-fade-in z-50">
          <button 
            onClick={() => setShowSettings(false)}
            className="absolute top-4 right-4 text-text-muted hover:text-white cursor-pointer bg-transparent border-0"
          >
            <X size={16} />
          </button>
          
          <div className="flex items-center gap-2 border-b border-white border-opacity-5 pb-2">
            <Settings size={16} className="text-purple-400" />
            <h3 className="font-bold text-sm text-glow-violet text-purple-400">AETHERCAR AI GATEWAY CONTROL</h3>
          </div>

          <div className="flex flex-col gap-3">
            <span className="text-xs text-text-secondary font-semibold">Live Google Gemini Integration</span>
            <p className="text-[11px] text-text-muted leading-relaxed">
              Enter your Gemini API key to route connected-car command requests to the live LLM endpoint (`gemini-1.5-flash`). The AI parses context, triggers driving states, and controls HVAC/LEDs!
            </p>
            
            <div className="flex items-center gap-2 bg-black bg-opacity-40 border border-white border-opacity-10 rounded-lg p-2.5">
              <Key size={14} className="text-cyan-400" />
              <input 
                type="password"
                placeholder="Paste Gemini API Key..."
                value={geminiApiKey}
                onChange={(e) => handleSaveApiKey(e.target.value)}
                className="flex-1 bg-transparent text-xs text-white border-0 focus:outline-none font-mono"
              />
            </div>
            
            <div className="flex justify-between items-center text-[10px] mt-1.5">
              <span className="text-text-muted">
                Status: {geminiApiKey ? (
                  <span className="text-cyan-400 font-bold uppercase">Live API Gateway Active</span>
                ) : (
                  <span className="text-purple-400 font-bold uppercase">Local Rule Engine Active</span>
                )}
              </span>
              {geminiApiKey && (
                <button 
                  onClick={() => handleSaveApiKey('')}
                  className="text-red-400 hover:text-red-300 font-bold cursor-pointer bg-transparent border-0"
                >
                  Clear Key
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Main Dynamic Panel Layout */}
      <main className="flex-1 flex flex-col gap-5">
        
        {layoutMode === 'COCKPIT' && (
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-5 flex-1 items-stretch">
            <div className="flex flex-col">
              <CockpitDashboard vehicleState={vehicleState} />
            </div>
            <div>
              <VoiceCopilot 
                vehicleState={vehicleState} 
                onStateUpdate={handleStateUpdate}
                onAddLog={addSystemLog}
                geminiApiKey={geminiApiKey}
              />
            </div>
          </div>
        )}

        {layoutMode === 'DEVELOPER' && (
          <div className="flex-1">
            <DeveloperConsole 
              vehicleState={vehicleState} 
              onStateUpdate={handleStateUpdate}
              onAddLog={addSystemLog}
            />
          </div>
        )}

        {layoutMode === 'SPLIT' && (
          <div className="grid grid-cols-1 xl:grid-cols-[1fr_340px] gap-5 flex-1 items-stretch">
            
            {/* Top/Left side: Visual Telematics Cockpit HUD & Developer Injector */}
            <div className="flex flex-col gap-5">
              
              {/* Telematics display */}
              <div className="flex-1">
                <CockpitDashboard vehicleState={vehicleState} />
              </div>

              {/* Developer panel */}
              <div>
                <DeveloperConsole 
                  vehicleState={vehicleState} 
                  onStateUpdate={handleStateUpdate}
                  onAddLog={addSystemLog}
                />
              </div>

            </div>

            {/* Right side: Aura AI Voice Core Assistant */}
            <div className="flex flex-col">
              <VoiceCopilot 
                vehicleState={vehicleState} 
                onStateUpdate={handleStateUpdate}
                onAddLog={addSystemLog}
                geminiApiKey={geminiApiKey}
              />
            </div>

          </div>
        )}

      </main>

      {/* Subtle Premium Footer */}
      <footer className="flex justify-between items-center text-[10px] text-text-muted select-none border-t border-white border-opacity-5 pt-3 mt-2 font-medium flex-wrap gap-2">
        <div className="flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping"></span>
          <span>AURA FEED: <span className="text-cyan-400 font-mono font-medium">{systemLogs[systemLogs.length - 1]}</span></span>
        </div>
        <span>Designed for ACSIA Technologies R&D Showcase • Technopark Trivandrum</span>
        <span className="flex items-center gap-1">
          <Calendar size={10} /> {new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}
        </span>
      </footer>

    </div>
  );
}

export default App;
