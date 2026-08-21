import React from "react";
import { cn } from "../../lib/utils";

interface ChipProps {
  children: React.ReactNode;
  variant?: "default" | "green" | "yellow" | "red" | "blue" | "violet" | "ghost";
  size?: "sm" | "xs";
}

function Chip({ children, variant = "default", size = "sm" }: ChipProps) {
  const v: Record<string, string> = {
    default: "bg-white/6 text-white/55 border-white/8",
    green: "bg-emerald-500/12 text-emerald-400 border-emerald-500/15",
    yellow: "bg-yellow-500/12 text-yellow-400 border-yellow-500/15",
    red: "bg-red-500/12 text-red-400 border-red-500/15",
    blue: "bg-blue-500/12 text-blue-400 border-blue-500/15",
    violet: "bg-violet-500/12 text-violet-400 border-violet-500/15",
    ghost: "bg-transparent text-white/30 border-white/6",
  };
  return (
    <span className={cn("inline-flex items-center border rounded-full font-medium tracking-wide", size === "xs" ? "px-1.5 py-px text-[9px]" : "px-2 py-0.5 text-[10px]", v[variant])}>
      {children}
    </span>
  );
}

export default Chip;
