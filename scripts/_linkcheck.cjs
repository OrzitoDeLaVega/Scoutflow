const fs = require("fs");
const path = require("path");

const data = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "coaches-scraped.json"), "utf8"));
const titles = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "host-titles.json"), "utf8"));

function norm(s) { return s.toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim(); }
function squash(s) { return s.toLowerCase().replace(/[^a-z0-9]/g, ""); }
function hostOf(u) { try { return new URL(u).host.replace(/^www\./, ""); } catch { return ""; } }
function originOf(u) { try { const x = new URL(u); return `${x.protocol}//${x.host}`; } catch { return ""; } }

// known acronym identities (title uses abbreviation, school uses full name)
const ACRO = {
  "pittsburgh": ["pitt"], "uconn": ["uconn", "connecticut"], "navy": ["naval"],
  "south florida": ["usf"], "new mexico": ["unm", "lobo"], "unlv": ["unlv", "rebels"],
  "cal state northridge": ["csun", "matadors"], "iupui": ["iu indy", "jags", "jaguars"],
  "northern iowa": ["uni panthers", "panthers"], "florida gulf coast": ["fgcu", "eagles"],
  "north dakota state": ["ndsu", "bison"], "umbc": ["umbc", "retrievers"],
  "northern illinois": ["niu", "huskies"], "fairleigh dickinson": ["fdu", "knights"],
  "indianapolis": ["uindy", "greyhounds"], "illinois springfield": ["uis", "prairie stars", "prairiestars"],
  "fort hays state": ["fhsu", "tigers"], "southwest minnesota state": ["smsu", "mustangs"],
  "minnesota duluth": ["umd", "bulldogs"], "south carolina beaufort": ["uscb", "sand sharks"],
  "seattle pacific": ["spu", "falcons"], "alabama huntsville": ["uah", "chargers"],
  "west georgia": ["uwg", "wolves"], "midwestern state": ["msu mustangs", "mustangs"],
  "hawaii": ["hawaii", "rainbow warriors", "bows"],
};
const STOP = new Set(["university", "college", "of", "the", "at", "and", "athletics", "sports", "official", "home", "website", "page", "state"]);
function tokens(name) { return norm(name).split(" ").filter(t => t && !STOP.has(t)); }

function titleMatches(school, title) {
  if (!title) return false;
  const t = norm(title);
  const tsq = squash(title);
  const toks = tokens(school);
  if (toks.some(tok => t.includes(tok))) return true;
  // squashed compare catches Hawai'i / hyphenated forms
  if (toks.some(tok => tsq.includes(squash(tok)) && tok.length > 4)) return true;
  const acro = ACRO[school];
  if (acro && acro.some(a => t.includes(a) || tsq.includes(squash(a)))) return true;
  return false;
}

// dead-host signals seen in titles
const JUNK = /(forsale|for sale|hugedomains|is for sale|domain may be for sale|client challenge|killersites|killerwebsites|dragonfli)/i;

let okCount = 0, rewritten = 0, flagged = 0;
const report = [];

for (const p of data) {
  if (p.method === "pending-rescrape") continue; // just fixed in phase B
  const athHost = hostOf(p.athleticsUrl);
  const srcOrigin = originOf(p.sourceUrl || "");
  const srcHost = hostOf(p.sourceUrl || "");
  const athInfo = titles[athHost];
  const srcInfo = titles[srcHost];

  const athOk = athInfo && athInfo.status === 200 && !JUNK.test(athInfo.title) && titleMatches(p.school, athInfo.title);
  if (athOk) { okCount++; continue; }

  const srcOk = srcInfo && srcInfo.status === 200 && !JUNK.test(srcInfo.title) && titleMatches(p.school, srcInfo.title);
  if (srcOk && srcHost !== athHost) {
    p.athleticsUrl = srcOrigin;
    rewritten++;
    report.push(`REWRITE ${p.id} ${p.school}: ${athHost} -> ${srcHost}`);
  } else {
    p.needsManualReview = true;
    flagged++;
    report.push(`FLAG ${p.id} ${p.school} [${p.division}]: ath=${athHost || "none"}(${athInfo ? athInfo.status : "?"}) src=${srcHost || "none"}(${srcInfo ? srcInfo.status : "?"})`);
  }
}

fs.writeFileSync(path.join(__dirname, "..", "data", "coaches-scraped.json"), JSON.stringify(data, null, 1));
fs.writeFileSync(path.join(__dirname, "..", "data", "linkcheck-report.txt"), report.join("\n"));
console.log(`Homepage status: OK=${okCount} rewritten=${rewritten} flagged-manual=${flagged}`);
console.log(`Total entries: ${data.length}`);
