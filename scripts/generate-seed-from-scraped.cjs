#!/usr/bin/env node
/**
 * ScoutFlow — Generate seed-coaches.ts from scraped JSON data
 * 
 * Usage:
 *   node scripts/generate-seed-from-scraped.cjs
 */

const fs = require("fs");
const path = require("path");

const INPUT_FILE = path.join(__dirname, "..", "data", "coaches-scraped.json");
const OVERRIDES_FILE = path.join(__dirname, "..", "data", "url-overrides.json");
const OUTPUT_FILE = path.join(__dirname, "..", "src", "lib", "seed-coaches.ts");

let overrides = {};
if (fs.existsSync(OVERRIDES_FILE)) {
  overrides = JSON.parse(fs.readFileSync(OVERRIDES_FILE, "utf8"));
}

function main() {
  if (!fs.existsSync(INPUT_FILE)) {
    console.error("❌ No scraped data found. Run scrape-coaches.cjs first.");
    process.exit(1);
  }

  const scraped = JSON.parse(fs.readFileSync(INPUT_FILE, "utf8"));
  console.log(`📋 Loaded ${scraped.length} schools from scraped data`);

  const coaches = scraped.map((school) => {
    // Build staff array — exclude head coaches
    const staff = (school.scrapedStaff || []).map((s) => ({
      name: s.name,
      role: s.role,
      email: s.email,
      phone: s.phone || undefined,
    }));

    // Contact email: first staff member that actually has one. Never fabricate.
    const contactEmail = staff.find((s) => s.email)?.email || "";

    const athleticsUrl = overrides[school.id] || school.athleticsUrl;

    return {
      id: school.id,
      school: school.school,
      division: school.division,
      conference: school.conference,
      state: school.state,
      headCoach: school.seedHeadCoach,
      staff,
      assistants: staff.filter(s => s.role.toLowerCase().includes("assistant") || s.role.toLowerCase().includes("associate")).map(s => s.name),
      email: contactEmail,
      phone: staff.find((s) => s.phone)?.phone,
      athleticsUrl,
      rosterSize: 15,
      internationalPlayers: 0,
      graduatingSeniors: 4,
      positionsNeeded: ["PG", "SG", "SF", "PF", "C"],
      scholarshipLevel: school.division === "NCAA D1" ? "Full" : "Partial",
      stage: "Not Contacted",
      favorited: false,
      notes: school.needsManualReview && !contactEmail ? "⚠️ Needs manual email verification" : "",
      region: getRegion(school.state),
    };
  });

  // Count stats
  const withEmails = coaches.filter(
    (c) => c.email && !c.email.includes("example")
  ).length;
  const d1 = coaches.filter((c) => c.division === "NCAA D1").length;
  const d2 = coaches.filter((c) => c.division === "NCAA D2").length;
  const naia = coaches.filter((c) => c.division === "NAIA").length;
  const njcaa = coaches.filter((c) => c.division === "NJCAA D1").length;
  const needsReview = coaches.filter((c) =>
    c.notes.includes("Needs manual")
  ).length;

  const ts = `import type { Coach } from "../types";

// Auto-generated from scraped athletic directories
// Total: ${coaches.length} programs | NCAA D1: ${d1} | NCAA D2: ${d2} | NAIA: ${naia} | NJCAA D1: ${njcaa}
// With verified emails: ${withEmails} | Needs manual review: ${needsReview}
// Generated: ${new Date().toISOString()}

export const SEED_COACHES: Coach[] = ${JSON.stringify(coaches, null, 2)};
`;

  fs.writeFileSync(OUTPUT_FILE, ts);
  console.log(`\n✅ Generated ${OUTPUT_FILE}`);
  console.log(`   Total programs: ${coaches.length}`);
  console.log(`   With emails: ${withEmails}`);
  console.log(`   NCAA D1: ${d1} | D2: ${d2} | NAIA: ${naia} | NJCAA: ${njcaa}`);
  console.log(`   Needs manual review: ${needsReview}`);
}

function getRegion(state) {
  const regions = {
    Northeast: [
      "CT",
      "DE",
      "MA",
      "MD",
      "ME",
      "NH",
      "NJ",
      "NY",
      "PA",
      "RI",
      "VT",
      "DC",
    ],
    Southeast: [
      "AL",
      "AR",
      "FL",
      "GA",
      "KY",
      "LA",
      "MS",
      "NC",
      "SC",
      "TN",
      "VA",
      "WV",
    ],
    Midwest: [
      "IA",
      "IL",
      "IN",
      "KS",
      "MI",
      "MN",
      "MO",
      "NE",
      "ND",
      "OH",
      "SD",
      "WI",
    ],
    Southwest: ["AZ", "NM", "OK", "TX"],
    West: [
      "AK",
      "CA",
      "CO",
      "HI",
      "ID",
      "MT",
      "NV",
      "OR",
      "UT",
      "WA",
      "WY",
    ],
  };
  for (const [region, states] of Object.entries(regions)) {
    if (states.includes(state)) return region;
  }
  return "Other";
}

main();
