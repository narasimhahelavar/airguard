# 🌬️ AirGuard – Winter Smog & Air Pollution Assistant

A **GenAI-powered assistant** that helps families and communities navigate severe winter smog and urban air pollution. Built with React + Vite (frontend) and Express + Gemini API (backend).

## ✨ Features

| Feature | Description |
|---|---|
| 🌬️ **Real-time AQI Dashboard** | Live air quality metrics with animated gauge, pollutant bars (PM2.5, PM10, NO₂, O₃, CO, SO₂), and health comparisons |
| 💬 **AI Chat Assistant** | Conversational Gemini-powered chatbot with full AQI context and family profile awareness |
| 📅 **Low-Emission Routines** | AI-generated commute, cooking, heating, and exercise guides tailored to current pollution levels |
| 🏠 **Indoor Air Hacks** | Personalized strategies by budget and home type: DIY purifiers, plants, ventilation schedules, and product picks |
| 📊 **Impact Calculator** | Quantify the environmental & health impact of everyday choices with relatable analogies |
| 🌅 **Daily Plan** | One-click AI-generated morning/afternoon/evening plan based on current AQI |
| 👨‍👩‍👧 **Family Profile** | Personalization by family size, vulnerable members, commute type, and home heating |

## 🚀 Setup

### 1. Clone & Install
```bash
cd airguard
npm install
```

### 2. Configure API Key
```bash
cp .env.example .env
# Edit .env and add your Gemini API key:
# GEMINI_API_KEY=your_key_here
```

Get a free Gemini API key at: https://aistudio.google.com/app/apikey

### 3. Run Development Server
```bash
npm run dev
```

This starts:
- **Backend** (Express + Gemini API) on `http://localhost:3001`
- **Frontend** (React + Vite) on `http://localhost:5173`

Open `http://localhost:5173` in your browser.

## 🏗️ Architecture

```
airguard/
├── server/
│   └── index.js          # Express backend + Gemini API integration
├── src/
│   ├── App.jsx            # Main app with routing & state
│   ├── index.css          # Global styles & CSS variables
│   ├── main.jsx           # React entry point
│   └── components/
│       ├── Header.jsx         # Sticky nav with location picker & AQI badge
│       ├── AQIDashboard.jsx   # AQI gauge, pollutant bars, health context
│       ├── ChatAssistant.jsx  # Gemini-powered conversational UI
│       ├── RoutinePanel.jsx   # Low-emission routine generator
│       ├── IndoorHacksPanel.jsx  # Indoor air quality strategies
│       ├── ImpactCalculator.jsx  # Environmental impact quantifier
│       ├── ProfileSetup.jsx   # Family profile modal
│       └── DailyPlanModal.jsx # AI-generated daily action plan
└── public/
    └── favicon.svg
```

## 🌍 Supported Cities (Pre-configured AQI Data)

| City | Typical Winter AQI | Level |
|---|---|---|
| Delhi | ~312 | Hazardous |
| Lahore | ~285 | Hazardous |
| Dhaka | ~265 | Very Unhealthy |
| Kolkata | ~228 | Very Unhealthy |
| Karachi | ~198 | Unhealthy |
| Kathmandu | ~185 | Unhealthy |
| Beijing | ~178 | Unhealthy |
| Mumbai | ~142 | Unhealthy for Sensitive |
| Los Angeles | ~118 | Unhealthy for Sensitive |
| London | ~65 | Moderate |

Any city can be entered — the app generates realistic AQI estimates.

## 🔧 API Endpoints

| Endpoint | Method | Description |
|---|---|---|
| `/api/aqi/:location` | GET | Fetch AQI data for a city |
| `/api/chat` | POST | Gemini conversational assistant |
| `/api/analyze` | POST | Generate daily action plan |
| `/api/routines` | POST | Low-emission routine suggestions |
| `/api/indoor-hacks` | POST | Indoor air quality strategies |
| `/api/impact` | POST | Environmental impact calculations |

## 🧰 Tech Stack

- **Frontend**: React 18, Vite 5, vanilla CSS with custom properties
- **Backend**: Node.js, Express 4
- **AI**: Google Gemini 2.0 Flash (`@google/genai`)
- **Fonts**: DM Sans (UI), JetBrains Mono (data)

## 📄 License

MIT
