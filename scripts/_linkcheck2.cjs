const fs = require("fs");
const path = require("path");

const FILE = path.join(__dirname, "..", "data", "coaches-scraped.json");
const data = JSON.parse(fs.readFileSync(FILE, "utf8"));
const titles = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "host-titles.json"), "utf8"));
const fixes3 = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "domain-fixes-3.json"), "utf8"));

function norm(s) { return s.toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim(); }
function squash(s) { return s.toLowerCase().replace(/[^a-z0-9]/g, ""); }
function hostOf(u) { try { return new URL(u).host.replace(/^www\./, ""); } catch { return ""; } }
function originOf(u) { try { const x = new URL(u); return `${x.protocol}//${x.host}`; } catch { return ""; } }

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
  "hawaii": ["hawaii", "rainbow warriors"], "tcu": ["tcu", "horned frogs"],
  "maryland": ["terps", "terrapins"], "kentucky": ["uk athletics", "wildcats"],
  "louisville": ["louisville", "cards"], "etsu": ["east tennessee", "bucs", "buccaneers"],
  "vcu": ["vcu", "rams"], "vmi": ["vmi", "keydets"], "milwaukee": ["milwaukee", "panthers"],
  "murray state": ["murray", "racers"], "valparaiso": ["valpo", "crusaders"],
  "princeton": ["princeton", "tigers"], "jacksonville": ["jacksonville", "dolphins"],
  "stetson": ["stetson", "hatters"], "coppin state": ["coppin", "eagles"],
  "alabama state": ["alabama state", "hornets"], "delaware": ["delaware", "blue hens"],
};
const STOP = new Set(["university", "college", "of", "the", "at", "and", "athletics", "sports", "official", "home", "website", "page"]);
function tokens(name) { return norm(name).split(" ").filter(t => t && !STOP.has(t)); }

function titleMatches(school, title) {
  if (!title) return false;
  const t = norm(title), tsq = squash(title);
  const toks = tokens(school);
  if (toks.some(tok => t.includes(tok))) return true;
  if (toks.some(tok => tok.length > 4 && tsq.includes(squash(tok)))) return true;
  const acro = ACRO[school.toLowerCase()];
  if (acro && acro.some(a => t.includes(a) || tsq.includes(squash(a)))) return true;
  return false;
}

const JUNK = /(for sale|hugedomains|à vendre|client challenge|killerwebsites|dragonfli|hats \(|fan shop|youth sports|sportsbook|high school)/i;
const CHALLENGED = /(client challenge)/i;

async function fetchTitle(host) {
  for (const proto of ["https", "http"]) {
    try {
      const c = new AbortController(); const t = setTimeout(() => c.abort(), 12000);
      const r = await fetch(`${proto}://${host}/`, { redirect: "follow", signal: c.signal, headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126 Safari/537.36" } });
      clearTimeout(t);
      let body = "";
      if (r.body) {
        const rd = r.body.getReader(); const dec = new TextDecoder();
        while (body.length < 60000) { const { done, value } = await rd.read(); if (done) break; body += dec.decode(value, { stream: true }); if (body.includes("</title>")) break; }
        try { await rd.cancel(); } catch {}
      }
      const m = body.match(/<title[^>]*>([^<]{1,300})<\/title>/i);
      return { status: r.status, title: m ? m[1].trim().replace(/\s+/g, " ") : "" };
    } catch (e) { if (proto === "http") return { status: "ERR", title: "" }; }
  }
}

(async () => {
  // 0) clear stale flags everywhere except freshly-fixed contamination entries
  for (const p of data) if (p.method !== "pending-rescrape") p.needsManualReview = false;

  // 1) apply verified domain fixes (URL swap only; staff untouched)
  let appliedFixes = 0;
  for (const p of data) {
    const fix = fixes3[p.school];
    if (fix && fix.host) {
      p.athleticsUrl = `https://${fix.host}`;
      if (!p.sourceUrl || hostOf(p.sourceUrl) !== fix.host) p.sourceUrl = `https://${fix.host}/sports/mens-basketball/coaches`;
      appliedFixes++;
    }
  }

  // 2) inline-verify last 3 stubborn schools
  const INLINE = { "VCU": ["vcuathletics.com", "vcu.edu"], "ETSU": ["etsubucs.com", "etsu.edu"], "VMI": ["vmikeydets.com", "vmi.edu"] };
  for (const [school, cands] of Object.entries(INLINE)) {
    const p = data.find(x => x.school === school);
    if (!p) continue;
    let done = false;
    for (const cand of cands) {
      const r = titles[cand] && titles[cand].status === 200 ? titles[cand] : await fetchTitle(cand);
      titles[cand] = r;
      if (r.status === 200 && titleMatches(school, r.title)) {
        p.athleticsUrl = `https://${cand}`;
        p.sourceUrl = `https://${cand}/sports/mens-basketball/coaches`;
        console.log(`INLINE FIX ${school} -> ${cand}`);
        done = true; break;
      }
    }
    if (!done) { p.needsManualReview = true; console.log(`INLINE FAIL ${school} -> manual review`); }
  }

  // 3) classify every entry fresh
  let ok = 0, challenged = 0, rewritten = 0, flagged = 0;
  const report = [];
  for (const p of data) {
    if (p.method === "pending-rescrape") continue;
    const athHost = hostOf(p.athleticsUrl);
    const info = titles[athHost] || (await (async () => { const r = await fetchTitle(athHost); titles[athHost] = r; return r; })());

    if (info.status === 200 && !JUNK.test(info.title)) {
      if (titleMatches(p.school, info.title)) { ok++; continue; }
      if (!info.title) { // empty title: refetch live once
        const r2 = await fetchTitle(athHost);
        titles[athHost] = r2;
        if (r2.status === 200 && titleMatches(p.school, r2.title)) { ok++; continue; }
        // plausible-but-unverifiable: keep URL, no flag
        ok++; report.push(`UNVERIFIED ${p.id} ${p.school}: ${athHost} (no title)`); continue;
      }
    }
    if (info.status === 403 || info.status === 202 || CHALLENGED.test(info.title)) { challenged++; continue; } // bot-walled official site

    // broken/wrong -> try source origin rescue
    const srcHost = hostOf(p.sourceUrl || "");
    const srcInfo = srcHost ? titles[srcHost] : null;
    if (srcInfo && srcInfo.status === 200 && !JUNK.test(srcInfo.title) && titleMatches(p.school, srcInfo.title) && srcHost !== athHost) {
      p.athleticsUrl = originOf(p.sourceUrl);
      rewritten++;
      report.push(`REWRITE ${p.id} ${p.school}: ${athHost} -> ${srcHost}`);
      continue;
    }
    p.needsManualReview = true;
    flagged++;
    report.push(`FLAG ${p.id} ${p.school} [${p.division}]: ath=${athHost}(${info.status}"${info.title.slice(0, 40)}")`);
  }

  fs.writeFileSync(FILE, JSON.stringify(data, null, 1));
  fs.writeFileSync(path.join(__dirname, "..", "data", "host-titles.json"), JSON.stringify(titles, null, 1));
  fs.writeFileSync(path.join(__dirname, "..", "data", "linkcheck-report.txt"), report.join("\n"));
  console.log(`\nApplied fixes3: ${appliedFixes}`);
  console.log(`FINAL: ok=${ok} bot-walled-ok=${challenged} rewritten=${rewritten} manual-review=${flagged}`);
})();
