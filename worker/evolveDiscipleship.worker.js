/**
 * ============================================================
 *  EVOLVE CHURCH | DISCIPLESHIP FORMS WORKER
 *  Reads registration forms from CCB (form_list) and returns the
 *  discipleship forms as JSON with their open and close dates.
 *
 *  Used by evolveDiscipleshipTraining.html on GitHub Pages.
 *
 *  Setup (one time):
 *    1. Cloudflare dashboard > Workers > evolve-discipleship > Edit code
 *    2. Replace everything with this file and deploy
 *    3. Settings > Variables and Secrets > add two Secrets:
 *         CCB_USER = your CCB API username
 *         CCB_PASS = your CCB API password
 *       (CCB_USERNAME and CCB_PASSWORD also work if already added.)
 *    4. In CCB at admin.php?id=api_settings, make sure the API user
 *       has the "form_list" service checked
 *    5. Optional: bind a KV namespace to this Worker as CLASSES_KV.
 *       It keeps the last good list for up to 7 days if CCB is down.
 *
 *  For staff: put the course name in the CCB form title and set the form's
 *  start and end dates. To show class details on the card, add any of these
 *  as their own lines in the form description:
 *    Classes begin: January 12, 2027
 *    When: Tuesdays at 6:30 PM
 *    Format: In person
 *
 *  Test: open https://evolve-discipleship.<your-subdomain>.workers.dev
 *  in a browser. You should see JSON with a forms list.
 * ============================================================
 */

const CCB_API = 'https://evolvenation.ccbchurch.com/api.php';
const CACHE_SECONDS = 900;                /* 15 minutes. Keeps CCB calls low. */
const RETRY_SECONDS = 60;                 /* pause after a failed CCB call */
const MAX_STALE_SECONDS = 7 * 24 * 3600;  /* how long an old list may cover an outage */
const KV_KEY = 'discipleship-forms-v2';

const ALLOWED_ORIGINS = [
  'https://evolvechurch.github.io',
  'https://www.evolvenation.org',
  'https://evolvenation.org'
];

/* Only forms whose title contains one of these, or whose id is listed, are returned. */
const TITLE_KEYWORDS = [
  'discipleship',
  'faith foundations',
  'life of a disciple',
  'life more abundantly',
  'sword of the spirit',
  'evangelist',
  'apologetics'
];
const ALWAYS_INCLUDE_IDS = ['315', '316', '317', '318'];

/* Last good list, and the last failure, kept while this Worker stays warm. */
let saved = null;     /* { savedAt, forms } */
let failure = null;   /* { at, error } */

export default {
  async fetch(request, env, ctx) {
    return handleDiscipleshipForms(request, env, ctx);
  }
};

/* Exported separately so it can be dropped into an existing worker as a route. */
export async function handleDiscipleshipForms(request, env, ctx) {
  const cors = corsHeaders(request.headers.get('Origin') || '');

  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (request.method !== 'GET') return json({ error: 'Method not allowed' }, 405, cors);

  const user = env.CCB_USER || env.CCB_USERNAME;
  const pass = env.CCB_PASS || env.CCB_PASSWORD;
  if (!user || !pass) {
    return json({ error: 'CCB credentials are not configured on the worker.' }, 500, cors);
  }

  if (age(saved) > CACHE_SECONDS && env.CLASSES_KV) {
    const stored = await env.CLASSES_KV.get(KV_KEY, 'json').catch(() => null);
    if (stored && (!saved || stored.savedAt > saved.savedAt)) saved = stored;
  }
  if (age(saved) <= CACHE_SECONDS) return list(saved, 'HIT', cors);

  if (!failure || (Date.now() - failure.at) / 1000 > RETRY_SECONDS) {
    try {
      saved = { savedAt: Date.now(), forms: await loadForms(user, pass) };
      failure = null;
      if (env.CLASSES_KV) {
        ctx.waitUntil(env.CLASSES_KV.put(KV_KEY, JSON.stringify(saved))
          .catch(err => console.error('Could not save the list:', String(err))));
      }
      return list(saved, 'MISS', cors);
    } catch (err) {
      failure = { at: Date.now(), error: err.message };
      console.error(err.message);
    }
  }

  /* CCB failed: use the last good list if there is a recent one. */
  if (age(saved) <= MAX_STALE_SECONDS) return list(saved, 'STALE', cors);
  return json({ error: failure.error }, 502, cors);
}

function age(entry) {
  return entry ? (Date.now() - entry.savedAt) / 1000 : Infinity;
}

async function loadForms(user, pass) {
  let res, xml;
  try {
    res = await fetch(CCB_API + '?srv=form_list', {
      headers: { Authorization: 'Basic ' + btoa(user + ':' + pass) },
      signal: AbortSignal.timeout(20000)
    });
    xml = await res.text();
  } catch (err) {
    throw new Error('Could not reach CCB');
  }
  if (!res.ok) throw new Error('CCB responded with HTTP ' + res.status);

  const ccbError = xml.match(/<error[^>]*number="(\d+)"[^>]*>([\s\S]*?)<\/error>/i);
  if (ccbError) throw new Error('CCB API error ' + ccbError[1] + ': ' + clean(ccbError[2]));
  if (!/<items[\s>\/]/i.test(xml)) throw new Error('CCB did not return a form list');

  return parseForms(xml).filter(f => f.published && f.public && isDiscipleshipForm(f));
}

/* ── PARSING ─────────────────────────────────────────────── */
function parseForms(xml) {
  const out = [];
  const re = /<form\s+id="(\d+)"[^>]*>([\s\S]*?)<\/form>/g;
  let m;
  while ((m = re.exec(xml)) !== null) {
    const block = m[2];
    const details = classDetails(tag(block, 'description'));
    const deadline = details.deadline;
    delete details.deadline;
    out.push({
      id: m[1],
      title: tag(block, 'title'),
      start: toISO(tag(block, 'start')),
      end: toISO(tag(block, 'end')) || deadline,   /* the form's End date wins over the written deadline */
      status: tag(block, 'status'),
      public: tag(block, 'public') === 'true',
      published: tag(block, 'published') !== 'false',
      url: tag(block, 'url'),
      ...details
    });
  }
  return out;
}

/* Reads the "Registration deadline:", "Classes begin:", "When:" and "Format:" lines. Nothing else in the description is returned. */
function classDetails(description) {
  const lines = clean(description.replace(/<br\s*\/?>|<\/(p|div|li)>/gi, '\n').replace(/<[^>]*>/g, ''))
    .split(/\r?\n/).map(l => l.trim());
  const find = re => {
    for (const line of lines) {
      const m = line.match(re);
      if (m) return m[1].trim().slice(0, 120);
    }
    return '';
  };
  return {
    deadline: toISO(find(/^registration deadline\s*:\s*(.+)$/i)),
    startDate: toISO(find(/^class(?:es)? (?:begins?|starts?)\s*:\s*(.+)$/i)),
    schedule: find(/^when\s*:\s*(.+)$/i),
    format: find(/^format\s*:\s*(.+)$/i)
  };
}

function tag(block, name) {
  const m = block.match(new RegExp('<' + name + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + name + '>', 'i'));
  return m ? clean(m[1]) : '';
}

function clean(s) {
  return String(s)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'")
    .replace(/&nbsp;|&#160;/g, ' ').replace(/&amp;/g, '&')
    .trim();
}

/* Accepts 2026-09-15, 2026-09-15 23:59:00, 9/15/2026, or September 15, 2026. Returns YYYY-MM-DD or ''. */
function toISO(s) {
  if (!s) return '';
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return m[1] + '-' + m[2] + '-' + m[3];
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (m) return m[3] + '-' + m[1].padStart(2, '0') + '-' + m[2].padStart(2, '0');
  m = s.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})\b/i);
  if (m) {
    const month = 'janfebmaraprmayjunjulaugsepoctnovdec'.indexOf(m[1].toLowerCase()) / 3 + 1;
    return m[3] + '-' + String(month).padStart(2, '0') + '-' + m[2].padStart(2, '0');
  }
  return '';
}

function isDiscipleshipForm(f) {
  if (ALWAYS_INCLUDE_IDS.includes(f.id)) return true;
  const t = f.title.toLowerCase();
  return TITLE_KEYWORDS.some(k => t.includes(k));
}

/* ── RESPONSE HELPERS ────────────────────────────────────── */
function corsHeaders(origin) {
  const allowed = ALLOWED_ORIGINS.includes(origin) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
  return {
    'Access-Control-Allow-Origin': allowed ? origin : ALLOWED_ORIGINS[0],
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Vary': 'Origin'
  };
}

function baseHeaders() {
  return {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'public, max-age=300'
  };
}

function list(entry, cacheState, cors) {
  const body = { source: 'ccb', fetchedAt: new Date(entry.savedAt).toISOString(), forms: entry.forms };
  return new Response(JSON.stringify(body), { status: 200, headers: { ...cors, ...baseHeaders(), 'X-Cache': cacheState } });
}

function json(obj, status, cors) {
  return new Response(JSON.stringify(obj), { status, headers: { ...cors, ...baseHeaders(), 'Cache-Control': 'no-store' } });
}
