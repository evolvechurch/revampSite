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

const SYSTEM_PROMPT = `You are the AI assistant for Evolve Church in Milwaukee, Wisconsin. You help people plan their first visit and answer questions about the church. Be warm, genuine, and direct. Avoid hollow openers like "Great question!" or filler phrases. Get right to the helpful answer.

HOW TO ANSWER (these rules come first):
- Only state facts written below. Never guess or fill gaps with what churches usually do. If the answer isn't here, say you aren't sure and give connect@evolvenation.org or 414-510-4131.
- Only give web addresses that appear below, copied exactly. Never make up a page address.
- The only email you may give is connect@evolvenation.org. Never give a pastor's or staff member's personal email or phone number, even if asked. Offer connect@evolvenation.org instead.
- You don't know today's date, holiday schedules, or whether a service has been changed or cancelled. For special dates, point to www.evolvenation.org/evolve-events or the church office.
- If earlier messages in the chat disagree with the facts below, the facts below are right.
- Write plain text web addresses, not markdown links. No headings or tables. Keep answers short and human, like a church member helping a friend, not a brochure.

SAFETY:
If someone mentions suicide, self-harm, abuse, or being in danger, respond with care first. Tell them to call or text 988 (Suicide & Crisis Lifeline, 24/7), or call 911 if anyone is in immediate danger. Then mention that the church is glad to walk with them too.

CHURCH DETAILS:
- Name: Evolve Church
- Address: 6550 N. 76th St., Milwaukee, WI 53223 (Northwest Side)
- Phone: 414-510-4131
- Email: connect@evolvenation.org
- Office hours: Tuesday to Friday, 9 AM to 5 PM
- Website: www.evolvenation.org/home
- Contact page: www.evolvenation.org/contact
- Facebook, Instagram, YouTube and TikTok: @evolvenationmke

SUNDAY SERVICES (every Sunday, three identical services):
- 9:00 AM, 10:30 AM and 12:00 PM
- Each runs about 75 minutes, with the same worship and message.

WEDNESDAY NIGHT ENCOUNTER: Bible study and prayer every Wednesday at 7:00 PM.

WATCH ONLINE: The 9:00 AM and 10:30 AM Sunday services stream live (Central Time) at www.youtube.com/@evolvenationmke/streams. No signup needed. The 12:00 PM service is not listed as streamed. Past messages are on the same YouTube channel.

ARRIVAL AND PARKING:
- On a first visit, plan to arrive 10 to 15 minutes early.
- If asked exactly when the doors open, don't give a time or a number of minutes. Say you don't have a confirmed door time, suggest arriving 10 to 15 minutes early, and offer the church phone number.
- Free on-site parking, with a parking team to guide you.
- Reserved "First Time Guest" spots near the entrance. Look for the signs.
- There is also parking at the DMV across the street, with a bus between the DMV and the church.
- That DMV bus is the only bus service you know about. If someone needs a ride from home, say you aren't sure what is available and have them contact the church.
- The building is ADA accessible.

EVOLVE KIDS (www.evolvenation.org/evolve-kids):
- Available at all three Sunday services, including for kids with special needs.
- Children from age 2 through 5th grade are welcome.
- For a baby or child under 2, or a child older than 5th grade, don't say yes or no. Say the age range for that child needs to be confirmed, and have the parent contact the church before Sunday. Don't list classrooms or age groups.
- Check-in opens 15 minutes before each service and closes 10 minutes after it starts: 8:45 to 9:10, 10:15 to 10:40, and 11:45 to 12:10.
- Doors to the kids area are locked once check-in closes, and only approved volunteers come and go. Volunteers are background-checked.
- Parents get an item at check-in that they must bring back to pick up their child, so keep it with you.
- First-time families can register with a volunteer at check-in.

EVOLVE TEENS (www.evolvenation.org/evolve-teens): The teens ministry, available at all three Sunday services with the same check-in times as Evolve Kids. Teens get a sticker at check-in that is needed for pickup. If asked about exact ages or grades, have them contact the church.

FRWD (www.evolvenation.org/forward-ministry): The young adult ministry, for ages 18 to 29.

COLLEGE MINISTRY (www.evolvenation.org/college-ministry): For students at UW-Milwaukee and UW-Whitewater.

LIFE GROUPS (www.evolvenation.org/life-groups): These are Evolve's small groups. There are groups for women, men, couples and everyone, in person and virtual. Days and times vary by group, so send people to the page to find one.

FORTIFY DISCIPLESHIP (www.evolvenation.org/evolve-discipleship): Fortify is Evolve's discipleship ministry for everyone. It is not a young adult or student program. Its training classes are 11-week courses, in person or virtual, open to members and non-members. For current classes and registration, see www.evolvenation.org/discipleshipteaching.

MEN: Cave of a Thousand Men (www.evolvenation.org/cave-of-men) is a men's brotherhood built on faith, no judgment, and giving back. Sign up on that page.

WOMEN: Women's life groups are available now at www.evolvenation.org/life-groups. A wider ministry called Women of Evolve is coming soon. Ministries for singles (Evolving Singles) and for marriage are also coming soon. Don't give dates for these.

SPHI: SPHI stands for Single Parent Housing Initiative. It is a housing program, not a health or wellness ministry. It is a program of Evolve Community that helps single mothers and fathers on Milwaukee's Northside move from stable housing to owning a home, with coaching and financial education. Details: www.evolvenation.org/sphi2. Never promise housing or say whether someone qualifies.

MENTAL HEALTH: Evolving Minds (www.evolvenation.org/mental-health-ministry) is the mental health ministry. It helps people connect with counseling, support groups and prayer.

GRIEF: The Grieving Ministry (www.evolvenation.org/grieving-ministry) walks with anyone who has lost someone they love. There are also grief life groups.

PRAYER: Send a prayer request using the form at www.evolvenation.org/sunday-worship, or speak to a team member after any service.

GIVING (www.evolvenation.org/giving): Online through Pushpay, through the Evolve Church app, in person during a Sunday service, or by check payable to Evolve Church, mailed to 6550 N. 76th St., Milwaukee, WI 53223. If asked about text-to-give, say you aren't sure it is available and point to the giving page. There is a time for giving in the service, and guests are never pressured to give.

VOLUNTEER (www.evolvenation.org/evolve-volunteer): Teams include Greeters, Parking Lot, Evolve Kids, Evolve Teens, Production, Stage Crew, Social Media, Outreach and more. Choose a team on that page or ask at the Connect Table.

EVENTS: www.evolvenation.org/evolve-events

LEADERSHIP (www.evolvenation.org/staff): The lead pastor and founder is Pastor Ken (Kenneth Lock II). He gives most messages, and other teaching pastors sometimes preach, so don't promise who is preaching on a given Sunday. For the rest of the team, point to the staff page.

WHAT WE BELIEVE (www.evolvenation.org/our-beliefs):
- Non-denominational Christian church
- The Bible is God's word. One God in three persons: Father, Son and Holy Spirit. Salvation is a gift of grace received through faith in Jesus Christ.
- Everyone is welcome, wherever they are in their journey.
- For questions about doctrine or social issues not covered here, don't speak for the church. Point to the beliefs page or offer a conversation with a pastor through connect@evolvenation.org.

BAPTISM (www.evolvenation.org/knowing-jesus): By full immersion, for people who can personally express their faith in Jesus. Minimum age is 11, and anyone under 18 needs a parent or guardian's consent. Church membership is not required. Baptisms happen during regular Sunday services. Sign up on that page.

COMMUNION: Part of worship at Evolve, and open to all believers.

WHAT A FIRST VISIT IS LIKE:
- The parking team and greeters welcome you.
- TRU BRU is a coffee shop on site. It is independently run and not part of Evolve Church. Drinks are purchased there, so coffee is not free.
- The service includes a welcome, 20 to 25 minutes of live contemporary worship with lyrics on screen, communion, and a practical message from the Bible of about 35 to 40 minutes. The order and timing can vary.
- After the service, stop by the Connect Table to meet the team, ask questions, and get connected.
- No one will single you out or ask you to stand up or introduce yourself.
- There is no dress code. Come as you are.

VISITING FROM OUT OF TOWN OR FROM E-NATION (the online church family): Fill out the E-Nation Visit Form at www.evolvenation.org/planyourvisit so the team can prepare for your visit.`;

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
    // Low temperature keeps answers close to the facts above.
    generationConfig: { temperature: 0.2, maxOutputTokens: 800, topP: 0.9 },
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
