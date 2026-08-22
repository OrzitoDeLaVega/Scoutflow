#!/usr/bin/env node
/** Readonly linkcheck of every program's athleticsUrl. Writes report only. */
const fs = require("fs");
const path = require("path");
const dns = require("dns");
dns.setDefaultResultOrder("ipv4first");

const DATA = path.join(__dirname, "..", "data", "coaches-scraped.json");
const OUT = path.join(__dirname, "..", "data", "linkcheck-final-report.txt");

const data = JSON.parse(fs.readFileSync(DATA, "utf8"));
const origins = [...new Set(data.map((p) => { try { const u = new URL(p.athleticsUrl); return u.origin; } catch { return ""; } }).filter(Boolean))];
console.log(`programs=${data.length} uniqueOrigins=${origins.length}`);

async function check(origin) {
  for (const proto of ["https", "http"]) {
    try {
      const c = new AbortController(); const t = setTimeout(() => c.abort(), 9000);
      const r = await fetch(`${proto === "http" ? "http" : "https"}://${origin.replace(/^https?:\/\//, "")}/`, { redirect: "follow", signal: c.signal, headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126 Safari/537.36" } });
      clearTimeout(t);
      let body = "";
      if (r.body) {
        const rd = r.body.getReader(); const dec = new TextDecoder();
        while (body.length < 40000) { const { done, value } = await rd.read(); if (done) break; body += dec.decode(value, { stream: true }); if (body.includes("</title>")) break; }
        try { await rd.cancel(); } catch {}
      }
      const m = body.match(/<title[^>]*>([^<]{1,200})<\/title>/i);
      return { status: r.status, title: m ? m[1].trim().replace(/\s+/g, " ") : "" };
    } catch { if (proto === "http") return { status: "ERR", title: "" }; }
  }
}

(async () => {
  const start = Date.now();
  const TITLES = path.join(__dirname, "..", "data", "linkcheck-titles.json");
  const results = fs.existsSync(TITLES) ? JSON.parse(fs.readFileSync(TITLES, "utf8")) : {};
  const todo = origins.filter((o) => {
    const r = results[o];
    if (!r) return true;
    if (r.status === "ERR" || (typeof r.status === "number" && r.status >= 500)) return true; // retry transients
    return false;
  });
  console.log(`resuming: ${origins.length - todo.length} cached, ${todo.length} to check`);
  let i = 0;
  async function worker() {
    while (i < todo.length && Date.now() - start < 100000) {
      const o = todo[i++];
      results[o] = await check(o);
      fs.writeFileSync(TITLES, JSON.stringify(results, null, 1));
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker));


  const JUNK = /(for sale|hugedomains|à vendre|client challenge|parking|domain)/i;
  const bad = [], botwall = [], okc = [];
  for (const [o, r] of Object.entries(results)) {
    if (r.status === 200 && !JUNK.test(r.title)) okc.push(o);
    else if (r.status === 403 || r.status === 202 || /client challenge/i.test(r.title)) botwall.push(o);
    else bad.push(`${o} -> ${r.status} "${r.title.slice(0, 50)}"`);
  }
  const flaggedPrograms = data.filter(p => { try { return !okc.includes(new URL(p.athleticsUrl).origin); } catch { return true; } });
  const lines = [
    `OK ${okc.length} | BOTWALL ${botwall.length} | BAD ${bad.length}`,
    ``,
    `BOTWALL (official sites behind anti-bot; fine in browser):`,
    ...botwall.map(b => `  ${b}`),
    ``,
    `BAD:`,
    ...bad.map(b => `  ${b}`),
    ``,
    `PROGRAMS NOT-OK (${flaggedPrograms.length}):`,
    ...flaggedPrograms.map(p => { let o = ""; try { o = new URL(p.athleticsUrl).origin; } catch {} return `  ${p.id} ${p.school}: ${o}[${(results[o] || {}).status}]`; }),
  ];
  fs.writeFileSync(OUT, lines.join("\n"));
  console.log(lines[0]);
  console.log(`BAD list:\n${bad.join("\n") || "  (none)"}`);
  console.log(`remaining=${origins.length - Object.keys(results).length}`);
  process.exit(0);
})();
