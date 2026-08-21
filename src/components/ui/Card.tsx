import React from "react";
import { cn } from "../../lib/utils";

interface CardProps {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
}

function Card({ children, className, hover }: CardProps) {
  return (
    <div className={cn("rounded-xl border border-white/7 bg-white/3 backdrop-blur-sm", hover && "hover:border-white/12 hover:bg-white/4 transition-colors", className)}>
      {children}
    </div>
  );
}

export default Card;
