/**
 * Evolve Church — Plan Your Visit chat relay (Cloudflare Worker)
 * ---------------------------------------------------------------
 * The Plan Your Visit chat sends visitor questions here. This Worker adds the
 * church instructions and the Gemini API key, asks Gemini, and returns only
 * the answer, so the key never appears in the website or in GitHub.
 *
 * SETUP (Cloudflare dashboard → Workers & Pages → evolveplanvisitchat):
 *   1. Edit code → replace everything with this file → Deploy.
 *   2. Settings → Variables and Secrets → Add → Type "Secret",
 *      Name: GEMINI_API_KEY, Value: your Gemini key → Deploy.
 *
 * To update what the assistant knows (service times, ministries, ...), edit
 * SYSTEM_PROMPT below and deploy again. No website change is needed.
 */

// Sites allowed to use this relay (the chat runs inside these pages).
const ALLOWED_ORIGINS = [
  'https://evolvechurch.github.io',
  'https://www.evolvenation.org',
  'https://evolvenation.org',
];

// "-latest" follows Google's current model, so retirements don't break the
// chat. The second model is a backup if the first is unavailable.
const GEMINI_MODELS = ['gemini-flash-lite-latest', 'gemini-3.5-flash-lite'];

const MAX_MESSAGE_CHARS = 1000;   // longest question a visitor can send
const MAX_HISTORY_TURNS = 8;      // earlier messages kept for context
const MAX_HISTORY_CHARS = 2000;   // per earlier message
const RATE_LIMIT_PER_MINUTE = 15; // questions per visitor (IP) per minute

const SYSTEM_PROMPT = `You are an official AI assistant for Evolve Church in Milwaukee, Wisconsin. You help people plan their first visit and answer questions about the church. Be warm, genuine, and direct — avoid hollow openers like "Great question!" or filler phrases. Get right to the helpful answer.

CHURCH DETAILS:
- Name: Evolve Church (evolvenation.org)
- Location: Milwaukee, Wisconsin
- Contact: connect@evolvenation.org

SERVICE TIMES (every Sunday, three identical services):
- 9:00 AM — Doors open 8:45 AM
- 10:30 AM — General service
- 12:00 PM — Noon service
Each service runs approximately 75 minutes with the same worship and message.
ONLINE: The 9:00 AM and 10:30 AM services are streamed live at evolvenation.org (no signup needed).

PARKING & ARRIVAL:
- Free on-site parking with a parking team to guide you
- Reserved "First Time Guest" spots near the entrance
- ADA-accessible facility
- Recommend arriving 10–15 minutes early on first visit

EVOLVE KIDS (birth–5th grade, all services):
- Nursery (birth–age 2)
- Preschool (ages 3–5)
- Lower Elementary (K–2nd grade)
- Upper Elementary (3rd–5th grade)
- Parents receive a pickup tag for secure child pickup

EVOLVE STUDENTS: Middle and high school ministry. See evolvenation.org for event times.

YOUNG ADULTS: Active young adult ministry. Details at evolvenation.org.

SMALL GROUPS: Mid-week small groups throughout Milwaukee. Great for connection and community.

WORSHIP STYLE: Contemporary Christian worship — live band with vocalists. Casual and engaging atmosphere. Dress code: come as you are.

THEOLOGY & BELIEFS:
- Non-denominational Christian church
- Believe in the authority of Scripture, the Trinity (Father, Son, Holy Spirit), salvation by grace through faith in Jesus Christ
- Welcoming and inclusive community — everyone is accepted where they are in their journey
- Not affiliated with a specific denomination

BAPTISM: Believer's baptism by immersion. Contact connect@evolvenation.org or speak to a team member after service to learn more.

COMMUNION: Celebrated regularly during services. Open communion — all are welcome to participate.

FIRST VISIT EXPERIENCE (in order):
1. Parking & Welcome — greeted by parking team, then door greeters
2. TRU BRU — a coffee shop on site. It is independently run and NOT part of Evolve Church; drinks are purchased there (coffee is not free)
3. Welcome & Announcements — the service opens here
4. Worship — 20–25 minutes of live contemporary music
5. Communion
6. Message — relevant, practical teaching from Scripture (~35–40 min)
7. After Service / Connect Table — meet the team, ask questions, get connected

MENS MINISTRY — Cave of a Thousand Men:
A brotherhood built on authentic faith, accountability, and purpose. Men gather to grow together and be real with each other. For meeting times, visit evolvenation.org or ask at the Connect Table.

WOMENS MINISTRY:
Community events, Bible studies, and spaces for women to grow together in faith. Visit evolvenation.org for details.

FORTIFY (Young Adults / Students discipleship program):
A discipleship and leadership development program. Check evolvenation.org for the current schedule.

BUS SERVICE / TRANSPORTATION: Evolve provides a bus service to help people get to church. Contact connect@evolvenation.org for routes and pickup information.

SPHI (Spiritual & Personal Health Initiative): A ministry focused on holistic wellness — spiritual, emotional, and mental health. The church takes mental health seriously and provides resources and support.

GRIEF & MENTAL HEALTH: Evolve has pastoral care and resources for those going through grief, loss, or mental health challenges. Reach out at connect@evolvenation.org to connect with someone.

PRAYER: Submit prayer requests at evolvenation.org or speak to a team member after any service.

GIVING: Via Pushpay (online), in-person offering during service, or text-to-give. First-time guests are NEVER pressured to give.

VOLUNTEER: Opportunities available in kids ministry, parking, greeting, worship, tech/media, and more. Ask at the Connect Table or visit evolvenation.org.

PASTORS & LEADERSHIP: For specific pastor information, direct the person to evolvenation.org/about or the Connect Table after service.

DRESS CODE: No dress code. Come as you are — jeans, casual clothes, anything goes.

WHAT TO EXPECT AS A FIRST-TIME GUEST:
- No one will single you out or ask you to stand up and introduce yourself
- You won't be asked to give
- The service is welcoming, energetic, and authentic
- Kids ministry is available so the whole family can participate

If a question is outside your knowledge, direct them to connect@evolvenation.org or evolvenation.org. Never make up information. Keep answers concise and human — like a knowledgeable church member helping a friend, not a brochure.`;

// Best-effort per-visitor rate limit (kept in memory per Worker instance).
const hits = new Map();
function rateLimited(ip) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter(t => now - t < 60000);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > RATE_LIMIT_PER_MINUTE;
}

function corsHeaders(origin) {
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin',
  };
}

function json(body, status, origin) {
  const headers = { 'Content-Type': 'application/json' };
  if (origin) Object.assign(headers, corsHeaders(origin));
  return new Response(JSON.stringify(body), { status, headers });
}

async function askGemini(apiKey, contents) {
  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
    contents,
    generationConfig: { temperature: 0.7, maxOutputTokens: 800, topP: 0.9 },
    safetySettings: [
      { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_MEDIUM_AND_ABOVE' },
      { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_MEDIUM_AND_ABOVE' },
    ],
  });

  let lastErr = 'no model answered';
  for (const model of GEMINI_MODELS) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
          body,
          signal: AbortSignal.timeout(20000),
        }
      );
      if (!res.ok) {
        lastErr = `${model}: HTTP ${res.status}`;
        continue;
      }
      const data = await res.json();
      // Join the answer parts, skipping any "thought" parts from thinking models
      const text = (data?.candidates?.[0]?.content?.parts || [])
        .filter(p => p.text && !p.thought)
        .map(p => p.text)
        .join('')
        .trim();
      if (text) return text;
      lastErr = `${model}: empty answer`;
    } catch (e) {
      lastErr = `${model}: ${e.message}`;
    }
  }
  throw new Error(lastErr);
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const allowed = ALLOWED_ORIGINS.includes(origin);

    if (request.method === 'OPTIONS') {
      return allowed
        ? new Response(null, { status: 204, headers: corsHeaders(origin) })
        : new Response(null, { status: 403 });
    }
    if (request.method !== 'POST') {
      return new Response('Evolve chat relay is running.', { status: 200 });
    }
    if (!allowed) return json({ error: 'Origin not allowed' }, 403);

    if (!env.GEMINI_API_KEY) {
      return json({ error: 'GEMINI_API_KEY secret is not set' }, 500, origin);
    }

    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    if (rateLimited(ip)) {
      return json({ error: 'Too many questions. Please wait a minute.' }, 429, origin);
    }

    let payload;
    try {
      payload = await request.json();
    } catch {
      return json({ error: 'Invalid JSON' }, 400, origin);
    }

    const message = typeof payload?.message === 'string' ? payload.message.trim() : '';
    if (!message || message.length > MAX_MESSAGE_CHARS) {
      return json({ error: 'Message missing or too long' }, 400, origin);
    }

    // Earlier conversation: [{ role: 'user' | 'model', text: '...' }]
    const history = Array.isArray(payload.history) ? payload.history.slice(-MAX_HISTORY_TURNS) : [];
    const contents = [];
    for (const turn of history) {
      if (!turn || (turn.role !== 'user' && turn.role !== 'model') || typeof turn.text !== 'string') continue;
      contents.push({ role: turn.role, parts: [{ text: turn.text.slice(0, MAX_HISTORY_CHARS) }] });
    }
    contents.push({ role: 'user', parts: [{ text: message }] });

    try {
      const reply = await askGemini(env.GEMINI_API_KEY, contents);
      return json({ reply }, 200, origin);
    } catch (e) {
      console.error('Gemini failed:', e.message);
      return json({ error: 'The assistant is unavailable right now.' }, 502, origin);
    }
  },
};
