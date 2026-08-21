import type { CRMStage, Division } from "../types";

export const CRM_STAGES: CRMStage[] = [
  "Not Contacted",
  "Draft Ready",
  "Sent",
  "Opened",
  "Replied",
  "Interested",
  "Call Scheduled",
  "Offer",
  "Committed",
];

export const STAGE_CONFIG: Record<CRMStage, { label: string; color: string; bgColor: string }> = {
  "Not Contacted": { label: "Not Contacted", color: "text-white/35", bgColor: "bg-white/5" },
  "Draft Ready": { label: "Draft Ready", color: "text-blue-400/80", bgColor: "bg-blue-500/8" },
  "Sent": { label: "Sent", color: "text-indigo-400/80", bgColor: "bg-indigo-500/8" },
  "Opened": { label: "Opened", color: "text-violet-400/80", bgColor: "bg-violet-500/8" },
  "Replied": { label: "Replied", color: "text-yellow-400/80", bgColor: "bg-yellow-500/8" },
  "Interested": { label: "Interested", color: "text-orange-400/80", bgColor: "bg-orange-500/8" },
  "Call Scheduled": { label: "Call Scheduled", color: "text-emerald-400/80", bgColor: "bg-emerald-500/8" },
  "Offer": { label: "Offer", color: "text-green-400", bgColor: "bg-green-500/10" },
  "Committed": { label: "Committed", color: "text-white", bgColor: "bg-white/12" },
};

export const DIVISIONS: Division[] = ["NCAA D1", "NCAA D2", "NCAA D3", "NAIA", "NJCAA D1", "NJCAA D2", "NJCAA D3"];

export const DIVISION_COLORS: Record<Division, string> = {
  "NCAA D1": "#a5a5ff",
  "NCAA D2": "#93c5fd",
  "NCAA D3": "#6ee7b7",
  "NAIA": "#fde68a",
  "NJCAA D1": "#f9a8d4",
  "NJCAA D2": "#f9a8d4",
  "NJCAA D3": "#f9a8d4",
};

export const SCHOLARSHIP_LEVELS = ["Full", "Partial", "Academic", "None"] as const;

export const POSITIONS = ["PG", "SG", "SF", "PF", "C"] as const;

export const REGIONS = ["Midwest", "Mountain", "Northeast", "Pacific Northwest", "South", "West Coast"] as const;
