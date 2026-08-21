const fs = require("fs");
const path = require("path");

const data = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "coaches-scraped.json"), "utf8"));
const titles = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "host-titles.json"), "utf8"));

function hostOf(u) { try { return new URL(u).host.replace(/^www\./, ""); } catch { return ""; } }

// collect hosts whose cached result was not a clean 200+title
const retest = new Set();
for (const p of data) {
  for (const u of [p.athleticsUrl, p.sourceUrl]) {
    const h = hostOf(u);
    if (!h) continue;
    const info = titles[h];
    if (!info || info.status !== 200 || !info.title) retest.add(h);
  }
}
console.log(`Hosts to re-test: ${retest.size}`);

async function fetchTitle(host) {
  for (const proto of ["https", "http"]) {
    try {
      const c = new AbortController(); const t = setTimeout(() => c.abort(), 12000);
      const r = await fetch(`${proto}://${host}/`, { redirect: "follow", signal: c.signal, headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126 Safari/537.36" } });
      clearTimeout(t);
      let body = "";
      if (r.body) {
        const reader = r.body.getReader(); const dec = new TextDecoder();
        while (body.length < 60000) { const { done, value } = await reader.read(); if (done) break; body += dec.decode(value, { stream: true }); if (body.includes("</title>")) break; }
        try { await reader.cancel(); } catch {}
      }
      const m = body.match(/<title[^>]*>([^<]{1,200})<\/title>/i);
      return { status: r.status, title: m ? m[1].trim().replace(/\s+/g, " ") : "", finalUrl: r.url };
    } catch (e) {
      if (proto === "http") return { status: "ERR", title: "", err: (e.cause && e.cause.code) || e.name };
    }
  }
}

(async () => {
  const list = [...retest];
  let done = 0, recovered = 0;
  const queue = [...list];
  async function worker() {
    while (queue.length) {
      const h = queue.shift();
      const res = await fetchTitle(h);
      const old = titles[h];
      titles[h] = res;
      if ((!old || old.status !== 200 || !old.title) && res.status === 200 && res.title) recovered++;
      done++;
      if (done % 40 === 0) console.log(`${done}/${list.length} (recovered ${recovered})`);
    }
  }
  await Promise.all(Array.from({ length: 10 }, worker));
  fs.writeFileSync(path.join(__dirname, "..", "data", "host-titles.json"), JSON.stringify(titles, null, 1));
  console.log(`Done. Recovered ${recovered}/${list.length} hosts. Cache updated.`);
})();
