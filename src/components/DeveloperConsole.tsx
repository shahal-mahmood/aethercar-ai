import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, AlertTriangle, Terminal, Cpu, Braces, Layers } from 'lucide-react';
import { generateCanHexFrame, getDiagnosticCodeInfo } from '../utils/aiEngine';
import type { VehicleState } from '../utils/aiEngine';

interface DeveloperConsoleProps {
  vehicleState: VehicleState;
  onStateUpdate: (updates: Partial<VehicleState>) => void;
  onAddLog: (log: string) => void;
}

// Low-level CAN DBC Database specifications representing automotive engineering schemas
const DBC_SCHEMA = [
  {
    msgId: '0x101',
    msgName: 'POWERTRAIN_TELEMETRY',
    dlc: 8,
    sender: 'ECU_POWERTRAIN',
    signals: [
      { name: 'SPEED_SIG', startBit: 0, bitLength: 16, byteOrder: 'Intel (LSB)', valueType: 'Unsigned', factor: 0.01, offset: 0, minVal: 0, maxVal: 220, unit: 'km/h', desc: 'Longitudinal vehicle velocity multiplied by 100.' },
      { name: 'RPM_SIG', startBit: 16, bitLength: 16, byteOrder: 'Intel (LSB)', valueType: 'Unsigned', factor: 1.0, offset: 0, minVal: 0, maxVal: 8000, unit: 'RPM', desc: 'Engine rotation cycles per minute.' },
      { name: 'SOC_SIG', startBit: 32, bitLength: 8, byteOrder: 'Intel (LSB)', valueType: 'Unsigned', factor: 1.0, offset: 0, minVal: 0, maxVal: 100, unit: '%', desc: 'BMS battery stack State of Charge percentage.' },
      { name: 'TEMP_SIG', startBit: 40, bitLength: 8, byteOrder: 'Intel (LSB)', valueType: 'Unsigned', factor: 1.0, offset: 0, minVal: 0, maxVal: 100, unit: '°C', desc: 'BMS thermal sensor core pack temperature.' }
    ],
    dbcText: `BO_ 257 POWERTRAIN_TELEMETRY: 8 ECU_POWERTRAIN\n SG_ SPEED_SIG : 0|16@1+ (0.01,0) [0|220] "km/h" ECU_COCKPIT\n SG_ RPM_SIG : 16|16@1+ (1,0) [0|8000] "RPM" ECU_COCKPIT\n SG_ SOC_SIG : 32|8@1+ (1,0) [0|100] "%" ECU_COCKPIT\n SG_ TEMP_SIG : 40|8@1+ (1,0) [0|100] "°C" ECU_COCKPIT`
  },
  {
    msgId: '0x205',
    msgName: 'CHASSIS_SENSORS',
    dlc: 8,
    sender: 'ECU_CHASSIS',
    signals: [
      { name: 'WHEEL_SPEED_LF', startBit: 0, bitLength: 16, byteOrder: 'Intel (LSB)', valueType: 'Unsigned', factor: 0.01, offset: 0, minVal: 0, maxVal: 220, unit: 'km/h', desc: 'Left Front digital speed frequency calculation.' },
      { name: 'ABS_FAULT_STATE', startBit: 16, bitLength: 8, byteOrder: 'Intel (LSB)', valueType: 'Unsigned', factor: 1.0, offset: 0, minVal: 0, maxVal: 255, unit: 'HEX', desc: 'ECU Brakes Anti-lock Braking System active error flags.' }
    ],
    dbcText: `BO_ 517 CHASSIS_SENSORS: 8 ECU_CHASSIS\n SG_ WHEEL_SPEED_LF : 0|16@1+ (0.01,0) [0|220] "km/h" ECU_COCKPIT\n SG_ ABS_FAULT_STATE : 16|8@1+ (1,0) [0|255] "HEX" ECU_COCKPIT`
  },
  {
    msgId: '0x310',
    msgName: 'BODY_GATEWAY',
    dlc: 8,
    sender: 'ECU_BODY',
    signals: [
      { name: 'CABIN_TEMP_SET', startBit: 0, bitLength: 8, byteOrder: 'Intel (LSB)', valueType: 'Unsigned', factor: 1.0, offset: 0, minVal: 16, maxVal: 28, unit: '°C', desc: 'HVAC cabin target temperature setting.' }
    ],
    dbcText: `BO_ 784 BODY_GATEWAY: 8 ECU_BODY\n SG_ CABIN_TEMP_SET : 0|8@1+ (1,0) [16|28] "°C" ECU_COCKPIT`
  }
];

export const DeveloperConsole: React.FC<DeveloperConsoleProps> = ({
  vehicleState,
  onStateUpdate,
  onAddLog
}) => {
  const [isStreaming, setIsStreaming] = useState(true);
  const [canLog, setCanLog] = useState<string[]>([]);
  const [selectedDtc, setSelectedDtc] = useState<string>('P0300');
  
  // New Upgrades State
  const [lilaTab, setLilaTab] = useState<'DTC' | 'DBC'>('DTC');
  const [selectedDbcId, setSelectedDbcId] = useState<string>('0x101');

  const [pedalInput, setPedalInput] = useState(0);
  const [brakeInput, setBrakeInput] = useState(0);
  const canEndRef = useRef<HTMLDivElement>(null);
  
  const activeDtcInfo = getDiagnosticCodeInfo(selectedDtc);
  const activeDbcInfo = DBC_SCHEMA.find(d => d.msgId === selectedDbcId);

  // Generate Rapid CAN Hex Log Stream
  useEffect(() => {
    if (!isStreaming) return;

    let aliveCounter = 0;
    const interval = setInterval(() => {
      aliveCounter++;
      
      // Powertrain frame
      const frame1 = generateCanHexFrame(0x101, vehicleState, aliveCounter);
      // Chassis frame
      const frame2 = generateCanHexFrame(0x205, vehicleState, aliveCounter);
      // Body frame
      const frame3 = generateCanHexFrame(0x310, vehicleState, aliveCounter);

      setCanLog(prev => {
        const next = [...prev, frame1, frame2, frame3];
        if (next.length > 50) return next.slice(next.length - 50); // cap size
        return next;
      });
    }, 250); // 4Hz scroll frequency

    return () => clearInterval(interval);
  }, [isStreaming, vehicleState]);

  // Scroll CAN log to bottom
  useEffect(() => {
    canEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [canLog]);

  // Adjust speeds based on pedal and brake inputs
  useEffect(() => {
    if (vehicleState.autonomousMode) return; // Autopilot handles speed

    const interval = setInterval(() => {
      let currentSpeed = vehicleState.speed;
      let currentRpm = vehicleState.rpm;

      if (pedalInput > 0) {
        // Accelerating
        const maxSpeedForPedal = (pedalInput / 100) * 180;
        if (currentSpeed < maxSpeedForPedal) {
          currentSpeed += 2.5;
          currentRpm = 1000 + (currentSpeed / 180) * 4500;
        } else {
          // Decay speed slightly
          currentSpeed = Math.max(0, currentSpeed - 0.2);
          currentRpm = Math.max(1000, currentRpm - 10);
        }
      } else if (brakeInput > 0) {
        // Braking
        currentSpeed = Math.max(0, currentSpeed - (brakeInput / 100) * 8);
        currentRpm = Math.max(800, currentRpm - (brakeInput / 100) * 150);
      } else {
        // Deceleration friction
        currentSpeed = Math.max(0, currentSpeed - 0.5);
        currentRpm = Math.max(800, currentRpm - 20);
      }

      onStateUpdate({
        speed: currentSpeed,
        rpm: currentRpm,
        // Slowly deplete battery based on speed
        batterySoc: currentSpeed > 0 
          ? Math.max(1, vehicleState.batterySoc - 0.005) 
          : vehicleState.batterySoc,
        // Battery temp updates slightly
        batteryTemp: currentSpeed > 100 
          ? Math.min(65, vehicleState.batteryTemp + 0.1)
          : Math.max(25, vehicleState.batteryTemp - 0.05)
      });
    }, 100);

    return () => clearInterval(interval);
  }, [pedalInput, brakeInput, vehicleState.speed, vehicleState.autonomousMode]);

  // Inject a specific Fault Code
  const injectFault = (code: string) => {
    if (code === 'NONE') {
      onStateUpdate({
        diagnosticStatus: 'Nominal',
        activeFaults: []
      });
      onAddLog("CAN Gateway: Clear Diagnostic Commands sent. Fault codes reset.");
    } else {
      onStateUpdate({
        diagnosticStatus: 'Critical',
        activeFaults: [code]
      });
      setSelectedDtc(code);
      onAddLog(`CAN INJECT: Node ECU-Powertrain raised fault indicator ${code}`);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 h-full">

      {/* Left Column: Real-Time CAN Bus & DBC Signal Injectors */}
      <div className="flex flex-col gap-4">
        
        {/* Real-time CAN bus hex monitor */}
        <div className="glass-panel p-4 flex flex-col flex-1 min-h-[300px]">
          <div className="flex items-center justify-between border-b border-white border-opacity-5 pb-2 mb-3">
            <div className="flex items-center gap-1.5">
              <Terminal size={14} className="text-cyan-400 animate-pulse" />
              <span className="text-xs font-bold uppercase tracking-wider text-glow-cyan text-cyan-400">CAN Network Hex Monitor</span>
            </div>
            <button 
              onClick={() => setIsStreaming(!isStreaming)}
              className={`btn-cyber p-1 px-3.5 text-xs ${isStreaming ? 'btn-cyber-active' : ''}`}
            >
              {isStreaming ? <Pause size={10} /> : <Play size={10} />}
              <span className="ml-1">{isStreaming ? "Streaming" : "Paused"}</span>
            </button>
          </div>

          {/* Raw Log Terminal */}
          <div className="flex-1 terminal-stream p-3 font-mono overflow-y-auto leading-relaxed max-h-[220px]">
            {canLog.map((frame, index) => (
              <div key={index} className="flex gap-2">
                <span className="text-[10px] text-text-muted">[{index.toString().padStart(2, '0')}]</span>
                <span className={
                  frame.includes('0x101') ? 'text-cyan-400' :
                  frame.includes('0x205') ? 'text-purple-400' : 'text-emerald-400'
                }>{frame}</span>
              </div>
            ))}
            <div ref={canEndRef} />
          </div>
          <span className="text-[10px] text-text-muted mt-2">DBC signal IDs: Powertrain (0x101), Steering/ABS (0x205), Cabin Body (0x310)</span>
        </div>

        {/* DBC Parameter Controller & Signal Injectors */}
        <div className="glass-panel p-4">
          <div className="flex items-center border-b border-white border-opacity-5 pb-2 mb-3 gap-1.5">
            <Cpu size={14} className="text-purple-400" />
            <span className="text-xs font-bold uppercase tracking-wider text-glow-violet text-purple-400">Signal Controllers & Injectors</span>
          </div>

          <div className="flex flex-col gap-4">
            
            {/* Acceleration Pedal */}
            <div>
              <div className="flex justify-between text-xs font-medium mb-1.5">
                <span className="text-text-secondary">DBC_PEDAL_INPUT (CAN ID: 0x101)</span>
                <span className="text-cyan-400 font-bold">{pedalInput}%</span>
              </div>
              <input 
                type="range" 
                min="0" 
                max="100" 
                value={pedalInput} 
                disabled={vehicleState.autonomousMode}
                onChange={(e) => {
                  setPedalInput(parseInt(e.target.value, 10));
                  setBrakeInput(0);
                }}
                className="w-full accent-cyan-500 bg-black bg-opacity-40 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            {/* Brake Cylinder Pressure */}
            <div>
              <div className="flex justify-between text-xs font-medium mb-1.5">
                <span className="text-text-secondary">DBC_BRAKE_PRESSURE (CAN ID: 0x205)</span>
                <span className="text-purple-400 font-bold">{brakeInput}%</span>
              </div>
              <input 
                type="range" 
                min="0" 
                max="100" 
                value={brakeInput} 
                disabled={vehicleState.autonomousMode}
                onChange={(e) => {
                  setBrakeInput(parseInt(e.target.value, 10));
                  setPedalInput(0);
                }}
                className="w-full accent-purple-500 bg-black bg-opacity-40 h-1.5 rounded-lg appearance-none cursor-pointer"
              />
            </div>

            {/* Diagnostic Trouble Code Error Injector */}
            <div className="border-t border-white border-opacity-5 pt-3">
              <span className="text-xs font-semibold text-text-secondary block mb-2">OBD-II DTC Fault Code Node Injector</span>
              <div className="grid grid-cols-5 gap-1.5">
                {['NONE', 'P0300', 'U0100', 'C0034', 'P0A80'].map(code => {
                  const isActive = code === 'NONE' 
                    ? vehicleState.activeFaults.length === 0 
                    : vehicleState.activeFaults.includes(code);
                  return (
                    <button
                      key={code}
                      onClick={() => injectFault(code)}
                      className={`p-1.5 text-[10px] font-bold rounded tracking-wide border cursor-pointer transition-all ${
                        isActive 
                          ? code === 'NONE' 
                            ? 'bg-emerald-950 border-emerald-500 text-emerald-400 font-bold' 
                            : 'bg-red-950 border-red-500 text-red-400 font-bold'
                          : 'bg-black bg-opacity-30 border-white border-opacity-5 text-text-muted hover:border-white hover:border-opacity-20 hover:text-white'
                      }`}
                    >
                      {code}
                    </button>
                  );
                })}
              </div>
            </div>

          </div>
        </div>

      </div>

      {/* Right Column: Lila tab interface (DTC diagnostic & CAN DBC Schema) */}
      <div className="glass-panel p-4 flex flex-col min-h-[460px]">
        
        {/* Lila Header with Tabs */}
        <div className="flex items-center justify-between border-b border-white border-opacity-5 pb-2 mb-4 flex-wrap gap-2">
          <div className="flex items-center gap-1">
            <Layers size={14} className="text-purple-400" />
            <span className="text-xs font-bold uppercase tracking-wider text-glow-violet text-purple-400">LILA ANALYZER</span>
          </div>
          
          {/* Sub-tab selectors */}
          <div className="flex bg-black bg-opacity-50 p-0.5 rounded border border-white border-opacity-5">
            <button 
              onClick={() => setLilaTab('DTC')}
              className={`px-3 py-1 text-[10px] font-bold uppercase rounded border-0 cursor-pointer transition-all ${
                lilaTab === 'DTC' ? 'bg-purple-900 bg-opacity-40 text-purple-400' : 'text-text-muted'
              }`}
            >
              DTC Specs
            </button>
            <button 
              onClick={() => setLilaTab('DBC')}
              className={`px-3 py-1 text-[10px] font-bold uppercase rounded border-0 cursor-pointer transition-all ${
                lilaTab === 'DBC' ? 'bg-purple-900 bg-opacity-40 text-purple-400' : 'text-text-muted'
              }`}
            >
              CAN DBC
            </button>
          </div>
        </div>

        {/* LILA Tab 1: DTC Diagnostics */}
        {lilaTab === 'DTC' && (
          <div className="flex flex-col gap-3 flex-1 overflow-y-auto pr-1">
            
            <div className="flex items-center justify-between bg-black bg-opacity-20 p-2 rounded border border-white border-opacity-5 mb-1">
              <span className="text-[10px] font-semibold text-text-secondary uppercase">Active Signal Diagnostic:</span>
              <select 
                value={selectedDtc}
                onChange={(e) => setSelectedDtc(e.target.value)}
                className="bg-black bg-opacity-40 border border-white border-opacity-10 rounded text-[11px] text-white p-1 focus:outline-none focus:border-cyan-500 font-medium cursor-pointer"
              >
                <option value="P0300">P0300 (Powertrain)</option>
                <option value="U0100">U0100 (Gateway Network)</option>
                <option value="C0034">C0034 (ADAS/ABS)</option>
                <option value="P0A80">P0A80 (BMS Thermal)</option>
              </select>
            </div>

            {activeDtcInfo ? (
              <div className="flex flex-col gap-3">
                <div className="grid grid-cols-3 gap-2">
                  <div className="bg-[#0b0f19] p-2 rounded border border-white border-opacity-5 text-center">
                    <span className="text-[9px] text-text-muted block font-semibold uppercase tracking-wider">Severity</span>
                    <span className={`text-[11px] font-bold uppercase ${
                      activeDtcInfo.severity === 'Critical' ? 'text-red-500' : 'text-amber-500'
                    }`}>{activeDtcInfo.severity}</span>
                  </div>
                  <div className="bg-[#0b0f19] p-2 rounded border border-white border-opacity-5 text-center">
                    <span className="text-[9px] text-text-muted block font-semibold uppercase tracking-wider">ASIL Rating</span>
                    <span className="text-[11px] text-glow-violet text-purple-400 font-bold">{activeDtcInfo.asil}</span>
                  </div>
                  <div className="bg-[#0b0f19] p-2 rounded border border-white border-opacity-5 text-center">
                    <span className="text-[9px] text-text-muted block font-semibold uppercase tracking-wider">Signals</span>
                    <span className="text-[10px] text-cyan-400 font-bold block truncate">{activeDtcInfo.canSignals[0]}</span>
                  </div>
                </div>

                <div className="bg-black bg-opacity-40 p-2.5 rounded border border-white border-opacity-5">
                  <span className="text-[10px] text-text-secondary font-bold uppercase block mb-1">Fault Description</span>
                  <p className="text-xs text-text-secondary leading-relaxed font-medium">{activeDtcInfo.description}</p>
                </div>

                <div className="bg-black bg-opacity-40 p-2.5 rounded border border-white border-opacity-5">
                  <span className="text-[10px] text-text-secondary font-bold uppercase block mb-1">Diagnostic Procedures</span>
                  <ul className="list-disc list-inside text-xs text-text-secondary flex flex-col gap-1.5 font-medium pl-1">
                    {activeDtcInfo.diagnosticSteps.map((step, index) => (
                      <li key={index} className="leading-snug">{step}</li>
                    ))}
                  </ul>
                </div>

                <div className="bg-purple-950 bg-opacity-10 border border-purple-500 border-opacity-20 p-2.5 rounded flex gap-2 items-start">
                  <AlertTriangle size={14} className="text-purple-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-[9px] font-bold text-purple-400 uppercase tracking-widest block">ASPICE & ISO 26262 Requirements</span>
                    <p className="text-[11px] text-purple-200 mt-0.5 leading-normal font-medium">{activeDtcInfo.aspiceTask}</p>
                  </div>
                </div>

                <div className="flex flex-col mt-1">
                  <div className="flex items-center gap-1.5 mb-1.5">
                    <Braces size={12} className="text-emerald-400" />
                    <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wide">MISRA-C:2012 Safe Decoder Code</span>
                  </div>
                  <pre className="bg-black bg-opacity-50 text-[10px] text-emerald-300 p-3 rounded font-mono border border-emerald-500 border-opacity-15 overflow-x-auto whitespace-pre leading-relaxed select-all">
                    {activeDtcInfo.misraCode}
                  </pre>
                </div>
              </div>
            ) : (
              <div className="flex-1 flex items-center justify-center text-text-muted text-xs">
                Awaiting active DTC signal...
              </div>
            )}
          </div>
        )}

        {/* LILA Tab 2: CAN DBC Schema Viewer */}
        {lilaTab === 'DBC' && (
          <div className="flex flex-col gap-3 flex-1 overflow-y-auto pr-1">
            
            <div className="flex items-center justify-between bg-black bg-opacity-20 p-2 rounded border border-white border-opacity-5 mb-1">
              <span className="text-[10px] font-semibold text-text-secondary uppercase">Active CAN ID Frame:</span>
              <select 
                value={selectedDbcId}
                onChange={(e) => setSelectedDbcId(e.target.value)}
                className="bg-black bg-opacity-40 border border-white border-opacity-10 rounded text-[11px] text-white p-1 focus:outline-none focus:border-cyan-500 font-medium cursor-pointer"
              >
                <option value="0x101">0x101 (Powertrain Telemetry)</option>
                <option value="0x205">0x205 (Chassis ABS Sensors)</option>
                <option value="0x310">0x310 (Body Cabin Climate)</option>
              </select>
            </div>

            {activeDbcInfo ? (
              <div className="flex flex-col gap-3">
                <div className="grid grid-cols-2 gap-2">
                  <div className="bg-[#0b0f19] p-2 rounded border border-white border-opacity-5 text-center">
                    <span className="text-[9px] text-text-muted block font-semibold uppercase tracking-wider">Msg Name</span>
                    <span className="text-[10px] text-cyan-400 font-bold">{activeDbcInfo.msgName}</span>
                  </div>
                  <div className="bg-[#0b0f19] p-2 rounded border border-white border-opacity-5 text-center">
                    <span className="text-[9px] text-text-muted block font-semibold uppercase tracking-wider">Source Node</span>
                    <span className="text-[10px] text-purple-400 font-bold">{activeDbcInfo.sender}</span>
                  </div>
                </div>

                {/* Signals Table */}
                <div className="bg-black bg-opacity-40 p-2 rounded border border-white border-opacity-5 overflow-x-auto">
                  <span className="text-[10px] text-text-secondary font-bold uppercase block mb-1.5">DBC Signal Databases Mapping</span>
                  <table className="w-full text-[10px] text-left border-collapse">
                    <thead>
                      <tr className="border-b border-white border-opacity-10 text-text-secondary">
                        <th className="py-1">Signal</th>
                        <th className="py-1">Start</th>
                        <th className="py-1">Length</th>
                        <th className="py-1">Factor</th>
                        <th className="py-1">Unit</th>
                      </tr>
                    </thead>
                    <tbody>
                      {activeDbcInfo.signals.map((sig, index) => (
                        <tr key={index} className="border-b border-white border-opacity-5 hover:bg-white hover:bg-opacity-5">
                          <td className="py-1.5 font-bold text-white" title={sig.desc}>{sig.name}</td>
                          <td className="py-1.5 font-mono text-cyan-400">{sig.startBit}</td>
                          <td className="py-1.5 font-mono">{sig.bitLength}</td>
                          <td className="py-1.5 font-mono">{sig.factor}</td>
                          <td className="py-1.5 font-semibold text-purple-400">{sig.unit}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Raw Vector DBC Syntax Block */}
                <div className="flex flex-col mt-1">
                  <div className="flex items-center gap-1.5 mb-1.5">
                    <Braces size={12} className="text-emerald-400" />
                    <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wide">Vector .DBC Signal Definition Code</span>
                  </div>
                  <pre className="bg-black bg-opacity-50 text-[10px] text-cyan-300 p-3 rounded font-mono border border-cyan-500 border-opacity-15 overflow-x-auto whitespace-pre leading-relaxed select-all">
                    {activeDbcInfo.dbcText}
                  </pre>
                </div>
              </div>
            ) : null}
          </div>
        )}

      </div>

    </div>
  );
};
