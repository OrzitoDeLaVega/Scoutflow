export type Page = "dashboard" | "coaches" | "outreach" | "broadcast" | "pipeline" | "analytics" | "profile" | "settings";

export type Division = "NCAA D1" | "NCAA D2" | "NCAA D3" | "NAIA" | "NJCAA D1" | "NJCAA D2" | "NJCAA D3";

export type CRMStage = "Not Contacted" | "Draft Ready" | "Sent" | "Opened" | "Replied" | "Interested" | "Call Scheduled" | "Offer" | "Committed";

export interface StaffMember {
  name: string;
  role: string;
  email: string;
  phone?: string;
}

export interface Coach {
  id: string;
  school: string;
  division: Division;
  conference: string;
  state: string;
  headCoach: string;
  staff: StaffMember[];
  assistants: string[];
  recruitingCoordinator?: string;
  email: string;
  phone?: string;
  athleticsUrl: string;
  recruitingUrl?: string;
  questionnaire?: string;
  rosterSize: number;
  internationalPlayers: number;
  graduatingSeniors: number;
  positionsNeeded: string[];
  scholarshipLevel: "Full" | "Partial" | "Academic" | "None";
  stage: CRMStage;
  favorited: boolean;
  lastContact?: string;
  notes: string;
  ranking?: number;
  region: string;
}

export interface PlayerProfile {
  name: string;
  position: string;
  height: string;
  heightCm: string;
  weight: string;
  weightKg: string;
  graduationClass: string;
  nationality: string;
  currentTeam: string;
  gpa: string;
  highlightUrl: string;
  fullFilmUrl: string;
  primaryGoal: string;
  languages: string[];
  passportCountry: string;
  stats: string;
}

export interface Account { id: string; email: string; password: string; }

export interface TrackingEntry { id: string; coachId: string; coachName: string; school: string; timestamp: string; type: "sent" | "opened" | "replied" | "bounced"; subject: string; }

export interface TemplateData { subject: string; body: string; }
