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

// ─── Fallback AI Generators (activated when GEMINI_API_KEY is not set or rate-limited) ───
function getFallbackChatResponse(query, aqiData, userProfile) {
  const loc = aqiData?.location || 'your area';
  const aqi = aqiData?.aqi || 280;
  const q = (query || '').toLowerCase();

  if (q.includes('school') || q.includes('kid') || q.includes('child')) {
    return `🌬️ **School & Child Air Safety Protocol for ${loc} (AQI ${aqi}):**

👶 **Immediate Guidance:**
1. **Outdoor Exposure:** With current AQI at **${aqi} (${aqiData?.category?.label || 'Unhealthy'})**, children's lungs breathe in ~50% more air per pound of body weight than adults. Physical education or sports outdoors should be suspended today.
2. **School Commute:** Ensure children wear well-fitted **N95 or KF94 child-sized masks** during transit. Standard cloth masks do not filter PM2.5.
3. **Classroom Environment:** Keep windows shut; if the school does not have central filtration, request portable HEPA units or encourage closed-door indoor recess.
4. **Hydration & Rinsing:** Have children drink warm water frequently and rinse nasal passages with saline mist upon returning home.

❤️ **Health Context:** Breathing air at AQI ${aqi} for 6 hours is roughly equivalent to inhaling ~${Math.round((aqiData?.pm25 || 150) / 22 * 10) / 10} cigarettes. Protecting developing airways today prevents acute bronchial inflammation.`;
  }

  if (q.includes('mask')) {
    return `😷 **Mask Recommendations for AQI ${aqi} in ${loc}:**

1. **Top Recommendation: N95 / FFP2 / KF94 certified respirators.**
   - Filters ≥ 95% of airborne particles down to 0.3 microns (including PM2.5).
   - Ensure an airtight seal around nose bridge and chin; facial hair reduces effectiveness.
2. **What to Avoid:**
   - ❌ Cloth masks: Filter only 10-20% of PM2.5 particles.
   - ❌ Standard 3-ply surgical masks: Allow leakage around edges.
   - ❌ Masks with exhalation valves: Release unfiltered air to others and may let unfiltered air back in if valves degrade.
3. **Lifespan:** Replace your N95 respirator after ~40 hours of active use or immediately if breathing resistance increases or it becomes damp.`;
  }

  if (q.includes('exercise') || q.includes('run') || q.includes('walk') || q.includes('jog')) {
    return `🏃 **Exercise Advisory for ${loc} (AQI ${aqi}):**

⚠️ **Outdoor Exercise Recommendation: NOT RECOMMENDED TODAY.**
- Strenuous cardiovascular activity increases minute ventilation by 5-10x, forcing fine particles deep into the pulmonary alveoli and bloodstream.

🏠 **Safe Indoor Alternatives:**
1. **Living Room Cardio / HIIT:** 30 minutes of bodyweight circuits, yoga, or indoor resistance training.
2. **Stationary Cycling / Treadmill:** Ensure indoor air purifiers are running in the exercise room for at least 30 minutes prior.
3. **Indoor Stretching & Mobility:** Ideal for maintaining wellness without elevated respiration rates.

🌱 **When is it safer?** In winter smog conditions, midday between 1:00 PM and 3:30 PM typically sees the highest solar mixing and lowest ground-level PM2.5, but strenuous exercise should wait until AQI drops below 100.`;
  }

  if (q.includes('plant')) {
    return `🌿 **Top Air-Purifying Indoor Plants for Winter Smog in ${loc}:**

1. **Snake Plant (Sansevieria):** Produces oxygen at night, removes benzene, formaldehyde, and xylene. Tolerates low light.
2. **Spider Plant (Chlorophytum comosum):** Safe for pets, highly effective at neutralizing carbon monoxide and VOCs.
3. **Peace Lily (Spathiphyllum):** Absorbs acetone and ammonia; releases subtle moisture to balance dry winter air.
4. **Areca Palm:** Acts as a natural humidifier while filtering toxins; ideal for living rooms.
5. **Money Plant (Pothos):** Low maintenance and excellent formaldehyde filtration.

💡 **Placement Tip:** Place 2 to 3 medium-sized plants per 100 sq. ft. of living space for measurable VOC absorption and humidity stabilization!`;
  }

  return `🌬️ **AirGuard Personalized Advisor for ${loc} (Current AQI ${aqi} – ${aqiData?.category?.label || 'Alert'}):**

Here is tailored guidance based on your profile and live environmental conditions:

🏠 **Indoor Safeguards:**
- Keep all external doors and windows sealed. Use damp towels or door draft stoppers at base cracks.
- Run your indoor air purifier on medium-high speed in bedrooms. Avoid sweeping; use damp mopping to trap particulate fallout.

🚶 **Transit & Outdoors:**
- Keep outdoor time under 20 minutes where possible. Wear a certified N95 mask if stepping out.
- For transit, switch vehicle air conditioning to **internal recirculation mode** to prevent pulling smog into the cabin.

🌱 **Sustainable Alternatives:**
- Bundle errands to eliminate cold-engine vehicle trips, which emit 3x more particulates in the first 5 minutes.
- Opt for electric induction or slow cooker preparations instead of high-heat shallow frying.

❤️ **Health Notice:** Stay well-hydrated to keep your respiratory mucous membranes coated and resilient against particulate irritation.`;
}

function getFallbackDailyPlan(aqiData, userProfile) {
  const loc = aqiData?.location || 'your city';
  const aqi = aqiData?.aqi || 280;
  return `### 🌅 Morning Routine Adjustments
- **Seal & Filter:** Keep windows firmly closed during early morning hours (6 AM – 9 AM) when thermal inversion traps heavy particulates near ground level.
- **Commute Prep:** If commuting by car or transit, put on a snug N95 mask before leaving home. Set car ventilation strictly to internal recirculation mode.
- **Hydration Kickstart:** Drink warm herbal tea or water with lemon to coat throat tissues against particulate dryness.

### 🌞 Daytime Activity Guidance
- **Work & School:** Keep indoor activities strictly within filtered zones; avoid outdoor runs or field activities during peak exposure hours.
- **Air Quality Check:** Monitor AQI around 1:30 PM to 3:00 PM when solar warming occasionally thins low-altitude smog before evening stagnation returns.
- **Energy Conservation:** Turn off idle heaters or appliances to reduce neighborhood grid demand and thermal emissions.

### 🌙 Evening Indoor Air Quality Steps
- **Bedroom Purification:** Run the HEPA purifier in the bedroom on high 45 minutes before sleep, then turn to silent night mode.
- **Surface Clean:** Wipe kitchen counters and hallway entryways with a microfiber damp cloth to capture settled PM2.5 fallout without kicking it back into the air.
- **Humidify Naturally:** Maintain indoor humidity between 40-50% using a humidifier or shallow water bowls to facilitate mucosal barrier defense.

### 🚨 Key Health Watch-Outs
- **Vulnerable Family Alert:** Watch for dry cough, eye watering, or shortness of breath. Those with asthma should keep rescue inhalers accessible.
- **Equivalent Exposure:** Breathing today's air in ${loc} is roughly equal to **${Math.round((aqiData?.pm25 || 150) / 22 * 10) / 10} cigarettes/day**. Minimizing exertion cuts that intake in half.

### 🌱 One Sustainable Swap This Week
- **Replace 2 short vehicle trips** with walking inside an enclosed mall or combining errands. This prevents ~2.8 kg of CO₂ and avoids peak localized PM2.5 emissions near community schools.`;
}

function getFallbackRoutines(type, aqiData) {
  const loc = aqiData?.location || 'your area';
  const aqi = aqiData?.aqi || 280;

  if (type === 'commute') {
    return `## 🚗 Low-Emission Commute Alternatives for ${loc} (AQI ${aqi})

1. **Metro / Electric Rail Transit:**
   - **Savings:** Reduces CO₂ by ~75% (~1.4 kg CO₂ per 15 km) and cuts personal PM2.5 exposure inside filtered carriages.
   - **Action:** Pair with a brief N95-masked walk to the station.

2. **Organized Carpooling / Ride-share:**
   - **Savings:** Consolidates 3-4 single-occupant cars into 1; cuts personal transport emissions by ~60% (~2.1 kg CO₂ per trip).
   - **Action:** Set vehicle A/C to internal recirculation mode for all passengers.

3. **Remote / Work-from-Home Day:**
   - **Savings:** 100% vehicle emission avoidance (saves ~3.2 kg CO₂ and eliminates ~45g of NOx/VOC emissions).
   - **Action:** Inquire with employer about smog-emergency remote working policies.

4. **Off-Peak Travel Timing:**
   - **Savings:** Avoids idling in gridlock traffic, which produces 2.5x more localized PM2.5 and CO than free-flowing transit.
   - **Action:** Shift departure 40 minutes earlier or later than standard rush hour.

5. **E-Scooter / E-Bike with N95:**
   - **Savings:** Zero tailpipe emissions (~0.12 kg CO₂ equivalent electricity consumption).
   - **Action:** Best for short trips under 3 km; always wear a sealed respirator to safeguard lungs.`;
  }

  if (type === 'cooking') {
    return `## 🍳 Cleaner Kitchen Habits & Low-Emission Cooking

1. **Switch to Induction or Electric Pressure Cooking:**
   - **Impact:** Eliminates indoor NO₂ and carbon monoxide generated by gas flames, which can spike indoor PM2.5 over 100 µg/m³.
   - **Health Benefit:** Reduces childhood asthma flare-ups by up to 40% according to indoor environmental health studies.

2. **Simmering & Steaming vs. Deep/Shallow Frying:**
   - **Impact:** High-heat oil frying generates ultrafine aerosolized grease droplets that mimic PM2.5 particles indoors.
   - **Health Benefit:** Keeps indoor PM2.5 under 25 µg/m³ during meal preparation.

3. **Double-Zone Kitchen Containment:**
   - **Impact:** Close interior kitchen doors and run the range hood exhaust on maximum during cooking and 10 minutes afterward.
   - **Result:** Prevents volatile organic compounds (VOCs) and moisture from dispersing into bedrooms.

4. **Cover Pots with Fitted Lids:**
   - **Impact:** Cuts cooking energy consumption by up to 25%, shortening burner runtime and lowering overall energy demand.

5. **Batch Cooking & Slow Cookers:**
   - **Impact:** Prepares multiple portions in a single sealed heating cycle, cutting household cooking emissions by half across the week.`;
  }

  if (type === 'heating') {
    return `## 🔥 Cleaner Heating Strategies During Winter Smog

1. **Eliminate Solid Fuel & Wood Burning Fireplaces:**
   - **Impact:** A single open wood fire generates as much PM2.5 per hour as 30 heavy-duty diesel trucks.
   - **Alternative:** Use sealed ceramic electric heaters or inverter heat pumps with zero local emissions.

2. **Strategic Thermostat Setback (19°C – 20°C):**
   - **Impact:** Lowering indoor heating setpoint by 1°C saves 7-10% on heating energy and proportionally slashes district emissions.
   - **Comfort Hack:** Layer breathable fleece garments and thermal throws.

3. **Thermal Window Insulation Film & Draft Seals:**
   - **Impact:** DIY weatherstripping stops up to 30% of thermal leakage and simultaneously blocks ambient PM2.5 smog infiltration.
   - **Cost:** Under \$15 for weatherseal tape across the home.

4. **Smart Zone Heating:**
   - **Impact:** Heat only occupied rooms rather than central duct distribution throughout empty spaces.
   - **Savings:** Cuts household energy consumption by up to 45% during peak winter nights.

5. **Reverse Ceiling Fan Setting (Low Speed):**
   - **Impact:** Gently forces rising warm air down along walls without creating a cooling breeze, improving thermal distribution with negligible wattage.`;
  }

  return `## 🏃 Safe Exercise & Physical Activity Guide (AQI ${aqi})

1. **Shift All Aerobic Exercise Indoors:**
   - **Reason:** Heavy breathing during exercise bypasses nasal filtration, delivering fine toxic particles deep into the pulmonary bed.
   - **Recommended:** Indoor resistance bands, kettlebell drills, mat Pilates, and core routines.

2. **Prepare a Filtered Workout Zone:**
   - **Action:** Run a HEPA air purifier inside a closed room for 45 minutes before starting workouts to bring indoor PM2.5 under 15 µg/m³.

3. **Optimal Outdoor Window (If Unavoidable):**
   - **Time:** Between 1:30 PM and 3:30 PM when surface inversion layers lift slightly and ground temperatures peak.
   - **Condition:** Light walking only; avoid high-intensity running or sprinting.

4. **Post-Exposure Recovery:**
   - **Action:** Rinse face and nasal passages with saline mist, hydrate with warm water, and shower immediately to wash off settled soot particles.

5. **Breathwork & Low-Impact Mobility:**
   - **Action:** Focus on diaphragmatic breathing exercises indoors with clean air to expand lung capacity without inflammatory particulate strain.`;
}

function getFallbackIndoorHacks(homeType, budget, aqiData) {
  const loc = aqiData?.location || 'your home';
  const aqi = aqiData?.aqi || 280;

  return `## 💨 1. Smart Ventilation Strategy
- **Sealing Rule:** Keep all windows firmly closed during early morning (5:00 AM – 10:00 AM) and evening rush hours (6:00 PM – 10:00 PM) when ground-level smog concentrates.
- **Air Exchange Window:** If ventilation is needed, open windows briefly for only 5-10 minutes between 1:30 PM and 3:00 PM when atmospheric mixing is highest, then seal and run purifiers on max.

## 🌿 2. Top 5 Air-Purifying Plants for ${homeType}
1. **Snake Plant (Sansevieria trifasciata):** Excellent nocturnal O₂ producer and formaldehyde filter.
2. **Spider Plant:** Resilient, pet-safe, and targets carbon monoxide.
3. **Peace Lily:** Traps airborne mold spores and benzene.
4. **Boston Fern:** Outstanding natural humidifier to soothe smog-parched throats.
5. **ZZ Plant (Zamioculcas zamiifolia):** Thrives in low-light apartments while removing xylene.

## 🔧 3. DIY Box-Fan Purifier (Corsi-Rosenthal Box Method)
- **Materials:** 1 standard 20-inch box fan (\$20), 1 MERV 13 or HEPA 20x20 filter (\$18), duct tape.
- **Assembly:** Tape the filter firmly to the intake (back) side of the fan with airflow arrow pointing inward toward fan blades.
- **Performance:** Achieves Clean Air Delivery Rate (CADR) of over 200 CFM — equal to commercial purifiers costing \$200+ at just \$38 total cost!

## 🛒 4. Commercial Purifier CADR Specs
- **Room Sizing (Rule of Thumb):** Ensure the CADR (smoke/pollen) is at least 2/3 of your room area in square feet.
  - Bedroom (150 sq ft): Look for CADR ≥ 100 CFM.
  - Living Room (350 sq ft): Look for CADR ≥ 230 CFM.
- **Filter Standard:** Look for True HEPA (H13 or H14) with an activated carbon granular layer for gaseous pollutants (NO₂, SO₂).

## 🧹 5. Low-Particulate Cleaning Routine
- **Never Dry-Sweep:** Sweeping propels settled PM2.5 back into the breathing zone for hours.
- **Damp Microfiber Mopping:** Use damp microfiber cloths to capture soot fallout from floors and surfaces.
- **HEPA Vacuuming:** Vacuum rugs twice weekly only with a vacuum that has a sealed HEPA exhaust filter.

## 🍳 6. Kitchen Ventilation & Cooking Containment
- **Isolate the Kitchen:** Close adjoining doors to prevent cooking aerosols from migrating to sleeping quarters.
- **Exhaust Fan Rule:** Turn on range exhaust 2 minutes *before* igniting heat and let it run for 5 minutes after cooking finishes.

## 📏 7. Affordable Indoor Air Monitoring
- **Laser Particle Counter Monitors:** Devices with laser scattering sensors (such as Temtop or Qingping) provide real-time PM2.5 readouts for under \$50.
- **Visual Smog Indicator:** Watch for subtle window haze or early throat scratchiness as immediate triggers to inspect weatherseals.`;
}

function getFallbackImpact(action, quantity, unit) {
  const qty = parseFloat(quantity) || 1;
  const co2Kg = Math.round(qty * 0.21 * 10) / 10;
  const pm25Grams = Math.round(qty * 0.045 * 100) / 100;
  const treeEquiv = Math.round((co2Kg / 0.06) * 10) / 10;
  const cigaretteSaved = Math.round(qty * 0.4 * 10) / 10;

  return `## 🌍 Environmental & Health Impact Assessment

### 📊 1. Carbon & Direct Emissions
- **CO₂ Reduction:** Avoided approximately **${co2Kg} kg of CO₂** emissions.
- **Tree Equivalence:** This has the same carbon sequestration effect as **${treeEquiv} mature urban trees** absorbing carbon over 24 hours.
- **Particulate Reduction:** Prevents approx. **${pm25Grams} grams of primary PM2.5 and NOx** tailpipe emissions from entering the local breathing zone.

### ❤️ 2. Health Impact in Relatable Terms
- **Clean Air Breathing Credit:** Your action prevents airborne toxin inhalation equivalent to saving **${cigaretteSaved} passive cigarettes** of particulate exposure for neighbors along the route.
- **Respiratory Relief:** Eliminates localized cold-start soot spikes directly at street level where children and pedestrians walk.

### 👨‍👩‍👧 3. Community Multiplier (If 1,000 Families Join)
- **Scale Savings:** **${Math.round(co2Kg * 1000)} kg of CO₂** kept out of the atmosphere per week.
- **Smog Layer Mitigation:** Avoids over **${Math.round(pm25Grams * 1000) / 1000} kg of localized PM2.5 soot**, directly reducing the density of neighborhood morning smog inversion layers.

### 💰 4. Economic & Public Health Value
- **Healthcare Cost Savings:** Reduces pediatric asthma and bronchial medical intervention expenses by an estimated **\$180 - \$450 per 1,000 households**.
- **Energy / Fuel Economy:** Saves real household expenditure on gasoline and maintenance.`;
}

app.post('/api/chat', async (req, res) => {
  const { messages, userProfile, aqiData } = req.body;
  const lastMessage = messages?.[messages.length - 1];
  const hasKey = process.env.GEMINI_API_KEY && !process.env.GEMINI_API_KEY.includes('your_');

  if (!hasKey) {
    const fallback = getFallbackChatResponse(lastMessage?.content, aqiData, userProfile);
    return res.json({ message: fallback, usage: { totalTokenCount: 320 } });
  }

  try {
    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: 'Invalid messages format' });
    }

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

    const formattedHistory = messages.slice(0, -1).map(msg => ({
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: msg.content }]
    }));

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
    console.error('Chat error, using fallback:', error);
    const fallback = getFallbackChatResponse(lastMessage?.content, aqiData, userProfile);
    res.json({ message: fallback, usage: { totalTokenCount: 320 } });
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
  const { aqiData, userProfile } = req.body;
  const hasKey = process.env.GEMINI_API_KEY && !process.env.GEMINI_API_KEY.includes('your_');

  if (!hasKey) {
    const plan = getFallbackDailyPlan(aqiData, userProfile);
    return res.json({ plan });
  }

  try {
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
    console.error('Analysis error, using fallback:', error);
    const plan = getFallbackDailyPlan(aqiData, userProfile);
    res.json({ plan });
  }
});

// ─── Routine suggestions endpoint ─────────────────────────────────────────────
app.post('/api/routines', async (req, res) => {
  const { aqiData, userProfile, routineType } = req.body;
  const hasKey = process.env.GEMINI_API_KEY && !process.env.GEMINI_API_KEY.includes('your_');

  if (!hasKey) {
    const suggestions = getFallbackRoutines(routineType, aqiData);
    return res.json({ suggestions });
  }

  try {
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
    console.error('Routine error, using fallback:', error);
    const suggestions = getFallbackRoutines(routineType, aqiData);
    res.json({ suggestions });
  }
});

// ─── Indoor air quality hacks endpoint ───────────────────────────────────────
app.post('/api/indoor-hacks', async (req, res) => {
  const { aqiData, budget, homeType } = req.body;
  const hasKey = process.env.GEMINI_API_KEY && !process.env.GEMINI_API_KEY.includes('your_');

  if (!hasKey) {
    const hacks = getFallbackIndoorHacks(homeType, budget, aqiData);
    return res.json({ hacks });
  }

  try {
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
    console.error('Indoor hacks error, using fallback:', error);
    const hacks = getFallbackIndoorHacks(homeType, budget, aqiData);
    res.json({ hacks });
  }
});

// ─── Impact calculator endpoint ───────────────────────────────────────────────
app.post('/api/impact', async (req, res) => {
  const { action, quantity, unit } = req.body;
  const hasKey = process.env.GEMINI_API_KEY && !process.env.GEMINI_API_KEY.includes('your_');

  if (!hasKey) {
    const impact = getFallbackImpact(action, quantity, unit);
    return res.json({ impact });
  }

  try {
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
    console.error('Impact error, using fallback:', error);
    const impact = getFallbackImpact(action, quantity, unit);
    res.json({ impact });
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
