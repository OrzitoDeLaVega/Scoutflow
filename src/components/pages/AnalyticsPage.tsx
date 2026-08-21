import { useState } from "react";
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import type { CRMStage } from "../../types";
import { loadCoaches, getTrackingLog } from "../../lib/storage";
import { analyticsData } from "../../lib/analytics-data";
import { CRM_STAGES, DIVISION_COLORS } from "../../constants";
import { cn } from "../../lib/utils";
import Card from "../ui/Card";
import MetricCard from "../ui/MetricCard";
import PageHeader from "../ui/PageHeader";

const pct = (n: number, d: number) => (d > 0 ? `${Math.round((n / d) * 100)}%` : "—");

const STAGE_DOT_COLORS: Record<CRMStage, string> = {
  "Not Contacted": "#555",
  "Draft Ready": "#60a5fa",
  "Sent": "#818cf8",
  "Opened": "#a78bfa",
  "Replied": "#fbbf24",
  "Interested": "#fb923c",
  "Call Scheduled": "#34d399",
  "Offer": "#4ade80",
  "Committed": "#ffffff",
};

export default function AnalyticsPage() {
  const allCoaches = loadCoaches();
  const [period, setPeriod] = useState<"weekly" | "monthly">("monthly");
  const data = period === "monthly" ? analyticsData.monthly : analyticsData.weekly;
  const xKey = period === "monthly" ? "month" : "day";

  const TT = ({ active, payload, label }: any) => {
    if (!active || !payload?.length) return null;
    return (
      <div className="bg-[#131318] border border-white/10 rounded-xl p-3 text-xs shadow-2xl min-w-[120px]">
        <p className="text-white/40 mb-2 font-['JetBrains_Mono']">{label}</p>
        {payload.map((p: any) => (
          <div key={p.name} className="flex items-center gap-2 mb-1">
            <span className="w-1.5 h-1.5 rounded-full" style={{ background: p.color || p.stroke }} />
            <span className="text-white/55">{p.name}:</span>
            <span className="text-white font-medium ml-auto">{p.value}</span>
          </div>
        ))}
      </div>
    );
  };

  const divData = [
    { name: "NCAA D1", value: allCoaches.filter(c => c.division === "NCAA D1").length, color: DIVISION_COLORS["NCAA D1"] },
    { name: "NCAA D2", value: allCoaches.filter(c => c.division === "NCAA D2").length, color: DIVISION_COLORS["NCAA D2"] },
    { name: "NCAA D3", value: allCoaches.filter(c => c.division === "NCAA D3").length, color: DIVISION_COLORS["NCAA D3"] },
    { name: "NAIA", value: allCoaches.filter(c => c.division === "NAIA").length, color: DIVISION_COLORS["NAIA"] },
    { name: "NJCAA", value: allCoaches.filter(c => c.division.startsWith("NJCAA")).length, color: DIVISION_COLORS["NJCAA D1"] },
  ];

  const totSent = analyticsData.monthly.reduce((s, d) => s + d.sent, 0);
  const totOpened = analyticsData.monthly.reduce((s, d) => s + d.opened, 0);
  const totReplied = analyticsData.monthly.reduce((s, d) => s + d.replied, 0);
  const interested = allCoaches.filter(c => ["Interested", "Call Scheduled", "Offer", "Committed"].includes(c.stage)).length;
  const trackingLog = getTrackingLog();
  const realSent = trackingLog.filter(t => t.type === "sent").length;
  const realContacted = allCoaches.filter(c => c.stage !== "Not Contacted").length;

  return (
    <div className="p-6 max-w-[1200px] mx-auto space-y-5">
      <PageHeader title="Analytics" subtitle="Your outreach performance at a glance." />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <MetricCard label="Programs Added" value={allCoaches.length} sub="Across all divisions" />
        <MetricCard label="Contacted" value={realContacted} sub={`${pct(realContacted, allCoaches.length)} of database`} />
        <MetricCard label="Emails Sent" value={realSent} sub={`${totOpened} opened · ${totReplied} replied`} color="text-blue-400" />
        <MetricCard label="Interested" value={interested} sub="Expressed genuine interest" color="text-emerald-400" />
        <MetricCard label="Offers Received" value={allCoaches.filter(c => c.stage === "Offer" || c.stage === "Committed").length} sub="Full & partial scholarships" color="text-green-400" />
        <MetricCard label="Reply Rate" value={pct(totReplied, totSent)} sub={`${totReplied} replies received`} color="text-yellow-400" />
        <MetricCard label="Open Rate" value={pct(totOpened, totSent)} sub={`${totOpened} of ${totSent} opened`} color="text-blue-400" />
        <MetricCard label="Avg Reply Time" value="2.4d" sub="From send to first reply" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="text-sm font-semibold text-white">Email Performance</div>
              <div className="text-xs text-white/35 mt-0.5">Sent · Opened · Replied</div>
            </div>
            <div className="flex gap-1 bg-white/5 rounded-lg p-0.5">
              {(["weekly", "monthly"] as const).map(p => (
                <button key={p} onClick={() => setPeriod(p)}
                  className={cn("px-2.5 py-1 rounded-md text-xs transition-all capitalize",
                    period === p ? "bg-white/12 text-white" : "text-white/35 hover:text-white/60")}>
                  {p}
                </button>
              ))}
            </div>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={data} margin={{ top: 0, right: 0, left: -20, bottom: 0 }} barGap={2} barSize={18}>
              <XAxis dataKey={xKey} tick={{ fill: "#ffffff35", fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#ffffff35", fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip content={<TT />} />
              <Bar dataKey="sent" fill="rgba(255,255,255,0.12)" radius={[3, 3, 0, 0]} name="Sent" />
              <Bar dataKey="opened" fill="rgba(147,197,253,0.5)" radius={[3, 3, 0, 0]} name="Opened" />
              <Bar dataKey="replied" fill="rgba(110,231,183,0.7)" radius={[3, 3, 0, 0]} name="Replied" />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card className="p-5">
          <div className="text-sm font-semibold text-white mb-4">Programs by Division</div>
          <div className="flex justify-center mb-4">
            <ResponsiveContainer width={160} height={160}>
              <PieChart>
                <Pie data={divData} cx="50%" cy="50%" innerRadius={52} outerRadius={75} dataKey="value" strokeWidth={0} paddingAngle={2}>
                  {divData.map((entry) => <Cell key={entry.name} fill={entry.color} />)}
                </Pie>
                <Tooltip content={<TT />} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="space-y-2">
            {divData.map(({ name, value, color }) => (
              <div key={name} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full" style={{ background: color }} />
                  <span className="text-xs text-white/50">{name}</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-16 h-1 bg-white/5 rounded-full overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${(value / allCoaches.length) * 100}%`, background: color, opacity: 0.7 }} />
                  </div>
                  <span className="text-xs font-['JetBrains_Mono'] text-white/35 w-5 text-right">{value}</span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Funnel */}
      <Card className="p-5">
        <div className="text-sm font-semibold text-white mb-5">Recruiting Funnel</div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-3">
            {[
              { label: "Programs in Database", val: allCoaches.length, pct: 100, color: "#ffffff30" },
              { label: "Emails Sent", val: totSent, pct: Math.round((totSent / allCoaches.length) * 100), color: "#a5a5ff" },
              { label: "Emails Opened", val: totOpened, pct: Math.round((totOpened / allCoaches.length) * 100), color: "#93c5fd" },
              { label: "Replies Received", val: totReplied, pct: Math.round((totReplied / allCoaches.length) * 100), color: "#6ee7b7" },
              { label: "Interested Coaches", val: interested, pct: Math.round((interested / allCoaches.length) * 100), color: "#fde68a" },
              { label: "Calls Scheduled", val: allCoaches.filter(c => c.stage === "Call Scheduled").length, pct: Math.round((allCoaches.filter(c => c.stage === "Call Scheduled").length / allCoaches.length) * 100), color: "#fb923c" },
              { label: "Offers Received", val: allCoaches.filter(c => c.stage === "Offer" || c.stage === "Committed").length, pct: Math.round((allCoaches.filter(c => c.stage === "Offer" || c.stage === "Committed").length / allCoaches.length) * 100), color: "#4ade80" },
            ].map(({ label, val, pct: p, color }) => (
              <div key={label} className="flex items-center gap-3">
                <span className="text-xs text-white/50 w-44 flex-shrink-0">{label}</span>
                <div className="flex-1 h-1.5 bg-white/5 rounded-full overflow-hidden">
                  <div className="h-full rounded-full transition-all" style={{ width: `${Math.max(p, 2)}%`, background: color }} />
                </div>
                <span className="text-xs font-['JetBrains_Mono'] text-white/35 w-8 text-right">{val}</span>
              </div>
            ))}
          </div>
          <div>
            <div className="text-xs font-semibold text-white/25 uppercase tracking-[0.08em] mb-3">Stage Breakdown</div>
            <div className="space-y-2">
              {CRM_STAGES.map(stage => {
                const cnt = allCoaches.filter(c => c.stage === stage).length;
                return (
                  <div key={stage} className="flex items-center gap-3">
                    <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: STAGE_DOT_COLORS[stage] }} />
                    <span className="text-xs text-white/45 flex-1">{stage}</span>
                    <span className="text-xs font-['JetBrains_Mono'] text-white/30 w-6 text-right">{cnt}</span>
                    <div className="w-20 h-1 bg-white/5 rounded-full overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${(cnt / allCoaches.length) * 100}%`, background: STAGE_DOT_COLORS[stage], opacity: 0.6 }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
