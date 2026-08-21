const fs = require("fs");
const CANDS = {
  "Louisville": ["gocards.com"],
  "Georgetown": ["guhoyas.com"],
  "Arizona State": ["thesundevils.com", "thesun.dev", "sundevils.com"],
  "Villanova": ["villanova.com"],
  "VCU": ["vcuathletics.com", "vcurams.com"],
  "Portland State": ["goviks.com"],
  "Sacramento State": ["hornetsports.com"],
  "Howard": ["hubison.com", "howard.edu"],
  "Morgan State": ["morganstatebears.com", "morgan.edu"],
  "Mississippi Valley State": ["mvsustatesports.com", "mvsu.edu"],
  "Southern": ["southernujags.com", "gojagsports.com", "subr.edu"],
  "Eastern Illinois": ["eiupanthers.com"],
  "Lindenwood": ["lindenwoodlions.com", "lindenwood.edu"],
  "Morehead State": ["msueagles.com"],
  "Southeast Missouri State": ["semoredhawks.com"],
  "Western Illinois": ["goleathernecks.com", "wiu.edu"],
  "Chattanooga": ["gomocs.com"],
  "ETSU": ["etsubucs.com", "bucsports.com"],
  "Furman": ["furmanpaladins.com"],
  "The Citadel": ["citadelsports.com"],
  "UNC Greensboro": ["uncgspartans.com"],
  "VMI": ["vmikeydets.com"],
  "Kansas City": ["kcroos.com", "kansascityroos.com"],
  "South Dakota State": ["gojacks.com"],
  "St. Thomas": ["tommiesports.com"],
  "Campbell": ["gocamels.com"],
  "Gardner-Webb": ["gwusports.com"],
  "High Point": ["highpointpanthers.com", "gohpu.com"],
  "Charleston": ["cofcsports.com"],
  "Northeastern": ["nuhuskies.com"],
  "Delaware": ["bluehens.com"],
};
function norm(s) { return s.toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim(); }
function squash(s) { return s.toLowerCase().replace(/[^a-z0-9]/g, ""); }
const STOP = new Set(["university", "college", "of", "the", "at", "and", "athletics", "sports", "official", "home", "website", "page"]);
function tokens(n) { return norm(n).split(" ").filter(t => t && !STOP.has(t)); }
async function ft(host) {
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
  const out = {};
  for (const [school, cs] of Object.entries(CANDS)) {
    let picked = null;
    for (const cand of cs) {
      const r = await ft(cand);
      if (!r || r.status !== 200 || !r.title) continue;
      const t = norm(r.title), tsq = squash(r.title);
      if (tokens(school).some(tok => t.includes(tok) || (tok.length > 4 && tsq.includes(squash(tok))))) { picked = { host: cand, title: r.title }; break; }
    }
    out[school] = picked;
    console.log((picked ? "OK  " : "FAIL") + " " + school + " -> " + (picked ? picked.host + ' | "' + picked.title.slice(0, 55) + '"' : "none"));
  }
  fs.writeFileSync("C:/Users/User/AppData/Local/Temp/opencode/scoutflow/data/domain-fixes-3.json", JSON.stringify(out, null, 1));
})();
