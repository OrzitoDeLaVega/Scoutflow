import { useState } from "react";
import { Download, Check, Target, Video, Play } from "lucide-react";
import { getPlayer, setPlayer } from "../../lib/storage";
import type { PlayerProfile } from "../../types";
import { cn } from "../../lib/utils";
import Button from "../ui/Button";
import Card from "../ui/Card";

function Field({ label, children, note }: { label: string; children: React.ReactNode; note?: string }) {
  return (
    <div>
      <label className="block text-[10px] font-semibold text-white/35 uppercase tracking-[0.08em] mb-1.5">{label}</label>
      {children}
      {note && <p className="text-[10px] text-white/25 mt-1">{note}</p>}
    </div>
  );
}

function Input({ value, onChange, placeholder, className, prefix, mono }: {
  value?: string; onChange?: (v: string) => void; placeholder?: string;
  className?: string; prefix?: React.ReactNode; mono?: boolean;
}) {
  return (
    <div className={cn("flex items-center bg-white/4 border border-white/8 rounded-lg focus-within:border-white/20 focus-within:bg-white/5 transition-all", className)}>
      {prefix && <span className="pl-3 text-white/25 text-sm select-none">{prefix}</span>}
      <input value={value} onChange={e => onChange?.(e.target.value)} placeholder={placeholder}
        className={cn("flex-1 bg-transparent px-3 py-2 text-sm text-white placeholder-white/25 outline-none",
          prefix && "pl-1.5", mono && "font-['JetBrains_Mono'] text-xs")} />
    </div>
  );
}

export default function ProfilePage({ onProfileSave }: { onProfileSave: () => void }) {
  const [profile, setProfile] = useState(getPlayer());
  const [saved, setSaved] = useState(false);
  const [tab, setTab] = useState<"info" | "film" | "resume">("info");

  const upd = (k: keyof PlayerProfile) => (v: string) => setProfile(p => ({ ...p, [k]: v }));

  const save = () => { setPlayer(profile); onProfileSave(); setSaved(true); setTimeout(() => setSaved(false), 2000); };

  return (
    <div className="p-6 max-w-[900px] mx-auto space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-gradient-to-br from-violet-500/30 to-blue-500/15 border border-white/15 flex items-center justify-center text-2xl cursor-pointer hover:border-white/30 transition-colors">
            🇫🇷
          </div>
          <div>
            <h1 className="text-xl font-bold text-white font-['Plus_Jakarta_Sans']">{profile.name || "Your Name"}</h1>
            <p className="text-sm text-white/40 mt-0.5">{profile.position} · {profile.currentTeam} · Class of {profile.graduationClass}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm"><Download size={12} /> Recruiting Resume</Button>
          <Button variant="primary" size="sm" onClick={save}>
            {saved ? <><Check size={12} /> Saved!</> : <><Check size={12} /> Save Profile</>}
          </Button>
        </div>
      </div>

      {/* Goal banner */}
      <div className="px-4 py-3 rounded-xl bg-violet-500/8 border border-violet-500/15 flex items-center gap-3">
        <Target size={14} className="text-violet-400 flex-shrink-0" />
        <div>
          <span className="text-sm text-violet-300 font-medium">Primary Goal: </span>
          <span className="text-sm text-violet-300/70">{profile.primaryGoal}</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-white/6 pb-0 -mb-2">
        {(["info", "film", "resume"] as const).map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={cn("px-3 py-2 text-sm font-medium transition-all capitalize border-b-2 -mb-px",
              tab === t ? "text-white border-white" : "text-white/35 border-transparent hover:text-white/65")}>
            {t === "info" ? "Player Info" : t === "film" ? "Film & Video" : "Recruiting Resume"}
          </button>
        ))}
      </div>

      {tab === "info" && (
        <div className="space-y-5 pt-2">
          <Card className="p-5">
            <div className="text-[10px] font-semibold text-white/25 uppercase tracking-[0.09em] mb-4">Basic Information</div>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Full Name">
                <Input value={profile.name} onChange={upd("name")} placeholder="Your full name" />
              </Field>
              <Field label="Position">
                <Input value={profile.position} onChange={upd("position")} placeholder="e.g. Point Guard / Shooting Guard" />
              </Field>
              <Field label="Height (Imperial)">
                <Input value={profile.height} onChange={upd("height")} placeholder='e.g. 6&apos;1"' />
              </Field>
              <Field label="Height (Metric)">
                <Input value={profile.heightCm} onChange={upd("heightCm")} placeholder="e.g. 185 cm" />
              </Field>
              <Field label="Weight (Imperial)">
                <Input value={profile.weight} onChange={upd("weight")} placeholder="e.g. 161 lbs" />
              </Field>
              <Field label="Weight (Metric)">
                <Input value={profile.weightKg} onChange={upd("weightKg")} placeholder="e.g. 73 kg" />
              </Field>
              <Field label="Graduation Class">
                <Input value={profile.graduationClass} onChange={upd("graduationClass")} placeholder="e.g. 2028" />
              </Field>
              <Field label="Nationality / Passport">
                <Input value={profile.nationality} onChange={upd("nationality")} placeholder="e.g. France" />
              </Field>
              <Field label="Current Team" note="Your current club or national team">
                <Input value={profile.currentTeam} onChange={upd("currentTeam")} placeholder="e.g. LMBC U18 France" />
              </Field>
              <Field label="Primary Goal">
                <Input value={profile.primaryGoal} onChange={upd("primaryGoal")} placeholder="Your recruiting goal" />
              </Field>
            </div>
          </Card>

          <Card className="p-5">
            <div className="text-[10px] font-semibold text-white/25 uppercase tracking-[0.09em] mb-4">Academic Profile</div>
            <div className="grid grid-cols-3 gap-4">
              <Field label="GPA">
                <Input value={profile.gpa} onChange={upd("gpa")} placeholder="e.g. 3.6" />
              </Field>
            </div>
          </Card>

          <Card className="p-5">
            <div className="text-[10px] font-semibold text-white/25 uppercase tracking-[0.09em] mb-4">Season Stats</div>
            <Field label="Current Season Stats" note="Used in email personalization via {{Stats}}">
              <Input value={profile.stats} onChange={upd("stats")} placeholder="e.g. 18.2 PPG · 7.4 APG · 3.8 RPG" />
            </Field>
          </Card>

        </div>
      )}

      {tab === "film" && (
        <div className="space-y-4 pt-2">
          <Card className="p-5">
            <div className="text-[10px] font-semibold text-white/25 uppercase tracking-[0.09em] mb-4">Video Links</div>
            <div className="space-y-4">
              <Field label="Highlight Film URL" note="Used in emails as {{HighlightUrl}}">
                <Input value={profile.highlightUrl} onChange={upd("highlightUrl")} prefix={<Video size={12} />} placeholder="https://youtube.com/watch?v=..." />
              </Field>
              <Field label="Full Game Film URL" note="Used in emails as {{FilmUrl}}">
                <Input value={profile.fullFilmUrl} onChange={upd("fullFilmUrl")} prefix={<Video size={12} />} placeholder="https://youtube.com/watch?v=..." />
              </Field>
            </div>
          </Card>
          <div className="grid grid-cols-2 gap-4">
            {[{ label: "Highlight Film", url: profile.highlightUrl }, { label: "Full Game Film", url: profile.fullFilmUrl }].map(({ label, url }) => (
              <Card key={label} className="aspect-video flex flex-col items-center justify-center gap-3 p-5 cursor-pointer hover:border-white/15 transition-colors group">
                <div className="w-10 h-10 rounded-full bg-white/6 flex items-center justify-center group-hover:bg-white/10 transition-colors">
                  <Play size={16} className="text-white/50" />
                </div>
                <div className="text-center">
                  <div className="text-xs font-medium text-white/60">{label}</div>
                  <div className="text-[10px] text-white/25 font-['JetBrains_Mono'] mt-0.5 truncate max-w-[160px]">{url || "No URL set"}</div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {tab === "resume" && (
        <div className="pt-2">
          <Card className="p-6">
            <div className="flex items-center justify-between mb-6">
              <div className="text-sm font-semibold text-white">Recruiting Resume Preview</div>
              <Button variant="primary" size="sm"><Download size={12} /> Download PDF</Button>
            </div>
            <div className="bg-white rounded-xl p-8 text-black space-y-4 font-sans">
              <div className="flex items-start justify-between border-b border-gray-200 pb-4">
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">{profile.name || "Your Name"}</h1>
                  <p className="text-gray-500 mt-0.5">{profile.position} · {profile.nationality} · Class of {profile.graduationClass}</p>
                  <p className="text-gray-400 text-sm mt-1">{profile.currentTeam}</p>
                </div>
                <div className="text-right text-sm text-gray-500">
                  <p className="font-medium text-gray-700">Primary Goal</p>
                  <p className="text-xs mt-0.5 max-w-[200px] text-gray-400">{profile.primaryGoal}</p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4 text-center">
                {[["Height", profile.height], ["Weight", profile.weight], ["GPA", profile.gpa]].map(([k, v]) => (
                  <div key={k} className="p-2 bg-gray-50 rounded-lg">
                    <div className="text-lg font-bold text-gray-800">{v}</div>
                    <div className="text-xs text-gray-400">{k}</div>
                  </div>
                ))}
              </div>
              <div>
                <div className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-1.5">Season Stats</div>
                <p className="text-sm font-medium text-gray-700">{profile.stats}</p>
              </div>
              <div className="grid grid-cols-2 gap-4 pt-2 border-t border-gray-100">
                <div>
                  <div className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-1">Highlight Film</div>
                  <p className="text-sm text-blue-600 truncate">{profile.highlightUrl}</p>
                </div>
                <div>
                  <div className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-1">Full Game Film</div>
                  <p className="text-sm text-blue-600 truncate">{profile.fullFilmUrl}</p>
                </div>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
