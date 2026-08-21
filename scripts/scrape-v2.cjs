#!/usr/bin/env node
/**
 * ScoutFlow — Athletic Directory Scraper v2
 *
 * Fixes v1's failure modes:
 *  - General staff directories are no longer discarded; they are filtered to
 *    basketball-relevant roles, with bio-page verification when titles don't
 *    mention a sport.
 *  - Staff pages are discovered from the homepage instead of relying only on
 *    fixed path guesses.
 *  - Per-URL retry (networkidle2 then domcontentloaded fallback).
 *  - URL overrides via data/url-overrides.json ({ id: "https://..." }).
 *  - Re-scrapes only failed entries by default (--all to redo everything);
 *    results are upserted by school id (no duplicates).
 *
 * Usage:
 *   node scripts/scrape-v2.cjs [--limit N] [--school NAME] [--all]
 */

const fs = require("fs");
const path = require("path");
const puppeteer = require("puppeteer");

const DATA_DIR = path.join(__dirname, "..", "data");
const OUTPUT_FILE = path.join(DATA_DIR, "coaches-scraped.json");
const OVERRIDES_FILE = path.join(DATA_DIR, "url-overrides.json");
const MAX_BIOS = 12;

const args = process.argv.slice(2);
const limitIdx = args.indexOf("--limit");
const schoolIdx = args.indexOf("--school");
const REDO_ALL = args.includes("--all");
const LIMIT = limitIdx >= 0 ? parseInt(args[limitIdx + 1]) : Infinity;
const SINGLE_SCHOOL = schoolIdx >= 0 ? args[schoolIdx + 1] : null;

let overrides = {};
if (fs.existsSync(OVERRIDES_FILE)) {
  overrides = JSON.parse(fs.readFileSync(OVERRIDES_FILE, "utf8"));
}

function loadSchools() {
  const seedPath = path.join(__dirname, "..", "src", "lib", "seed-coaches.ts");
  const content = fs.readFileSync(seedPath, "utf8");
  const schools = [];
  const regex = /\{"id":"([\w]+-\d+)","school":"([^"]+)","division":"([^"]+)","conference":"([^"]+)","state":"([^"]+)","headCoach":"([^"]+)"/g;
  let m;
  while ((m = regex.exec(content)) !== null) {
    const rest = content.substring(m.index, m.index + 5000);
    const urlMatch = rest.match(/"athleticsUrl":"(https?:\/\/[^"]+)"/);
    schools.push({
      id: m[1], school: m[2], division: m[3], conference: m[4],
      state: m[5], seedHeadCoach: m[6],
      athleticsUrl: urlMatch ? urlMatch[1] : "",
    });
  }
  return schools;
}

function normalizeBase(u) {
  try {
    return new URL(u.trim().replace(/\/+$/, "")).origin;
  } catch {
    return null;
  }
}

function tier1Paths(base) {
  return [
    `${base}/sports/mens-basketball/coaches`,
    `${base}/sports/mens-basketball/staff`,
    `${base}/sports/mens-basketball/staff-directory`,
    `${base}/sports/mens-basketball/directory`,
    `${base}/sports/m-baskbl/coaches`,
    `${base}/sports/mbb/coaches`,
    `${base}/staff-directory`,
    `${base}/directory`,
    `${base}/staff`,
    `${base}/coaches`,
  ];
}

async function safeGoto(page, url) {
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      if (attempt === 1) {
        await page.goto(url, { waitUntil: "networkidle2", timeout: 25000 });
      } else {
        await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 });
        await new Promise((r) => setTimeout(r, 4000));
      }
      await new Promise((r) => setTimeout(r, 1500));
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight)).catch(() => {});
      await new Promise((r) => setTimeout(r, 700));
      return true;
    } catch {
      if (attempt === 2) return false;
    }
  }
  return false;
}

async function extractStaff(page) {
  return await page.evaluate(() => {
    const staff = [];
    const emailRe = /[\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}/;
    const phoneRe = /\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/;
    const roleRe = /head coach|assistant coach|associate head|director|coordinator|manager|operations|development|special assistant|video coordinator|analyst|graduate assistant|strength/i;

    const allTrs = document.querySelectorAll("table tr");
    let dept = "";
    for (const tr of allTrs) {
      const tds = tr.querySelectorAll("td");
      // Single-cell rows act as department/sport section headers
      if (tds.length === 1) {
        const txt = tds[0].textContent.replace(/\s+/g, " ").trim();
        if (txt && txt.length < 60 && !/[\w.+-]+@[\w.-]+/.test(txt)) { dept = txt; continue; }
      }
      if (tds.length < 2) continue;
      const rowText = tr.textContent;
      if (!roleRe.test(rowText)) continue;
      let name = "", role = "", email = "", phone = "", bioUrl = "";
      const link = tr.querySelector('a[href*="/staff/"], a[href*="coach"], a[href*="bio"]');
      if (link) bioUrl = link.href;
      for (const td of tds) {
        const t = td.textContent.trim();
        if (!t) continue;
        if (!email && emailRe.test(t)) { email = t.match(emailRe)[0]; continue; }
        if (!phone && phoneRe.test(t)) { phone = t.match(phoneRe)[0]; continue; }
        if (!role && roleRe.test(t)) { role = t; continue; }
        if (!name && t.length > 2 && t.length < 60 && !/@/.test(t)) { name = t; }
      }
      if (name) staff.push({ name, role: role || "Staff", email: email.toLowerCase(), phone, bioUrl, dept });
    }
    if (staff.length > 0) return { method: "table-rows", staff };

    const mailtos = document.querySelectorAll('a[href^="mailto:"]');
    for (const link of mailtos) {
      const email = link.getAttribute("href").replace("mailto:", "").trim();
      if (!email || !emailRe.test(email)) continue;
      const container = link.closest("tr, li, div, article") || link.parentElement;
      const nameEl = container?.querySelector("h3, h4, h5, strong, b, .name, a");
      const name = nameEl?.textContent?.trim() || "";
      const roleEl = container?.querySelector(".title, .role, .position, .subtitle, p, span");
      const role = roleEl?.textContent?.trim() || "";
      const bioLink = container?.querySelector('a[href*="/staff/"], a[href*="coach"], a[href*="bio"]');
      if (name.length > 2 && !/@/.test(name)) {
        staff.push({
          name, role: role.slice(0, 80) || "Staff", email: email.toLowerCase(), phone: "",
          bioUrl: bioLink ? bioLink.href : "",
        });
      }
    }
    if (staff.length > 0) return { method: "mailto-links", staff };

    return { method: "none", staff: [] };
  });
}

const BASKETBALL_RE = /basketball|\bmbb\b/i;
const COACH_ROLE_RE = /head coach|assistant coach|associate|director of basketball|director of operations|coordinator|special assistant|video|graduate assistant|player development/i;

function filterGeneralDirectory(staff) {
  // 1) Department/sport section headers are the strongest signal
  const byDept = staff.filter((s) => BASKETBALL_RE.test(s.dept || "") && !/women/i.test(s.dept || ""));
  // 2) Roles explicitly mentioning basketball (neutral or men's)
  const byRole = staff.filter(
    (s) => BASKETBALL_RE.test(s.role) && !/women'?s basketball/i.test(s.role) && !byDept.some((b) => b.name === s.name)
  );
  const combined = [...byDept, ...byRole];
  if (combined.length >= 2) return { staff: combined, verify: [] };
  // 3) Fall back to bio-page verification for plain-titled coaches
  const candidates = staff
    .filter((s) => COACH_ROLE_RE.test(s.role))
    .filter((s) => !combined.some((b) => b.name === s.name))
    .slice(0, MAX_BIOS);
  return { staff: combined, verify: candidates };
}

function postProcess(staff) {
  const filtered = staff.filter((s) => {
    const role = (s.role || "").toLowerCase();
    // Men's program focus: drop women's-basketball-specific roles
    if (/women'?s basketball/i.test(role)) return false;
    const isPlainHeadCoach = /\bhead coach\b/.test(role) && !/associate|assistant|special assistant|interim/.test(role);
    return !isPlainHeadCoach;
  });
  const seen = new Set();
  return filtered
    .filter((s) => {
      const key = s.name.toLowerCase().trim();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .map(({ bioUrl, ...rest }) => rest);
}

async function verifyBios(page, candidates) {
  const kept = [];
  for (const cand of candidates) {
    if (!cand.bioUrl) continue;
    if (!(await safeGoto(page, cand.bioUrl))) continue;
    const bio = await page.evaluate(() => ({
      text: document.body.innerText.slice(0, 5000),
      html: document.body.innerHTML,
    }));
    if (BASKETBALL_RE.test(bio.text)) {
      const m = bio.html.match(/mailto:([\w.+-]+@[\w.-]+\.[a-zA-Z]{2,})/);
      kept.push({ ...cand, email: cand.email || (m ? m[1].toLowerCase() : ""), bioUrl: undefined });
    }
    if (kept.length >= 3) break;
  }
  return kept;
}

async function main() {
  const logStream = fs.createWriteStream(path.join(DATA_DIR, "scrape-v2.log"), { flags: "a" });
  const log = (msg) => { console.log(msg); logStream.write(msg + "\n"); };

  const schools = loadSchools();
  const results = fs.existsSync(OUTPUT_FILE) ? JSON.parse(fs.readFileSync(OUTPUT_FILE, "utf8")) : [];
  const byId = new Map(results.map((r) => [r.id, r]));

  let targets;
  if (SINGLE_SCHOOL) {
    targets = schools.filter((s) => s.school.toLowerCase().includes(SINGLE_SCHOOL.toLowerCase()));
  } else if (REDO_ALL) {
    targets = schools;
  } else {
    targets = schools.filter((s) => {
      const r = byId.get(s.id);
      return !r || !r.scrapedStaff || r.scrapedStaff.length === 0;
    });
  }
  if (LIMIT !== Infinity) targets = targets.slice(0, LIMIT);

  log(`\n=== scrape-v2 started ${new Date().toISOString()} | ${targets.length} schools to (re)scrape ===`);

  const browser = await puppeteer.launch({
    headless: "new",
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage", "--disable-gpu"],
  });

  const stats = { ok: 0, fail: 0 };
  let done = 0;

  async function tryPage(page, url, base, label) {
    // returns {accept} or null
    if (!(await safeGoto(page, url))) return null;
    let pathname;
    try { pathname = new URL(page.url()).pathname; } catch { pathname = url; }
    const isSportSpecific = /\/sports\//.test(pathname);
    const { method, staff } = await extractStaff(page);
    if (staff.length === 0) return null;

    if (isSportSpecific) {
      const pp = postProcess(staff);
      if (pp.length > 0) return { staff: pp, sourceUrl: url, method };
      return null;
    }

    // General directory page
    const { staff: bbStaff, verify } = filterGeneralDirectory(staff);
    let combined = [...bbStaff];
    if (bbStaff.length < 4 && verify.length > 0) {
      const kept = await verifyBios(page, verify);
      const names = new Set(combined.map((s) => s.name.toLowerCase()));
      for (const k of kept) if (!names.has(k.name.toLowerCase())) combined.push(k);
    }
    if (combined.length >= 2) {
      const pp = postProcess(combined);
      if (pp.length > 0) return { staff: pp, sourceUrl: url, method: method + (bbStaff.length ? "+bbfilter" : "+bioverify") };
    }
    return null;
  }

  async function processSchool(school) {
    const page = await browser.newPage();
    await page.setUserAgent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36");
    await page.setViewport({ width: 1280, height: 900 });

    try {
      const override = overrides[school.id];
      const base = normalizeBase(override || school.athleticsUrl);
      if (!base) {
        stats.fail++;
        log(`[${++done}/${targets.length}] ${school.school}: bad url, skip`);
        return;
      }
      if (override) log(`  ${school.school}: using override ${base}`);

      let accepted = null;

      for (const url of tier1Paths(base)) {
        accepted = await tryPage(page, url, base, "tier1");
        if (accepted) break;
      }

      if (!accepted) {
        const homeOk = await safeGoto(page, base);
        if (homeOk) {
          const shell = await page.evaluate(() => ({
            bodyLen: document.body.innerText.length,
            links: [...document.querySelectorAll("a")].map((a) => a.href),
          }));
          if (shell.bodyLen < 800 || shell.links.length < 10) {
            stats.fail++;
            log(`[${++done}/${targets.length}] ${school.school}: bot-guarded shell (${shell.bodyLen} chars)`);
            return;
          }
          const seen = new Set();
          const candidates = shell.links
            .filter((h) => /^https?:/.test(h) && /coach|staff|director/i.test(h) && !/#|\.(jpg|png|pdf)$/i.test(h))
            .filter((h) => (seen.has(h) ? false : (seen.add(h), true)))
            .sort((a, b) => {
              const score = (u) => (/basketball|mbb|m-baskbl/i.test(u) ? 0 : /mens|men-s/i.test(u) ? 1 : 2);
              return score(a) - score(b);
            })
            .slice(0, 6);
          for (const url of candidates) {
            accepted = await tryPage(page, url, base, "discovered");
            if (accepted) break;
          }
        }
      }

      const n = ++done;
      if (accepted) {
        byId.set(school.id, { ...school, scrapedStaff: accepted.staff, sourceUrl: accepted.sourceUrl, method: accepted.method });
        stats.ok++;
        log(`[${n}/${targets.length}] ${school.school}: OK ${accepted.staff.length} staff (${accepted.method})`);
      } else {
        byId.set(school.id, { ...school, scrapedStaff: [], sourceUrl: null, method: "none", needsManualReview: true });
        stats.fail++;
        log(`[${n}/${targets.length}] ${school.school}: no data`);
      }
      fs.writeFileSync(OUTPUT_FILE, JSON.stringify([...byId.values()], null, 2));
    } finally {
      await page.close().catch(() => {});
    }
  }

  const CONCURRENCY = 2;
  let idx = 0;
  async function worker() {
    while (idx < targets.length) {
      const s = targets[idx++];
      try {
        await processSchool(s);
      } catch (e) {
        stats.fail++;
        log(`  FATAL ${s.school}: ${String(e.message).slice(0, 120)}`);
      }
      await new Promise((r) => setTimeout(r, 300 + Math.random() * 600));
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));

  await browser.close();
  const final = [...byId.values()];
  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(final, null, 2));
  const withStaff = final.filter((r) => r.scrapedStaff && r.scrapedStaff.length > 0).length;
  log(`=== DONE ok=${stats.ok} fail=${stats.fail} | entries: ${final.length} | with staff: ${withStaff} ===`);
}

main().catch((err) => { console.error("Fatal:", err); process.exit(1); });
