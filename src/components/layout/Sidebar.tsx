import { LayoutDashboard, Users, Mail, Zap, Kanban, BarChart3, Settings, User, Target, X, ChevronRight } from "lucide-react";
import { loadCoaches, getPlayer } from "../../lib/storage";
import { cn } from "../../lib/utils";
import type { Page } from "../../types";

function Divider({ className }: { className?: string }) {
  return <div className={cn("border-t border-white/6", className)} />;
}

const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "coaches", label: "Coach Database", icon: Users },
  { id: "outreach", label: "Outreach", icon: Mail },
  { id: "broadcast", label: "Broadcast", icon: Zap },
  { id: "pipeline", label: "Pipeline", icon: Kanban },
  { id: "analytics", label: "Analytics", icon: BarChart3 },
] as const;

const NAV_BOTTOM = [
  { id: "profile", label: "My Profile", icon: User },
  { id: "settings", label: "Settings", icon: Settings },
] as const;

export default function Sidebar({ page, setPage, open, onToggle, onMouseEnter, onMouseLeave }: { page: Page; setPage: (p: Page) => void; open: boolean; onToggle: () => void; onMouseEnter?: () => void; onMouseLeave?: () => void }) {
  const totalOffers = loadCoaches().filter(c => c.stage === "Offer").length;
  return (
    <>
      {open && <div className="fixed inset-0 bg-black/50 z-30 lg:hidden" onClick={onToggle} />}
      <aside onMouseEnter={onMouseEnter} onMouseLeave={onMouseLeave} className={`fixed inset-y-0 left-0 w-[216px] flex flex-col border-r border-white/6 bg-[#080810]/90 backdrop-blur-xl z-40
                         transition-transform duration-300 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
      {/* Brand */}
      <div className="h-14 flex items-center justify-between px-4 border-b border-white/6">
        <div className="flex items-center gap-3">
          <div className="w-6 h-6 rounded-md bg-white flex items-center justify-center flex-shrink-0">
            <Target size={12} className="text-[#0b0b0f]" />
          </div>
          <div className="flex flex-col">
            <span className="text-[13px] font-bold text-white font-['Plus_Jakarta_Sans'] leading-none">ScoutFlow</span>
            <span className="text-[9px] text-white/25 font-['JetBrains_Mono'] mt-0.5">AI · v2.0</span>
          </div>
        </div>
        <button onClick={onToggle} className="w-7 h-7 flex items-center justify-center text-white/40 hover:text-white rounded-lg hover:bg-white/10 transition-colors flex-shrink-0" title="Close sidebar">
          <X size={14} />
        </button>
      </div>

      {/* Offer alert */}
      {totalOffers > 0 && (
        <div className="mx-3 mt-3 px-3 py-2 rounded-lg bg-green-500/10 border border-green-500/20 flex items-center gap-2">
          <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse flex-shrink-0" />
          <span className="text-xs text-green-400 font-medium">{totalOffers} offer{totalOffers > 1 ? "s" : ""} received</span>
        </div>
      )}

      {/* Main nav */}
      <nav className="flex-1 px-2 py-3 space-y-px overflow-y-auto">
        <div className="text-[9px] font-semibold text-white/20 uppercase tracking-[0.1em] px-2 pb-1.5">Recruiting</div>
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const active = page === id;
          const count = id === "coaches" ? loadCoaches().length : undefined;
          return (
            <button key={id} onClick={() => setPage(id as Page)}
              className={cn("w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] transition-all duration-100 text-left group",
                active ? "bg-white/10 text-white font-medium" : "text-white/40 hover:text-white/75 hover:bg-white/5")}>
              <Icon size={14} className={active ? "text-white" : "text-white/35 group-hover:text-white/60"} />
              <span className="flex-1">{label}</span>
              {count !== undefined && (
                <span className={cn("text-[10px] font-['JetBrains_Mono'] px-1.5 py-px rounded-md",
                  active ? "bg-white/15 text-white/70" : "bg-white/5 text-white/25")}>
                  {count}
                </span>
              )}
            </button>
          );
        })}

        <div className="text-[9px] font-semibold text-white/20 uppercase tracking-[0.1em] px-2 pt-4 pb-1.5">Account</div>
        {NAV_BOTTOM.map(({ id, label, icon: Icon }) => {
          const active = page === id;
          return (
            <button key={id} onClick={() => setPage(id as Page)}
              className={cn("w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] transition-all duration-100 text-left",
                active ? "bg-white/10 text-white font-medium" : "text-white/40 hover:text-white/75 hover:bg-white/5")}>
              <Icon size={14} />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Player mini card */}
      <Divider />
      <div className="p-3">
        <button onClick={() => setPage("profile")}
          className="w-full flex items-center gap-2.5 px-2.5 py-2.5 rounded-lg hover:bg-white/5 transition-colors text-left">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-500/40 to-blue-500/20 border border-white/15 flex items-center justify-center flex-shrink-0">
            <span className="text-xs font-bold text-white">🇫🇷</span>
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-[12px] font-semibold text-white/80 truncate">{getPlayer().name}</div>
            <div className="text-[10px] text-white/30 font-['JetBrains_Mono'] truncate">PG/SG · 6'1" · 2028</div>
          </div>
          <ChevronRight size={12} className="text-white/20 flex-shrink-0" />
        </button>
      </div>
    </aside></>
  );
}
