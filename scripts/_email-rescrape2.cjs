#!/usr/bin/env node
/**
 * Pass 2: recover staff emails for bot-walled sites via Wayback Machine snapshots.
 * Env: RESCRAPE_MAX (default 24), RESCRAPE_BUDGET (ms, default 100000), CONC (default 3)
 * State: data/email-rescrape-state.json -> done2/results2
 */
const fs = require("fs");
const path = require("path");
const dns = require("dns");
dns.setDefaultResultOrder("ipv4first");

const DATA = path.join(__dirname, "..", "data", "coaches-scraped.json");
const STATE = path.join(__dirname, "..", "data", "email-rescrape-state.json");

const MAX = parseInt(process.env.RESCRAPE_MAX || "24", 10);
const BUDGET = parseInt(process.env.RESCRAPE_BUDGET || "100000", 10);
const CONC = parseInt(process.env.CONC || "3", 10);
const TIMEOUT = 15000;

function slog(msg) { fs.appendFileSync(path.join(__dirname, "..", "data", "rescrape2.log"), msg + "\n"); console.log(msg); }
function loadJSON(f, dflt) { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return dflt; } }

const data = loadJSON(DATA, []);
const state = loadJSON(STATE, { done: {}, results: {}, done2: {}, results2: {} });
state.done2 = state.done2 || {}; state.results2 = state.results2 || {};

// candidates in priority order
function cands(p) {
  const base = (p.athleticsUrl || "").replace(/\/+$/, "");
  if (!base) return [];
  const src = (p.sourceUrl || "").replace(/\/+$/, "");
  const out = [];
  if (src && src.includes(base)) out.push(src);
  for (const c of [`${base}/sports/mens-basketball/coaches`, `${base}/sports/mbkb/coaches/index`, `${base}/staff-directory`]) {
    if (!out.includes(c)) out.push(c);
  }
  return out.slice(0, 3);
}

async function jfetch(url, timeout) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeout);
  try {
    const r = await fetch(url, { redirect: "follow", signal: ctrl.signal });
    clearTimeout(t);
    if (!r.ok) return null;
    const buf = await r.arrayBuffer();
    return new TextDecoder("utf-8").decode(buf.slice(0, 900000));
  } catch { clearTimeout(t); return null; }
}

const BAD_EMAIL = /(sentry|wixpress|example\.(com|org)|no-?reply|@2x|\.png|\.jpg|\.gif|\.webp|noreply|postmaster|abuse@|privacy@|webmaster@|wayback|archive\.org)/i;

function decodeEntities(s) {
  return s.replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
    .replace(/&amp;/g, "&").replace(/&nbsp;/g, " ");
}
function extractStaff(html) {
  const text = html.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<!--[\s\S]*?-->/g, " ");
  const found = [];
  let m;
  const re = /mailto:([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})|["'>]([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})["'<]/g;
  while ((m = re.exec(text))) {
    const email = (m[1] || m[2] || "").toLowerCase();
    found.push({ email, idx: m.index });
  }
  const seen = new Set(); const staff = [];
  for (const { email, idx } of found) {
    if (!email.includes("@") || BAD_EMAIL.test(email) || seen.has(email)) continue;
    const before = text.slice(Math.max(0, idx - 500), idx);
    const lines = before.replace(/<[^>]+>/g, "\n").split("\n").map(decodeEntities).map(s => s.replace(/\s+/g, " ").trim()).filter(Boolean);
    let name = "", role = "";
    for (let i = lines.length - 1; i >= 0 && (!name || !role); i--) {
      const L = lines[i];
      if (!name && /^[A-Z][A-Za-z'.\- ]{3,40}$/.test(L) && !/(coach|staff|directory|athletics|email|contact|menu|skip|search|facebook|twitter|instagram|youtube)/i.test(L)) name = L;
      else if (!role && /coach|coordinator|director|operations|manager|trainer/i.test(L) && L.length < 80) role = L;
    }
    seen.add(email);
    staff.push({ name: name || "", role: role || "Staff", email });
  }
  return staff;
}

async function waybackSnap(u) {
  try {
    const txt = await jfetch("https://archive.org/wayback/available?url=" + encodeURIComponent(u), TIMEOUT);
    if (!txt) return null;
    const j = JSON.parse(txt);
    const s = j && j.archived_snapshots && j.archived_snapshots.closest;
    return s && s.available ? s.url : null;
  } catch { return null; }
}

async function doProgram(p) {
  const cs = cands(p);
  if (!cs.length) return [];
  const snaps = await Promise.all(cs.map(waybackSnap));
  const live = snaps.filter(Boolean);
  if (!live.length) return [];
  const pages = await Promise.all(live.map((u) => jfetch(u, TIMEOUT)));
  let best = [];
  for (const html of pages) {
    if (!html) continue;
    const st = extractStaff(html);
    if (st.length > best.length) best = st;
  }
  return best.slice(0, 15);
}

(async () => {
  const skipNote = /(closed|merged|ceased|discontinued|defunct|no intercollegiate|intramurals only)/i;
  const targets = data.filter((p) =>
    !state.done2[p.id] &&
    state.done[p.id] &&
    !(Array.isArray(state.results[p.id]) && state.results[p.id].length) &&
    !skipNote.test(p.note || "")
  );
  slog(`=== PASS2 START targets=${targets.length} ===`);
  const start = Date.now();
  let processed = 0, hit = 0, i = 0;
  async function worker() {
    while (i < targets.length && processed < MAX && Date.now() - start < BUDGET) {
      const p = targets[i++];
      const r = await doProgram(p);
      state.done2[p.id] = true;
      state.results2[p.id] = r;
      processed++;
      if (r.length) { hit++; slog(`HIT ${p.id} ${p.school}: ${r.length}`); }
      else slog(`miss ${p.id} ${p.school}`);
      try { fs.writeFileSync(STATE, JSON.stringify(state)); } catch {}
    }
  }
  await Promise.all(Array.from({ length: CONC }, worker));
  slog(`=== PASS2 CHUNK DONE processed=${processed} hit=${hit} remaining=${targets.length - processed} elapsed=${Date.now() - start}ms ===`);
  process.exit(0);
})();
