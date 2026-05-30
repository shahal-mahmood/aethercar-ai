import React, { useEffect, useRef, useState } from 'react';
import { Compass, Navigation, Cpu } from 'lucide-react';
import type { VehicleState } from '../utils/aiEngine';

interface CockpitDashboardProps {
  vehicleState: VehicleState;
}

export const CockpitDashboard: React.FC<CockpitDashboardProps> = ({ vehicleState }) => {
  const adasCanvasRef = useRef<HTMLCanvasElement>(null);
  const gpsCanvasRef = useRef<HTMLCanvasElement>(null);
  const [gpsProgress, setGpsProgress] = useState(0);

  const speedMax = 220;

  // 1. ADAS Canvas Lane and Bounding Box Simulator
  useEffect(() => {
    const canvas = adasCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animFrameId: number;
    let time = 0;

    // Simulated other vehicle positions
    let carY1 = -50;
    let carY2 = -180;
    const carX1 = 160; // right lane
    const carX2 = 80;  // left lane

    const drawAdas = () => {
      time += 0.05;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Draw background sky/road grid
      ctx.fillStyle = '#05070e';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Horizon line
      const horizonY = 50;

      // Draw road perspective
      ctx.fillStyle = '#0b0f19';
      ctx.beginPath();
      ctx.moveTo(110, horizonY);
      ctx.lineTo(190, horizonY);
      ctx.lineTo(280, canvas.height);
      ctx.lineTo(20, canvas.height);
      ctx.closePath();
      ctx.fill();

      // Road lines sweeping downwards
      const dashOffset = (time * 15) % 40;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
      ctx.lineWidth = 2;

      // Outer lanes
      ctx.beginPath();
      ctx.moveTo(110, horizonY); ctx.lineTo(20, canvas.height);
      ctx.moveTo(190, horizonY); ctx.lineTo(280, canvas.height);
      ctx.stroke();

      // Center divider dash lines
      ctx.strokeStyle = '#ffffff';
      ctx.setLineDash([10, 15]);
      ctx.lineDashOffset = -dashOffset;
      ctx.beginPath();
      ctx.moveTo(150, horizonY);
      ctx.lineTo(150, canvas.height);
      ctx.stroke();
      ctx.setLineDash([]); // Reset

      // Active ADAS Lane Assist Overlay (Glowing safe corridor)
      ctx.fillStyle = vehicleState.autonomousMode 
        ? 'rgba(0, 240, 255, 0.06)' 
        : 'rgba(16, 185, 129, 0.04)';
      ctx.beginPath();
      ctx.moveTo(130, horizonY);
      ctx.lineTo(170, horizonY);
      ctx.lineTo(240, canvas.height);
      ctx.lineTo(60, canvas.height);
      ctx.closePath();
      ctx.fill();

      // Glowing Lane Assist Boundaries
      ctx.strokeStyle = vehicleState.autonomousMode ? '#00f0ff' : '#10b981';
      ctx.lineWidth = vehicleState.autonomousMode ? 2.5 : 1.5;
      ctx.shadowBlur = vehicleState.autonomousMode ? 8 : 2;
      ctx.shadowColor = vehicleState.autonomousMode ? '#00f0ff' : '#10b981';
      
      ctx.beginPath();
      ctx.moveTo(130, horizonY); ctx.lineTo(60, canvas.height);
      ctx.moveTo(170, horizonY); ctx.lineTo(240, canvas.height);
      ctx.stroke();
      
      ctx.shadowBlur = 0; // Reset shadow

      // Draw obstacle cars
      carY1 += vehicleState.speed > 0 ? 0.8 : 0.1;
      carY2 += vehicleState.speed > 0 ? 1.2 : 0.2;
      if (carY1 > canvas.height + 40) carY1 = -40;
      if (carY2 > canvas.height + 40) carY2 = -120;

      // Draw Car 1 (Right Lane)
      if (carY1 > horizonY) {
        const scale = (carY1 - horizonY) / (canvas.height - horizonY);
        const w = 24 * scale + 12;
        const h = 18 * scale + 8;
        const x = horizonY + (carX1 - 150) * scale + 100;

        ctx.fillStyle = '#3b82f6';
        ctx.fillRect(x - w / 2, carY1 - h, w, h);

        // Bounding box (ADAS detection)
        ctx.strokeStyle = '#a855f7';
        ctx.lineWidth = 1;
        ctx.strokeRect(x - w / 2 - 4, carY1 - h - 4, w + 8, h + 8);

        // Distance indicator text
        ctx.fillStyle = '#a855f7';
        ctx.font = '7px JetBrains Mono';
        const dist = Math.round(70 - scale * 55);
        ctx.fillText(`ID_01: ${dist}m`, x - w / 2 - 4, carY1 - h - 8);
      }

      // Draw Car 2 (Left Lane)
      if (carY2 > horizonY) {
        const scale = (carY2 - horizonY) / (canvas.height - horizonY);
        const w = 24 * scale + 12;
        const h = 18 * scale + 8;
        const x = horizonY + (carX2 - 150) * scale + 100;

        ctx.fillStyle = '#ef4444';
        ctx.fillRect(x - w / 2, carY2 - h, w, h);

        // Collision Warning for close items
        const isClose = carY2 > canvas.height * 0.6;
        ctx.strokeStyle = isClose ? '#ef4444' : '#10b981';
        ctx.lineWidth = isClose ? 2 : 1;
        
        if (isClose && vehicleState.autonomousMode) {
          // Autonomous collision warning glow
          ctx.shadowBlur = 6;
          ctx.shadowColor = '#ef4444';
        }
        ctx.strokeRect(x - w / 2 - 4, carY2 - h - 4, w + 8, h + 8);
        ctx.shadowBlur = 0;

        ctx.fillStyle = isClose ? '#ef4444' : '#10b981';
        ctx.font = '7px JetBrains Mono';
        const dist = Math.round(90 - scale * 75);
        ctx.fillText(`ID_02: ${dist}m ${isClose ? 'WARN' : 'OK'}`, x - w / 2 - 4, carY2 - h - 8);
      }

      // Dashboard safety notification alerts in ADAS View
      if (vehicleState.diagnosticStatus === 'Critical') {
        ctx.fillStyle = 'rgba(239, 68, 68, 0.08)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2;
        ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);
        
        ctx.fillStyle = '#ef4444';
        ctx.font = 'bold 9px Outfit';
        ctx.textAlign = 'center';
        ctx.fillText("ACTIVE CRITICAL DTC ALERT", canvas.width / 2, 22);
      }

      animFrameId = requestAnimationFrame(drawAdas);
    };

    drawAdas();
    return () => cancelAnimationFrame(animFrameId);
  }, [vehicleState]);

  // 2. Dynamic Trivandrum GPS Path Simulator (Technopark NH66)
  useEffect(() => {
    const canvas = gpsCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animFrameId: number;
    let t = 0;

    // Coordinates representing NH66 curve from Airport to Technopark
    const path = [
      { x: 30, y: 155 },   // Trivandrum Airport (Start)
      { x: 80, y: 140 },   // Enchakkal Junction
      { x: 120, y: 125 },  // Lulu Mall Junction
      { x: 170, y: 95 },   // Kazhakootam Bypass
      { x: 230, y: 75 },   // Technopark Main Phase 1 Gate
      { x: 270, y: 35 }    // ACSIA Technologies HQ Phase 3 (End)
    ];

    const drawGps = () => {
      t += vehicleState.speed > 0 ? 0.002 : 0.0002;
      const progress = (t % 1);
      setGpsProgress(progress);

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Grid background
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
      ctx.lineWidth = 1;
      const gridSize = 20;
      for (let x = 0; x < canvas.width; x += gridSize) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
      }
      for (let y = 0; y < canvas.height; y += gridSize) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
      }

      // Draw route line
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(path[0].x, path[0].y);
      for (let i = 1; i < path.length; i++) {
        ctx.lineTo(path[i].x, path[i].y);
      }
      ctx.stroke();

      // Highlight active computed progress path
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 4;
      ctx.shadowBlur = 6;
      ctx.shadowColor = '#00f0ff';
      
      ctx.beginPath();
      ctx.moveTo(path[0].x, path[0].y);
      
      // Calculate current location along the piecewise path segments
      const segmentCount = path.length - 1;
      const scaledProgress = progress * segmentCount;
      const currentSegment = Math.floor(scaledProgress);
      const segmentPct = scaledProgress - currentSegment;

      for (let i = 0; i <= currentSegment; i++) {
        if (i === currentSegment && i < segmentCount) {
          const start = path[i];
          const end = path[i+1];
          const curX = start.x + (end.x - start.x) * segmentPct;
          const curY = start.y + (end.y - start.y) * segmentPct;
          ctx.lineTo(curX, curY);
        } else {
          ctx.lineTo(path[i].x, path[i].y);
        }
      }
      ctx.stroke();
      ctx.shadowBlur = 0; // Reset

      // Draw Landmarks
      ctx.font = '8px Outfit';
      ctx.fillStyle = '#6b7280';
      ctx.fillText("Airport (TRV)", 20, 170);
      ctx.fillText("Lulu Mall", 100, 140);
      ctx.fillText("Kazhakootam", 155, 85);
      
      // Draw ACSIA Destination Pin
      const dest = path[path.length - 1];
      ctx.fillStyle = '#a855f7';
      ctx.shadowBlur = 10;
      ctx.shadowColor = '#a855f7';
      ctx.beginPath();
      ctx.arc(dest.x, dest.y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#f3f4f6';
      ctx.fillText("ACSIA HQ (Technopark)", dest.x - 70, dest.y - 10);

      // Draw Simulated Connected Car (Position Marker)
      if (currentSegment < segmentCount) {
        const start = path[currentSegment];
        const end = path[currentSegment + 1];
        const carX = start.x + (end.x - start.x) * segmentPct;
        const carY = start.y + (end.y - start.y) * segmentPct;

        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#00f0ff';
        ctx.lineWidth = 1.5;
        ctx.shadowBlur = 12;
        ctx.shadowColor = '#00f0ff';
        
        ctx.beginPath();
        ctx.arc(carX, carY, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;
      }

      animFrameId = requestAnimationFrame(drawGps);
    };

    drawGps();
    return () => cancelAnimationFrame(animFrameId);
  }, [vehicleState]);

  return (
    <div className="flex flex-col gap-5 h-full">

      {/* Top Telematics HUD panel */}
      <div className="grid grid-cols-3 gap-4">
        
        {/* Drive Info */}
        <div className="glass-panel p-3.5 flex flex-col justify-center">
          <span className="text-[10px] text-text-secondary uppercase font-semibold tracking-wider">DRIVE SYSTEM</span>
          <span className="text-xl font-bold text-glow-cyan text-cyan-400 mt-1">{vehicleState.driveMode} MODE</span>
          <span className="text-[10px] text-text-muted mt-0.5">Throttle response calibrated</span>
        </div>

        {/* GPS Waypoint */}
        <div className="glass-panel p-3.5 flex flex-col justify-center">
          <span className="text-[10px] text-text-secondary uppercase font-semibold tracking-wider flex items-center gap-1">
            <Navigation size={10} className="text-purple-400" /> NAV STATION
          </span>
          <span className="text-sm font-bold text-white truncate mt-1">
            {vehicleState.gpsTarget || "Ready for Target"}
          </span>
          <span className="text-[10px] text-text-muted mt-0.5">
            {vehicleState.gpsTarget ? `${vehicleState.gpsEta} mins remaining` : "Awaiting pathing commands"}
          </span>
        </div>

        {/* Diagnostic Integrity */}
        <div className="glass-panel p-3.5 flex flex-col justify-center">
          <span className="text-[10px] text-text-secondary uppercase font-semibold tracking-wider">VEHICLE INTEGRITY</span>
          <div className="flex items-center gap-1.5 mt-1">
            <span className={`pulse-indicator ${
              vehicleState.diagnosticStatus === 'Nominal' ? 'pulse-nominal' :
              vehicleState.diagnosticStatus === 'Warning' ? 'pulse-warning' : 'pulse-critical'
            }`}></span>
            <span className={`text-sm font-bold uppercase ${
              vehicleState.diagnosticStatus === 'Nominal' ? 'text-emerald-400' :
              vehicleState.diagnosticStatus === 'Warning' ? 'text-amber-500' : 'text-red-500'
            }`}>
              {vehicleState.diagnosticStatus}
            </span>
          </div>
          <span className="text-[10px] text-text-muted mt-0.5">
            {vehicleState.activeFaults.length > 0 ? `${vehicleState.activeFaults.length} Active DTCs` : "Systems Fully Clean"}
          </span>
        </div>

      </div>

      {/* Speedometer & Energy Gauges (Rendered via high-quality SVG) */}
      <div className="glass-panel p-5 grid grid-cols-2 justify-items-center items-center gap-4">
        
        {/* Speedometer */}
        <div className="flex flex-col items-center">
          <div className="gauge-container">
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
              {/* Back track */}
              <circle cx="50" cy="50" r="42" fill="transparent" stroke="rgba(255,255,255,0.05)" strokeWidth="6" strokeDasharray="197 264" strokeLinecap="round" />
              {/* Colored active speed track */}
              <circle 
                cx="50" cy="50" r="42" fill="transparent" 
                stroke={vehicleState.driveMode === 'Track' ? 'url(#grad-track)' : 'url(#grad-cyan)'} 
                strokeWidth="6" 
                strokeDasharray={`${(vehicleState.speed / speedMax) * 197} 264`} 
                strokeLinecap="round"
                style={{ transition: 'stroke-dasharray 0.3s cubic-bezier(0.4, 0, 0.2, 1)' }}
              />
              
              <defs>
                <linearGradient id="grad-cyan" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#00f0ff" />
                  <stop offset="100%" stopColor="#a855f7" />
                </linearGradient>
                <linearGradient id="grad-track" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#ef4444" />
                  <stop offset="100%" stopColor="#f59e0b" />
                </linearGradient>
              </defs>
            </svg>
            
            {/* Speedometer Value HUD */}
            <div className="gauge-value">
              <span className="text-[10px] text-text-muted font-bold tracking-widest uppercase">SPEED</span>
              <span className="text-4xl font-extrabold tracking-tight text-white" style={{ fontFamily: 'var(--font-code)' }}>
                {Math.round(vehicleState.speed)}
              </span>
              <span className="text-[10px] text-text-secondary uppercase tracking-widest font-semibold">km/h</span>
            </div>
          </div>
          <span className="text-xs text-text-secondary font-semibold mt-2">DBC Powertrain 0x101</span>
        </div>

        {/* Battery SOC Gauge */}
        <div className="flex flex-col items-center">
          <div className="gauge-container">
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="42" fill="transparent" stroke="rgba(255,255,255,0.05)" strokeWidth="6" strokeDasharray="197 264" strokeLinecap="round" />
              <circle 
                cx="50" cy="50" r="42" fill="transparent" 
                stroke="url(#grad-battery)" 
                strokeWidth="6" 
                strokeDasharray={`${(vehicleState.batterySoc / 100) * 197} 264`} 
                strokeLinecap="round"
                style={{ transition: 'stroke-dasharray 0.3s cubic-bezier(0.4, 0, 0.2, 1)' }}
              />
              <defs>
                <linearGradient id="grad-battery" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#10b981" />
                  <stop offset="70%" stopColor="#00f0ff" />
                  <stop offset="100%" stopColor="#a855f7" />
                </linearGradient>
              </defs>
            </svg>

            {/* Battery Value HUD */}
            <div className="gauge-value">
              <span className="text-[10px] text-text-muted font-bold tracking-widest uppercase">BATTERY</span>
              <span className="text-4xl font-extrabold tracking-tight text-white" style={{ fontFamily: 'var(--font-code)' }}>
                {vehicleState.batterySoc}%
              </span>
              <span className="text-[10px] text-text-secondary uppercase tracking-widest font-semibold">
                {vehicleState.batteryTemp}°C BMS
              </span>
            </div>
          </div>
          <span className="text-xs text-text-secondary font-semibold mt-2">BMS Thermal 0x105</span>
        </div>

      </div>

      {/* ADAS and Live GPS Simulator Section */}
      <div className="grid grid-cols-2 gap-4 flex-1">
        
        {/* ADAS road lanes sensor sweep */}
        <div className="glass-panel p-4 flex flex-col adas-scanner min-h-[220px]">
          <div className="flex items-center justify-between border-b border-white border-opacity-5 pb-2 mb-3 z-10">
            <div className="flex items-center gap-1.5">
              <Cpu size={14} className="text-cyan-400" />
              <span className="text-xs font-bold uppercase tracking-wider text-glow-cyan text-cyan-400">ADAS Perception Feed</span>
            </div>
            <span className="text-[10px] font-bold text-text-muted uppercase">Level 3 Autopilot</span>
          </div>
          <div className="flex-1 flex items-center justify-center bg-black bg-opacity-40 rounded-lg overflow-hidden border border-white border-opacity-5">
            <canvas 
              ref={adasCanvasRef}
              width={300}
              height={200}
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        {/* GPS Map route to ACSIA */}
        <div className="glass-panel p-4 flex flex-col min-h-[220px]">
          <div className="flex items-center justify-between border-b border-white border-opacity-5 pb-2 mb-3">
            <div className="flex items-center gap-1.5">
              <Compass size={14} className="text-purple-400" />
              <span className="text-xs font-bold uppercase tracking-wider text-glow-violet text-purple-400">Connected GPS Telematics</span>
            </div>
            <span className="text-[10px] font-bold text-cyan-400 uppercase">
              {Math.round(gpsProgress * 100)}% Trip
            </span>
          </div>
          <div className="flex-1 flex items-center justify-center bg-[#02050b] rounded-lg overflow-hidden border border-white border-opacity-5 relative">
            <canvas 
              ref={gpsCanvasRef}
              width={300}
              height={200}
              className="w-full h-full"
            />
          </div>
        </div>

      </div>

    </div>
  );
};
