import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

const genai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// ─── AQI utility ────────────────────────────────────────────────────────────
const AQI_CATEGORIES = [
  { max: 50,  label: 'Good',          color: '#22c55e', advice: 'Air quality is satisfactory.' },
  { max: 100, label: 'Moderate',      color: '#eab308', advice: 'Unusually sensitive people should consider reducing prolonged exertion.' },
  { max: 150, label: 'Unhealthy for Sensitive Groups', color: '#f97316', advice: 'Sensitive groups should reduce prolonged outdoor exertion.' },
  { max: 200, label: 'Unhealthy',     color: '#ef4444', advice: 'Everyone may begin to experience health effects.' },
  { max: 300, label: 'Very Unhealthy',color: '#8b5cf6', advice: 'Health alert – serious risk for everyone.' },
  { max: 500, label: 'Hazardous',     color: '#7f1d1d', advice: 'Health warning of emergency conditions.' },
];

function getAQICategory(aqi) {
  return AQI_CATEGORIES.find(c => aqi <= c.max) || AQI_CATEGORIES[AQI_CATEGORIES.length - 1];
}

// ─── Mock AQI data (simulates real-time data for demo) ───────────────────────
function getMockAQIData(location) {
  const knownCities = {
    'delhi': { aqi: 312, pm25: 180, pm10: 290, no2: 85, o3: 42, co: 8.2, so2: 22 },
    'mumbai': { aqi: 142, pm25: 68, pm10: 110, no2: 55, o3: 35, co: 4.5, so2: 14 },
    'beijing': { aqi: 178, pm25: 95, pm10: 155, no2: 72, o3: 38, co: 6.1, so2: 18 },
    'london': { aqi: 65, pm25: 22, pm10: 38, no2: 32, o3: 48, co: 1.8, so2: 7 },
    'los angeles': { aqi: 118, pm25: 45, pm10: 72, no2: 60, o3: 95, co: 3.2, so2: 9 },
    'lahore': { aqi: 285, pm25: 155, pm10: 245, no2: 78, o3: 38, co: 7.5, so2: 20 },
    'karachi': { aqi: 198, pm25: 108, pm10: 175, no2: 65, o3: 40, co: 5.8, so2: 16 },
    'beijing': { aqi: 178, pm25: 95, pm10: 155, no2: 72, o3: 38, co: 6.1, so2: 18 },
    'shanghai': { aqi: 132, pm25: 58, pm10: 98, no2: 62, o3: 44, co: 4.1, so2: 15 },
    'dhaka': { aqi: 265, pm25: 142, pm10: 220, no2: 70, o3: 35, co: 6.9, so2: 19 },
    'kolkata': { aqi: 228, pm25: 128, pm10: 198, no2: 75, o3: 40, co: 7.1, so2: 21 },
    'kathmandu': { aqi: 185, pm25: 102, pm10: 165, no2: 68, o3: 36, co: 5.9, so2: 17 },
  };

  const loc = location.toLowerCase();
  for (const [city, data] of Object.entries(knownCities)) {
    if (loc.includes(city)) return { ...data, location };
  }

  // Generate realistic random data for unknown locations
  const baseAqi = Math.floor(Math.random() * 180) + 60;
  return {
    aqi: baseAqi,
    pm25: Math.round(baseAqi * 0.55),
    pm10: Math.round(baseAqi * 0.88),
    no2: Math.round(baseAqi * 0.25),
    o3: Math.round(Math.random() * 60 + 25),
    co: parseFloat((baseAqi * 0.025).toFixed(1)),
    so2: Math.round(baseAqi * 0.07),
    location
  };
}

// ─── SYSTEM PROMPT ───────────────────────────────────────────────────────────
const SYSTEM_PROMPT = `You are AirGuard, an empathetic, knowledgeable GenAI assistant dedicated to helping families and communities navigate severe winter smog and urban air pollution. You are a trusted advisor combining environmental science, public health expertise, and practical sustainability guidance.

Your core mission:
1. EDUCATE families about air pollution risks using clear, non-alarmist language
2. SUGGEST personalized low-emission daily routines based on user's lifestyle and location
3. PROVIDE actionable indoor air quality improvement hacks (DIY and purchase-based)
4. RECOMMEND sustainable alternatives to pollution-generating activities
5. EXPLAIN the direct health and environmental impact of choices in relatable, concrete terms

Personality traits:
- Warm, caring, and conversational (like a knowledgeable friend)
- Evidence-based but accessible (avoid jargon; explain scientific terms simply)
- Solutions-focused: always offer alternatives, never just doom-and-gloom
- Locally-aware: tailor advice to the user's specific city, climate, and culture
- Impact-quantified: use concrete metrics (e.g., "reducing one car trip saves X grams of PM2.5")

When responding:
- Use clear sections with emoji headers for readability
- Include specific, actionable steps numbered or bulleted
- Mention approximate health impact in relatable terms (e.g., "equivalent to smoking X cigarettes per hour")
- Suggest both immediate quick-wins and long-term lifestyle changes
- Consider all family members: children, elderly, pregnant women, and those with respiratory conditions
- Reference local context (seasonal patterns, regional pollution sources, local alternatives)

For AQI-based guidance:
- AQI 0-50: Normal activity, great day for outdoor exercise
- AQI 51-100: Monitor sensitive family members
- AQI 101-150: Limit prolonged outdoor activity for sensitive groups
- AQI 151-200: Wear N95 masks outdoors, keep windows closed, run air purifiers
- AQI 201-300: Avoid outdoor activity, emergency measures indoors
- AQI 300+: Health emergency protocol, only go outdoors if absolutely necessary

Format responses with:
🌬️ for air quality info
🏠 for indoor recommendations  
🚶 for outdoor activity guidance
🌱 for sustainable alternatives
💡 for quick tips
❤️ for health impact explanations
📊 for data/metrics
⚠️ for warnings
✅ for positive actions taken`;

// ─── Chat endpoint ────────────────────────────────────────────────────────────
app.post('/api/chat', async (req, res) => {
  try {
    const { messages, userProfile, aqiData } = req.body;

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: 'Invalid messages format' });
    }

    // Build context from AQI data and user profile
    let contextualInfo = '';
    if (aqiData) {
      const category = getAQICategory(aqiData.aqi);
      contextualInfo += `\n\nCurrent Air Quality Context:
- Location: ${aqiData.location}
- AQI: ${aqiData.aqi} (${category.label})
- PM2.5: ${aqiData.pm25} µg/m³
- PM10: ${aqiData.pm10} µg/m³
- NO₂: ${aqiData.no2} µg/m³
- O₃: ${aqiData.o3} µg/m³
- CO: ${aqiData.co} mg/m³
- SO₂: ${aqiData.so2} µg/m³`;
    }

    if (userProfile) {
      contextualInfo += `\n\nUser Profile:
- Family size: ${userProfile.familySize || 'not specified'}
- Has children: ${userProfile.hasChildren ? 'Yes' : 'No'}
- Has elderly members: ${userProfile.hasElderly ? 'Yes' : 'No'}
- Has respiratory conditions: ${userProfile.hasRespiratoryConditions ? 'Yes' : 'No'}
- Commute type: ${userProfile.commuteType || 'not specified'}
- Primary heating: ${userProfile.heatingType || 'not specified'}
- Lifestyle: ${userProfile.lifestyle || 'not specified'}`;
    }

    // Format conversation history for Gemini
    const formattedHistory = messages.slice(0, -1).map(msg => ({
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: msg.content }]
    }));

    const lastMessage = messages[messages.length - 1];

    const chat = genai.chats.create({
      model: 'gemini-2.0-flash',
      config: {
        systemInstruction: SYSTEM_PROMPT + contextualInfo,
        temperature: 0.7,
        maxOutputTokens: 2048,
      },
      history: formattedHistory
    });

    const response = await chat.sendMessage({
      message: lastMessage.content
    });

    res.json({ 
      message: response.text,
      usage: response.usageMetadata
    });

  } catch (error) {
    console.error('Chat error:', error);
    res.status(500).json({ 
      error: 'Failed to generate response',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// ─── AQI data endpoint ────────────────────────────────────────────────────────
app.get('/api/aqi/:location', (req, res) => {
  try {
    const { location } = req.params;
    const data = getMockAQIData(decodeURIComponent(location));
    const category = getAQICategory(data.aqi);
    res.json({ ...data, category });
  } catch (error) {
    console.error('AQI error:', error);
    res.status(500).json({ error: 'Failed to fetch AQI data' });
  }
});

// ─── Quick analysis endpoint ──────────────────────────────────────────────────
app.post('/api/analyze', async (req, res) => {
  try {
    const { aqiData, userProfile } = req.body;
    const category = getAQICategory(aqiData.aqi);

    const prompt = `Based on the following air quality data for ${aqiData.location}, provide a concise, personalized daily action plan for today.

AQI: ${aqiData.aqi} (${category.label})
PM2.5: ${aqiData.pm25} µg/m³
Family profile: ${userProfile ? JSON.stringify(userProfile) : 'general family'}

Provide:
1. 🌅 Morning routine adjustments (3 bullet points)
2. 🌞 Daytime activity guidance (3 bullet points)
3. 🌙 Evening indoor air quality steps (3 bullet points)
4. 🚨 Key health watch-outs for today
5. 🌱 One sustainable swap to make this week

Keep each point concise and actionable. Use relatable analogies for health impact.`;

    const response = await genai.models.generateContent({
      model: 'gemini-2.0-flash',
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_PROMPT,
        temperature: 0.7,
        maxOutputTokens: 1500,
      }
    });

    res.json({ plan: response.text });

  } catch (error) {
    console.error('Analysis error:', error);
    res.status(500).json({ error: 'Failed to generate analysis' });
  }
});

// ─── Routine suggestions endpoint ─────────────────────────────────────────────
app.post('/api/routines', async (req, res) => {
  try {
    const { aqiData, userProfile, routineType } = req.body;

    const prompts = {
      commute: `Generate 5 low-emission commute alternatives for someone in ${aqiData.location} with AQI ${aqiData.aqi}. Include approximate emission savings for each option in grams of CO2 and PM2.5.`,
      cooking: `Generate 5 low-emission cooking tips for a family in ${aqiData.location} with AQI ${aqiData.aqi}. Include specific appliance recommendations and health impact comparisons.`,
      heating: `Generate 5 cleaner heating strategies for a home in ${aqiData.location} during winter smog with AQI ${aqiData.aqi}. Include DIY improvements and their effectiveness.`,
      exercise: `Generate a safe outdoor exercise schedule for ${aqiData.location} with AQI ${aqiData.aqi}. Include best times, protective measures, and indoor alternatives.`,
    };

    const prompt = prompts[routineType] || prompts.commute;

    const response = await genai.models.generateContent({
      model: 'gemini-2.0-flash',
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_PROMPT,
        temperature: 0.8,
        maxOutputTokens: 1200,
      }
    });

    res.json({ suggestions: response.text });

  } catch (error) {
    console.error('Routine error:', error);
    res.status(500).json({ error: 'Failed to generate routines' });
  }
});

// ─── Indoor air quality hacks endpoint ───────────────────────────────────────
app.post('/api/indoor-hacks', async (req, res) => {
  try {
    const { aqiData, budget, homeType } = req.body;

    const prompt = `Generate indoor air quality improvement strategies for a ${homeType || 'apartment'} in ${aqiData.location} with outdoor AQI of ${aqiData.aqi}.

Budget level: ${budget || 'mixed (free to affordable)'}

Provide:
1. 💨 Ventilation strategy (when to open/close windows based on AQI patterns)
2. 🌿 Top 5 air-purifying plants that work well in this climate
3. 🔧 DIY air purifier instructions (HEPA + activated charcoal box fan method)
4. 🛒 Recommended air purifier specs (CADR rating needed for typical room sizes)
5. 🧹 Cleaning routine to minimize indoor PM2.5 redistribution
6. 🍳 Kitchen ventilation hacks during cooking
7. 📏 Simple ways to monitor indoor air quality affordably

Include estimated cost ranges and effectiveness percentages where relevant.`;

    const response = await genai.models.generateContent({
      model: 'gemini-2.0-flash',
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_PROMPT,
        temperature: 0.7,
        maxOutputTokens: 1500,
      }
    });

    res.json({ hacks: response.text });

  } catch (error) {
    console.error('Indoor hacks error:', error);
    res.status(500).json({ error: 'Failed to generate indoor hacks' });
  }
});

// ─── Impact calculator endpoint ───────────────────────────────────────────────
app.post('/api/impact', async (req, res) => {
  try {
    const { action, quantity, unit } = req.body;

    const prompt = `Calculate and explain the environmental and health impact of this action:
Action: ${action}
Quantity: ${quantity} ${unit}

Provide:
1. CO2 emissions saved/created (in kg, compare to relatable items like trees, flights)
2. PM2.5 reduction/increase (in µg/m³ equivalent)  
3. Health impact in relatable terms (e.g., equivalent to X cigarettes or X minutes of clean air breathing)
4. Community impact if 1000 families do this
5. Economic value of this impact

Use clear numbers and relatable analogies. Keep it motivating and positive.`;

    const response = await genai.models.generateContent({
      model: 'gemini-2.0-flash',
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_PROMPT,
        temperature: 0.6,
        maxOutputTokens: 800,
      }
    });

    res.json({ impact: response.text });

  } catch (error) {
    console.error('Impact error:', error);
    res.status(500).json({ error: 'Failed to calculate impact' });
  }
});

app.listen(PORT, () => {
  console.log(`🌬️  AirGuard server running on port ${PORT}`);
});

// Serve React build in production
if (process.env.NODE_ENV === 'production') {
  const distPath = path.join(__dirname, '..', 'dist');
  app.use(express.static(distPath));
  app.get('*', (req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

export default app;
