const fs = require("fs");
const path = require("path");

const data = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "coaches-scraped.json"), "utf8"));

function hostOf(u) { try { return new URL(u).host.replace(/^www\./, ""); } catch { return ""; } }

// collect all unique hosts with the school names that reference them
const hosts = {};
for (const p of data) {
  for (const u of [p.sourceUrl, p.athleticsUrl]) {
    const h = hostOf(u);
    if (!h) continue;
    (hosts[h] = hosts[h] || { schools: new Set(), urls: new Set() });
    hosts[h].schools.add(p.school);
    hosts[h].urls.add(u);
  }
}
const hostList = Object.keys(hosts);
console.log(`Unique hosts to verify: ${hostList.length}`);

async function fetchTitle(host) {
  for (const proto of ["https", "http"]) {
    try {
      const c = new AbortController();
      const t = setTimeout(() => c.abort(), 9000);
      const r = await fetch(`${proto}://${host}/`, {
        redirect: "follow",
        signal: c.signal,
        headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126 Safari/537.36" },
      });
      clearTimeout(t);
      let body = "";
      if (r.body) {
        const reader = r.body.getReader();
        const dec = new TextDecoder();
        let bytes = 0;
        while (bytes < 60000) {
          const { done, value } = await reader.read();
          if (done) break;
          bytes += value.length;
          body += dec.decode(value, { stream: true });
          if (body.includes("</title>")) break;
        }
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
  const out = {};
  let done = 0;
  const queue = [...hostList];
  async function worker() {
    while (queue.length) {
      const h = queue.shift();
      out[h] = await fetchTitle(h);
      done++;
      if (done % 50 === 0) console.log(`${done}/${hostList.length}`);
    }
  }
  await Promise.all(Array.from({ length: 12 }, worker));
  fs.writeFileSync(path.join(__dirname, "..", "data", "host-titles.json"), JSON.stringify(out, null, 1));
  const ok = Object.values(out).filter(v => v.status === 200 && v.title).length;
  console.log(`Done. ${ok} hosts with titles, saved to data/host-titles.json`);
})();
