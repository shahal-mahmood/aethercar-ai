import { describe, it, expect } from 'vitest';
import { getDiagnosticCodeInfo, generateCanHexFrame, processCopilotCommand } from './aiEngine';
import type { VehicleState } from './aiEngine';

describe('AetherCar AI - Telematics & Diagnostic Engine Tests [ASPICE SWE.4]', () => {
  
  // 1. DTC Lookup Database Integrity Tests
  describe('DTC Code Lookup Mappings', () => {
    it('should retrieve accurate powertrain misfire data for P0300', () => {
      const dtcInfo = getDiagnosticCodeInfo('P0300');
      expect(dtcInfo).toBeDefined();
      expect(dtcInfo?.code).toBe('P0300');
      expect(dtcInfo?.subsystem).toBe('Powertrain');
      expect(dtcInfo?.asil).toBe('ASIL B');
      expect(dtcInfo?.severity).toBe('Critical');
      expect(dtcInfo?.canSignals).toContain('ENG_RPM_01');
    });

    it('should retrieve high-safety threshold network comms timeout for U0100', () => {
      const dtcInfo = getDiagnosticCodeInfo('U0100');
      expect(dtcInfo).toBeDefined();
      expect(dtcInfo?.asil).toBe('ASIL D');
      expect(dtcInfo?.severity).toBe('Critical');
    });

    it('should return undefined for unregistered DTC codes', () => {
      const dtcInfo = getDiagnosticCodeInfo('P9999');
      expect(dtcInfo).toBeUndefined();
    });
  });

  // 2. CAN Bus Hex Signal Encoder Tests
  describe('CAN Hex Frame Generator math validation', () => {
    const defaultState: VehicleState = {
      speed: 60, // 60 km/h -> multiplied by 100 is 6000 -> hex 0x1770
      rpm: 2000, // 2000 rpm -> hex 0x07D0
      batterySoc: 88, // 88% -> hex 0x58
      batteryTemp: 34,
      cabinTemp: 22,
      headlights: true,
      hazardLights: false,
      driveMode: 'Comfort',
      autonomousMode: false,
      diagnosticStatus: 'Nominal',
      activeFaults: [],
      gpsTarget: '',
      gpsEta: 0
    };

    it('should accurately encode powertrain signals (0x101) into DBC hex layout', () => {
      const aliveCounter = 5;
      const frame = generateCanHexFrame(0x101, defaultState, aliveCounter);
      
      // Expected payload format:
      // Byte 0-1: Speed 6000 -> 17 70
      // Byte 2-3: RPM 2000 -> 07 D0
      // Byte 4: SOC 88 -> 58
      // Byte 6: Status flag (bit 0 headlights active = 1) -> 01
      // Byte 7: Alive counter 5 & 0x0F -> 05
      
      expect(frame).toContain('ID 0x101');
      expect(frame).toContain('[17 70 07 D0 58');
      expect(frame).toContain('01 05]');
    });

    it('should encode active headlights and diagnostic fault warning flags correctly', () => {
      const criticalState: VehicleState = {
        ...defaultState,
        headlights: true,
        hazardLights: true, // flag bit 1 = 2
        autonomousMode: true, // flag bit 2 = 4
        diagnosticStatus: 'Critical' // flag bit 3 = 8
        // Total status byte: 1 + 2 + 4 + 8 = 15 -> hex 0F
      };
      const frame = generateCanHexFrame(0x101, criticalState, 10);
      expect(frame).toContain(' 0F 0A]');
    });
  });

  // 3. AI Agent Command Parser Triage Tests
  describe('Natural Language Rule Engine parser tests', () => {
    const nominalState: VehicleState = {
      speed: 0,
      rpm: 800,
      batterySoc: 90,
      batteryTemp: 30,
      cabinTemp: 22,
      headlights: false,
      hazardLights: false,
      driveMode: 'Comfort',
      autonomousMode: false,
      diagnosticStatus: 'Nominal',
      activeFaults: [],
      gpsTarget: '',
      gpsEta: 0
    };

    it('should change HVAC state when given temperature instruction', () => {
      const res = processCopilotCommand('Aura, lower temperature to 18 degrees', nominalState);
      expect(res.stateUpdates).toBeDefined();
      expect(res.stateUpdates?.cabinTemp).toBe(18);
      expect(res.speakText).toContain('18 degrees');
    });

    it('should engage autopilot autonomous controls when requested', () => {
      const res = processCopilotCommand('Activate ADAS self-driving mode', nominalState);
      expect(res.stateUpdates?.autonomousMode).toBe(true);
      expect(res.speakText).toContain('autopilot engaged');
    });

    it('should route connected GPS coordinates to AetherCar HQ when nav is commanded', () => {
      const res = processCopilotCommand('Navigate to AetherCar Headquarters', nominalState);
      expect(res.stateUpdates?.gpsTarget).toBe('Technopark (AetherCar HQ)');
      expect(res.stateUpdates?.gpsEta).toBe(18);
    });
  });

});
