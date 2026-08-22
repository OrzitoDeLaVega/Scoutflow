#!/usr/bin/env node
/** Apply verified URL fixes (data/url-fixes.json) to data/coaches-scraped.json. No network. */
const fs = require("fs");
const path = require("path");

const DATA = path.join(__dirname, "..", "data", "coaches-scraped.json");
const FIXES = path.join(__dirname, "..", "data", "url-fixes.json");
const BACKUP = path.join(__dirname, "..", "data", "coaches-scraped.backup-pre-urlfix.json");

function slog(msg) {
  fs.appendFileSync(path.join(__dirname, "..", "data", "apply-urlfix.log"), msg + "\n");
  console.log(msg);
}

function hostOf(u) { try { return new URL(u).host.replace(/^www\./, ""); } catch { return ""; } }

(function main() {
  const data = JSON.parse(fs.readFileSync(DATA, "utf8"));
  const fixes = JSON.parse(fs.readFileSync(FIXES, "utf8"));
  if (!fs.existsSync(BACKUP)) fs.copyFileSync(DATA, BACKUP);

  let fixed = 0, flagged = 0, missing = [];
  for (const [id, f] of Object.entries(fixes)) {
    const p = data.find((x) => x.id === id);
    if (!p) { missing.push(id); continue; }
    if (f.note) p.note = f.note;
    if (f.action === "fix" && f.url) {
      const oldHost = hostOf(p.athleticsUrl);
      const newHost = hostOf(f.url);
      p.athleticsUrl = f.url;
      if (oldHost !== newHost || !p.sourceUrl || hostOf(p.sourceUrl) !== newHost) {
        p.sourceUrl = f.url.replace(/\/+$/, "") + "/sports/mens-basketball/coaches";
      }
      p.method = "manual-websearch";
      if (!f.keepFlag) p.needsManualReview = false;
      fixed++;
    } else {
      p.needsManualReview = true;
      flagged++;
    }
  }

  fs.writeFileSync(DATA, JSON.stringify(data, null, 1));
  slog(`Applied: ${fixed} url fixes, ${flagged} flags kept/set, ${missing.length} ids not found ${missing.join(",")}`);
  slog(`Total programs: ${data.length}, needsManualReview now: ${data.filter((x) => x.needsManualReview).length}`);
})();
