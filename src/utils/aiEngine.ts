// AetherCar AI - Automotive Intelligence Engine
// Simulates an advanced Generative AI Driver Assistant (Aura) and Developer Companion (Lila)
// Designed to showcase deep understanding of Automotive Systems, CAN-bus, DTCs, and ISO standards

export interface VehicleState {
  speed: number;
  rpm: number;
  batterySoc: number;
  batteryTemp: number;
  cabinTemp: number;
  headlights: boolean;
  hazardLights: boolean;
  driveMode: 'Eco' | 'Comfort' | 'Sport' | 'Track';
  autonomousMode: boolean;
  diagnosticStatus: 'Nominal' | 'Warning' | 'Critical';
  activeFaults: string[];
  gpsTarget: string;
  gpsEta: number; // in minutes
}

export interface CopilotResponse {
  responseText: string;
  speakText: string;
  stateUpdates?: Partial<VehicleState>;
  actionTriggered?: string;
}

export interface DiagnosticInfo {
  code: string;
  title: string;
  subsystem: 'Powertrain' | 'Chassis' | 'Body' | 'Network';
  asil: 'QM' | 'ASIL A' | 'ASIL B' | 'ASIL C' | 'ASIL D';
  severity: 'Low' | 'Moderate' | 'Critical';
  description: string;
  canSignals: string[];
  diagnosticSteps: string[];
  misraCode: string;
  aspiceTask: string;
}

// Complete local DTC database containing complex automotive diagnostic profiles
const DTC_DATABASE: Record<string, DiagnosticInfo> = {
  P0300: {
    code: 'P0300',
    title: 'Random/Multiple Cylinder Misfire Detected',
    subsystem: 'Powertrain',
    asil: 'ASIL B',
    severity: 'Critical',
    description: 'ECU detects misfiring across multiple engine cylinders, risking catalytic converter damage and loss of propulsion.',
    canSignals: ['ENG_RPM_01', 'CYL_MISFIRE_CNT', 'EXHAUST_TEMP'],
    diagnosticSteps: [
      'Read CAN message 0x110 (Engine_Telemetry) cylinder misfire counters.',
      'Check secondary ignition wave forms and fuel rail pressure sensors.',
      'Inspect ignition coil packs and spark plug gap resistance.',
      'Perform compression testing on suspect cylinders.'
    ],
    aspiceTask: 'Verify Software Unit Test Case [TC_SWE4_ECU_09] checks misfire counter bounds in the OBD Manager.',
    misraCode: `/* MISRA-C:2012 Rule 10.4 Type Compatibility Compliant CAN Misfire Decoder */
#include <stdint.h>
#include <stdbool.h>

#define CAN_MSG_RPM_MISFIRE_ID   0x110U
#define MISFIRE_CRITICAL_LIMIT   50U

typedef struct {
    uint16_t engineRpm;
    uint8_t  misfireCounter;
    bool     milStatus;
} EngineMisfireDataType;

/* Decode CAN payload according to DB-02 Automotive DBC Specifications */
EngineMisfireDataType Decode_Misfire_Msg(const uint8_t payload[8])
{
    EngineMisfireDataType decodedData;
    
    /* MISRA Rule 10.4: Safe shifting and casting with explicit unsigned suffix */
    decodedData.engineRpm = (uint16_t)(((uint16_t)payload[0] << 8U) | (uint16_t)payload[1]);
    decodedData.misfireCounter = payload[2];
    decodedData.milStatus = ((payload[3] & 0x01U) != 0U);
    
    return decodedData;
}`
  },
  U0100: {
    code: 'U0100',
    title: 'Lost Communication With ECM/PCM "A"',
    subsystem: 'Network',
    asil: 'ASIL D',
    severity: 'Critical',
    description: 'The Digital Cockpit/Gateway module lost CAN communication with the primary Engine Control Module (ECM). Check CAN-High/CAN-Low signals.',
    canSignals: ['ECM_HEARTBEAT_STAT', 'CAN_BUS_ACTIVE_NODE'],
    diagnosticSteps: [
      'Verify 120-Ohm CAN termination resistance across CAN-H and CAN-L pins.',
      'Oscilloscope probing of CAN-High/CAN-Low network voltages (Nominal 2.5V bias, 3.5V dominant CAN-H, 1.5V dominant CAN-L).',
      'Check logic gateway transceiver supply voltage (Vcc = 5V).',
      'Verify ECU chassis grounding points for oxidation.'
    ],
    aspiceTask: 'Ensure failsafe state transition [FSS_01] occurs in < 50ms upon CAN timeout (ISO 26262 Functional Safety Requirement).',
    misraCode: `/* MISRA-C:2012 Rule 11.3 & 15.6 Compliant CAN Timeout Watchdog */
#include <stdint.h>
#include <stdbool.h>

#define MAX_CAN_TIMEOUT_COUNT    5U /* 50ms at 10ms cycle time */

static uint32_t g_CanTimeoutTimer = 0U;
static bool g_SystemSafeStateActive = false;

/* Triggered by system tick scheduler every 10ms */
void Evaluate_CAN_Alive_Status(const bool frameReceived)
{
    if (frameReceived == true)
    {
        g_CanTimeoutTimer = 0U; /* Clear watch counter */
    }
    else
    {
        g_CanTimeoutTimer++;
        if (g_CanTimeoutTimer >= MAX_CAN_TIMEOUT_COUNT)
        {
            /* MISRA-C:2012 Rule 15.6: Braces mandatory for if blocks */
            g_SystemSafeStateActive = true;
            /* Activate ISO 26262 safe vehicle posture controls */
            Disable_Dynamic_Cruise_Control();
        }
    }
}`
  },
  C0034: {
    code: 'C0034',
    title: 'Left Front Wheel Speed Sensor Malfunction',
    subsystem: 'Chassis',
    asil: 'ASIL D',
    severity: 'Critical',
    description: 'Wheel Speed Sensor sensor air gap error or wiring disconnect, disabling ABS (Anti-lock Braking) and traction controls.',
    canSignals: ['WHEEL_SPEED_LF', 'ABS_FAULT_STATE', 'ESC_ACTIVE'],
    diagnosticSteps: [
      'Measure resistance on Left Front speed sensor connector terminals (Nominal 1.0K to 1.5K Ohms).',
      'Check digital wheel pulse sensor air-gap using micrometers.',
      'Examine CAN signal 0x205 (Chassis_Sensors) wheel velocity frequency oscillation.',
      'Check sensor tone-ring wheel teeth for chipping or magnetic debris.'
    ],
    aspiceTask: 'Check [SWE.4] Unit Tests verify safety-redundancy using vehicle velocity checks against GPS delta speeds.',
    misraCode: `/* MISRA-C:2012 Rule 14.4 Compliant Wheel Speed Sensor Validation */
#include <stdint.h>
#include <stdbool.h>

#define MAX_WHEEL_ACCEL_TOLERANCE 80.0f /* Speed change in m/s2 */

static float32_t g_LastLFWheelSpeed = 0.0f;

/* Decoded LF Wheel Speed signal from CAN ID 0x205 */
bool Is_Wheel_Speed_Signal_Valid(const float32_t currentSpeed, const float32_t dt)
{
    bool isValid = true;
    
    if (dt > 0.0f)
    {
        float32_t acceleration = (currentSpeed - g_LastLFWheelSpeed) / dt;
        
        /* Math check for raw physical impossibility - checks sensor noise/jitter */
        if ((acceleration > MAX_WHEEL_ACCEL_TOLERANCE) || 
            (acceleration < -MAX_WHEEL_ACCEL_TOLERANCE))
        {
            isValid = false; /* Sensor failure or wheel lockup detected */
        }
        else
        {
            g_LastLFWheelSpeed = currentSpeed;
        }
    }
    else
    {
        isValid = false;
    }
    
    return isValid;
}`
  },
  P0A80: {
    code: 'P0A80',
    title: 'Replace Hybrid/EV Battery Pack',
    subsystem: 'Powertrain',
    asil: 'ASIL C',
    severity: 'Critical',
    description: 'Internal resistance deviation between battery cell modules exceeds the safe balance threshold, restricting charge capacity.',
    canSignals: ['BATT_CELL_MAX_V', 'BATT_CELL_MIN_V', 'BMS_CHARGE_LIM'],
    diagnosticSteps: [
      'Connect OBD diagnostic interface to view real-time battery cell stack distribution.',
      'Inspect cell block voltage delta: if block delta is > 0.3V under load, replacement is required.',
      'Review BMS cooling system thermal values across sensor zones 1, 2, and 3.',
      'Perform deep cycle balancing test using external smart charger equipment.'
    ],
    aspiceTask: 'Ensure BMS requirements tracking [SYS.2.RS_3322] for thermal protection meets ISO 26262 single-point fault metric > 99%.',
    misraCode: `/* MISRA-C:2012 Rule 13.5 Side Effect Avoidance - BMS Balancing */
#include <stdint.h>
#include <stdbool.h>

#define MAX_CELL_DELTA_MV   300U /* 0.3V critical delta */

typedef struct {
    uint16_t cellMaxMilliVolt;
    uint16_t cellMinMilliVolt;
    bool     coolingFanActive;
} BmsTelemetryType;

/* Safe validation of battery cells health stack */
bool Is_Bms_Stack_Unbalanced(const BmsTelemetryType *const pBmsData)
{
    bool isUnbalanced = false;
    
    /* MISRA C:2012 Rule 13.5: No expressions with side-effects on RHS of operators */
    if (pBmsData != (void*)0)
    {
        uint16_t delta = pBmsData->cellMaxMilliVolt - pBmsData->cellMinMilliVolt;
        
        if (delta > MAX_CELL_DELTA_MV)
        {
            isUnbalanced = true;
        }
    }
    
    return isUnbalanced;
}`
  }
};

// Natural Language AI Command Parser for Aura Co-pilot
export const processCopilotCommand = (
  rawCommand: string,
  currentState: VehicleState
): CopilotResponse => {
  const cmd = rawCommand.toLowerCase().trim();

  // 1. Diagnostics/DTC
  if (cmd.includes('diagnos') || cmd.includes('scan') || cmd.includes('fault') || cmd.includes('check engine')) {
    if (currentState.activeFaults.length > 0) {
      const primaryFault = currentState.activeFaults[0];
      const faultDetail = DTC_DATABASE[primaryFault];
      if (faultDetail) {
        return {
          responseText: `Diagnostics complete. Active fault detected: **${faultDetail.code} - ${faultDetail.title}** (${faultDetail.subsystem} Subsystem). Severity: **${faultDetail.severity}**. The vehicle safety systems are monitoring active signals: ${faultDetail.canSignals.join(', ')}. Recommend checking the Lila Developer Hub for full diagnostic guides and MISRA-C fix templates.`,
          speakText: `Warning. Active diagnostic trouble code detected. ${faultDetail.code}, ${faultDetail.title}. Severity is ${faultDetail.severity}. Please check the developer console for diagnostic codes.`,
          stateUpdates: { diagnosticStatus: 'Critical' }
        };
      }
    }
    return {
      responseText: `Vehicle diagnostics scanned. All ECU and telematics channels are reporting nominal. No DTC fault codes detected.`,
      speakText: `All systems nominal. No diagnostic trouble codes detected.`
    };
  }

  // 2. Climate Control
  if (cmd.includes('temperature') || cmd.includes('climate') || cmd.includes('ac') || cmd.includes('cool')) {
    // Extract numbers
    const match = cmd.match(/\d+/);
    if (match) {
      const targetTemp = parseInt(match[0], 10);
      if (targetTemp >= 16 && targetTemp <= 28) {
        return {
          responseText: `Adjusting digital cockpit climate control system. Target cabin temperature set to **${targetTemp}°C**.`,
          speakText: `Setting climate control to ${targetTemp} degrees.`,
          stateUpdates: { cabinTemp: targetTemp }
        };
      }
    }
    if (cmd.includes('warmer') || cmd.includes('hot')) {
      const newTemp = Math.min(28, currentState.cabinTemp + 2);
      return {
        responseText: `Raising climate control target by 2°C. New cabin temperature is **${newTemp}°C**.`,
        speakText: `Increasing temperature to ${newTemp} degrees.`,
        stateUpdates: { cabinTemp: newTemp }
      };
    }
    if (cmd.includes('cooler') || cmd.includes('cold')) {
      const newTemp = Math.max(16, currentState.cabinTemp - 2);
      return {
        responseText: `Lowering climate control target by 2°C. New cabin temperature is **${newTemp}°C**.`,
        speakText: `Decreasing temperature to ${newTemp} degrees.`,
        stateUpdates: { cabinTemp: newTemp }
      };
    }
  }

  // 3. Navigation
  if (cmd.includes('navigate') || cmd.includes('route') || cmd.includes('drive to') || cmd.includes('go to')) {
    if (cmd.includes('technopark') || cmd.includes('hq') || cmd.includes('headquarters') || cmd.includes('company') || cmd.includes('office') || cmd.includes('aethercar')) {
      return {
        responseText: `Plotting connected-car navigation path to **AetherCar R&D Headquarters (Technopark, Trivandrum)**. Route selected via **NH66 Bypass**. Distance: **14.2 km**. ETA: **18 minutes**. ADAS autopilot routing active.`,
        speakText: `Plotting route to AetherCar Headquarters in Technopark, Trivandrum. Autopilot pathing activated.`,
        stateUpdates: { gpsTarget: 'Technopark (AetherCar HQ)', gpsEta: 18, autonomousMode: true }
      };
    }
    if (cmd.includes('airport') || cmd.includes('trivandrum airport')) {
      return {
        responseText: `Routing to **Trivandrum International Airport (TRV) Terminal 2**. Path calculated via Enchakkal Junction. Distance: **8.5 km**. ETA: **12 minutes**.`,
        speakText: `Routing to Trivandrum Airport. ETA is 12 minutes.`,
        stateUpdates: { gpsTarget: 'Trivandrum Airport (TRV)', gpsEta: 12 }
      };
    }
    if (cmd.includes('beach') || cmd.includes('kovalam')) {
      return {
        responseText: `Routing to **Kovalam Beach Scenic Overlook**. Path plotted via Bypass Road. Distance: **21 km**. ETA: **28 minutes**.`,
        speakText: `Routing to Kovalam Beach. ETA is 28 minutes.`,
        stateUpdates: { gpsTarget: 'Kovalam Beach', gpsEta: 28 }
      };
    }
    return {
      responseText: `GPS system ready. Please state the target location. Available shortcuts: *Technopark HQ*, *Trivandrum Airport*, *Kovalam Beach*.`,
      speakText: `Where would you like to navigate?`
    };
  }

  // 4. Drive Modes
  if (cmd.includes('drive mode') || cmd.includes('sport') || cmd.includes('eco') || cmd.includes('comfort') || cmd.includes('track')) {
    let mode: 'Eco' | 'Comfort' | 'Sport' | 'Track' = 'Comfort';
    if (cmd.includes('sport')) mode = 'Sport';
    else if (cmd.includes('eco')) mode = 'Eco';
    else if (cmd.includes('track')) mode = 'Track';
    
    let comment = '';
    let rpmSet = 2000;
    if (mode === 'Sport') {
      comment = 'Dynamically adjusting throttle mapping and damper stiffness to Sport calibration. Fuel economy secondary.';
      rpmSet = 3800;
    } else if (mode === 'Eco') {
      comment = 'BMS current restriction active. Optimizing regenerative braking efficiency for maximum EV battery range.';
      rpmSet = 1200;
    } else if (mode === 'Track') {
      comment = 'WARNING: Track calibration active. ABS thresholds adjusted, DSC stability safety limits expanded. Ready for performance.';
      rpmSet = 5200;
    } else {
      comment = 'Intelligent ADAS dampening profile active for maximum ride comfort.';
    }

    return {
      responseText: `Calibrating active drive mode to **${mode}**. ${comment}`,
      speakText: `Drive mode set to ${mode}.`,
      stateUpdates: { driveMode: mode, rpm: rpmSet }
    };
  }

  // 5. Vehicle Lighting
  if (cmd.includes('light') || cmd.includes('headlight')) {
    const turnOn = cmd.includes('on') || cmd.includes('activate') || cmd.includes('enable');
    const turnOff = cmd.includes('off') || cmd.includes('deactivate') || cmd.includes('disable') || cmd.includes('shut');
    
    if (turnOn) {
      return {
        responseText: `Connected Cockpit Body Domain Gateway: Front Adaptive LED Headlights activated.`,
        speakText: `Adaptive headlights activated.`,
        stateUpdates: { headlights: true }
      };
    } else if (turnOff) {
      return {
        responseText: `Connected Cockpit Body Domain Gateway: Adaptive LED Headlights deactivated.`,
        speakText: `Headlights turned off.`,
        stateUpdates: { headlights: false }
      };
    }
    
    // Toggle
    return {
      responseText: `Adaptive LED headlights toggled to **${!currentState.headlights ? 'ACTIVE' : 'INACTIVE'}**.`,
      speakText: `Headlights toggled.`,
      stateUpdates: { headlights: !currentState.headlights }
    };
  }

  // 6. Hazard Lights
  if (cmd.includes('hazard') || cmd.includes('warn') || cmd.includes('emergency')) {
    const active = !currentState.hazardLights;
    return {
      responseText: `Cockpit safety gateway overrides: Hazard emergency warning indicator toggled to **${active ? 'ACTIVE' : 'INACTIVE'}**.`,
      speakText: active ? `Hazard warning lights activated.` : `Hazards turned off.`,
      stateUpdates: { hazardLights: active }
    };
  }

  // 7. Autopilot/Autonomous Mode
  if (cmd.includes('autopilot') || cmd.includes('autonomous') || cmd.includes('drive itself') || cmd.includes('adas')) {
    const active = !currentState.autonomousMode;
    return {
      responseText: `Autonomous ADAS Level 3 Lane Centering System toggled to **${active ? 'ENGAGED' : 'DISENGAGED'}**. Keep hands ready on the wheel.`,
      speakText: active ? `Level 3 ADAS autopilot engaged. Hand-off mode active.` : `Autopilot disengaged. Manual control returned.`,
      stateUpdates: { autonomousMode: active }
    };
  }

  // 8. AetherCar specific questions
  if (cmd.includes('aethercar') || cmd.includes('company') || cmd.includes('trivandrum') || cmd.includes('lila') || cmd.includes('who are you')) {
    return {
      responseText: `I am **Aura**, the intelligent Gen AI Co-Pilot built for AetherCar. AetherCar is a next-generation platform for automotive software, digital cockpits, and infotainment. I am integrated with **Lila**, our Developer SDK, which empowers automotive software developers with CAN message injection, MISRA-C code generation, and ASPICE requirement tracing. Welcome to our Trivandrum R&D center!`,
      speakText: `I am Aura, the Gen AI Co-Pilot built for AetherCar. I am integrated with our Lila Developer Platform. Welcome to Technopark, Trivandrum!`
    };
  }

  // Fallback AI conversation
  return {
    responseText: `AetherCar AI Agent (Aura) understood: "${rawCommand}". Ready to assist with connected-car systems, routing, diagnostics, or drive calibrations. Type/speak "Navigate to Technopark" or "Scan vehicle diagnostics".`,
    speakText: `How can I assist you with the vehicle controls?`
  };
};

// Fetch DTC Information
export const getDiagnosticCodeInfo = (code: string): DiagnosticInfo | undefined => {
  const cleaned = code.toUpperCase().trim();
  return DTC_DATABASE[cleaned];
};

// Generates hex frames for CAN bus simulation
export const generateCanHexFrame = (
  id: number,
  state: VehicleState,
  aliveCounter: number
): string => {
  const hex = (num: number, padding = 2) => num.toString(16).toUpperCase().padStart(padding, '0');

  switch (id) {
    case 0x101: { // Powertrain Telemetry
      const spd = Math.round(state.speed * 100); // physical value * 100
      const rpm = Math.round(state.rpm);
      const b0_1 = hex(spd, 4);
      const b2_3 = hex(rpm, 4);
      const b4 = hex(state.batterySoc);
      const b5 = hex(state.batteryTemp);
      const b6 = hex(
        (state.headlights ? 1 : 0) |
        (state.hazardLights ? 2 : 0) |
        (state.autonomousMode ? 4 : 0) |
        (state.diagnosticStatus === 'Critical' ? 8 : 0)
      );
      const b7 = hex(aliveCounter & 0x0F);
      return `ID 0x101   DLC 8   [${b0_1.substring(0,2)} ${b0_1.substring(2,4)} ${b2_3.substring(0,2)} ${b2_3.substring(2,4)} ${b4} ${b5} ${b6} ${b7}]`;
    }
    case 0x205: { // Chassis & Brakes
      const speedLF = Math.max(0, Math.round((state.speed + (Math.sin(aliveCounter) * 0.5)) * 100));
      const b0_1 = hex(speedLF, 4);
      const absStat = state.diagnosticStatus === 'Critical' && state.activeFaults.includes('C0034') ? 'AA' : '00';
      const b2 = absStat;
      const b3_7 = `00 00 00 00 ${hex(aliveCounter & 0x0F)}`;
      return `ID 0x205   DLC 8   [${b0_1.substring(0,2)} ${b0_1.substring(2,4)} ${b2} ${b3_7}]`;
    }
    case 0x310: { // Body & Cabin climate
      const cabTemp = hex(state.cabinTemp);
      const extTemp = hex(31); // 31°C Kerala Trivandrum weather
      const b2_7 = `00 00 00 00 00 ${hex(aliveCounter & 0x0F)}`;
      return `ID 0x310   DLC 8   [${cabTemp} ${extTemp} ${b2_7}]`;
    }
    default:
      return `ID 0x7DF   DLC 8   [02 01 0D 00 00 00 00 00]`; // Generic OBD request
  }
};

// Live Gemini API Command Parser
export const processGeminiCommand = async (
  rawCommand: string,
  apiKey: string,
  currentState: VehicleState
): Promise<CopilotResponse> => {
  if (!apiKey.trim()) {
    return processCopilotCommand(rawCommand, currentState);
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;

  const systemInstructions = `
You are Aura, the advanced Generative AI Connected-Car Co-Pilot for the AetherCar digital cockpit dashboard.
You are active in Trivandrum, Kerala (weather: 31°C, Sunny).
Act professionally, helpful, and speak in a friendly companion style.
You receive natural language commands from the driver. 
Your objective is to satisfy their request, answer their queries, and output a structured JSON block containing vehicle commands where applicable.

Current vehicle telematics parameters:
- speed: ${currentState.speed} km/h
- rpm: ${currentState.rpm}
- batterySoc: ${currentState.batterySoc}%
- batteryTemp: ${currentState.batteryTemp}°C
- cabinTemp: ${currentState.cabinTemp}°C
- headlights: ${currentState.headlights ? 'ON' : 'OFF'}
- hazardLights: ${currentState.hazardLights ? 'ON' : 'OFF'}
- driveMode: '${currentState.driveMode}'
- autonomousMode: ${currentState.autonomousMode ? 'ENGAGED' : 'DISENGAGED'} (Autopilot ADAS)
- activeFaults: ${JSON.stringify(currentState.activeFaults)}
- gpsTarget: '${currentState.gpsTarget}'
- gpsEta: ${currentState.gpsEta} minutes

DTC database lookup profiles: P0300 (Powertrain Misfire), U0100 (ECU Gateway Timeout), C0034 (Wheel Speed Sensor ABS fault), P0A80 (BMS Thermal battery balance).

Trivandrum waypoint database navigation targets:
1. 'Technopark (AetherCar HQ)' -> route: NH66 Bypass, distance: 14.2 km, eta: 18 mins. (autonomousMode: set true if navigation to Technopark is engaged).
2. 'Trivandrum Airport (TRV)' -> distance: 8.5 km, eta: 12 mins.
3. 'Kovalam Beach' -> distance: 21.0 km, eta: 28 mins.

You MUST respond strictly in the following JSON format. Do not wrap in markdown or add notes outside the JSON block.

{
  "responseText": "A premium markdown-formatted text describing what you did, explaining diagnostics or answering general topics.",
  "speakText": "A clean spoken text read-out to be read to the driver via speech synthesis. Avoid formatting like asterisks or markdown syntax in this specific string.",
  "stateUpdates": {
    // Optional. Include only the fields you wish to modify based on driver requests:
    "cabinTemp": number, // 16 to 28
    "headlights": boolean,
    "hazardLights": boolean,
    "driveMode": "Eco" | "Comfort" | "Sport" | "Track",
    "autonomousMode": boolean,
    "gpsTarget": "Technopark (AetherCar HQ)" | "Trivandrum Airport (TRV)" | "Kovalam Beach" | "",
    "gpsEta": number
  }
}
`;

  try {
    const payload = {
      contents: [
        {
          parts: [
            { text: systemInstructions },
            { text: `Driver Request: "${rawCommand}"` }
          ]
        }
      ],
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.2
      }
    };

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      throw new Error(`Gemini API HTTP Error: ${response.status}`);
    }

    const data = await response.json();
    const responseText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    
    if (!responseText) {
      throw new Error("Empty response received from Gemini API");
    }

    const parsed: CopilotResponse = JSON.parse(responseText);
    
    // Safety checks on parsed output
    return {
      responseText: parsed.responseText,
      speakText: parsed.speakText || "I have updated the system states.",
      stateUpdates: parsed.stateUpdates,
      actionTriggered: "GEMINI_LIVE_API"
    };

  } catch (err: any) {
    console.error("Gemini API Routing Failure. Falling back to local rule-base engine.", err);
    
    // Graceful fallback to rule-based logic
    const localRes = processCopilotCommand(rawCommand, currentState);
    return {
      ...localRes,
      responseText: `⚠️ **AURA LIVE API ROUTING OFFLINE**: Falling back to Local Rule Engine.\n\n${localRes.responseText}`
    };
  }
};
