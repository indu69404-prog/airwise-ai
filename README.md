# AirWise AI — Smart Urban Air Quality Assistant

[![Challenge](https://img.shields.io/badge/PromptWars-Challenge%2006-0d9488?style=flat-square)](https://hack2skill.com)
[![Organizer](https://img.shields.io/badge/Google%20for%20Developers-Hack2skill-059669?style=flat-square)](https://developers.google.com)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688?style=flat-square&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/React-18.3-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-5.4-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev)
[![Tailwind CSS](https://img.shields.io/badge/TailwindCSS-3.4-38B2AC?style=flat-square&logo=tailwind-css&logoColor=white)](https://tailwindcss.com)
[![Google Gemini](https://img.shields.io/badge/Google%20Gemini-3.8%20Flash-4285F4?style=flat-square&logo=google&logoColor=white)](https://ai.google.dev)
[![License](https://img.shields.io/badge/License-MIT-blue.svg?style=flat-square)](LICENSE)

> Developed for **PromptWars Virtual Challenge 06**, organized by **Hack2skill** in collaboration with **Google for Developers**.

---

## 1. Project Title
**AirWise AI: Generative AI-Powered Urban Environmental Health & Green Mobility Intelligence Platform**

---

## 2. Project Overview
**AirWise AI** is an intelligent, full-stack urban air quality and environmental health copilot. Powered by **Google Gemini 3.8 Flash** via the official `google-genai` SDK and grounded in real-time atmospheric telemetry from **Copernicus Atmosphere Monitoring Service (CAMS)**, AirWise AI bridges the critical gap between abstract air quality numbers and actionable personal health decisions.

The platform provides multi-standard air quality interpretation (Indian CPCB NAQI, US EPA AQI, and European CAQI), demographically tailored health guidance, automated diurnal routine scheduling, room-by-room indoor air purification diagnostics, and a multimodal mobility advisor that addresses the **Emission vs. Personal Exposure Paradox**.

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

## 6. Key Features

### 🌟 Core Capabilities
1. **Multi-Standard Live AQI Dashboard**:
   - Real-time conversion across **Indian National AQI (CPCB 0–500 breakpoint formula)**, **US EPA AQI (0–500)**, and **European CAQI (0–100+)**.
   - Six criteria pollutants ($\text{PM}_{2.5}$, $\text{PM}_{10}$, $\text{NO}_2$, $\text{O}_3$, $\text{CO}$, $\text{SO}_2$) benchmarked against WHO 24-hour health guidelines.
   - 24-hour diurnal trend charts and 7-day atmospheric forecasts.
2. **Global Geocoding & Curated Indian Metros**:
   - Fast geocoding search across global coordinates with priority ranking for Indian metropolitan hubs (New Delhi, Mumbai, Bengaluru, Kolkata, Chennai, Hyderabad, Ahmedabad, Pune, Jaipur, Lucknow).
3. **Demographically Personalized AI Health Guidance**:
   - Persona-tailored advice (Asthmatic, Parent/Child, Athlete, Senior Citizen, General Resident) with structured exposure reduction checklists.
4. **Smart Daily Routine Planner**:
   - Diurnal atmospheric dispersion scheduling that maps work/school hours and preferred workouts to optimal low-pollution windows.
5. **Indoor Air Quality Assistant (Module 1)**:
   - **Outdoor-Dependent Ventilation**: Clarifies when outdoor air is an asset vs. a toxic hazard, specifying optimal purge windows (midday thermal mixing) vs. closed-window windows (morning/evening rush hour inversions).
   - **Indoor Pollutant Diagnostics**: Evaluates gas stove combustion ($\text{NO}_2$, $\text{CO}$), scented candles/incense ($\text{PM}_{2.5}$, PAHs, benzene), cleaning chemical VOCs, and carpeting dust mite allergens.
   - **Culinary & Cleaning Hygiene**: Pre-ventilation range hood timing, rear-burner priority (30–50% higher capture efficiency), damp microfiber wiping vs. dry sweeping, and safe non-toxic cleaning alternatives.
   - **CADR Sizing Tool**: Calculates Clean Air Delivery Rate requirements based on AHAM 5 Air Changes per Hour ($\text{CADR } (\text{m}^3/\text{h}) = \text{Area } (\text{m}^2) \times \text{Height } (2.5\text{m}) \times 5$).
   - **Dust Reduction Protocol**: Maintains the $40\%\text{--}50\%\text{ RH}$ sweet spot to inhibit mold and dust mites.
   - **Low-Cost & DIY Improvements**: DIY Corsi-Rosenthal box air purifier step-by-step build, door sweep draft seals, entryway double-mats, and NASA CAM plant guidance.
6. **Green Mobility Advisor (Module 2)**:
   - **7-Mode Comparative Transit Matrix**: Head-to-head metrics for Electric Metro, Electric Bus, Carpooling, Cycling, Walking, EV, and Solo Petrol Car.
   - **The Emission vs. Personal Exposure Paradox**: Explicitly models why zero-emission transit (cycling/walking) can result in high personal particulate inhalation during poor air quality due to elevated minute ventilation ($45\text{--}75\text{ L/min}$).
   - **Active Travel Safety Thresholds**: Evaluates walking/cycling safety based on outdoor AQI, route corridor type (Arterial vs. Greenway), and travel time slot.
   - **Carpooling & Public Transit Optimization**: Cabin air filter recirculation protocols, idling avoidance, and greenway route mapping.
7. **Interactive AirWise Assistant Chatbot**:
   - Conversational AI copilot grounded in real-time city telemetry covering 7 environmental domains with conversation history and responsible medical disclaimers.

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
│ Styling & UI                      │ Tailwind CSS 3.4 + Custom Palette  │
│ Data Visualization                │ Recharts 2.13 (Responsive SVG)     │
│ Iconography                       │ Lucide React 0.454                 │
│ Backend Web Framework             │ FastAPI 0.115+ (Asynchronous ASGI) │
│ Runtime                           │ Python 3.10+                       │
│ Generative AI Engine              │ Google Gemini 3.8 Flash            │
│ Official Google AI SDK            │ google-genai 3.5.0                 │
│ Data Validation & Contracts       │ Pydantic v2 & Pydantic Settings    │
│ HTTP Client & Async Transport     │ HTTPX 0.28                         │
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
        UI["AirWise SaaS Dashboard Shell"]
        Gauge["Multi-Standard AQI Gauge"]
        Chart["Hourly Trend Chart (Recharts)"]
        Planner["Smart Daily Routine Planner"]
        IndoorUI["Indoor Air Quality Assistant"]
        MobilityUI["Green Mobility Advisor"]
        Chat["AirWise Assistant Chat Drawer"]
    end

    subgraph Backend ["FastAPI Asynchronous Backend (Port 8000)"]
        Router["FastAPI API Router (/api/v1)"]
        AQService["Air Quality Telemetry Service"]
        GeminiService["Gemini AI Intelligence Service"]
        IndoorService["Indoor Air Quality Service"]
        MobilityService["Green Mobility Service"]
        PlannerService["Smart Routine Planner Service"]
        Cache["In-Memory SHA-256 TTL Cache"]
        Fallback["Deterministic Rule Engine (CPCB/ASHRAE)"]
    end

    subgraph External ["External Services & AI Providers"]
        OpenMeteo["Open-Meteo & Copernicus CAMS"]
        GoogleGemini["Google Gemini 3.8 Flash (google-genai SDK)"]
    end

    UI --> Router
    Gauge --> Router
    Chart --> Router
    Planner --> Router
    IndoorUI --> Router
    MobilityUI --> Router
    Chat --> Router

    Router --> AQService
    Router --> GeminiService
    Router --> IndoorService
    Router --> MobilityService
    Router --> PlannerService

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

## 9. AI Integration Explanation
AirWise AI uses **Google Gemini 3.8 Flash** via the modern, official **`google-genai` SDK (`genai.Client`)** with strict grounding and security constraints:

1. **Server-Side Credential Isolation**: All Gemini API keys remain strictly on the FastAPI server and are never exposed to client-side code or network headers.
2. **Structured JSON Schemas (`response_schema`)**: Responses are validated against Pydantic models with `response_mime_type="application/json"`, guaranteeing valid, parseable structures without hallucinated fields.
3. **Factual Atmospheric Grounding**: Prompts inject exact measured telemetry ($\text{PM}_{2.5}$, $\text{PM}_{10}$, $\text{NO}_2$, $\text{O}_3$, category, station location). The system prompt forbids fabricating numbers or altering measured values.
4. **Responsible Medical Safety Disclaimers**: Prompts strictly instruct the model to frame advice as preventive exposure reduction and lifestyle modifications, never providing clinical diagnoses or medical certainty.
5. **Deterministic Calibrated Fallbacks**: If the Gemini API key is not configured or network access is restricted, the platform automatically falls back to an integrated deterministic rule engine grounded in official CPCB NAQI breakpoints and ASHRAE 62.2 standards, labeling output provenance transparently.
6. **In-Memory TTL Caching**: Identical request signatures are hashed via SHA-256 and cached for 10 minutes, optimizing latency and reducing API quota usage.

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
# Navigate to backend directory
cd backend

# Copy the example environment file
cp .env.example .env
```

Edit `backend/.env` with your preferred text editor:
```env
PORT=8000
HOST=127.0.0.1
ENVIRONMENT=development
CORS_ORIGINS=["http://localhost:5173", "http://127.0.0.1:5173"]

# Insert your Google Gemini API Key below
GEMINI_API_KEY=your_actual_gemini_api_key_here
GEMINI_MODEL=gemini-3.8-flash
```

*(Optional) Frontend Configuration:*
By default, the Vite dev server proxies `/api` directly to `http://127.0.0.1:8000`. If you wish to set an explicit URL:
```bash
cd ../frontend
cp .env.example .env
# Set VITE_API_URL=http://localhost:8000
```

---

## 12. How to Run Frontend and Backend

### Step 1: Start the FastAPI Backend
```bash
# Open Terminal 1
cd backend

# Create and activate Python virtual environment
# On Windows:
python -m venv venv
.\venv\Scripts\activate

# On macOS/Linux:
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
# Open Terminal 2
cd frontend

# Install Node dependencies
npm install

# Start Vite development server
npm run dev
```
- **Web Application**: `http://localhost:5173`

---

## 13. Application Screenshots Section

| Feature View | Description | Key User Interactions |
| :--- | :--- | :--- |
| **Multi-Standard AQI Overview** | Real-time atmospheric gauge with CPCB Indian NAQI, US EPA AQI, and European CAQI. | One-click standard switching, criteria pollutant bar, and WHO comparisons. |
| **Indoor Air Quality Assistant** | Room-by-room diagnostics, ventilation hygiene, and CADR purifier sizing. | Room tabs (Living, Bedroom, Kitchen, Office, Nursery), floor area slider, window status toggle, and DIY Corsi-Rosenthal guide. |
| **Green Mobility Advisor** | Multimodal transportation matrix modeling the Emission vs. Exposure Paradox. | Commute distance slider (1–35 km), corridor selector (Arterial vs. Greenway), rush hour selector, and 7-mode comparative cards. |
| **Smart Daily Routine Planner** | Diurnal atmospheric dispersion scheduling. | Work schedule inputs, aerobic workout window optimization, and hourly forecast mapping. |
| **Interactive AirWise Copilot** | Conversational Gemini AI assistant with conversation history and domain chips. | 7 domain prompts (Exercise, Indoor, Masks, Mobility, AQI, Plants, Diurnal windows) with safety disclaimers. |

---

## 14. Testing Instructions

AirWise AI includes an automated test suite verifying system health, security, breakpoint mathematics, and Gemini integrations.

### Run All Automated Tests in One Command
```bash
# From repository root (with backend venv active)
python backend/run_all_tests.py
```

### Run Individual Test Suites
```bash
# 1. System Health, API Catalog & Secret-Free Security Audit
python backend/test_system_health.py

# 2. CPCB NAQI Breakpoint Mathematics & Indian City Geocoding
python backend/test_air_quality_api.py

# 3. Google Gemini Structured AI Recommendations (Pydantic Schema Validation)
python backend/test_gemini_integration.py

# 4. Module 1: Indoor Air Quality Assistant & Ventilation Decisions
python backend/test_indoor_scenarios.py

# 5. Module 2: Green Mobility Advisor & Exposure Paradox Modeling
python backend/test_mobility_scenarios.py

# 6. Smart Daily Routine Planner Scenarios
python backend/test_planner_scenarios.py

# 7. Conversational Copilot 7-Domain Test Suite
python backend/test_chat_scenarios.py

# 8. Verify Frontend Production Build & Code Splitting
cd frontend && npm run build
```

---

## 15. Assumptions and Limitations

1. **Atmospheric Data Resolution**:
   Open-Meteo and Copernicus CAMS satellite telemetry operates at $\approx 0.4^\circ$ spatial resolution ($\sim 40\text{ km}$). Hyper-local micro-phenomena (e.g., an idling diesel truck immediately outside a window) require on-premise hardware sensors.
2. **Medical Disclaimer**:
   AirWise AI provides general environmental exposure and lifestyle recommendations based on atmospheric physics and building science. It does **not** provide clinical medical diagnoses, prescription advice, or individualized treatment plans.
3. **Upstream Quota Graceful Degradation**:
   If the Gemini API key exceeds quota or the upstream service is temporarily unreachable, AirWise AI falls back to its calibrated CPCB/WHO/ASHRAE rule engine with clear model provenance labeling.

---

## 16. Future Improvements

1. **IoT Hardware Integration**: Direct integration with consumer air monitors (e.g., PurpleAir, AirGradient, Kaiterra) via MQTT/WebSockets for micro-indoor telemetry.
2. **Smart Home Automation Hooks**: Home Assistant and Apple HomeKit integrations to automatically trigger HVAC dampers and smart plugs when outdoor air is cleaner than indoor air.
3. **Turn-by-Turn Low-Exposure Navigation**: Real-time routing integration via Google Maps Platform Directions API to route pedestrians and cyclists through greenways rather than arterial highways.
4. **Wearable Biosensor Synchronization**: Connecting Garmin/Apple Health metrics (heart rate, respiration rate) to dynamically adjust minute ventilation exposure calculations during outdoor workouts.
5. **Predictive Wildfire Smoke & Crop Burning Models**: Machine learning forecasting models incorporating satellite thermal anomaly points (VIIRS/MODIS) for seasonal stubble burning alerts in northern India.

---

## 📄 License
Developed for **PromptWars Virtual Challenge 06**, organized by **Hack2skill** in collaboration with **Google for Developers**.
Licensed under the [MIT License](LICENSE).
