const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const axios = require('axios');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const twilio = require('twilio');

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const fs = require('fs');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const usersFile = './users.json';
if (!fs.existsSync(usersFile)) {
    fs.writeFileSync(usersFile, JSON.stringify([]));
}
const getUsers = () => JSON.parse(fs.readFileSync(usersFile));
const saveUsers = (users) => fs.writeFileSync(usersFile, JSON.stringify(users, null, 2));

const JWT_SECRET = process.env.JWT_SECRET || 'supersecret_3d_assistant';

app.post('/api/auth/register', async (req, res) => {
    try {
        const { username, password } = req.body;
        if (!username || !password) return res.status(400).json({ error: "Missing fields" });
        const users = getUsers();
        if (users.find(u => u.username === username)) {
            return res.status(400).json({ error: "Username already exists" });
        }
        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = { id: Date.now().toString(), username, password: hashedPassword };
        users.push(newUser);
        saveUsers(users);
        const token = jwt.sign({ id: newUser.id, username }, JWT_SECRET, { expiresIn: '7d' });
        res.json({ token, username });
    } catch (e) {
        res.status(500).json({ error: "Server error" });
    }
});

app.post('/api/auth/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        const users = getUsers();
        const user = users.find(u => u.username === username);
        if (!user) return res.status(400).json({ error: "Invalid credentials" });
        
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(400).json({ error: "Invalid credentials" });
        
        const token = jwt.sign({ id: user.id, username }, JWT_SECRET, { expiresIn: '7d' });
        res.json({ token, username });
    } catch (e) {
        res.status(500).json({ error: "Server error" });
    }
});

const PORT = process.env.PORT || 5000;

let twilioClient = null;
if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
  twilioClient = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
}

const userMemory = {};

app.post('/api/chat', async (req, res) => {
  try {
    const { message, history, character, language, userId = 'default_user' } = req.body;
    
    let contextStr = "";
    if (history && Array.isArray(history)) {
        contextStr = history.map(m => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`).join('\n');
    }
    
    let reply = "Processing...";
    let animation = "Talking";
    let emotion = "Neutral";

      const personaMap = {
          'ironman': 'Iron Man (confident, witty, realistic human in advanced tech suit)',
          'spiderman': 'Spider-Man (funny, energetic, realistic human suit version)',
          'cinderella': 'Cinderella (soft, kind, realistic princess human)',
          'harry': 'Harry Potter (curious, intelligent, realistic wizard student look)',
          'barbie': 'Barbie (cheerful, stylish, modern realistic human version)',
          'superheroGirl': 'Superhero Girl (bold, inspiring, realistic female superhero)',
          'kidsguide': 'Friendly Kid Guide (playful, simple, for children learning)',
          'animeHuman': 'Anime Style Human (expressive, friendly)'
      };
      const persona = personaMap[character] || 'a helpful AI';

      if (!process.env.GEMINI_API_KEY) {
          reply = `You must provide GEMINI_API_KEY to answer: ${message}`;
      } else {
          const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
      const aiLang = language === 'Indian English' ? 'pure English (you may use a universally understood tone, but strictly no Hindi words)' : language;
      const systemInstruction = `You are a highly capable, realistic 3D digital assistant. Act entirely as the character persona: ${persona}.
Respond ONLY in ${aiLang}.
Even if the user types in English or another language, you MUST reply exclusively in ${aiLang}.
Translate seamlessly, understand cultural contexts, and provide natural responses in ${aiLang}. 
Here is your conversation memory so far:\n${contextStr}\n
Keep responses concise, expressive. At the end of the response, provide your animation and emotion like so: [ANIM: Listening|Speaking|Idle] [EMO: Happy|Sad|Angry|Thinking|Neutral]`;
      
      const model = genAI.getGenerativeModel({
        model: "gemini-2.5-flash",
        systemInstruction: systemInstruction
      });
      
      const result = await model.generateContent(message);
      let rawReply = result.response.text();
      
      const animMatch = rawReply.match(/\[ANIM:\s*([A-Za-z]+)\]/);
      if (animMatch) {
          animation = animMatch[1];
          rawReply = rawReply.replace(animMatch[0], '').trim();
      } else {
          animation = "Speaking";
      }

      const emoMatch = rawReply.match(/\[EMO:\s*([A-Za-z]+)\]/);
      if (emoMatch) {
          emotion = emoMatch[1];
          rawReply = rawReply.replace(emoMatch[0], '').trim();
      } else {
          emotion = "Neutral";
      }
      
      reply = rawReply;
    }

    res.json({ reply, animation, emotion });
  } catch (error) {
    console.error("Chat error:", error.message);
    if (error.message && (error.message.includes('429') || error.message.includes('quota') || error.message.includes('Too Many Requests'))) {
        res.json({ reply: "Whoa there, I'm a bit dizzy! We are talking too fast and have hit the free tier speed limit for the Gemini AI. Give me about 20 seconds to catch my breath and ask me again!", animation: "Sad", emotion: "Sad" });
    } else {
        res.status(500).json({ error: error.message, stack: error.stack });
    }
  }
});

app.get('/api/news', async (req, res) => {
  try {
    const { lat, lon, category = 'general', global } = req.query;
    const cacheBuster = `_=${Date.now()}`; // Mandatory Cache Buster
    
    // GNews strongly relies on GNEWS_API_KEY, falling back to old env if swapped
    const apiKey = process.env.GNEWS_API_KEY || process.env.NEWS_API_KEY;

    // 4. SUPPORT MULTIPLE NEWS TYPES (India vs Global)
    let countryParam = global === 'true' ? '' : '&country=in';
    let articles = [];

    if (!apiKey) {
        console.warn("[NEWS API] Missing GNews API Key! Using ultra-live public proxy fallback.");
        try {
            const fbRes = await axios.get(`https://ok.surf/api/v1/cors/news-feed`);
            let all = [];
            if (category === 'technology' || category === 'sports' || category === 'business' || category === 'health') {
                const catKey = Object.keys(fbRes.data).find(k => k.toLowerCase() === category.toLowerCase());
                if (catKey) all = fbRes.data[catKey];
            } else {
                Object.values(fbRes.data).forEach(arr => { if (Array.isArray(arr)) all = all.concat(arr); });
            }
            articles = all.map(a => ({
               title: a.title, source: { name: a.source }, url: a.link, description: a.title, publishedAt: new Date().toISOString()
            }));
        } catch (e) {
            return res.status(400).json({ error: "Missing API Key and free proxy failed. Cannot fetch live news." });
        }
    } else {
        // 1. USE GNEWS API // 2. IMPLEMENT CODE
        if (category === 'general' || category === 'all') {
            const cats = ['technology', 'sports', 'business'];
            const urls = cats.map(cat => 
                `https://gnews.io/api/v4/top-headlines?category=${cat}${countryParam}&lang=en&max=10&apikey=${apiKey}&${cacheBuster}`
            );
            const responses = await Promise.allSettled(urls.map(url => axios.get(url)));
            responses.forEach(r => {
                if (r.status === 'fulfilled' && r.value.data.articles) {
                    articles = articles.concat(r.value.data.articles);
                }
            });
        } else {
            const url = `https://gnews.io/api/v4/top-headlines?category=${category}${countryParam}&lang=en&max=10&apikey=${apiKey}&${cacheBuster}`;
            const response = await axios.get(url);
            articles = response.data.articles || [];
        }
    }

    if (!articles || articles.length === 0) {
        return res.status(500).json({ error: "Unable to fetch latest news" });
    }

    let validArticles = articles.filter(a => a && a.title);

    // SORT BY LATEST explicitly
    validArticles.sort((a, b) => {
        const dateA = new Date(a.publishedAt || Date.now()).getTime();
        const dateB = new Date(b.publishedAt || Date.now()).getTime();
        return dateB - dateA;
    });

    // DEBUG LOGGING (Ensuring 2026/live data prints clearly)
    validArticles.slice(0, 5).forEach(article => {
        console.log(`[DEBUG GNEWS] Fetched Live News Article Date: ${article.publishedAt || 'N/A'}`);
    });

    // RANDOMIZATION (Shuffle the top 15 latest mildly to prevent visual sameness on refresh)
    let topArticles = validArticles.slice(0, 15);
    topArticles.sort(() => Math.random() - 0.5);

    // Send absolute fresh batch
    res.json({ articles: topArticles.slice(0, 5).map(a => ({ 
        title: a.title, 
        source: a.source?.name || 'GNews Live', 
        url: a.url, 
        abstract: a.description 
    }))});

  } catch (error) {
    console.error("News error:", error);
    res.status(500).json({ error: "Unable to fetch latest news" });
  }
});

const usedRecipeIds = new Set();
app.get('/api/recipes', async (req, res) => {
  try {
    const { filter } = req.query; // e.g. 'vegetarian', 'fast'
    
    if (process.env.SPOONACULAR_API_KEY) {
        let tags = filter === 'Veg' ? 'vegetarian' : filter === 'Healthy' ? 'healthy' : '';
        const url = `https://api.spoonacular.com/recipes/random?number=5${tags ? '&tags='+tags : ''}&apiKey=${process.env.SPOONACULAR_API_KEY}`;
        const response = await axios.get(url);
        
        let validRecipe = response.data.recipes.find(r => !usedRecipeIds.has(r.id));
        if (!validRecipe && response.data.recipes.length > 0) validRecipe = response.data.recipes[0]; // fallback
        
        if (validRecipe) {
            usedRecipeIds.add(validRecipe.id);
            res.json({
                recipe: {
                    id: validRecipe.id,
                    title: validRecipe.title,
                    time: validRecipe.readyInMinutes + " min",
                    difficulty: validRecipe.readyInMinutes > 40 ? "Hard" : "Medium",
                    image: validRecipe.image,
                    ingredients: validRecipe.extendedIngredients?.map(i => i.original) || [],
                    instructions: validRecipe.analyzedInstructions?.[0]?.steps?.map(s => s.step) || [validRecipe.instructions] || []
                }
            });
        } else {
            res.json({ recipe: null });
        }
    } else {
        // Fallback to TheMealDB (Free, No Auth required for basic usage)
        const url = `https://www.themealdb.com/api/json/v1/1/random.php`;
        const response = await axios.get(url);
        const meal = response.data.meals[0];
        const ingredients = [];
        for(let i=1; i<=20; i++) {
            if (meal['strIngredient' + i]) {
                ingredients.push(meal['strIngredient' + i] + ' - ' + meal['strMeasure' + i]);
            }
        }
        res.json({
          recipe: {
            id: meal.idMeal,
            title: meal.strMeal,
            time: "30 min",
            difficulty: "Medium",
            image: meal.strMealThumb,
            ingredients: ingredients,
            instructions: meal.strInstructions.split('. ').filter(s => s.trim().length > 0).map(s => s + '.')
          }
        });
    }
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch recipes" });
  }
});

app.get('/api/weather', async (req, res) => {
    try {
        const { lat = 28.6139, lon = 77.2090 } = req.query; // default New Delhi
        
        // Open-Meteo API (Free, No Auth required!)
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&daily=weathercode,temperature_2m_max,temperature_2m_min&timezone=auto`;
        const response = await axios.get(url);
        
        const current = response.data.current_weather;
        const daily = response.data.daily;
        
        // simple map for WMO codes
        const codeMap = {
            0: 'Clear', 1: 'Mostly Clear', 2: 'Partly Cloudy', 3: 'Overcast',
            45: 'Fog', 48: 'Fog', 51: 'Drizzle', 53: 'Drizzle', 55: 'Drizzle',
            61: 'Rain', 63: 'Rain', 65: 'Rain', 71: 'Snow', 73: 'Snow', 75: 'Snow',
            95: 'Thunderstorm', 96: 'Thunderstorm', 99: 'Thunderstorm'
        };
        
        let geocodeCity = "Current Location";
        try {
            // Reverse geocode to get city name for free using Nominatim
            const geoUrl = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`;
            const geoRes = await axios.get(geoUrl, { headers: { "User-Agent": "3DAssistant" }});
            geocodeCity = geoRes.data?.address?.city || geoRes.data?.address?.town || geoRes.data?.address?.county || "Local Area";
        } catch(e) {} // ignore if it fails

        const conditionDesc = codeMap[current.weathercode] || 'Clear';

        res.json({
            current: {
                temp: current.temperature,
                condition: conditionDesc,
                description: conditionDesc.toLowerCase(),
                city: geocodeCity
            },
            forecast: daily.time.slice(0, 5).map((date, i) => ({
                date: date,
                temp: Math.round((daily.temperature_2m_max[i] + daily.temperature_2m_min[i]) / 2),
                condition: codeMap[daily.weathercode[i]] || 'Clear'
            }))
        });

    } catch (error) {
        console.error("Weather error:", error);
        res.status(500).json({ error: "Failed to fetch weather" });
    }
});

app.post('/api/whatsapp', async (req, res) => {
    try {
        const { to, message } = req.body;
        if (twilioClient && process.env.TWILIO_PHONE_NUMBER) {
            await twilioClient.messages.create({
                body: message,
                from: `whatsapp:${process.env.TWILIO_PHONE_NUMBER}`,
                to: `whatsapp:${to}`
            });
            res.json({ success: true, msg: "WhatsApp sent successfully!" });
        } else {
            res.json({ success: false, msg: "Twilio not configured. Mock success!" });
        }
    } catch (error) {
        console.error("WhatsApp error:", error);
        res.status(500).json({ error: "Failed to send WhatsApp message" });
    }
});

app.listen(PORT, () => {
  console.log(`Backend server running on port ${PORT}`);
});
