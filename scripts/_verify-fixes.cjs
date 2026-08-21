const fs = require("fs");
const path = require("path");

// school -> candidate real domains (verified by fetching page title before applying)
const FIXES = {
  "Washington": ["gohuskies.com"],
  "Cincinnati": ["gobearcats.com"],
  "Houston Christian": ["hcuhuskies.com", "gohcuhuskies.com", "hcuathletics.com"],
  "Grambling State": ["gramblinstatesports.com"],
  "Texas Southern": ["tsusports.com"],
  "Saint Anselm": ["saintanselmhawks.com", "saintanselmsports.com"],
  "Simon Fraser": ["sfuredleafs.com", "goredleafs.com", "www.sfu.ca"],
  "Millersville": ["millersvilleathletics.com"],
  "Tampa": ["tampaspartans.com"],
  "Monmouth": ["monmouthhawks.com"],
  "American University": ["aueagles.com"],
  "Jacksonville State": ["jsugamecockssports.com"],
  "Middle Tennessee": ["goblueraiders.com"],
  "Bellarmine": ["bellarmineknights.com", "bellarmine.edu"],
  "McNeese": ["mcneesesports.com"],
  "UT Arlington": ["utamavs.com"],
  "Oral Roberts": ["oruathletics.com"],
  "Winthrop": ["winthropeagles.com"],
  "Ashland": ["ashlandeagles.com"],
  "Washburn": ["washburnsports.com"],
  "Merrimack": ["merrimackathletics.com"],
  "American International": ["aicyellowjackets.com"],
  "East Central": ["ecutigers.com"],
  "Mississippi College": ["mcchoctaws.com"],
  "Dominican": ["dominicanathletics.com"],
  "Huston-Tillotson": ["hturoams.com", "hustontillotson.edu", "htuathletics.com"],
  "South Dakota Mines": ["gorockers.com", "hardrockers.com", "sdsmt.edu"],
};

function norm(s) { return s.toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim(); }
const STOP = new Set(["university", "college", "of", "the", "at", "and", "athletics", "sports", "official", "home", "website", "page"]);
function tokens(name) { return norm(name).split(" ").filter(t => t && !STOP.has(t)); }

async function fetchTitle(host) {
  for (const proto of ["https", "http"]) {
    try {
      const c = new AbortController(); const t = setTimeout(() => c.abort(), 9000);
      const r = await fetch(`${proto}://${host}/`, { redirect: "follow", signal: c.signal, headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/126" } });
      clearTimeout(t);
      let body = "";
      if (r.body) {
        const reader = r.body.getReader(); const dec = new TextDecoder();
        while (body.length < 60000) {
          const { done, value } = await reader.read();
          if (done) break;
          body += dec.decode(value, { stream: true });
          if (body.includes("</title>")) break;
        }
        try { await reader.cancel(); } catch {}
      }
      const m = body.match(/<title[^>]*>([^<]{1,200})<\/title>/i);
      return { status: r.status, title: m ? m[1].trim().replace(/\s+/g, " ") : "" };
    } catch (e) { if (proto === "http") return { status: "ERR", title: "" }; }
  }
}

(async () => {
  const chosen = {};
  const entries = Object.entries(FIXES);
  for (const [school, cands] of entries) {
    let picked = null;
    for (const cand of cands) {
      const r = await fetchTitle(cand);
      if (r.status !== 200 || !r.title) continue;
      const t = norm(r.title);
      const toks = tokens(school);
      // acronym fallback (SD Mines -> "Hardrockers" etc handled by explicit mascot-less match attempt)
      if (toks.some(tok => t.includes(tok))) { picked = { host: cand, title: r.title }; break; }
    }
    chosen[school] = picked;
    console.log(`${picked ? "OK  " : "FAIL"} ${school} -> ${picked ? picked.host + ' | "' + picked.title.slice(0, 60) + '"' : "(no candidate matched)"}`);
  }
  fs.writeFileSync(path.join(__dirname, "..", "data", "contamination-fixes.json"), JSON.stringify(chosen, null, 1));
})();
