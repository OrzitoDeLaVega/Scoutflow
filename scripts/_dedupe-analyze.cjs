const fs = require("fs");
const path = require("path");

const data = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "coaches-scraped.json"), "utf8"));

// normalize school names for matching
const ALIASES = {
  "calbaptist": "californiabaptist",
  "texasamcommerce": "texasamcommerce",
  "texasam-commerce": "texasamcommerce",
  "stfrancis": "saintfrancis",
};
function norm(name) {
  let n = name.toLowerCase().replace(/[^a-z0-9]/g, "");
  return ALIASES[n] || n;
}
function host(u) { try { return new URL(u).host.replace(/^www\./, ""); } catch { return ""; } }
function score(p) {
  const staff = p.scrapedStaff || [];
  const emails = staff.filter(s => s.email && /.+@.+\..+/.test(s.email)).length;
  return emails * 10 + staff.length;
}

// group by normalized name
const groups = {};
data.forEach((p, i) => {
  const k = norm(p.school);
  (groups[k] = groups[k] || []).push({ p, i });
});

const dupeGroups = Object.values(groups).filter(g => g.length > 1);
let trueDupes = 0, crossDivision = 0, merged = 0;

console.log(`Duplicate groups: ${dupeGroups.length}`);
for (const g of dupeGroups) {
  const divisions = [...new Set(g.map(x => x.p.division))];
  const hosts = [...new Set(g.map(x => host(x.p.sourceUrl || x.p.athleticsUrl)))];
  const states = [...new Set(g.map(x => x.p.state).filter(Boolean))];

  if (divisions.length > 1 && !hosts.slice(0, 2).every(h => h === hosts[0] && h !== "")) {
    crossDivision++;
    console.log(`  KEEP-SEPARATE (diff div): ${g.map(x => `${x.p.school}[${x.p.division}]#${x.p.id}`).join(" vs ")}`);
    continue;
  }
  // same division (or same host) -> merge
  trueDupes++;
  g.sort((a, b) => score(b.p) - score(a.p));
  const survivor = g[0].p, loser = g[1].p;
  const sE = (survivor.scrapedStaff || []).filter(s => s.email).length;
  const lE = (loser.scrapedStaff || []).filter(s => s.email).length;
  console.log(`  MERGE: ${survivor.school} [${survivor.division}] keep #${survivor.id}(${sE}em) drop #${loser.id}(${lE}em) hosts:[${hosts.join(",")}]`);
  merged++;
}
console.log(`\nSummary: ${trueDupes} merge groups (${merged} pairs), ${crossDivision} kept separate`);
