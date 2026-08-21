const fs = require("fs");
const path = require("path");

const data = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "coaches-scraped.backup-pre-cleanup.json"), "utf8"));

function norm(name) {
  const n = name.toLowerCase().replace(/[^a-z0-9]/g, "");
  return n === "calbaptist" ? "californiabaptist" : n;
}
function hostOf(u) { try { return new URL(u).host.replace(/^www\./, ""); } catch { return ""; } }
function emailCount(p) { return (p.scrapedStaff || []).filter(s => s.email && /.+@.+\..+/.test(s.email)).length; }
function staffCount(p) { return (p.scrapedStaff || []).length; }

const groups = {};
data.forEach(p => { const k = norm(p.school); (groups[k] = groups[k] || []).push(p); });

const survivors = [];
const dropped = [];
let mergeGroups = 0, keptSeparate = 0;

for (const entries of Object.values(groups)) {
  if (entries.length === 1) { survivors.push(entries[0]); continue; }

  // cluster entries: same host => same cluster; empty shells join any cluster; else new cluster
  const clusters = [];
  for (const p of entries) {
    const h = hostOf(p.sourceUrl || p.athleticsUrl);
    let c = clusters.find(c => h && c.hosts.has(h));
    if (!c && staffCount(p) === 0) c = clusters[0];
    if (!c) { c = { items: [], hosts: new Set() }; clusters.push(c); }
    c.items.push(p);
    if (h) c.hosts.add(h);
  }

  for (const c of clusters) {
    if (c.items.length === 1) { survivors.push(c.items[0]); continue; }
    const divs = [...new Set(c.items.map(p => p.division))];
    const staffed = c.items.filter(p => staffCount(p) > 0);
    const sharedHost = c.hosts.size > 0 && staffed.length > 0 &&
      staffed.some(p => c.hosts.has(hostOf(p.sourceUrl || p.athleticsUrl)));
    // genuinely distinct schools: multiple staffed entries, different divisions, no shared host
    if (divs.length > 1 && !sharedHost && staffed.length > 1 &&
        new Set(staffed.map(p => hostOf(p.sourceUrl || p.athleticsUrl))).size > 1) {
      console.log(`KEEP-SEPARATE: ${c.items.map(p => `${p.school}[${p.division}]#${p.id}`).join(" vs ")}`);
      keptSeparate++;
      survivors.push(...c.items);
      continue;
    }
    mergeGroups++;
    c.items.sort((a, b) => emailCount(b) - emailCount(a) || staffCount(b) - staffCount(a) || a.id.localeCompare(b.id));
    const win = c.items[0], losers = c.items.slice(1);

    if (emailCount(win) === 0) {
      const donor = losers.find(l => emailCount(l) > 0);
      if (donor) win.scrapedStaff = donor.scrapedStaff;
    }
    for (const l of losers) {
      if (!win.state && l.state) win.state = l.state;
      if ((!win.conference || win.conference === "") && l.conference) win.conference = l.conference;
      if (staffCount(win) > 0 && !win.sourceUrl && l.sourceUrl) win.sourceUrl = l.sourceUrl;
    }
    survivors.push(win);
    losers.forEach(l => dropped.push(`${l.id} (${l.school} [${l.division}])`));
  }
}

console.log(`Original: ${data.length}`);
console.log(`Merge groups: ${mergeGroups}, kept separate: ${keptSeparate}`);
console.log(`Dropped: ${data.length - survivors.length}`);
console.log(`Final: ${survivors.length}`);

fs.writeFileSync(path.join(__dirname, "..", "data", "coaches-scraped.json"), JSON.stringify(survivors, null, 1));
fs.writeFileSync(path.join(__dirname, "..", "data", "dedupe-dropped.txt"), dropped.join("\n"));
console.log("Saved.");
