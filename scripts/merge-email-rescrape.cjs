#!/usr/bin/env node
/** Merge email-rescrape results into coaches-scraped.json. No network. */
const fs = require("fs");
const path = require("path");

const DATA = path.join(__dirname, "..", "data", "coaches-scraped.json");
const STATE = path.join(__dirname, "..", "data", "email-rescrape-state.json");

function slog(m) { fs.appendFileSync(path.join(__dirname, "..", "data", "merge.log"), m + "\n"); console.log(m); }

const data = JSON.parse(fs.readFileSync(DATA, "utf8"));
const state = JSON.parse(fs.readFileSync(STATE, "utf8"));
state.done2 = state.done2 || {}; state.results2 = state.results2 || {};

const SKIP_NOTE = /(closed|merged|ceased|discontinued|defunct|no intercollegiate|intramurals only)/i;

function personLike(e) {
  const r = (e.role || "").toLowerCase();
  const kw = /coach|basketball|operations|director|coordinator|manager|trainer/.test(r);
  // reject junk: empty-name generic entries
  if (!kw && (!e.name || e.name === "")) return false;
  return true;
}

let touched = 0, addedEmails = 0, cleared = 0;
for (const [id, res] of Object.entries({ ...state.results2, ...{} })) {
  const p = data.find((x) => x.id === id);
  if (!p || !Array.isArray(res) || !res.length) continue;
  const good = res.filter(personLike)
    .filter((e) => !/(coach|athletics|sports)\.?@/i.test(e.email))
    .slice(0, 8);
  if (!good.length) continue;
  p.scrapedStaff = Array.isArray(p.scrapedStaff) ? p.scrapedStaff : [];
  const have = new Set(p.scrapedStaff.map((s) => (s.email || "").toLowerCase()));
  let n = 0;
  for (const e of good) {
    if (have.has(e.email.toLowerCase())) continue;
    p.scrapedStaff.push({ name: e.name || "", role: e.role || "Staff", email: e.email, phone: "" });
    have.add(e.email.toLowerCase());
    n++; addedEmails++;
  }
  if (n > 0) {
    touched++;
    if (!SKIP_NOTE.test(p.note || "") && p.scrapedStaff.some((s) => s.email)) {
      if (p.needsManualReview) { p.needsManualReview = false; cleared++; }
    }
  }
}
// pass1 results merged too (same rules), lower priority than pass2
for (const [id, res] of Object.entries(state.results)) {
  const p = data.find((x) => x.id === id);
  if (!p || !Array.isArray(res) || !res.length) continue;
  if (p.scrapedStaff.some((s) => s.email)) continue; // already covered via pass2
  const good = res.filter(personLike).slice(0, 8);
  if (!good.length) continue;
  p.scrapedStaff = Array.isArray(p.scrapedStaff) ? p.scrapedStaff : [];
  const have = new Set(p.scrapedStaff.map((s) => (s.email || "").toLowerCase()));
  let n = 0;
  for (const e of good) {
    if (have.has(e.email.toLowerCase())) continue;
    p.scrapedStaff.push({ name: e.name || "", role: e.role || "Staff", email: e.email, phone: "" });
    have.add(e.email.toLowerCase());
    n++; addedEmails++;
  }
  if (n > 0) {
    touched++;
    if (!SKIP_NOTE.test(p.note || "") && p.needsManualReview) { p.needsManualReview = false; cleared++; }
  }
}

fs.writeFileSync(DATA, JSON.stringify(data, null, 1));
const total = data.length;
const withEmails = data.filter((p) => (p.scrapedStaff || []).some((s) => s.email)).length;
slog(`Merged into ${touched} programs (+${addedEmails} emails), unflagged ${cleared}. Programs with emails now: ${withEmails}/${total}. Manual review: ${data.filter((p) => p.needsManualReview).length}`);
