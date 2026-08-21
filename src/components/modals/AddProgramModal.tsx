import { useState } from "react";
import { X, Check, AlertCircle } from "lucide-react";
import type { Coach, Division, CRMStage } from "../../types";
import { cn } from "../../lib/utils";
import Button from "../ui/Button";

const EMPTY_COACH: Omit<Coach, "id"> = {
  school: "", division: "NCAA D1", conference: "", state: "",
  headCoach: "", staff: [], assistants: [], recruitingCoordinator: "",
  email: "", phone: "", athleticsUrl: "", recruitingUrl: "",
  rosterSize: 13, internationalPlayers: 0, graduatingSeniors: 3,
  positionsNeeded: [], scholarshipLevel: "Full",
  stage: "Not Contacted", favorited: false, notes: "", region: "",
};

function AddProgramModal({ onClose, onSave }: { onClose: () => void; onSave: (c: Coach) => void }) {
  const [form, setForm] = useState({ ...EMPTY_COACH });
  const [posInput, setPosInput] = useState("");
  const [error, setError] = useState("");

  const set = (k: keyof typeof form) => (v: string) => setForm(f => ({ ...f, [k]: v }));

  const addPos = (p: string) => {
    const pos = p.trim().toUpperCase();
    if (pos && !form.positionsNeeded.includes(pos))
      setForm(f => ({ ...f, positionsNeeded: [...f.positionsNeeded, pos] }));
    setPosInput("");
  };

  const removePos = (p: string) => setForm(f => ({ ...f, positionsNeeded: f.positionsNeeded.filter(x => x !== p) }));

  const handleSave = () => {
    if (!form.school.trim()) { setError("School name is required."); return; }
    if (!form.email.trim()) { setError("Email is required."); return; }
    onSave({ ...form, id: `manual-${Date.now()}`, staff: form.staff.length ? form.staff : [{ name: form.headCoach || "Staff", role: "Staff", email: form.email }], assistants: form.assistants });
    onClose();
  };

  const divOptions: Division[] = ["NCAA D1", "NCAA D2", "NCAA D3", "NAIA", "NJCAA D1", "NJCAA D2", "NJCAA D3"];
  const schOptions: Coach["scholarshipLevel"][] = ["Full", "Partial", "Academic", "None"];
  const stageOptions: CRMStage[] = ["Not Contacted", "Draft Ready", "Sent", "Opened", "Replied", "Interested", "Call Scheduled", "Offer", "Committed"];
  const posOptions = ["PG", "SG", "SF", "PF", "C"];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl border border-white/12 bg-[#111118] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/8">
          <div>
            <h2 className="text-base font-semibold text-white font-['Plus_Jakarta_Sans']">Add Program</h2>
            <p className="text-xs text-white/35 mt-0.5">Manually enter a coach or school to your database.</p>
          </div>
          <button onClick={onClose} className="text-white/30 hover:text-white/70 transition-colors"><X size={16} /></button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {/* School */}
          <div>
            <div className="text-[10px] font-semibold text-white/25 uppercase tracking-[0.09em] mb-3">School Details</div>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="block text-xs text-white/40 mb-1">School Name <span className="text-red-400">*</span></label>
                <input value={form.school} onChange={e => set("school")(e.target.value)} placeholder="e.g. University of Kentucky"
                  className="w-full bg-white/4 border border-white/8 rounded-lg px-3 py-2 text-sm text-white placeholder-white/25 outline-none focus:border-white/22 transition-colors" />
              </div>
              {([
                ["Division", "division", divOptions],
                ["Conference", "conference", null],
                ["State (2-letter)", "state", null],
                ["Region", "region", null],
                ["Athletics Website", "athleticsUrl", null],
                ["Recruiting Page", "recruitingUrl", null],
              ] as [string, keyof typeof form, string[] | null][]).map(([label, key, opts]) => (
                <div key={key}>
                  <label className="block text-xs text-white/40 mb-1">{label}</label>
                  {opts ? (
                    <select value={form[key] as string} onChange={e => set(key)(e.target.value)}
                      className="w-full bg-white/4 border border-white/8 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-white/22">
                      {opts.map(o => <option key={o} value={o} className="bg-[#131318]">{o}</option>)}
                    </select>
                  ) : (
                    <input value={form[key] as string} onChange={e => set(key)(e.target.value)} placeholder={label}
                      className="w-full bg-white/4 border border-white/8 rounded-lg px-3 py-2 text-sm text-white placeholder-white/25 outline-none focus:border-white/22 transition-colors" />
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Coach */}
          <div>
            <div className="text-[10px] font-semibold text-white/25 uppercase tracking-[0.09em] mb-3">Coaching Staff</div>
            <div className="grid grid-cols-2 gap-3">
              {([
                ["Head Coach Name", "headCoach"],
                ["Recruiting Coordinator", "recruitingCoordinator"],
              ] as [string, keyof typeof form][]).map(([label, key]) => (
                <div key={key}>
                  <label className="block text-xs text-white/40 mb-1">{label}</label>
                  <input value={form[key] as string} onChange={e => set(key)(e.target.value)} placeholder={label}
                    className="w-full bg-white/4 border border-white/8 rounded-lg px-3 py-2 text-sm text-white placeholder-white/25 outline-none focus:border-white/22 transition-colors" />
                </div>
              ))}
            </div>
          </div>

          {/* Contact */}
          <div>
            <div className="text-[10px] font-semibold text-white/25 uppercase tracking-[0.09em] mb-3">Contact Info</div>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="block text-xs text-white/40 mb-1">Email Address <span className="text-red-400">*</span></label>
                <input value={form.email} onChange={e => set("email")(e.target.value)} placeholder="coach@university.edu" type="email"
                  className="w-full bg-white/4 border border-white/8 rounded-lg px-3 py-2 text-sm text-white placeholder-white/25 outline-none focus:border-white/22 font-['JetBrains_Mono'] transition-colors" />
              </div>
              <div>
                <label className="block text-xs text-white/40 mb-1">Phone</label>
                <input value={form.phone || ""} onChange={e => set("phone")(e.target.value)} placeholder="(555) 000-0000"
                  className="w-full bg-white/4 border border-white/8 rounded-lg px-3 py-2 text-sm text-white placeholder-white/25 outline-none focus:border-white/22 transition-colors" />
              </div>
              <div>
                <label className="block text-xs text-white/40 mb-1">Scholarship Level</label>
                <select value={form.scholarshipLevel} onChange={e => set("scholarshipLevel")(e.target.value)}
                  className="w-full bg-white/4 border border-white/8 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-white/22">
                  {schOptions.map(o => <option key={o} value={o} className="bg-[#131318]">{o}</option>)}
                </select>
              </div>
            </div>
          </div>

          {/* Roster */}
          <div>
            <div className="text-[10px] font-semibold text-white/25 uppercase tracking-[0.09em] mb-3">Roster Details</div>
            <div className="grid grid-cols-3 gap-3">
              {([
                ["Roster Size", "rosterSize"],
                ["International Players", "internationalPlayers"],
                ["Graduating Seniors", "graduatingSeniors"],
              ] as [string, keyof typeof form][]).map(([label, key]) => (
                <div key={key}>
                  <label className="block text-xs text-white/40 mb-1">{label}</label>
                  <input value={form[key] as number} onChange={e => setForm(f => ({ ...f, [key]: parseInt(e.target.value) || 0 }))}
                    type="number" min="0" max="30"
                    className="w-full bg-white/4 border border-white/8 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-white/22 transition-colors" />
                </div>
              ))}
            </div>
          </div>

          {/* Positions */}
          <div>
            <div className="text-[10px] font-semibold text-white/25 uppercase tracking-[0.09em] mb-2">Positions Needed</div>
            <div className="flex gap-1.5 flex-wrap mb-2">
              {posOptions.map(p => (
                <button key={p} type="button"
                  onClick={() => form.positionsNeeded.includes(p) ? removePos(p) : addPos(p)}
                  className={cn("px-3 py-1 rounded-full text-xs font-medium border transition-all",
                    form.positionsNeeded.includes(p)
                      ? "bg-blue-500/20 text-blue-400 border-blue-500/30"
                      : "bg-white/4 text-white/40 border-white/8 hover:text-white/65")}>
                  {p}
                </button>
              ))}
            </div>
          </div>

          {/* Stage + Notes */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-white/40 mb-1">CRM Stage</label>
              <select value={form.stage} onChange={e => set("stage")(e.target.value)}
                className="w-full bg-white/4 border border-white/8 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-white/22">
                {stageOptions.map(o => <option key={o} value={o} className="bg-[#131318]">{o}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs text-white/40 mb-1">Notes</label>
              <input value={form.notes} onChange={e => set("notes")(e.target.value)} placeholder="Optional notes"
                className="w-full bg-white/4 border border-white/8 rounded-lg px-3 py-2 text-sm text-white placeholder-white/25 outline-none focus:border-white/22 transition-colors" />
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
              <AlertCircle size={12} />{error}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-white/8">
          <p className="text-[11px] text-white/25">Fields marked <span className="text-red-400">*</span> are required.</p>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={onClose}>Cancel</Button>
            <Button variant="primary" size="sm" onClick={handleSave}><Check size={12} /> Add Program</Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AddProgramModal;
