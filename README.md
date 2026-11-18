# AirWise AI – Smart Urban Air Quality Assistant

[![Challenge](https://img.shields.io/badge/PromptWars-Challenge%2006-0d9488?style=flat-square)](https://hack2skill.com)
[![Organizer](https://img.shields.io/badge/Google%20for%20Developers-Hack2skill-059669?style=flat-square)](https://developers.google.com)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688?style=flat-square&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/React-18.3-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-5.4-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev)
[![Tailwind CSS](https://img.shields.io/badge/TailwindCSS-3.4-38B2AC?style=flat-square&logo=tailwind-css&logoColor=white)](https://tailwindcss.com)
[![Gemini](https://img.shields.io/badge/Google%20Gemini-Generative%20AI-4285F4?style=flat-square&logo=google&logoColor=white)](https://ai.google.dev)

> Developed for **PromptWars Virtual Challenge 06**, organized by **Hack2skill** in collaboration with **Google for Developers**.

**AirWise AI** is a Generative AI-powered urban air quality assistant that empowers citizens to understand air pollution, reduce personal exposure, optimize indoor air quality, plan sustainable daily routines, and adopt environmentally responsible lifestyle decisions.

---

## 🌟 Core Features

1. **Air Quality Dashboard**: Live US & European AQI, PM2.5, PM10, NO2, O3, CO, SO2 with health hazard color coding and hourly forecast trends.
2. **Location-Based Air Quality**: Global city geocoding search and geolocation intelligence.
3. **Personalized AI Health Recommendations**: Demographically tailored health precautions (asthmatics, outdoor athletes, children, elderly) powered by Google Gemini.
4. **Smart Daily Routine Planner**: AI-suggested windows for outdoor exercise, errands, commute, and indoor ventilation.
5. **Indoor Air Quality Assistant**: Room-specific assessments, air purifier sizing calculations, and humidity/plant advice.
6. **Eco-Friendly Transportation Suggestions**: Route & mode comparisons (walking vs cycling vs metro vs EV vs driving) calculating pollution exposure and carbon emissions avoided.
7. **AirWise AI Chatbot**: Conversational assistant answering air quality, mask ratings, pollution mitigation, and climate queries in real-time.
8. **Premium SaaS UI**: Clean off-white palette, deep navy typography, emerald and teal accents, smooth animations, and responsive mobile layout.

---

## 🚀 Quick Start Guide

### Prerequisites
- **Node.js** (v18+)
- **Python** (v3.10+)
- **Google Gemini API Key** (from [Google AI Studio](https://aistudio.google.com/))

---

### 1. Backend Setup

```bash
# Navigate to the backend directory
cd backend

# Create and activate Python virtual environment
python -m venv venv
# On Windows:
venv\Scripts\activate
# On macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Configure environment variables
cp .env.example .env
# Open .env and add your GEMINI_API_KEY

# Start backend server
python run.py
```
Backend API will be running at: `http://127.0.0.1:8000`  
Interactive Swagger Docs: `http://127.0.0.1:8000/docs`

---

### 2. Frontend Setup

```bash
# Open a new terminal and navigate to the frontend directory
cd frontend

# Install dependencies
npm install

# Start Vite development server
npm run dev
```
Frontend Web Application will be running at: `http://localhost:5173`

---

## 🏗️ Architecture & Project Structure

```
airwise-ai/
├── .gitignore               # Comprehensive Git ignore rules
├── .env.example             # Global environment template
├── README.md                # Project documentation
├── backend/                 # FastAPI Asynchronous Service
│   ├── .env.example
│   ├── requirements.txt
│   ├── run.py               # Uvicorn entrypoint
│   └── app/
│       ├── main.py          # FastAPI application & CORS
│       ├── core/
│       │   └── config.py    # Pydantic BaseSettings
│       ├── models/
│       │   └── schemas.py   # Request & response data models
│       ├── services/        # Business logic & 3rd-party integrations
│       └── api/
│           └── routes/      # Modular REST API endpoints
└── frontend/                # React + Vite Client
    ├── index.html
    ├── vite.config.js       # Vite dev server & API proxy
    ├── tailwind.config.js   # Custom design token definitions
    ├── package.json
    └── src/
        ├── App.jsx          # Root application shell
        ├── main.jsx         # React DOM entry
        ├── index.css        # Tailwind directives & styles
        ├── components/      # Modular React components
        ├── services/        # Axios / Fetch API client
        └── utils/           # Helper functions & AQI calculators
```

---

## 🔒 Security & Privacy

- All API keys and secrets are strictly retained on the backend and never exposed to the browser.
- `.env` files are ignored by git; `.env.example` provides non-sensitive defaults.
- Clean repository under 10 MB with main branch-only workflow.

---

## 📄 License

Built for PromptWars Virtual Challenge 06.
