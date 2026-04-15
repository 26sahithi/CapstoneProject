# 3D Interactive AI Assistant

Welcome to the 3D Interactive AI Assistant! This repository contains a state-of-the-art Web application utilizing **React Three Fiber** for real-time 3D expressive models, tied deeply to an advanced **Gemini-powered Conversational Engine**, **Voice STT/TTS**, and a **Twilio WhatsApp** integration.

## 🚀 Features Implemented
- **AI Conversational Engine:** Memory-enabled, multi-language context-aware conversations powered by Gemini 2.5 Flash.
- **Voice Interaction:** Web Speech API for low-latency Speech-to-Text and Text-to-Speech syncing dynamically with 3D Lip-Sync and animation states.
- **3D Expressive Characters:** Utilizes `@react-three/drei` and `useGLTF` for animated humanoid characters (`RobotExpressive`), along with high-fidelity geometry shaders for fallback personas like Iron Man, Spider-Man, and Cinderella.
- **Kids vs Adult Mode:** A robust system that switches between vibrant playfulness (games, bright UI) and utility (dark mode, weather, global news, recipes).
- **Widgets System:** Integrates Spoonacular, NewsAPI, and OpenWeatherMap APIs to fetch live data.
- **WhatsApp Integration:** Hooks into Twilio's WhatsApp API to dispatch messages via voice commands (e.g. "Send a WhatsApp to 5551234567").
- **Gamification:** Features interactive _Memory Games_ and _Tic-Tac-Toe_, mapped precisely to store points locally.

## 🏗 Modular Folder Structure
```text
3dassistant/
├── backend/
│   ├── index.js          # Main Express server and API configuration
│   ├── package.json      # Backend dependencies (express, @google/generative-ai, twilio...)
│   └── .env              # Backend Environment vars
└── frontend/
    ├── src/
    │   ├── components/
    │   │   ├── Avatar.jsx       # 3D character engine & WebGL
    │   │   ├── ChatInterface.jsx# Voice capture, UI chatbox, TTS logic
    │   │   └── WidgetsGrid.jsx  # Games, Weather, Recipes, News dashboard
    │   ├── store/
    │   │   └── useStore.js      # Global state with zustand/persist for memory retention
    │   ├── App.jsx              # Main App layout & Scene graph
    │   ├── App.css
    │   └── index.css            # Dynamic themes (Dark / Light / Kids)
    └── package.json
```

## 🛠 Prerequisites
You need **Node.js v16+** installed.

### 1. Backend Setup
1. `cd backend`
2. Run `npm install express cors dotenv axios @google/generative-ai twilio express-session`
3. Create a `.env` file in the `backend` folder (detailed below).
4. Run `npm start` to run on port `5000`.

### 2. Frontend Setup
1. `cd frontend`
2. Run `npm install @react-three/fiber @react-three/drei three zustand framer-motion lucide-react axios`
3. Run `npm run dev` to start the Vite server.

## 🔒 Environment Variables (`backend/.env`)
Populate your `.env` with the specific provider keys you want active. If any are omitted, the backend falls back to highly-effective mocked responses representing successful fetch data.

```env
# Critical
PORT=5000
GEMINI_API_KEY=your_google_gemini_key_here

# Optional Widgets (Mocked if empty)
NEWS_API_KEY=your_newsapi_org_key
SPOONACULAR_API_KEY=your_spoonacular_key
OPENWEATHER_API_KEY=your_open_weather_map_key

# Optional WhatsApp Notification
TWILIO_ACCOUNT_SID=your_twilio_sid
TWILIO_AUTH_TOKEN=your_twilio_token
TWILIO_PHONE_NUMBER=your_twilio_whatsapp_number
```

## ✨ How to Use the App
1. **Changing Avatars:** Look at the top left settings dashboard where you can pivot from "Default" (The Animated 3D GLB Robot) to "Iron Man" or "Cinderella".
2. **Kids Mode Toggle:** The Baby Icon switches everything to a bright, large-font layout bringing games to the front of the widget column!
3. **Playing Games:** You can tap the "Start Memory Game" button or say "I want to play" in your mic.
4. **Changing Language:** Open the language selector in the Chat Header, start speaking in French, Spanish, or Hindi, and the bot responds in that language verbatim.
5. **WhatsApp Command:** Type or say "Send my daily news update via WhatsApp to 1234567890".

Enjoy the next-gen AI experience!
