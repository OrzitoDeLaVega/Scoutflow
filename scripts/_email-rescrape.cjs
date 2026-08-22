#!/usr/bin/env node
/**
 * Chunked, resumable email re-scrape for programs with no staff email.
 * Env: RESCRAPE_MAX (programs per run, default 20), RESCRAPE_BUDGET (ms, default 100000)
 * State: data/email-rescrape-state.json  Results merged later by merge script.
 */
const fs = require("fs");
const path = require("path");
const dns = require("dns");
dns.setDefaultResultOrder("ipv4first");

const DATA = path.join(__dirname, "..", "data", "coaches-scraped.json");
const STATE = path.join(__dirname, "..", "data", "email-rescrape-state.json");

const MAX = parseInt(process.env.RESCRAPE_MAX || "20", 10);
const BUDGET = parseInt(process.env.RESCRAPE_BUDGET || "100000", 10);
const TIMEOUT = 9000;

function slog(msg) {
  fs.appendFileSync(path.join(__dirname, "..", "data", "rescrape.log"), msg + "\n");
  console.log(msg);
}

function loadJSON(f, dflt) { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return dflt; } }

const data = loadJSON(DATA, []);
let state = loadJSON(STATE, { done: {}, results: {} });

const targets = data.filter((p) => {
  if (state.done[p.id]) return false;
  if (Array.isArray(p.scrapedStaff) && p.scrapedStaff.some((s) => s.email)) return false;
  return true;
});

slog(`=== START total=${data.length} targets=${targets.length} alreadyDone=${Object.keys(state.done).length} ===`);

const UA = { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36", Accept: "text/html,application/xhtml+xml" };

const BAD_EMAIL = /(sentry|wixpress|example\.(com|org)|no-?reply|@2x|\.png|\.jpg|\.gif|\.webp|noreply|postmaster|abuse@|privacy@|webmaster@)/i;

function candidates(p) {
  const base = (p.athleticsUrl || "").replace(/\/+$/, "");
  if (!base) return [];
  const out = [];
  const src = (p.sourceUrl || "").replace(/\/+$/, "");
  if (src && !out.includes(src)) out.push(src);
  for (const c of [
    `${base}/sports/mens-basketball/coaches`,
    `${base}/sports/mbkb/coaches/index`,
    `${base}/staff-directory`,
    `${base}/information/directory`,
    `${base}/directory/staff-directory`,
    base,
  ]) if (!out.includes(c)) out.push(c);
  return out.slice(0, 5);
}

async function fetchText(url) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), TIMEOUT);
  try {
    const r = await fetch(url, { redirect: "follow", signal: ctrl.signal, headers: UA });
    clearTimeout(t);
    if (!r.ok) return "";
    const buf = await r.arrayBuffer();
    return new TextDecoder("utf-8").decode(buf.slice(0, 900000));
  } catch { clearTimeout(t); return ""; }
}

function decodeEntities(s) {
  return s.replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
    .replace(/&amp;/g, "&").replace(/&nbsp;/g, " ");
}

// Extract staff entries from HTML near emails
function extractStaff(html) {
  const text = html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ");
  // find email occurrences incl. mailto + obfuscated "name (at) domain"
  const found = [];
  const re = /mailto:([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})|"([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})"|>([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})</g;
  let m;
  while ((m = re.exec(text))) {
    const email = (m[1] || m[2] || m[3] || "").toLowerCase();
    found.push({ email, idx: m.index });
  }
  // also catch plain emails in text nodes
  const re2 = /\b([A-Za-z0-9._%+-]+(?:@|\s*\(\s*at\s*\)\s*)[A-Za-z0-9-]+(?:\.|\s*\(\s*dot\s*\)\s*)[A-Za-z]{2,})\b/g;
  while ((m = re2.exec(text))) {
    let e = m[1].replace(/\s*\(at\)\s*/i, "@").replace(/\s*\(dot\)\s*/i, ".").toLowerCase();
    found.push({ email: e, idx: m.index });
  }
  const seenEmails = new Set();
  const staff = [];
  for (const { email, idx } of found) {
    if (!email.includes("@") || BAD_EMAIL.test(email) || seenEmails.has(email)) continue;
    // context: 400 chars before, strip tags -> lines
    const before = text.slice(Math.max(0, idx - 500), idx);
    const lines = before.replace(/<[^>]+>/g, "\n").split("\n").map(decodeEntities).map(s => s.replace(/\s+/g, " ").trim()).filter(Boolean);
    let name = "", role = "";
    for (let i = lines.length - 1; i >= 0 && (!name || !role); i--) {
      const L = lines[i];
      if (!name && /^[A-Z][A-Za-z'.\- ]{3,40}$/.test(L) && !/(coach|staff|directory|athletics|email|contact|menu|skip|search|facebook|twitter|instagram|youtube|javascript)/i.test(L)) name = L;
      else if (!role && /coach|coordinator|director|operations|manager|trainer|assistant/i.test(L) && L.length < 80) role = L;
    }
    if (!role) role = /coach/i.test(lines.join(" ")) ? "" : "";
    seenEmails.add(email);
    staff.push({ name: name || "", role: role || "Staff", email });
  }
  return staff;
}

(async () => {
  const start = Date.now();
  let processed = 0, gotEmails = 0;
  for (const p of targets) {
    if (processed >= MAX || Date.now() - start > BUDGET) break;
    const cands = candidates(p);
    const results = await Promise.all(cands.map(async (url) => {
      const html = await fetchText(url);
      return { url, staff: html ? extractStaff(html) : [] };
    }));
    results.sort((a, b) => {
      const sa = (a.url.includes("coach") ? 2 : a.url.includes("staff") || a.url.includes("directory") ? 1 : 0);
      const sb = (b.url.includes("coach") ? 2 : b.url.includes("staff") || b.url.includes("directory") ? 1 : 0);
      if (sb !== sa) return sb - sa;
      return b.staff.length - a.staff.length;
    });
    const best = results[0] && results[0].staff.length ? results[0].staff : [];
    state.done[p.id] = true;
    state.results[p.id] = best.slice(0, 15);
    processed++;
    if (best.length) gotEmails++;
    slog(`${best.length ? "HIT" : "MISS"} ${p.id} ${p.school}: ${best.length} emails`);
    fs.writeFileSync(STATE, JSON.stringify(state));
  }
  slog(`=== CHUNK DONE processed=${processed} hit=${gotEmails} remaining=${targets.length - processed} elapsed=${Date.now() - start}ms ===`);
  process.exit(0);
})();
