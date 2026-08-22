import { useState, useRef } from "react";
import { Send, X, RefreshCw, Zap } from "lucide-react";
import type { Coach } from "../../types";
import { cn } from "../../lib/utils";
import {
  loadCoaches, saveCoaches, getStaffEmails,
  getContactAllLast, setContactAllLast,
  getContactAllCycle, setContactAllCycle,
  getTemplate, getPlayer, addTracking,
  DAILY_SEND_LIMIT, getSentToday, addSentToday
} from "../../lib/storage";
import { sendEmail } from "../../services/email";
import { renderTemplate, renderSubject } from "../../services/template";
import { pushToast } from "../ui/Toast";
import Card from "../ui/Card";
import Button from "../ui/Button";
import MetricCard from "../ui/MetricCard";
import PageHeader from "../ui/PageHeader";
import Chip from "../ui/Chip";

const INTROS = [
  "I wanted to reach out personally",
  "I've been following your program closely",
  "I wanted to introduce myself",
  "I hope this email finds you well",
  "I'm excited to connect with you",
  "After researching your program",
  "I wanted to share my passion for your program",
  "I've admired your coaching from afar",
  "I'm reaching out because I believe I'd be a great fit",
  "I wanted to express my interest in your program",
];

export default function BroadcastPage({ coaches, onEmailSent }: { coaches: Coach[]; onEmailSent?: (coachId: string, subject: string) => void }) {
  const [sending, setSending] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0, sent: 0, failed: 0 });
  const [lastResult, setLastResult] = useState<{ date: string; sent: number; failed: number } | null>(() => {
    const d = getContactAllLast(); return d ? { date: d, sent: 0, failed: 0 } : null;
  });
  const [recentLog, setRecentLog] = useState<{ school: string; status: "sent" | "failed" }[]>([]);
  const abortRef = useRef(false);

  const handleContactAll = async () => {
    const targets = coaches.filter(c => {
      if (c.stage === "Replied" || c.stage === "Committed") return false;
      return getStaffEmails(c);
    });
    if (targets.length === 0) { pushToast("No eligible programs with email addresses found.", "error"); return; }
    const remaining = DAILY_SEND_LIMIT - getSentToday();
    if (remaining <= 0) { pushToast(`Daily limit of ${DAILY_SEND_LIMIT} emails reached — resets at midnight.`, "error"); return; }
    const capped = targets.slice(0, remaining);
    setSending(true);
    setRecentLog([]);
    setProgress({ current: 0, total: capped.length, sent: 0, failed: 0 });
    abortRef.current = false;
    const cycle = getContactAllCycle();
    let variation = cycle * targets.length;
    let sentCount = 0;
    let failedCount = 0;
    // Anti-ban pacing: shortest safe cadence; grows automatically if Gmail signals rate pressure.
    let interDelayMs = 1500;
    const jitter = () => interDelayMs + Math.floor(Math.random() * 800);
    const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
    let consecutive = 0;
    for (let i = 0; i < capped.length; i++) {
      if (abortRef.current) break;
      if (i > 0) {
        await sleep(jitter());
        if (++consecutive % 25 === 0) await sleep(10000);
      }
      const coach = capped[i];
      const allEmails = getStaffEmails(coach);
      if (!allEmails) continue;
      variation++;
      setProgress(p => ({ ...p, current: i + 1 }));
      const intro = INTROS[variation % INTROS.length];
      const tpl = getTemplate();
      const firstStaff = coach.staff.find(s => s.email);
      const coachName = firstStaff?.name || coach.headCoach;
      const subject = (variation > 1 ? `[Follow-up ${variation}] ` : "") + tpl.subject
        .replace(/\{\{PlayerName\}\}/g, getPlayer().name)
        .replace(/\{\{Position\}\}/g, getPlayer().position)
        .replace(/\{\{GraduationYear\}\}/g, getPlayer().graduationClass)
        .replace(/\{\{Division\}\}/g, coach.division)
        .replace(/\{\{CoachName\}\}/g, coachName.split(" ").pop() || coachName)
        .replace(/\{\{School\}\}/g, coach.school);
      let body = tpl.body
        .replace(/\{\{PlayerName\}\}/g, getPlayer().name)
        .replace(/\{\{Position\}\}/g, getPlayer().position)
        .replace(/\{\{Height\}\}/g, getPlayer().height)
        .replace(/\{\{HeightCm\}\}/g, getPlayer().heightCm)
        .replace(/\{\{Weight\}\}/g, getPlayer().weight)
        .replace(/\{\{WeightKg\}\}/g, getPlayer().weightKg)
        .replace(/\{\{GraduationYear\}\}/g, getPlayer().graduationClass)
        .replace(/\{\{Country\}\}/g, getPlayer().nationality)
        .replace(/\{\{CurrentTeam\}\}/g, getPlayer().currentTeam)
        .replace(/\{\{GPA\}\}/g, getPlayer().gpa)
        .replace(/\{\{Stats\}\}/g, getPlayer().stats)
        .replace(/\{\{HighlightUrl\}\}/g, getPlayer().highlightUrl)
        .replace(/\{\{FilmUrl\}\}/g, getPlayer().fullFilmUrl)
        .replace(/\{\{CoachName\}\}/g, coachName.split(" ").pop() || coachName)
        .replace(/\{\{School\}\}/g, coach.school)
        .replace(/\{\{Conference\}\}/g, coach.conference)
        .replace(/\{\{Division\}\}/g, coach.division);
      if (variation > 1) body = `${intro}\n\n${body}`;
      const html = body.replace(/\n/g, "<br>");
      const { success, rateLimited } = await sendEmail(allEmails, subject, html);
      if (rateLimited) interDelayMs = Math.min(interDelayMs * 2, 60000);
      if (success) {
        sentCount++;
        onEmailSent?.(coach.id, subject);
        addTracking(coach, "sent", subject);
        saveCoaches(coaches.map(c => c.id === coach.id ? { ...c, stage: "Sent" as const } : c));
        setProgress(p => ({ ...p, sent: p.sent + 1 }));
        setRecentLog(prev => [{ school: coach.school, status: "sent" }, ...prev].slice(0, 20));
      } else {
        failedCount++;
        setProgress(p => ({ ...p, failed: p.failed + 1 }));
        setRecentLog(prev => [{ school: coach.school, status: "failed" }, ...prev].slice(0, 20));
      }
    }
    setContactAllLast(new Date().toISOString());
    setContactAllCycle(cycle + 1);
    addSentToday(sentCount);
    setSending(false);
    setLastResult({ date: new Date().toLocaleString(), sent: sentCount, failed: failedCount });
    if (sentCount > 0 && getSentToday() >= DAILY_SEND_LIMIT) pushToast(`Broadcast stopped at the ${DAILY_SEND_LIMIT}/day Gmail limit — continue tomorrow.`, "warning");
    else pushToast(`Broadcast complete — ${sentCount} sent, ${failedCount} failed`, failedCount > 0 ? "warning" : "success");
  };

  const cancel = () => { abortRef.current = true; };

  const lastDate = getContactAllLast();
  const daysSince = lastDate ? Math.floor((Date.now() - new Date(lastDate).getTime()) / 86400000) : null;
  const autoDue = lastDate ? daysSince! >= 5 : false;

  const eligibleCount = coaches.filter(c => {
    if (c.stage === "Replied" || c.stage === "Committed") return false;
    return getStaffEmails(c);
  }).length;

  return (
    <div className="p-6 max-w-[900px] mx-auto space-y-5">
      {/* Auto-send banner */}
      {autoDue && !sending && (
        <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-blue-500/8 border border-blue-500/20">
          <div className="flex items-center gap-3">
            <Send size={14} className="text-blue-400 flex-shrink-0" />
            <div>
              <span className="text-sm font-medium text-blue-400">Time for your 5-day broadcast!</span>
              <p className="text-xs text-blue-400/60 mt-0.5">{daysSince} days since last contact — hit Contact All below to send follow-ups.</p>
            </div>
          </div>
        </div>
      )}

      <PageHeader title="Broadcast" subtitle="Send a personalized email to every program in your database." />

      {/* Status cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <MetricCard label="Programs in DB" value={coaches.length} sub={`${coaches.filter(c => getStaffEmails(c)).length} with emails`} />
        <MetricCard label="Last Contact All" value={lastDate ? new Date(lastDate).toLocaleDateString() : "Never"} sub={lastDate ? `${daysSince} days ago` : "No broadcasts yet"} />
        <MetricCard label="Current Cycle" value={`#${getContactAllCycle()}`} sub={autoDue ? "Due now!" : lastDate ? `Next in ${5 - daysSince!} days` : "Start cycle 1"} color={autoDue ? "text-yellow-400" : ""} />
        <MetricCard label="Eligible" value={eligibleCount} sub={`${coaches.filter(c => c.stage === "Replied").length} excluded (replied)`} color="text-green-400" />
      </div>

      {/* Contact All button */}
      <Card className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-white">Contact All Programs</h3>
            <p className="text-xs text-white/40 mt-1">Sends with minimal anti-ban pacing (~2s between emails, auto-slows if Gmail pushes back). Hard stop at {DAILY_SEND_LIMIT}/day (Gmail free-tier ceiling). Programs with "Replied" or "Committed" status are auto-excluded. Sent today: {getSentToday()}/{DAILY_SEND_LIMIT}.</p>
          </div>
          <div className="flex gap-2">
            {sending && <Button variant="outline" size="sm" onClick={cancel}><X size={12} /> Stop</Button>}
            <Button variant="primary" size="md" onClick={handleContactAll} disabled={sending}>
              {sending ? <><RefreshCw size={14} className="animate-spin" /> Sending...</> : <><Zap size={14} /> Contact All {eligibleCount} Programs</>}
            </Button>
          </div>
        </div>

        {/* Progress */}
        {sending && progress.total > 0 && (
          <div className="mt-5 space-y-3">
            <div className="flex justify-between text-xs text-white/40">
              <span>{progress.current} of {progress.total} · {progress.sent} sent · {progress.failed} failed</span>
              <span className="font-['JetBrains_Mono']">{Math.round((progress.current / progress.total) * 100)}%</span>
            </div>
            <div className="h-1.5 bg-white/6 rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-blue-500 to-violet-500 rounded-full transition-all duration-300" style={{ width: `${(progress.current / progress.total) * 100}%` }} />
            </div>
          </div>
        )}

        {/* Last result */}
        {lastResult && !sending && (
          <div className="mt-4 flex items-center gap-3 text-xs">
            <span className="text-white/50">Last broadcast: {lastResult.date}</span>
            <span className="text-green-400">{lastResult.sent} sent</span>
            {lastResult.failed > 0 && <span className="text-red-400">{lastResult.failed} failed</span>}
          </div>
        )}
      </Card>

      {/* Live log */}
      {recentLog.length > 0 && (
        <Card className="p-5">
          <div className="text-xs font-semibold text-white/60 mb-3 uppercase tracking-wider">Live Log</div>
          <div className="space-y-1 max-h-[200px] overflow-y-auto">
            {recentLog.map((e, i) => (
              <div key={i} className="flex items-center gap-2 text-[11px]">
                {e.status === "sent" ? <Send size={10} className="text-green-400 flex-shrink-0" /> : <X size={10} className="text-red-400 flex-shrink-0" />}
                <span className={e.status === "sent" ? "text-white/70" : "text-red-400/70"}>{e.status === "sent" ? "Sent" : "Failed"}</span>
                <span className="text-white/40">·</span>
                <span className="text-white/50 truncate">{e.school}</span>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
