const fs = require("fs");
const path = require("path");

const data = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "coaches-scraped.json"), "utf8"));

function csvCell(v) {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

const rows = [];
const seenEmails = new Set();
let programsWithEmail = 0;
let programsNoEmail = 0;

const divOrder = { "NCAA D1": 1, "NCAA D2": 2, "NAIA": 3, "NJCAA": 4 };
const sorted = [...data].sort((a, b) =>
  (divOrder[a.division] || 9) - (divOrder[b.division] || 9) || a.school.localeCompare(b.school)
);

for (const p of sorted) {
  const staff = (p.scrapedStaff || []).filter(s => s.email && /.+@.+\..+/.test(s.email));
  if (staff.length === 0) {
    if ((p.scrapedStaff || []).length > 0 || !p.needsManualReview) programsNoEmail++;
    continue;
  }
  programsWithEmail++;
  for (const s of staff) {
    const key = `${p.id}|${s.email.toLowerCase()}`;
    if (seenEmails.has(key)) continue;
    seenEmails.add(key);
    rows.push([
      p.school, p.division, p.conference || "", p.state || "",
      s.name, s.role, s.email.trim(), s.phone || "", p.athleticsUrl || "",
    ]);
  }
}

const header = ["School", "Division", "Conference", "State", "Name", "Role", "Email", "Phone", "Athletics URL"];
const csv = "\uFEFF" + [header, ...rows].map(r => r.map(csvCell).join(",")).join("\r\n");
const out = path.join(__dirname, "..", "data", "scraped-programs-export.csv");
fs.writeFileSync(out, csv, "utf8");

console.log(`Programs with contacts: ${programsWithEmail}`);
console.log(`Programs skipped (no valid email): ${programsNoEmail}`);
console.log(`Contact rows written: ${rows.length}`);
console.log(`Saved: ${out}`);
