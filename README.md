# AirWise AI — Smart Urban Air Quality Assistant

[![Challenge](https://img.shields.io/badge/PromptWars-Challenge%2006-0d9488?style=flat-square)](https://hack2skill.com)
[![Organizer](https://img.shields.io/badge/Google%20for%20Developers-Hack2skill-059669?style=flat-square)](https://developers.google.com)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688?style=flat-square&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/React-18.3-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-5.4-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev)
[![Tailwind CSS](https://img.shields.io/badge/TailwindCSS-3.4-38B2AC?style=flat-square&logo=tailwind-css&logoColor=white)](https://tailwindcss.com)
[![Google Gemini](https://img.shields.io/badge/Google%20Gemini-2.5%20Flash-4285F4?style=flat-square&logo=google&logoColor=white)](https://ai.google.dev)
[![Tests](https://img.shields.io/badge/Pytest%20%2B%20Vitest-25%20Passing-059669?style=flat-square)](https://docs.pytest.org)
[![License](https://img.shields.io/badge/License-MIT-blue.svg?style=flat-square)](LICENSE)

> Developed for **PromptWars Virtual Challenge 06**, organized by **Hack2skill** in collaboration with **Google for Developers**.

---

## 1. Project Title
**AirWise AI: Generative AI-Powered Urban Environmental Health & Green Mobility Intelligence Platform**

---

## 2. Project Overview
**AirWise AI** is an intelligent, full-stack urban air quality and environmental health copilot. Powered by **Google Gemini 2.5 Flash** via the official `google-genai` SDK and grounded in real-time atmospheric telemetry from **Copernicus Atmosphere Monitoring Service (CAMS)**, AirWise AI bridges the critical gap between abstract air quality numbers and actionable personal health decisions.

The platform provides multi-standard air quality interpretation (Indian CPCB NAQI, US EPA AQI, and European AQI according to European Environment Agency EEA standards), demographically tailored health guidance, automated diurnal routine scheduling, room-by-room indoor air purification diagnostics, and a multimodal mobility advisor that addresses the **Emission vs. Personal Exposure Paradox**.

---

## 3. Problem Statement
Urban air pollution is a leading global environmental health risk, contributing to millions of premature cardiopulmonary deaths annually. However, citizens face critical challenges:
1. **Abstract Metrics**: Numerical AQI readings lack clear, actionable meaning for daily life.
2. **One-Size-Fits-All Advice**: General advisories fail to account for vulnerable populations (asthmatics, young children, pregnant women, the elderly, outdoor workers).
3. **Indoor Misconceptions**: Indoor air is frequently 2–5x more polluted than outdoor air due to cooking combustion, volatile organic compounds (VOCs), and improper ventilation timing.
4. **The Green Mobility Paradox**: Citizens mistakenly assume zero-emission transit (walking or cycling) always means low personal exposure, unaware that elevated minute ventilation during exertion along heavy traffic corridors deposits up to 400% more toxic fine particulates deep into lung alveoli.
5. **AI Hallucinations in Health**: Generic AI chatbots frequently invent pollutant numbers or provide unsafe clinical medical assertions without grounded atmospheric context.

---

## 4. Selected Challenge Vertical
- **Hackathon Track**: Smart Cities, Sustainable Living & Environmental Health Intelligence
- **Focus Area**: Real-Time Atmospheric Telemetry, Generative AI Exposure Reduction, Indoor Air Hygiene, and Decarbonized Urban Mobility.

---

## 5. Target Users
1. **Sensitive Demographic Groups**:
   - Individuals with asthma, COPD, or cardiovascular conditions requiring proactive exposure mitigation.
   - Families with infants and young children whose developing respiratory systems are uniquely vulnerable.
   - Senior citizens seeking safe outdoor walking hours.
2. **Urban Commuters & Active Travelers**:
   - Daily office and school commuters balancing carbon reduction against roadside exhaust inhalation.
   - Cyclists, runners, and fitness enthusiasts optimizing aerobic training windows around diurnal boundary layer mixing.
3. **Residents & Homeowners**:
   - Urban apartment dwellers seeking scientific guidance on window aeration timing, AHAM CADR purifier sizing, range hood cooking physics, and non-toxic cleaning hygiene.
4. **Civic & Public Health Planners**:
   - Citizens evaluating localized transit impacts and neighborhood clean-air greenways.

---

## 6. Key Features & Quality Audits

### 🌟 Core Capabilities
1. **Single Source of Truth AQI Engine (`resolveActiveAQI`)**:
   - Strict mathematical alignment across **Indian National AQI (CPCB 0–500 breakpoint formula)**, **US EPA AQI (0–500)**, and **European AQI (EEA 0–100+)**.
   - Normalized severity rating scale (0: Safe to 5: Hazardous) eliminates cross-standard classification bugs.
   - Six criteria pollutants ($\text{PM}_{2.5}$, $\text{PM}_{10}$, $\text{NO}_2$, $\text{O}_3$, $\text{CO}$, $\text{SO}_2$) benchmarked against WHO 24-hour health guidelines.
2. **Safe Hours Summary Strip**:
   - Computes the day's cleanest outdoor window from verified 24h hourly atmospheric curves (e.g. 11:00 AM – 2:30 PM when thermal convection disperses tailpipe emissions).
3. **Interactive 3D Miniature City Simulation (Three.js / WebGL)**:
   - Procedural urban geometry featuring real-time atmospheric haze density and light scatter keyed directly to AQI severity.
   - Full accessibility: Includes screen-reader text alternatives (`sr-only`) and honors `prefers-reduced-motion`.
4. **Zero Fake Data Policy**:
   - 24-hour hourly trend visualizes verified Copernicus CAMS telemetry.
   - Long-range multi-day chemistry models explicitly display "Forecast Unavailable" rather than fabricating synthetic sample numbers.
5. **Smart Daily Routine Planner**:
   - Diurnal atmospheric dispersion scheduling that maps work/school hours and preferred workouts to optimal low-pollution windows.
6. **Indoor Air Quality Assistant (Module 1)**:
   - **Outdoor-Dependent Ventilation**: Clarifies when outdoor air is an asset vs. a toxic hazard, specifying optimal purge windows vs. closed-window rush hour inversions.
   - **Indoor Pollutant Diagnostics**: Evaluates gas stove combustion ($\text{NO}_2$, $\text{CO}$), scented candles/incense ($\text{PM}_{2.5}$, PAHs, benzene), cleaning chemical VOCs, and carpeting dust mite allergens.
   - **CADR Sizing Tool**: Calculates Clean Air Delivery Rate requirements based on AHAM 5 Air Changes per Hour ($\text{CADR } (\text{m}^3/\text{h}) = \text{Area } (\text{m}^2) \times \text{Height } (2.5\text{m}) \times 5$).
   - **Low-Cost Improvements**: DIY Corsi-Rosenthal box air purifier step-by-step build and entryway double-mat protocols.
7. **Green Mobility Advisor (Module 2)**:
   - **7-Mode Comparative Transit Matrix**: Head-to-head metrics for Electric Metro, Electric Bus, Carpooling, Cycling, Walking, EV, and Solo Petrol Car.
   - **The Emission vs. Personal Exposure Paradox**: Models why zero-emission transit (cycling/walking) can result in high personal particulate inhalation during poor air quality due to elevated minute ventilation ($45\text{--}75\text{ L/min}$).
8. **Interactive AirWise Assistant Chatbot**:
   - Conversational AI copilot grounded in real-time city telemetry with conversation history, input validation, and responsible medical disclaimers.
   - Transparent provenance badge: Clearly labels whether output is generated live by **Google Gemini** or the **Calibrated Rule Engine Fallback**.

---

## 7. Technology Stack

```
┌────────────────────────────────────────────────────────────────────────┐
│                          AIRWISE AI TECH STACK                         │
├───────────────────────────────────┬────────────────────────────────────┤
│ LAYER                             │ TECHNOLOGY                         │
├───────────────────────────────────┼────────────────────────────────────┤
│ Frontend Framework                │ React 18.3 (Single Page App)       │
│ Build Tool & Bundler              │ Vite 5.4 (Rollup Code Splitting)   │
│ 3D Environmental Visualization    │ Three.js 0.187 (WebGL)             │
│ Styling & UI                      │ Tailwind CSS 3.4 (Accessible >=12px)│
│ Data Visualization                │ Recharts 2.13 (Responsive SVG)     │
│ Iconography                       │ Lucide React 0.454                 │
│ Backend Web Framework             │ FastAPI 0.115+ (Asynchronous ASGI) │
│ Runtime                           │ Python 3.10+                       │
│ Generative AI Engine              │ Google Gemini 2.5 Flash            │
│ Official Google AI SDK            │ google-genai 3.5.0                 │
│ Data Validation & Contracts       │ Pydantic v2 & Pydantic Settings    │
│ Rate Limiter                      │ In-Memory Sliding Window Limiter   │
│ Security                          │ Prompt Injection Guards & Sanitizer│
│ Unit Testing                      │ Pytest 9.2 (Backend) + Vitest (FE) │
│ Atmospheric Telemetry Source      │ Copernicus Atmosphere (CAMS) /     │
│                                   │ Open-Meteo Air Quality API         │
│ Production Server Gateway         │ Uvicorn (ASGI Server)              │
└───────────────────────────────────┴────────────────────────────────────┘
```

---

## 8. System Architecture

```mermaid
flowchart TD
    subgraph Client ["Frontend Client (React 18 + Vite + Tailwind CSS)"]
        UI["AirWise UI Shell (Today / My Plan / Ask AirWise)"]
        City3D["3D Miniature City (Three.js WebGL)"]
        SafeHours["Safe Hours Summary Strip"]
        EssentialAQI["Essential AQI Card (Single Source of Truth)"]
        Chart["24h CAMS Hourly Trend Chart (Recharts)"]
        Planner["Smart Daily Routine Planner"]
        IndoorUI["Indoor Air Quality Assistant"]
        MobilityUI["Green Mobility Advisor"]
        Chat["AirWise Assistant Copilot Drawer"]
    end

    subgraph Backend ["FastAPI Asynchronous Backend (Port 8000)"]
        Router["FastAPI API Router (/api/v1)"]
        RateLimit["In-Memory Rate Limiter (30 req/min)"]
        Security["Prompt Injection Guard & Sanitizer"]
        AQService["Air Quality Telemetry Service"]
        GeminiService["Gemini AI Intelligence Service"]
        IndoorService["Indoor Air Quality Service"]
        MobilityService["Green Mobility Service"]
        PlannerService["Smart Routine Planner Service"]
        Cache["In-Memory SHA-256 TTL Cache (10m)"]
        Fallback["Deterministic Rule Engine (CPCB/ASHRAE)"]
    end

    subgraph External ["External Services & AI Providers"]
        OpenMeteo["Open-Meteo & Copernicus CAMS"]
        GoogleGemini["Google Gemini 2.5 Flash (google-genai SDK)"]
    end

    UI --> Router
    City3D --> Router
    SafeHours --> Router
    EssentialAQI --> Router
    Chart --> Router
    Planner --> Router
    IndoorUI --> Router
    MobilityUI --> Router
    Chat --> Router

    Router --> RateLimit
    RateLimit --> Security
    Security --> AQService
    Security --> GeminiService
    Security --> IndoorService
    Security --> MobilityService
    Security --> PlannerService

    AQService --> OpenMeteo
    AQService --> Cache

    GeminiService --> GoogleGemini
    GeminiService --> Cache
    GeminiService -.Fallback.-> Fallback

    IndoorService --> GoogleGemini
    IndoorService --> Cache
    IndoorService -.Fallback.-> Fallback

    MobilityService --> GoogleGemini
    MobilityService --> Cache
    MobilityService -.Fallback.-> Fallback

    PlannerService --> GoogleGemini
    PlannerService --> Cache
    PlannerService -.Fallback.-> Fallback
```

---

## 9. AI Integration & Security Architecture
AirWise AI uses **Google Gemini 2.5 Flash** via the modern, official **`google-genai` SDK (`genai.Client`)** with strict grounding and security constraints:

1. **Server-Side Credential Isolation**: All Gemini API keys remain strictly on the FastAPI server and are never exposed to client-side code or network headers.
2. **In-Memory Rate Limiting**: Built-in sliding window rate limiter protects endpoints against quota exhaustion (30 requests/min on AI routes).
3. **Prompt Injection Guard**: Detects and rejects system override patterns, instruction ignores, and jailbreak phrases before invoking LLM calls.
4. **Sanitized Error Responses**: Internal exception traces (`str(e)`) are logged securely server-side and never leaked to client responses.
5. **Strict Input Contracts**: User queries (`max_length=500`), history turns (`max_length=10`, strict `Literal['user', 'assistant']` roles), and telemetry coordinates are validated via Pydantic v2.
6. **Factual Atmospheric Grounding**: Prompts inject exact measured telemetry ($\text{PM}_{2.5}$, $\text{PM}_{10}$, $\text{NO}_2$, $\text{O}_3$, category, station location). The system prompt forbids fabricating numbers or altering measured values.
7. **Transparent Provenance**: UI badges explicitly distinguish whether guidance came from live **Google Gemini** or the **Calibrated Rule Engine Fallback**.

---

## 10. Installation Instructions

### Prerequisites
- **Node.js** (v18.0 or higher) and `npm`
- **Python** (v3.10 or higher)
- **Google Gemini API Key** (from [Google AI Studio](https://aistudio.google.com/))
- **Git**

### Clone the Repository
```bash
git clone https://github.com/<your-username>/airwise-ai.git
cd airwise-ai
```

---

## 11. Environment Variable Setup

### Backend Configuration
```bash
cd backend
cp .env.example .env
```

Edit `backend/.env`:
```env
PORT=8000
HOST=127.0.0.1
ENVIRONMENT=development
CORS_ORIGINS=["http://localhost:5173", "http://127.0.0.1:5173"]

# Insert your Google Gemini API Key below
GEMINI_API_KEY=your_actual_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash
```

---

## 12. How to Run Frontend and Backend

### Step 1: Start the FastAPI Backend
```bash
# Terminal 1:
cd backend

# Create and activate Python virtual environment
# Windows:
python -m venv venv
.\venv\Scripts\activate

# macOS/Linux:
python3 -m venv venv
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Run backend server
python run.py
```
- **Backend API**: `http://127.0.0.1:8000`
- **Interactive OpenAPI/Swagger Docs**: `http://127.0.0.1:8000/docs`
- **Health Check Endpoint**: `http://127.0.0.1:8000/api/v1/health`

### Step 2: Start the React + Vite Frontend
```bash
# Terminal 2:
cd frontend

# Install dependencies
npm install

# Start Vite development server
npm run dev
```
- **Web Application**: `http://localhost:5173`

---

## 13. Testing Instructions

AirWise AI includes an automated testing suite across both backend and frontend layers:

### Backend Pytest Suite (19 Tests)
```bash
# From repository root (with backend venv active)
pytest backend/tests -v
```
Covers:
- System health & API catalogs
- Indian NAQI CPCB breakpoint calculations and sub-indices
- US EPA and European EEA scale categorization
- Coordinate validation boundaries
- Security validation: input length limits, role enforcement, and prompt injection rejection
- Simulated failure scenarios: Open-Meteo 504 timeouts, 502 gateway drops, and Gemini network fallbacks

### Frontend Vitest Suite (6 Tests)
```bash
# From frontend directory
cd frontend
npm test
```
Covers:
- `resolveActiveAQI` single source of truth resolution
- Prevention of the "109 vs 299" standard mismatch
- European AQI (EEA) severity and categorization
- Standby / null data handling

### Master Verification Runner
```bash
python backend/run_all_tests.py
```

### Production Build Verification
```bash
cd frontend && npm run build
```

---

## 14. Assumptions and Limitations

1. **Atmospheric Data Resolution**:
   Open-Meteo and Copernicus CAMS satellite telemetry operates at $\approx 0.4^\circ$ spatial resolution ($\sim 40\text{ km}$). Hyper-local micro-phenomena (e.g., an idling diesel truck immediately outside a window) require on-premise hardware sensors.
2. **Medical Disclaimer**:
   AirWise AI provides general environmental exposure and lifestyle recommendations based on atmospheric physics and building science. It does **not** provide clinical medical diagnoses, prescription advice, or individualized treatment plans.
3. **Upstream Quota Graceful Degradation**:
   If the Gemini API key exceeds quota or the upstream service is temporarily unreachable, AirWise AI falls back to its calibrated CPCB/WHO/ASHRAE rule engine with clear model provenance labeling.

---

## 📄 License
Developed for **PromptWars Virtual Challenge 06**, organized by **Hack2skill** in collaboration with **Google for Developers**.
Licensed under the [MIT License](LICENSE).
