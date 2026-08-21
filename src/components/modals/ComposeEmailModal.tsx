import { useState } from "react";
import { X, Send, Mail, RefreshCw, Sparkles } from "lucide-react";
import type { Coach } from "../../types";
import { getTemplate, getStaffEmails, getPlayer } from "../../lib/storage";
import { sendEmail } from "../../services/email";
import { generateEmail, getOllamaConfig } from "../../services/ai";
import { cn } from "../../lib/utils";
import { pushToast } from "../ui/Toast";
import Button from "../ui/Button";

function ComposeEmailModal({ coach, onClose, onEmailSent }: { coach: Coach; onClose: () => void; onEmailSent?: (subject: string) => void }) {
  const tpl = getTemplate();
  const recipientName = coach.staff[0]?.name || coach.headCoach;
  const [subject, setSubject] = useState(
    tpl.subject
      .replace(/\{\{PlayerName\}\}/g, getPlayer().name)
      .replace(/\{\{Position\}\}/g, getPlayer().position)
      .replace(/\{\{GraduationYear\}\}/g, getPlayer().graduationClass)
      .replace(/\{\{Division\}\}/g, coach.division)
      .replace(/\{\{CoachName\}\}/g, recipientName.split(" ").pop() || recipientName)
      .replace(/\{\{School\}\}/g, coach.school)
  );
  const [body, setBody] = useState(
    tpl.body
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
      .replace(/\{\{CoachName\}\}/g, recipientName.split(" ").pop() || recipientName)
      .replace(/\{\{School\}\}/g, coach.school)
      .replace(/\{\{Conference\}\}/g, coach.conference)
      .replace(/\{\{Division\}\}/g, coach.division)
  );
  const [sending, setSending] = useState(false);
  const [aiGenerating, setAiGenerating] = useState(false);
  const allEmails = getStaffEmails(coach);

  const handleAiGenerate = async () => {
    const config = getOllamaConfig();
    if (!config.baseUrl || !config.model) {
      pushToast("Configure Ollama in Settings > AI first", "error");
      return;
    }
    setAiGenerating(true);
    const result = await generateEmail(coach, "professional");
    setAiGenerating(false);
    if (result.error) {
      pushToast(result.error, "error");
    } else {
      if (result.subject) setSubject(result.subject);
      if (result.body) setBody(result.body);
      pushToast("AI email generated — review and edit as needed", "success");
    }
  };

  const handleSend = async () => {
    if (!subject.trim() || !body.trim() || !allEmails) return;
    setSending(true);
    const htmlBody = body.replace(/\n/g, "<br>");
    const { success, error } = await sendEmail(allEmails, subject, htmlBody);
    setSending(false);
    if (success) {
      pushToast(`Email sent to ${coach.staff.length} staff at ${coach.school}`, "success");
      onEmailSent?.(subject);
      onClose();
    } else {
      pushToast(error || "Failed to send email. Check your Gmail settings.", "error");
    }
  };

  const htmlPreview = body.replace(/\n/g, "<br>");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-2xl max-h-[90vh] flex flex-col rounded-3xl border border-white/10 bg-[#11111a] shadow-2xl shadow-black/50 animate-fade-in">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/8">
          <div>
            <h2 className="text-base font-semibold text-white font-['Plus_Jakarta_Sans']">Compose Email</h2>
            <p className="text-xs text-white/30 mt-0.5">To: {coach.staff.length} staff at {coach.school}</p>
          </div>
          <button onClick={onClose} className="text-white/25 hover:text-white/60 transition-colors"><X size={16} /></button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <div>
            <div className="text-[10px] font-semibold text-white/25 uppercase tracking-[0.08em] mb-2">Recipients</div>
            <div className="space-y-1">
              {coach.staff.filter(s => s.email).map((s, i) => (
                <div key={i} className="flex items-center gap-2 text-[11px] text-white/50 font-['JetBrains_Mono']">
                  <Mail size={10} className="text-white/20" />
                  <span>{s.name}</span>
                  <span className="text-white/30">&lt;{s.email}&gt;</span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={handleAiGenerate} disabled={aiGenerating}>
              {aiGenerating ? <><RefreshCw size={12} className="animate-spin" /> Generating...</> : <><Sparkles size={12} /> AI Generate</>}
            </Button>
            <span className="text-[10px] text-white/25">Powered by Ollama</span>
          </div>

          <div>
            <label className="block text-[10px] font-semibold text-white/35 uppercase tracking-[0.08em] mb-1.5">Subject</label>
            <input value={subject} onChange={e => setSubject(e.target.value)} placeholder="Email subject..."
              className="w-full bg-white/4 border border-white/8 rounded-lg px-3 py-2 text-sm text-white placeholder-white/25 outline-none focus-within:border-white/20 focus-within:bg-white/5 transition-all" />
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-white/35 uppercase tracking-[0.08em] mb-1.5">Message</label>
            <textarea value={body} onChange={e => setBody(e.target.value)}
              className="w-full h-60 bg-white/3 border border-white/8 rounded-xl p-4 text-[12.5px] text-white/75 leading-relaxed outline-none focus:border-white/15 resize-none transition-colors font-['JetBrains_Mono']" />
          </div>
          <div>
            <div className="text-[10px] font-semibold text-white/25 uppercase tracking-[0.08em] mb-2">Preview</div>
            <div className="p-4 rounded-xl bg-white/3 border border-white/6 text-[12.5px] text-white/60 leading-relaxed" dangerouslySetInnerHTML={{ __html: htmlPreview }} />
          </div>
        </div>

        <div className="px-6 py-4 border-t border-white/8 flex items-center justify-between">
          <span className="text-[11px] text-white/25 font-['JetBrains_Mono']">{coach.staff.filter(s => s.email).length} recipients</span>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={onClose}>Cancel</Button>
            <Button variant="primary" size="sm" onClick={handleSend} disabled={sending || !subject.trim() || !body.trim() || !allEmails}>
              {sending ? <><RefreshCw size={12} className="animate-spin" /> Sending...</> : <><Send size={12} /> Send to All Staff</>}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ComposeEmailModal;
