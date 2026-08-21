const fs = require("fs");
const cands = {
  "Grambling State": ["gramblinstatesports.com", "gsutigers.com", "grambling.edu"],
  "Tampa": ["tampaspartans.com", "tampa.edu"],
  "Jacksonville State": ["jsugamecocksports.com", "jsu.edu"],
  "Bellarmine": ["bellarmineknights.com", "bellarmine.edu", "goknights.com"],
  "Ashland": ["ashlandeagles.com", "ashland.edu"],
  "Washburn": ["washburnsports.com", "washburn.edu"],
  "Mississippi College": ["mcchoctaws.com", "mc.edu"],
  "Huston-Tillotson": ["hustontillotson.edu", "htuathletics.com"],
};
function norm(s) { return s.toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim(); }
const STOP = new Set(["university", "college", "of", "the", "at", "and", "athletics", "sports", "official", "home", "website", "page"]);
function tokens(n) { return norm(n).split(" ").filter(t => t && !STOP.has(t)); }
async function ft(host, attempt) {
  for (const proto of ["https", "http"]) {
    try {
      const c = new AbortController(); const t = setTimeout(() => c.abort(), 12000);
      const r = await fetch(`${proto}://${host}/`, { redirect: "follow", signal: c.signal, headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/126" } });
      clearTimeout(t);
      let body = "";
      if (r.body) {
        const rd = r.body.getReader(); const dec = new TextDecoder();
        while (body.length < 60000) { const { done, value } = await rd.read(); if (done) break; body += dec.decode(value, { stream: true }); if (body.includes("</title>")) break; }
        try { await rd.cancel(); } catch {}
      }
      const m = body.match(/<title[^>]*>([^<]{1,200})<\/title>/i);
      return { status: r.status, title: m ? m[1].trim().replace(/\s+/g, " ") : "" };
    } catch (e) {
      if (proto === "http") { if (attempt > 1) return { status: "ERR", title: "" }; return ft(host, attempt + 1); }
    }
  }
}
(async () => {
  const out = {};
  for (const [school, cs] of Object.entries(cands)) {
    let picked = null;
    for (const cand of cs) {
      const r = await ft(cand, 1);
      if (!r || r.status !== 200 || !r.title) continue;
      if (tokens(school).some(tok => norm(r.title).includes(tok))) { picked = { host: cand, title: r.title }; break; }
    }
    out[school] = picked;
    console.log((picked ? "OK  " : "FAIL") + " " + school + " -> " + (picked ? picked.host + ' | "' + picked.title.slice(0, 55) + '"' : "none"));
  }
  fs.writeFileSync("C:/Users/User/AppData/Local/Temp/opencode/scoutflow/data/contamination-fixes-2.json", JSON.stringify(out, null, 1));
})();
