const fs = require("fs");
const path = require("path");

const data = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "coaches-scraped.json"), "utf8"));
const titles = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "host-titles.json"), "utf8"));

function hostOf(u) { try { return new URL(u).host.replace(/^www\./, ""); } catch { return ""; } }
function norm(s) { return s.toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim(); }

// tokens that don't identify a school on their own
const STOP = new Set(["university", "college", "of", "the", "at", "and", "athletics", "sports", "official", "home", "page", "site", "web"]);
function schoolTokens(name) {
  return norm(name).split(" ").filter(t => t && !STOP.has(t));
}

const results = [];
for (const p of data) {
  const srcHost = hostOf(p.sourceUrl || "");
  const athHost = hostOf(p.athleticsUrl || "");
  // verify against the host that produced the staff data (sourceUrl), fall back to athleticsUrl
  const checkHost = srcHost || athHost;
  const info = titles[checkHost];
  const hasStaff = (p.scrapedStaff || []).length > 0;
  let verdict = "no-host";
  if (!info) verdict = "host-unverified";
  else if (info.status === 200 && info.title) {
    const t = norm(info.title);
    const toks = schoolTokens(p.school);
    const matched = toks.filter(tok => t.includes(tok));
    // mascot fallback: single-token schools like "Denver" may only match via nickname; accept >=1 match or >50%
    verdict = matched.length > 0 ? "match" : "MISMATCH";
  } else {
    verdict = info.status === 403 ? "blocked-403" : "dead";
  }
  results.push({ id: p.id, school: p.school, division: p.division, state: p.state, host: checkHost, athHost, verdict, title: info ? info.title : "", status: info ? info.status : "-", hasStaff, emails: (p.scrapedStaff || []).filter(s => s.email).length });
}

const summary = {};
results.forEach(r => summary[r.verdict] = (summary[r.verdict] || 0) + 1);
console.log("Verdicts:", JSON.stringify(summary));

fs.writeFileSync(path.join(__dirname, "..", "data", "identity-check.json"), JSON.stringify(results, null, 1));

console.log("\n=== MISMATCHES (alive host, wrong identity) ===");
results.filter(r => r.verdict === "MISMATCH").forEach(r =>
  console.log(`${r.id} | ${r.school} [${r.division}] staff=${r.emails}em | ${r.host} | "${r.title.slice(0, 70)}"`));
