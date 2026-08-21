import { cn } from "../../lib/utils";
import Card from "./Card";

interface MetricCardProps {
  label: string;
  value: string | number;
  sub?: string;
  color?: string;
}

function MetricCard({ label, value, sub, color }: MetricCardProps) {
  return (
    <Card className="p-5">
      <div className="text-[10px] font-semibold text-white/30 uppercase tracking-[0.09em] mb-2">{label}</div>
      <div className={cn("text-2xl font-bold tracking-tight font-['Plus_Jakarta_Sans']", color || "text-white")}>{value}</div>
      {sub && <div className="text-[11px] text-white/35 mt-1">{sub}</div>}
    </Card>
  );
}

export default MetricCard;
