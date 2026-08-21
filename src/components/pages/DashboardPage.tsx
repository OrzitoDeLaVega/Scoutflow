import { Send, ChevronRight, Users, Zap } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import type { Coach, Page, CRMStage } from "../../types";
import { loadCoaches, getTrackingLog, getContactAllLast, getContactAllCycle } from "../../lib/storage";
import { CRM_STAGES, STAGE_CONFIG } from "../../constants";
import { cn } from "../../lib/utils";
import Card from "../ui/Card";
import MetricCard from "../ui/MetricCard";
import Button from "../ui/Button";
import { analyticsData } from "../../lib/analytics-data";

export default function DashboardPage({ setPage, coaches, trackingVersion }: { setPage: (p: Page) => void; coaches: Coach[]; trackingVersion: number }) {
  const totalPrograms = coaches.length;
  const contacted = coaches.filter(c => c.stage !== "Not Contacted").length;
  const interested = coaches.filter(c => ["Interested", "Call Scheduled", "Offer", "Committed"].includes(c.stage)).length;
  const offers = coaches.filter(c => c.stage === "Offer" || c.stage === "Committed").length;
  const tracking = getTrackingLog();
  const sent = tracking.filter(t => t.type === "sent").length;
  const opened = tracking.filter(t => t.type === "opened").length;
  const replied = tracking.filter(t => t.type === "replied").length;

  const activity = tracking.slice(0, 10).map(t => ({
    icon: Send, text: `Sent to ${t.coachName} at ${t.school}`, time: formatTimeAgo(t.timestamp), type: "sent"
  }));
  if (activity.length === 0) activity.push(
    { icon: Send, text: "Start emailing coaches to see activity here", time: "", type: "ai" }
  );

  const typeColor: Record<string, string> = { sent: "text-white/40", ai: "text-violet-400" };

  function formatTimeAgo(iso: string) {
    const min = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
    if (min < 1) return "Just now";
    if (min < 60) return `${min}m ago`;
    const h = Math.floor(min / 60);
    if (h < 24) return `${h}h ago`;
    const d = Math.floor(h / 24);
    return `${d}d ago`;
  }

  const upNext = coaches.filter(c => c.stage === "Not Contacted" && c.favorited).slice(0, 4);

  return (
    <div className="p-6 max-w-[1280px] mx-auto space-y-6">
      {/* Welcome */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white font-['Plus_Jakarta_Sans'] tracking-tight">
            Good morning 👋
          </h1>
          <p className="text-white/40 text-sm mt-1">Here&apos;s your recruiting overview for June 25, 2025.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setPage("coaches")}><Users size={12} /> Browse Programs</Button>
          <Button variant="primary" size="sm" onClick={() => setPage("broadcast")}><Zap size={12} /> Contact All</Button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <MetricCard label="Programs Added" value={totalPrograms} sub={`${coaches.filter(c => c.division === "NCAA D1").length} D1 · ${coaches.filter(c => c.division === "NAIA").length} NAIA · ${coaches.filter(c => c.division.startsWith("NJCAA")).length} JUCO`} />
        <MetricCard label="Sent" value={sent} sub={`${contacted} contacted`} color={sent > 0 ? "text-blue-400" : ""} />
        <MetricCard label="Opened" value={opened} sub={`${replied} replied`} color={opened > 0 ? "text-blue-400" : ""} />
        <MetricCard label="Offers" value={offers} sub={`${interested} interested`} color={offers > 0 ? "text-green-400" : ""} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Activity chart */}
        <Card className="lg:col-span-2 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="text-sm font-semibold text-white">Email Activity</div>
              <div className="text-xs text-white/35 mt-0.5">Past 30 days</div>
            </div>
            <div className="flex gap-4">
              {[["Sent", "#ffffff50"], ["Opened", "#93c5fd"], ["Replied", "#6ee7b7"]].map(([k, c]) => (
                <div key={k} className="flex items-center gap-1.5">
                  <span className="w-2 h-1 rounded-full" style={{ background: c as string }} />
                  <span className="text-[10px] text-white/35">{k}</span>
                </div>
              ))}
            </div>
          </div>
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={analyticsData.monthly} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
              <defs>
                <linearGradient id="db-a1" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ffffff" stopOpacity={0.08} />
                  <stop offset="95%" stopColor="#ffffff" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="db-a2" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6ee7b7" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#6ee7b7" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="month" tick={{ fill: "#ffffff35", fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#ffffff35", fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: "#131318", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 10, fontSize: 12 }} labelStyle={{ color: "#ffffff70", marginBottom: 4 }} />
              <Area type="monotone" dataKey="sent" stroke="#ffffff40" strokeWidth={1.5} fill="url(#db-a1)" name="Sent" />
              <Area type="monotone" dataKey="opened" stroke="#93c5fd70" strokeWidth={1.5} fill="none" name="Opened" />
              <Area type="monotone" dataKey="replied" stroke="#6ee7b7" strokeWidth={1.5} fill="url(#db-a2)" name="Replied" />
            </AreaChart>
          </ResponsiveContainer>
        </Card>

        {/* Activity feed */}
        <Card className="p-5">
          <div className="text-sm font-semibold text-white mb-4">Recent Activity</div>
          <div className="space-y-3.5">
            {activity.map((a, i) => (
              <div key={i} className="flex gap-3 items-start">
                <div className="mt-0.5 flex-shrink-0">
                  <a.icon size={13} className={typeColor[a.type]} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[12px] text-white/65 leading-snug">{a.text}</p>
                  <span className="text-[10px] text-white/25 font-['JetBrains_Mono']">{a.time}</span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Pipeline + Broadcast preview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="text-sm font-semibold text-white">Pipeline</div>
            <Button variant="ghost" size="sm" onClick={() => setPage("pipeline")}>View all <ChevronRight size={11} /></Button>
          </div>
          <div className="space-y-2">
            {CRM_STAGES.filter(s => s !== "Not Contacted").map(stage => {
              const cnt = coaches.filter(c => c.stage === stage).length;
              if (cnt === 0 && !["Offer", "Committed"].includes(stage)) return null;
              return (
                <div key={stage} className="flex items-center gap-3">
                  <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: STAGE_CONFIG[stage].dot }} />
                  <span className="text-xs text-white/50 flex-1">{stage}</span>
                  <div className="flex-1 max-w-[100px] h-1 bg-white/5 rounded-full overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${Math.min((cnt / coaches.length) * 100 * 4, 100)}%`, background: STAGE_CONFIG[stage].dot, opacity: 0.7 }} />
                  </div>
                  <span className="text-xs font-['JetBrains_Mono'] text-white/30 w-4 text-right">{cnt}</span>
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="text-sm font-semibold text-white">Broadcast</div>
            <Button variant="ghost" size="sm" onClick={() => setPage("broadcast")}>Manage <ChevronRight size={11} /></Button>
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-white/50">Last contact all</span>
              <span className="text-white/80 font-medium font-['JetBrains_Mono']">{(() => { const d = getContactAllLast(); return d ? new Date(d).toLocaleDateString() : "Never"; })()}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-white/50">Cycle</span>
              <span className="text-white/80 font-medium font-['JetBrains_Mono']">#{getContactAllCycle()}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-white/50">Programs in DB</span>
              <span className="text-white/80 font-medium font-['JetBrains_Mono']">{coaches.length}</span>
            </div>
            {(() => {
              const last = getContactAllLast();
              if (!last) return null;
              const daysSince = Math.floor((Date.now() - new Date(last).getTime()) / 86400000);
              const remaining = Math.max(0, 5 - daysSince);
              return (
                <div className="flex items-center justify-between text-xs">
                  <span className="text-white/50">Next auto-send</span>
                  <span className={cn("font-medium font-['JetBrains_Mono']", remaining === 0 ? "text-yellow-400" : "text-white/80")}>{remaining === 0 ? "Due now!" : `${remaining} days`}</span>
                </div>
              );
            })()}
          </div>
        </Card>
      </div>
    </div>
  );
}
