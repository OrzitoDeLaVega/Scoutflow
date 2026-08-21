import { useState, useRef } from "react";
import type { Page } from "../../types";
import { cn } from "../../lib/utils";
import Sidebar from "./Sidebar";
import TopBar from "./TopBar";

const PAGE_TITLES: Record<Page, string> = {
  dashboard: "Dashboard",
  coaches: "Coach Database",
  outreach: "Outreach Composer",
  broadcast: "Broadcast",
  pipeline: "Recruiting Pipeline",
  analytics: "Analytics",
  profile: "Player Profile",
  settings: "Settings",
};

interface LayoutProps {
  page: Page;
  setPage: (p: Page) => void;
  onLogout: () => void;
  children: React.ReactNode;
}

export default function Layout({ page, setPage, onLogout, children }: LayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const sidebarTimeoutRef = useRef<number | null>(null);
  const openSidebar = () => { if (sidebarTimeoutRef.current) clearTimeout(sidebarTimeoutRef.current); setSidebarOpen(true); };
  const closeSidebar = () => { sidebarTimeoutRef.current = window.setTimeout(() => setSidebarOpen(false), 300); };

  return (
    <div className="min-h-screen bg-[#0b0b0f] text-[#f2f2f7] flex" style={{ fontFamily: "'Inter', sans-serif" }}>
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-violet-600/4 rounded-full blur-[120px]" />
        <div className="absolute bottom-0 right-0 w-[400px] h-[300px] bg-blue-600/3 rounded-full blur-[100px]" />
      </div>
      <div className="fixed left-0 top-0 h-full w-0.5 z-50" onMouseEnter={openSidebar} />
      <Sidebar page={page} setPage={setPage} open={sidebarOpen} onToggle={() => setSidebarOpen(false)} onMouseEnter={openSidebar} onMouseLeave={closeSidebar} />
      <div className={cn("flex-1 flex flex-col min-h-screen transition-all duration-300", sidebarOpen ? "ml-[216px]" : "ml-0")}>
        <TopBar title={PAGE_TITLES[page]} onToggleSidebar={openSidebar} onLogout={onLogout} />
        <main className={cn("flex-1 overflow-hidden", page === "pipeline" ? "overflow-auto" : "overflow-y-auto")}>
          {children}
        </main>
      </div>
      <style>{`
        ::-webkit-scrollbar { width: 3px; height: 3px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.07); border-radius: 2px; }
        ::-webkit-scrollbar-thumb:hover { background: rgba(255,255,255,0.14); }
        * { scrollbar-width: thin; scrollbar-color: rgba(255,255,255,0.07) transparent; }
        .line-clamp-2 { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.4} }
        .animate-pulse { animation: pulse 2s cubic-bezier(.4,0,.6,1) infinite; }
        @keyframes slideInRight { from{opacity:0;transform:translateX(24px)} to{opacity:1;transform:translateX(0)} }
        @keyframes slideOutRight { from{opacity:1;transform:translateX(0)} to{opacity:0;transform:translateX(24px)} }
        .animate-slide-in { animation:slideInRight .4s cubic-bezier(.16,1,.3,1) both; }
        .animate-slide-out { animation:slideOutRight .3s ease-in both; }
        @keyframes fadeInUp { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }
        .animate-fade-in { animation:fadeInUp .5s ease-out both; }
      `}</style>
    </div>
  );
}
