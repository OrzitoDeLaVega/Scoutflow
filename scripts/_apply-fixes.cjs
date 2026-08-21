const fs = require("fs");
const path = require("path");

const data = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "coaches-scraped.json"), "utf8"));
const fixes1 = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "contamination-fixes.json"), "utf8"));
const fixes2 = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "data", "contamination-fixes-2.json"), "utf8"));

// merge fix maps; unverified fallbacks for the 3 stubborn schools
const FIXES = {};
for (const [school, pick] of Object.entries({ ...fixes1, ...fixes2 })) {
  FIXES[school] = pick ? { host: pick.host, verified: true } : null;
}
FIXES["Tampa"] = { host: "tampaspartans.com", verified: false };
FIXES["Bellarmine"] = { host: "goknights.com", verified: false };
FIXES["Huston-Tillotson"] = { host: "hustontillotson.edu", verified: false };

let applied = 0;
for (const p of data) {
  const fix = FIXES[p.school];
  if (!fix) continue;
  p.athleticsUrl = `https://${fix.host}`;
  p.sourceUrl = `https://${fix.host}/sports/mens-basketball/coaches`;
  p.scrapedStaff = [];
  p.method = "pending-rescrape";
  p.needsManualReview = !fix.verified;
  applied++;
}

// Texas Southern survivor carries a bogus NCAA D2 label from its synthetic twin
const ts = data.find(p => p.school === "Texas Southern");
if (ts && ts.division === "NCAA D2") { ts.division = "NCAA D1"; console.log("Relabeled Texas Southern -> NCAA D1"); }

fs.writeFileSync(path.join(__dirname, "..", "data", "coaches-scraped.json"), JSON.stringify(data, null, 1));
console.log(`Applied contamination fixes to ${applied} entries`);
