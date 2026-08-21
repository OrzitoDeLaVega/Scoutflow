import { cn } from "../../lib/utils";

type CRMStage = "Not Contacted" | "Draft Ready" | "Sent" | "Opened" | "Replied" | "Interested" | "Call Scheduled" | "Offer" | "Committed";

const STAGE_CONFIG: Record<CRMStage, { color: string; bg: string; dot: string }> = {
  "Not Contacted": { color: "text-white/35", bg: "bg-white/5", dot: "#555" },
  "Draft Ready": { color: "text-blue-400/80", bg: "bg-blue-500/8", dot: "#60a5fa" },
  "Sent": { color: "text-indigo-400/80", bg: "bg-indigo-500/8", dot: "#818cf8" },
  "Opened": { color: "text-violet-400/80", bg: "bg-violet-500/8", dot: "#a78bfa" },
  "Replied": { color: "text-yellow-400/80", bg: "bg-yellow-500/8", dot: "#fbbf24" },
  "Interested": { color: "text-orange-400/80", bg: "bg-orange-500/8", dot: "#fb923c" },
  "Call Scheduled": { color: "text-emerald-400/80", bg: "bg-emerald-500/8", dot: "#34d399" },
  "Offer": { color: "text-green-400", bg: "bg-green-500/10", dot: "#4ade80" },
  "Committed": { color: "text-white", bg: "bg-white/12", dot: "#ffffff" },
};

interface StagePillProps {
  stage: CRMStage;
}

function StagePill({ stage }: StagePillProps) {
  const c = STAGE_CONFIG[stage];
  return (
    <span className={cn("inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium border border-white/6", c.color, c.bg)}>
      <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: c.dot }} />
      {stage}
    </span>
  );
}

export type { CRMStage };
export default StagePill;
