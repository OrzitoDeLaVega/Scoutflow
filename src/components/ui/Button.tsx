import React from "react";
import { cn } from "../../lib/utils";

interface ButtonProps {
  children: React.ReactNode;
  variant?: "primary" | "ghost" | "outline" | "danger" | "subtle";
  size?: "xs" | "sm" | "md";
  onClick?: () => void;
  className?: string;
  disabled?: boolean;
  type?: "button" | "submit";
}

function Button({ children, variant = "primary", size = "md", onClick, className, disabled, type }: ButtonProps) {
  const base = "inline-flex items-center gap-1.5 font-medium rounded-lg transition-all duration-100 cursor-pointer select-none whitespace-nowrap";
  const sizes = { xs: "px-2 py-1 text-[11px]", sm: "px-3 py-1.5 text-xs", md: "px-4 py-2 text-sm" };
  const variants = {
    primary: "bg-white text-[#0b0b0f] hover:bg-white/90 active:scale-[0.98] shadow-sm",
    ghost: "text-white/50 hover:text-white/90 hover:bg-white/6 active:scale-[0.98]",
    outline: "border border-white/12 text-white/65 hover:text-white hover:border-white/25 hover:bg-white/4 active:scale-[0.98]",
    danger: "border border-red-500/25 text-red-400/80 hover:bg-red-500/8 hover:text-red-400",
    subtle: "bg-white/6 text-white/65 hover:bg-white/10 hover:text-white active:scale-[0.98]",
  };
  return (
    <button type={type} onClick={onClick} disabled={disabled}
      className={cn(base, sizes[size], variants[variant], disabled && "opacity-40 cursor-not-allowed", className)}>
      {children}
    </button>
  );
}

export default Button;
