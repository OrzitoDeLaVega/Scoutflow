import { useState } from "react";
import {
  User, Mail, SlidersHorizontal, Shield, Trophy, RefreshCw,
  Key, Database, Activity, Video, Info, Check, X, Cpu,
} from "lucide-react";
import type { PlayerProfile, Page } from "../../types";
import { cn } from "../../lib/utils";
import { getPlayer, setPlayer } from "../../lib/storage";
import { getEmailConfig, setEmailConfig, sendEmail } from "../../services/email";
import { getOllamaConfig, setOllamaConfig, testOllamaConnection } from "../../services/ai";
import { pushToast } from "../ui/Toast";
import Button from "../ui/Button";
import Card from "../ui/Card";
import Chip from "../ui/Chip";
import PageHeader from "../ui/PageHeader";

function Field({ label, children, note }: { label: string; children: React.ReactNode; note?: string }) {
  return (
    <div>
      <label className="block text-[10px] font-semibold text-white/35 uppercase tracking-[0.08em] mb-1.5">{label}</label>
      {children}
      {note && <p className="text-[10px] text-white/25 mt-1">{note}</p>}
    </div>
  );
}

function Input({ value, onChange, placeholder, className, prefix, mono, type }: {
  value?: string; onChange?: (v: string) => void; placeholder?: string;
  className?: string; prefix?: string | React.ReactNode; mono?: boolean; type?: string;
}) {
  return (
    <div className={cn("flex items-center bg-white/4 border border-white/8 rounded-lg focus-within:border-white/20 focus-within:bg-white/5 transition-all", className)}>
      {prefix && <span className="pl-3 text-white/25 text-sm select-none">{prefix}</span>}
      <input type={type} value={value} onChange={e => onChange?.(e.target.value)} placeholder={placeholder}
        className={cn("flex-1 bg-transparent px-3 py-2 text-sm text-white placeholder-white/25 outline-none",
          prefix && "pl-1.5", mono && "font-['JetBrains_Mono'] text-xs")} />
    </div>
  );
}

function Divider({ className }: { className?: string }) {
  return <div className={cn("border-t border-white/6", className)} />;
}

export default function SettingsPage({ setPage }: { setPage: (p: Page) => void }) {
  const [tab, setTab] = useState<"profile" | "email" | "sending" | "privacy" | "billing" | "ai">("profile");
  const cfg = getEmailConfig();
  const [gmailUser, setGmailUser] = useState(cfg.user);
  const [gmailPass, setGmailPass] = useState(cfg.pass);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const gmail = !!(cfg.user && cfg.pass);

  const saveGmail = () => {
    setSaving(true);
    setEmailConfig(gmailUser, gmailPass);
    setTimeout(() => { setSaving(false); pushToast("Gmail credentials saved", "success"); }, 400);
  };

  const testConnection = async () => {
    setTesting(true);
    setEmailConfig(gmailUser, gmailPass);
    const { success, error } = await sendEmail(gmailUser, "ScoutFlow Test", "<h2>Test email from ScoutFlow</h2><p>If you receive this, your Gmail is configured correctly.</p>");
    setTesting(false);
    if (success) pushToast("Test email sent successfully — check your inbox", "success");
    else pushToast(error || "Test failed — check your credentials", "error");
  };

  const disconnectGmail = () => {
    setEmailConfig("", "");
    setGmailUser("");
    setGmailPass("");
    pushToast("Gmail disconnected", "success");
  };

  const ollamaCfg = getOllamaConfig();
  const [ollamaUrl, setOllamaUrl] = useState(ollamaCfg.baseUrl);
  const [ollamaModel, setOllamaModel] = useState(ollamaCfg.model);
  const [testingOllama, setTestingOllama] = useState(false);

  const tabs = [
    { id: "profile", label: "My Profile", icon: User },
    { id: "email", label: "Email Accounts", icon: Mail },
    { id: "ai", label: "AI (Ollama)", icon: Cpu },
    { id: "sending", label: "Sending Rules", icon: SlidersHorizontal },
    { id: "privacy", label: "Privacy & Security", icon: Shield },
    { id: "billing", label: "Plan & Billing", icon: Trophy },
  ] as const;

  return (
    <div className="flex h-full overflow-hidden">
      <div className="w-52 border-r border-white/6 p-3">
        <div className="text-[9px] font-semibold text-white/20 uppercase tracking-[0.1em] px-2 py-1.5 mb-1">Settings</div>
        {tabs.map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => setTab(id)}
            className={cn("w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] text-left transition-all mb-px",
              tab === id ? "bg-white/8 text-white font-medium" : "text-white/40 hover:text-white/70 hover:bg-white/4")}>
            <Icon size={13} />
            {label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-5">
        {tab === "profile" && (
          <>
            <PageHeader title="My Profile" subtitle="Your player information — used in email templates and your recruiting resume." />
            <div className="space-y-3 max-w-lg">
              <Card className="p-4">
                <div className="text-[10px] font-semibold text-white/25 uppercase tracking-[0.09em] mb-4">Player Info</div>
                {(["name","position","height","heightCm","weight","weightKg","graduationClass","nationality","currentTeam","primaryGoal"] as (keyof PlayerProfile)[]).map(k => {
                  const p = getPlayer();
                  return (
                    <div key={k} className="flex items-center justify-between py-1.5 border-b border-white/4 last:border-0">
                      <span className="text-xs text-white/50 capitalize">{k.replace(/([A-Z])/g, ' $1').trim()}</span>
                      <span className="text-xs text-white/80 font-['JetBrains_Mono']">{String(p[k])}</span>
                    </div>
                  );
                })}
                <div className="mt-3 pt-3 border-t border-white/6">
                  <a href="#" onClick={(e) => { e.preventDefault(); setPage("profile"); }} className="text-xs text-violet-400 hover:text-violet-300 transition-colors">Edit full profile →</a>
                </div>
              </Card>
              <Card className="p-4">
                <div className="text-[10px] font-semibold text-white/25 uppercase tracking-[0.09em] mb-4">Film & Video</div>
                <div className="space-y-4">
                  <Field label="Highlight Film URL" note="Used in emails as {{HighlightUrl}}">
                    <Input value={getPlayer().highlightUrl} onChange={v => { setPlayer({...getPlayer(), highlightUrl: v }); }} prefix={<Video size={12} />} placeholder="https://youtube.com/watch?v=..." />
                  </Field>
                  <Field label="Full Game Film URL" note="Used in emails as {{FilmUrl}}">
                    <Input value={getPlayer().fullFilmUrl} onChange={v => { setPlayer({...getPlayer(), fullFilmUrl: v }); }} prefix={<Video size={12} />} placeholder="https://youtube.com/watch?v=..." />
                  </Field>
                  <div className="flex gap-2 pt-1">
                    <Button variant="primary" size="sm" onClick={() => { setPlayer(getPlayer()); pushToast("Film URLs saved", "success"); }}>Save Film URLs</Button>
                  </div>
                </div>
              </Card>
            </div>
          </>
        )}
        {tab === "email" && (
          <>
            <PageHeader title="Email Accounts" subtitle="Connect your Gmail to send recruiting emails through ScoutFlow." />
            <div className="space-y-3 max-w-lg">
              {/* Gmail */}
              <Card className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/8 flex items-center justify-center font-bold text-red-400 text-lg">G</div>
                    <div>
                      <div className="text-sm font-medium text-white">Gmail</div>
                      {gmail ? <div className="text-xs text-white/35 font-['JetBrains_Mono']">{cfg.user}</div> : <div className="text-xs text-white/25">Not configured</div>}
                    </div>
                  </div>
                  {gmail ? (
                    <div className="flex items-center gap-2">
                      <Chip variant="green">Connected</Chip>
                      <Button variant="danger" size="sm" onClick={disconnectGmail}>Disconnect</Button>
                    </div>
                  ) : (
                    <Chip variant="yellow">Not connected</Chip>
                  )}
                </div>
                {gmail && (
                  <div className="mt-3 pt-3 border-t border-white/6 grid grid-cols-3 gap-3 text-center">
                    {[["Quota/Day", "500"], ["Status", "Active"], ["Method", "SMTP"]].map(([k, v]) => (
                      <div key={k}>
                        <div className="text-base font-bold text-white font-['Plus_Jakarta_Sans']">{v}</div>
                        <div className="text-[10px] text-white/30">{k}</div>
                      </div>
                    ))}
                  </div>
                )}
                {/* Gmail credentials form */}
                <div className="mt-4 pt-4 border-t border-white/6 space-y-3">
                  <Field label="Gmail Address">
                    <Input value={gmailUser} onChange={setGmailUser} placeholder="your.name@gmail.com" prefix="@" />
                  </Field>
                  <Field label="App Password" note="Generate from Google Account > Security > 2-Step Verification > App Passwords">
                    <Input value={gmailPass} onChange={setGmailPass} placeholder="16-character app password" type="password" mono />
                  </Field>
                  <div className="flex gap-2 pt-1">
                    <Button variant="primary" size="sm" onClick={saveGmail} disabled={saving || !gmailUser || !gmailPass}>
                      {saving ? "Saving..." : "Save Credentials"}
                    </Button>
                    <Button variant="outline" size="sm" onClick={testConnection} disabled={testing || !gmailUser || !gmailPass}>
                      {testing ? <><RefreshCw size={11} className="animate-spin" /> Testing...</> : <>Send Test Email</>}
                    </Button>
                  </div>
                </div>
              </Card>

              {/* Info card */}
              <Card className="p-4 bg-blue-500/5 border-blue-500/15">
                <div className="flex gap-3">
                  <Info size={14} className="text-blue-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <div className="text-sm font-medium text-blue-300">How to get a Gmail App Password</div>
                    <ol className="mt-2 text-xs text-blue-200/70 space-y-1 ml-4 list-decimal">
                      <li>Go to your <a href="https://myaccount.google.com/security" target="_blank" className="underline text-blue-300">Google Account Security</a> page</li>
                      <li>Enable <strong>2-Step Verification</strong> (if not already enabled)</li>
                      <li>Go to <strong>App Passwords</strong> (search in Google Account settings)</li>
                      <li>Select <strong>Mail</strong> as the app and <strong>Other</strong> as the device (name it "ScoutFlow")</li>
                      <li>Copy the 16-character generated password and paste it above</li>
                    </ol>
                  </div>
                </div>
              </Card>
            </div>
          </>
        )}

        {tab === "ai" && (
          <>
            <PageHeader title="AI Configuration (Ollama)" subtitle="Connect to a local Ollama instance for free AI-generated recruiting emails." />
            <div className="space-y-3 max-w-lg">
              <Card className="p-4">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/8 flex items-center justify-center">
                    <Cpu size={18} className="text-emerald-400" />
                  </div>
                  <div>
                    <div className="text-sm font-medium text-white">Ollama</div>
                    <div className="text-xs text-white/35">Local LLM — free, private, no API key needed</div>
                  </div>
                </div>
                <div className="space-y-3">
                  <Field label="Ollama Base URL" note="Default: http://localhost:11434">
                    <Input value={ollamaUrl} onChange={setOllamaUrl} placeholder="http://localhost:11434" prefix={<Cpu size={12} />} />
                  </Field>
                  <Field label="Model" note="Must be pulled first via: ollama pull <model>">
                    <Input value={ollamaModel} onChange={setOllamaModel} placeholder="llama3.1:8b" prefix="@" mono />
                  </Field>
                  <div className="flex gap-2 pt-1">
                    <Button variant="primary" size="sm" onClick={() => { setOllamaConfig(ollamaUrl, ollamaModel); pushToast("Ollama config saved", "success"); }}>Save Configuration</Button>
                    <Button variant="outline" size="sm" onClick={async () => { setTestingOllama(true); setOllamaConfig(ollamaUrl, ollamaModel); const ok = await testOllamaConnection(); setTestingOllama(false); pushToast(ok ? "Ollama connected — model ready" : "Connection failed — is Ollama running?", ok ? "success" : "error"); }} disabled={testingOllama}>
                      {testingOllama ? <><RefreshCw size={11} className="animate-spin" /> Testing...</> : "Test Connection"}
                    </Button>
                  </div>
                </div>
              </Card>

              <Card className="p-4 bg-emerald-500/5 border-emerald-500/15">
                <div className="flex gap-3">
                  <Info size={14} className="text-emerald-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <div className="text-sm font-medium text-emerald-300">Getting Started with Ollama</div>
                    <ol className="mt-2 text-xs text-emerald-200/70 space-y-1 ml-4 list-decimal">
                      <li>Download and install <a href="https://ollama.com" target="_blank" className="underline text-emerald-300">Ollama</a></li>
                      <li>Run: <code className="bg-black/20 px-1.5 py-0.5 rounded font-['JetBrains_Mono']">ollama pull llama3.1:8b</code></li>
                      <li>Keep Ollama running in the background</li>
                      <li>Click "Test Connection" above to verify it's working</li>
                    </ol>
                    <p className="mt-2 text-xs text-emerald-200/50">The AI generates personalized emails using your player profile + target coach/program info. All processing is local — no data leaves your machine.</p>
                  </div>
                </div>
              </Card>
            </div>
          </>
        )}

        {tab === "sending" && (
          <>
            <PageHeader title="Sending Rules" subtitle="Control limits and timing to protect your email reputation." />
            <Card className="p-5 max-w-lg">
              <div className="space-y-4">
                {[
                  { label: "Daily send limit per account", val: "10", note: "Recommended: 10–20 for new accounts" },
                  { label: "Minimum delay between emails", val: "8 min", note: "Randomized within ±2 minutes" },
                  { label: "Send window start", val: "08:00 AM", note: "Local coach timezone" },
                  { label: "Send window end", val: "06:00 PM", note: "No weekend sends by default" },
                  { label: "Follow-up delay (first)", val: "7 days", note: "After no reply" },
                  { label: "Follow-up delay (second)", val: "14 days", note: "After second no reply" },
                ].map(({ label, val, note }) => (
                  <div key={label} className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="text-sm text-white/70">{label}</div>
                      <div className="text-[11px] text-white/30 mt-0.5">{note}</div>
                    </div>
                    <input defaultValue={val}
                      className="w-28 bg-white/4 border border-white/8 rounded-lg px-3 py-1.5 text-sm text-white text-center outline-none focus:border-white/20 transition-colors font-['JetBrains_Mono']" />
                  </div>
                ))}
              </div>
            </Card>
          </>
        )}

        {tab === "privacy" && (
          <>
            <PageHeader title="Privacy & Security" subtitle="Your data is encrypted and never shared." />
            <div className="max-w-lg space-y-3">
              {[
                { icon: Key, label: "OAuth 2.0 Auth", desc: "Login via Google or Microsoft — no password stored", ok: true },
                { icon: Shield, label: "Data Encryption", desc: "AES-256 encryption at rest, TLS in transit", ok: true },
                { icon: Database, label: "GDPR Compliant", desc: "EU data residency available on request", ok: true },
                { icon: Activity, label: "Audit Log", desc: "Every email action is timestamped and logged", ok: true },
              ].map(({ icon: Icon, label, desc, ok }) => (
                <Card key={label} className="flex items-center gap-3 p-4">
                  <div className="w-9 h-9 rounded-lg bg-white/6 flex items-center justify-center flex-shrink-0">
                    <Icon size={14} className="text-white/50" />
                  </div>
                  <div className="flex-1">
                    <div className="text-sm font-medium text-white">{label}</div>
                    <div className="text-xs text-white/35">{desc}</div>
                  </div>
                  <Chip variant="green">{ok ? "Active" : "Off"}</Chip>
                </Card>
              ))}
            </div>
          </>
        )}

        {tab === "billing" && (
          <>
            <PageHeader title="Plan & Billing" />
            <Card className="p-6 max-w-md">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <div className="text-lg font-bold text-white font-['Plus_Jakarta_Sans']">ScoutFlow Pro</div>
                  <div className="text-sm text-white/40 mt-0.5">$49 / month</div>
                </div>
                <Chip variant="green">Active</Chip>
              </div>
              <div className="space-y-2 mb-5">
                {["Unlimited program database", "Up to 200 emails/day", "AI email personalization", "Full pipeline CRM", "Gmail + Outlook integration", "Advanced analytics & funnel", "CSV import / export", "Priority support"].map(f => (
                  <div key={f} className="flex items-center gap-2.5 text-xs text-white/60">
                    <Check size={11} className="text-emerald-400 flex-shrink-0" />
                    {f}
                  </div>
                ))}
              </div>
              <Divider className="mb-4" />
              <div className="flex items-center justify-between">
                <span className="text-xs text-white/30 font-['JetBrains_Mono']">Renews Aug 1, 2025</span>
                <Button variant="outline" size="sm">Manage Plan</Button>
              </div>
            </Card>
          </>
        )}
      </div>
    </div>
  );
}
