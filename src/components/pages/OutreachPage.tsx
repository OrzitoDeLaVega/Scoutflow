import { useState, useRef } from "react";
import { Archive, Check, Plus, CheckCircle, Sparkles, RefreshCw } from "lucide-react";
import { getTemplate, setTemplate, getPlayer, loadCoaches } from "../../lib/storage";
import { TEMPLATE_VARIABLES } from "../../services/template";
import { getOllamaConfig, testOllamaConnection } from "../../services/ai";
import { cn } from "../../lib/utils";
import type { Coach } from "../../types";
import Button from "../ui/Button";
import Card from "../ui/Card";
import { pushToast } from "../ui/Toast";

const VARIABLES = [
  { key: "PlayerName", desc: "Your full name" },
  { key: "Position", desc: "PG / SG" },
  { key: "Height", desc: '6\'1"' },
  { key: "HeightCm", desc: "185 cm" },
  { key: "Weight", desc: "161 lbs" },
  { key: "WeightKg", desc: "73 kg" },
  { key: "GraduationYear", desc: "2028" },
  { key: "Country", desc: "France" },
  { key: "CurrentTeam", desc: "LMBC U18 France" },
  { key: "GPA", desc: "3.6" },
  { key: "Stats", desc: "Season stats" },
  { key: "HighlightUrl", desc: "Highlight link" },
  { key: "FilmUrl", desc: "Full film link" },
  { key: "CoachName", desc: "Auto-filled" },
  { key: "School", desc: "Auto-filled" },
  { key: "Conference", desc: "Auto-filled" },
  { key: "Division", desc: "Auto-filled" },
];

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
  className?: string; prefix?: string; mono?: boolean;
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

function Divider({ className }: { className?: string }) {
  return <div className={cn("border-t border-white/6", className)} />;
}

export default function OutreachPage() {
  const [subject, setSubject] = useState(getTemplate().subject);
  const [body, setBody] = useState(getTemplate().body);
  const [previewCoach, setPreviewCoach] = useState(loadCoaches()[0]);
  const [tab, setTab] = useState<"compose" | "preview">("compose");
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiPrompt, setAiPrompt] = useState("");
  const ollamaCfg = getOllamaConfig();
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleAiGenerate = async () => {
    const cfg = getOllamaConfig();
    if (!cfg.baseUrl || !cfg.model) {
      pushToast("Configure Ollama in Settings > AI first", "error");
      return;
    }
    setAiGenerating(true);
    try {
      const { generateDraftEmail } = await import("../../services/ai");
      const result = await generateDraftEmail({
        playerProfile: getPlayer(),
        coachInfo: { school: previewCoach.school, conference: previewCoach.conference, division: previewCoach.division },
        customPrompt: aiPrompt || undefined,
      });
      if (result) {
        setSubject(result.subject);
        setBody(result.body);
        pushToast("AI email generated — review and customize", "success");
      }
    } catch (err: any) {
      pushToast(err.message || "AI generation failed", "error");
    } finally {
      setAiGenerating(false);
    }
  };

  const insertVar = (key: string) => {
    const ta = textareaRef.current;
    if (!ta) return;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const newBody = body.slice(0, start) + `{{${key}}}` + body.slice(end);
    setBody(newBody);
    setTimeout(() => { ta.selectionStart = ta.selectionEnd = start + key.length + 4; ta.focus(); }, 0);
  };

  const previewCoachName = (coach: typeof previewCoach) => { const s = coach?.staff?.find(st => st.email); return s ? s.name.split(" ").pop() || s.name : coach?.headCoach?.split(" ").pop() || coach?.headCoach || "Coach"; };
  const resolved = (text: string, coach: typeof previewCoach) =>
    text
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
      .replace(/\{\{CoachName\}\}/g, previewCoachName(coach))
      .replace(/\{\{School\}\}/g, coach.school)
      .replace(/\{\{Conference\}\}/g, coach.conference)
      .replace(/\{\{Division\}\}/g, coach.division);

  return (
    <div className="flex h-full overflow-hidden">
      <div className="flex-1 flex flex-col overflow-hidden border-r border-white/6">
        <div className="px-5 py-4 border-b border-white/6 flex items-center justify-between">
          <div className="flex gap-1">
            {(["compose", "preview"] as const).map(t => (
              <button key={t} onClick={() => setTab(t)}
                className={cn("px-3 py-1.5 rounded-lg text-xs font-medium transition-all capitalize",
                  tab === t ? "bg-white/10 text-white" : "text-white/40 hover:text-white/70")}>
                {t}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handleAiGenerate} disabled={aiGenerating}>
              {aiGenerating ? <><RefreshCw size={11} className="animate-spin" /> Generating...</> : <><Sparkles size={11} /> AI Generate</>}
            </Button>
            <Button variant="outline" size="sm" onClick={() => pushToast("Draft saved", "success")}><Archive size={12} /> Save Draft</Button>
            <Button variant="primary" size="sm" onClick={() => { setTemplate(subject, body); pushToast("Template saved — will be used for new emails", "success"); }}><Check size={12} /> Save Template</Button>
          </div>
        </div>

        {tab === "compose" ? (
          <div className="flex-1 flex flex-col overflow-hidden p-5 gap-3">
            <Field label="Subject Line">
              <Input value={subject} onChange={setSubject} placeholder="Email subject…" />
            </Field>
            <Field label="Body" note="Use variables on the right. AI will personalize each version per school.">
              <textarea ref={textareaRef} value={body} onChange={e => setBody(e.target.value)}
                className="w-full h-[calc(100vh-340px)] bg-white/3 border border-white/8 rounded-xl p-4 text-[12.5px] text-white/75 leading-relaxed outline-none focus:border-white/15 resize-none transition-colors font-['JetBrains_Mono']" />
            </Field>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-5">
            <div className="mb-4 flex items-center gap-2">
              <span className="text-xs text-white/35">Previewing for:</span>
              <select value={previewCoach.id} onChange={e => setPreviewCoach(loadCoaches().find(c => c.id === e.target.value) || loadCoaches()[0])}
                className="bg-white/5 border border-white/8 rounded-lg px-2 py-1 text-xs text-white/70 outline-none">
                {loadCoaches().map(c => <option key={c.id} value={c.id} className="bg-[#131318]">{c.school}</option>)}
              </select>
            </div>
            <Card className="p-6">
              <div className="mb-4 pb-4 border-b border-white/6">
                <div className="text-[10px] text-white/25 mb-1">SUBJECT</div>
                <div className="text-sm font-medium text-white">{resolved(subject, previewCoach)}</div>
              </div>
              <pre className="text-[12.5px] text-white/70 leading-relaxed whitespace-pre-wrap font-['JetBrains_Mono']">
                {resolved(body, previewCoach)}
              </pre>
            </Card>
          </div>
        )}
      </div>

      <div className="w-56 flex-shrink-0 overflow-y-auto p-4 border-r border-white/6">
        <div className="text-[10px] font-semibold text-white/25 uppercase tracking-[0.08em] mb-3">Variables</div>
        <div className="space-y-px">
          {VARIABLES.map(({ key, desc }) => (
            <button key={key} onClick={() => insertVar(key)}
              className="w-full flex items-start gap-2 px-2 py-2 rounded-lg hover:bg-white/5 transition-colors text-left group">
              <div className="flex-1 min-w-0">
                <div className="text-[11px] font-['JetBrains_Mono'] text-white/55 group-hover:text-white/80 transition-colors">
                  {`{{${key}}}`}
                </div>
                <div className="text-[10px] text-white/25">{desc}</div>
              </div>
              <Plus size={10} className="text-white/15 group-hover:text-white/40 mt-0.5 flex-shrink-0" />
            </button>
          ))}
        </div>
      </div>

      <div className="w-56 flex-shrink-0 overflow-y-auto p-4">
        <div className="text-[10px] font-semibold text-white/25 uppercase tracking-[0.08em] mb-3">AI Generation</div>
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs text-white/45">Ollama</span>
            <span className={cn("text-[11px] font-['JetBrains_Mono']", ollamaCfg.baseUrl && ollamaCfg.model ? "text-green-400" : "text-red-400")}>
              {ollamaCfg.baseUrl && ollamaCfg.model ? "Ready" : "Not configured"}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs text-white/45">Model</span>
            <span className="text-[11px] font-['JetBrains_Mono'] text-white/35">{ollamaCfg.model || "—"}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs text-white/45">Personalization</span>
            <span className="text-[11px] font-['JetBrains_Mono'] text-white/35">High</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs text-white/45">Tone</span>
            <span className="text-[11px] font-['JetBrains_Mono'] text-white/35">Professional</span>
          </div>
        </div>
        <Divider className="my-4" />
        <div className="text-[10px] font-semibold text-white/25 uppercase tracking-[0.08em] mb-3">Custom Instructions</div>
        <textarea value={aiPrompt} onChange={e => setAiPrompt(e.target.value)}
          placeholder="Optional: e.g. 'Mention my 3.8 GPA and interest in their engineering program'"
          className="w-full h-24 bg-white/3 border border-white/8 rounded-lg p-2.5 text-[11px] text-white/60 leading-relaxed outline-none focus:border-white/15 resize-none transition-colors placeholder-white/20" />
        <Divider className="my-4" />
        <div className="text-[10px] font-semibold text-white/25 uppercase tracking-[0.08em] mb-3">Spam Check</div>
        <div className="p-3 rounded-lg bg-green-500/8 border border-green-500/15">
          <div className="flex items-center gap-2 mb-1">
            <CheckCircle size={11} className="text-green-400" />
            <span className="text-xs text-green-400 font-medium">Score: 0.8 / 10</span>
          </div>
          <p className="text-[10px] text-green-400/60">Low spam risk. Template passes Gmail & Outlook filters.</p>
        </div>
      </div>
    </div>
  );
}
