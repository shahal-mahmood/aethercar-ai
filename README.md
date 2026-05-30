# ⚡ AetherCar AI
### Next-Gen Automotive Digital Cockpit & AI Developer Platform

[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white&style=flat-square)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?logo=typescript&logoColor=white&style=flat-square)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8.0-646CFF?logo=vite&logoColor=white&style=flat-square)](https://vitejs.dev/)
[![Vitest](https://img.shields.io/badge/Tested_with-Vitest-6E9F18?logo=vitest&logoColor=white&style=flat-square)](https://vitest.dev/)
[![Gemini](https://img.shields.io/badge/Gemini_1.5_Flash-Live_API-4285F4?logo=google&logoColor=white&style=flat-square)](https://ai.google.dev/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)](https://opensource.org/licenses/MIT)

> **AetherCar AI** is a premium, production-grade **Generative AI–powered Digital Cockpit and Automotive Developer Platform**, built to demonstrate the convergence of cutting-edge Gen AI engineering with deep automotive domain expertise (CAN bus, ADAS, ISO 26262, ASPICE, MISRA-C:2012).

---

## 🎯 Why This Project?

Modern automotive software companies like **ACSIA Technologies** operate at the intersection of **Connected Cars**, **Generative AI**, and **Safety-Critical Embedded Systems**. This project mirrors exactly that — combining:

- **Live LLM-powered vehicle control** via Google Gemini API
- **Real-time CAN bus hex simulation** using standard DBC schema encoding
- **ADAS perception feed** using Canvas-rendered 3D perspective lane tracking
- **Automotive compliance** awareness (ISO 26262 ASIL ratings, ASPICE SWE.4 test cases, MISRA-C:2012 code)

---

## ✨ Features

### 🚗 Driver Cockpit View
| Feature | Detail |
|---|---|
| **Circular Speed & Battery Gauges** | SVG arc gauges with smooth animated CAN telemetry updates |
| **ADAS Perception Canvas** | Canvas-rendered 3D lane sweep with bounding-box detection, obstacle warnings, and collision alerts |
| **GPS Navigation Simulator** | Live animated NH66 Trivandrum route map from Airport → Technopark (ACSIA HQ) |
| **Drive Mode Calibration** | Eco / Comfort / Sport / Track profiles adjusting RPM and control authority |

### 🤖 Aura AI Voice Co-Pilot
| Feature | Detail |
|---|---|
| **Live Gemini 1.5 Flash API** | Agentic system prompt forces structured JSON responses to update real vehicle states |
| **Local Rule Engine Fallback** | Instant offline mode if API is unavailable |
| **Speech-to-Text (STT)** | Web Speech API voice recognition, hands-free commands |
| **Text-to-Speech (TTS)** | Speech synthesis with premium voice selection |
| **Vehicle Command Routing** | Natural language maps to HVAC, GPS, lights, drive modes, ADAS |

### 🛠️ Lila Developer Console
| Feature | Detail |
|---|---|
| **Live CAN Hex Stream** | 4Hz multi-frame hex monitor (Powertrain `0x101`, Chassis `0x205`, Body `0x310`) |
| **DBC Signal Controller** | Drag pedal/brake sliders → watch hex payload bytes update in real-time |
| **DTC Fault Code Injector** | Inject `P0300`, `U0100`, `C0034`, `P0A80` fault codes system-wide |
| **CAN DBC Schema Viewer** | Interactive Vector `.dbc` signal explorer with bit offsets, scaling, and raw DBC syntax |
| **Lila AI Diagnostics** | Step-by-step diagnostic procedures, ASIL ratings, ASPICE requirements per active fault |
| **MISRA-C:2012 Generator** | Auto-generates ISO 26262 compliant ECU signal decoder C code per active DTC |

---

## 🏗️ Architecture

```
src/
├── components/
│   ├── CockpitDashboard.tsx   # SVG gauges, ADAS canvas, GPS map
│   ├── VoiceCopilot.tsx       # Aura AI assistant (Web Speech + Gemini API)
│   └── DeveloperConsole.tsx   # Lila SDK: CAN stream, DBC viewer, DTC debugger
├── utils/
│   ├── aiEngine.ts            # AI brain: command parser, CAN encoder, DTC DB, Gemini router
│   └── aiEngine.test.ts       # Vitest ASPICE SWE.4-aligned unit test suite
├── App.tsx                    # State orchestrator, layout router, Settings panel
└── index.css                  # Glassmorphism design system tokens & animations
```

---

## 🤖 Live Gemini AI Integration

AetherCar AI features **agentic LLM integration** using Gemini 1.5 Flash. When active, the driver's voice/text input is routed to the LLM with a rich **automotive system prompt** containing current telemetry state (speed, battery, faults, GPS, etc). Gemini is forced to respond in **structured JSON**:

```json
{
  "responseText": "Plotting route to ACSIA Technologies Technopark via NH66 bypass...",
  "speakText": "Navigating to ACSIA Technologies. ETA 18 minutes.",
  "stateUpdates": {
    "gpsTarget": "Technopark (ACSIA HQ)",
    "gpsEta": 18,
    "autonomousMode": true
  }
}
```

This JSON is parsed by the React client to **physically update the cockpit state** — changing the GPS canvas, engaging the ADAS autopilot overlay, and speaking the response via TTS. This is a production-grade **Agentic AI design pattern**.

---

## 🧪 Automated Tests (Vitest — ASPICE SWE.4 Aligned)

```bash
npm run test
```

```
✓ DTC Code Lookup Mappings (3 tests)
✓ CAN Hex Frame Generator math validation (2 tests)
✓ Natural Language Rule Engine parser tests (3 tests)

Test Files  1 passed (1)
     Tests  8 passed (8)
  Duration  141ms
```

Tests verify:
- **DTC database integrity** (ASIL ratings, severity levels, CAN signal names)
- **CAN hex encoding math** (bit packing, byte boundaries, status flag encoding)
- **NL command routing** (HVAC, ADAS, GPS navigation, drive modes)

---

## 🚀 Getting Started

```bash
# Install dependencies
npm install

# Start the dev server
npm run dev
# → Open http://localhost:5173

# Run automated tests
npm run test

# Production build
npm run build
```

---

## ⚙️ Gemini API Key Setup (Optional)

To activate **live LLM intelligence**, click the ⚙️ Settings gear in the top bar and paste your [Google AI Studio API Key](https://aistudio.google.com/apikeys).

Without a key, Aura uses a **fully-functional local rule engine** as fallback — no API calls required.

---

## 🗺️ Live Demo Commands

Once running, try these commands in the Aura AI chat or voice:

| Command | Effect |
|---|---|
| `"Navigate to ACSIA Technologies"` | Plots GPS route to Technopark, sets ETA, engages ADAS |
| `"Set sport drive mode"` | Adjusts RPM, throttle mapping, gauge color changes |
| `"Lower temperature to 19 degrees"` | Updates cabin climate CAN frame |
| `"Activate autopilot"` | Engages ADAS Level 3 lane centering overlay on canvas |
| `"Run diagnostics"` | Reports all active DTC faults via Aura speech |
| `"Turn on headlights"` | Flips headlight bit in 0x101 CAN status byte |

---

## 📐 Automotive Standards Coverage

| Standard | Implementation |
|---|---|
| **ISO 26262** | ASIL A–D ratings on all DTC profiles; failsafe state logic in U0100 handler |
| **ASPICE SWE.4** | Vitest unit tests aligned to software unit verification requirements |
| **MISRA-C:2012** | Auto-generated Rule 10.4, 11.3, 13.5, 14.4 compliant decoder code per DTC |
| **CAN DBC** | Standard Vector `.dbc` schema format in signal explorer |
| **OBD-II** | P/U/C/B code taxonomy in fault injector and Lila diagnostics |

---

## 🛠️ Tech Stack

- **React 19** + **TypeScript 6** + **Vite 8**
- **Vitest 4** (unit testing)
- **Lucide React** (icons)
- **Web Speech API** (STT + TTS)
- **Google Gemini 1.5 Flash REST API**
- **HTML5 Canvas** (ADAS + GPS rendering)
- **Vanilla CSS** (glassmorphism design system)

---

## 📄 License

MIT © 2026 — Built as a portfolio demonstration of Gen AI + Automotive Software engineering.
