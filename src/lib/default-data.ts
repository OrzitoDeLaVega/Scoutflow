import type { PlayerProfile } from "../types";
export const DEFAULT_PLAYER: PlayerProfile = {
  name: "Your Name",
  position: "Point Guard / Shooting Guard",
  height: "6'1\"",
  heightCm: "185 cm",
  weight: "161 lbs",
  weightKg: "73 kg",
  graduationClass: "2028",
  nationality: "France",
  currentTeam: "LMBC U18 France",
  gpa: "3.6",
  highlightUrl: "https://youtube.com/",
  fullFilmUrl: "https://youtube.com/",
  primaryGoal: "Earn a basketball scholarship in the United States.",
  languages: ["French", "English"],
  passportCountry: "France",
  stats: "18.2 PPG · 7.4 APG · 3.8 RPG · 2.1 SPG · 42% 3P"
};

export const OUTREACH_TEMPLATE = {
  subject: "{{PlayerName}} | {{Position}} | {{GraduationYear}} | Seeking {{Division}} Scholarship",
  body: `Dear Coach {{CoachName}},

My name is {{PlayerName}}, a {{Height}} ({{HeightCm}}) {{Position}} from {{Country}} graduating in {{GraduationYear}}. I am actively seeking a scholarship opportunity at the {{Division}} level and am very interested in {{School}}.

After researching {{School}}'s program and the {{Conference}}, I am drawn to your coaching philosophy and the team's approach to player development. My playing style — emphasizing court vision, transition offense, and defensive intensity — aligns well with what I have seen from your program.

Player Profile:
• Position: {{Position}}
• Height: {{Height}} ({{HeightCm}})
• Weight: {{Weight}} ({{WeightKg}})
• GPA: {{GPA}}
• Stats: {{Stats}}
• Current Team: {{CurrentTeam}} ({{Country}})
• Passport: {{Country}} (Eligible immediately)

Highlight Film: {{HighlightUrl}}
Full Game Film: {{FilmUrl}}

I would welcome the opportunity to speak with you and learn more about your program. Thank you for your time and consideration.

Respectfully,
{{PlayerName}}
{{CurrentTeam}} | {{Country}} | Class of {{GraduationYear}}`
};
