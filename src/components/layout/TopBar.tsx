import { Bell, Command, Menu } from "lucide-react";

export default function TopBar({ title, children, onToggleSidebar, onLogout }: { title: string; children?: React.ReactNode; onToggleSidebar?: () => void; onLogout?: () => void }) {
  return (
    <header className="h-14 flex items-center justify-between px-6 border-b border-white/6 bg-[#0b0b0f]/80 backdrop-blur-sm sticky top-0 z-20">
      <div className="flex items-center gap-3">
        <button onClick={onToggleSidebar} className="w-8 h-8 flex items-center justify-center text-white/60 hover:text-white border border-white/10 hover:border-white/25 rounded-lg hover:bg-white/10 transition-colors flex-shrink-0" title="Toggle sidebar">
          <Menu size={16} />
        </button>
        <h2 className="text-sm font-semibold text-white">{title}</h2>
        {children}
      </div>
      <div className="flex items-center gap-2">
        <button className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-white/30 border border-white/8 rounded-lg hover:bg-white/5 transition-colors font-['JetBrains_Mono']">
          <Command size={10} />K
        </button>
        <div className="relative">
          <button className="w-8 h-8 flex items-center justify-center text-white/35 hover:text-white/70 rounded-lg hover:bg-white/5 transition-colors">
            <Bell size={14} />
          </button>
          <span className="absolute top-1 right-1 w-1.5 h-1.5 bg-violet-400 rounded-full" />
        </div>
        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-violet-500/40 to-blue-500/20 border border-white/15 flex items-center justify-center">
          <span className="text-[10px] font-bold text-white">🇫🇷</span>
        </div>
        {onLogout && <><span className="text-[10px] text-white/20 font-['JetBrains_Mono']">{localStorage.getItem("sf_user_email")}</span><button onClick={onLogout} className="text-[10px] text-white/30 hover:text-white/60 px-2 py-1 rounded-lg hover:bg-white/5 transition-colors font-['JetBrains_Mono']">Logout</button></>}
      </div>
    </header>
  );
}
