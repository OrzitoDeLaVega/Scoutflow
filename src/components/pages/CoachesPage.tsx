import { useState, useRef } from "react";
import {
  Search, Star, StarOff, SlidersHorizontal, Upload, Download,
  Plus, Send, MoreHorizontal, Mail, Globe, Phone, ExternalLink,
  Copy, X, Clock, CheckCircle,
} from "lucide-react";
import type { Coach, Division } from "../../types";
import { cn } from "../../lib/utils";
import { DIVISIONS, POSITIONS, SCHOLARSHIP_LEVELS } from "../../constants";
import Button from "../ui/Button";
import Chip from "../ui/Chip";
import StagePill from "../ui/StagePill";
import AddProgramModal from "../modals/AddProgramModal";
import ImportToast from "../modals/ImportToast";

function SearchBar({ value, onChange, placeholder, className }: { value: string; onChange: (v: string) => void; placeholder?: string; className?: string }) {
  return (
    <div className={cn("flex items-center gap-2 bg-white/4 border border-white/8 rounded-lg px-3 focus-within:border-white/18 focus-within:bg-white/5 transition-all", className)}>
      <Search size={13} className="text-white/30 flex-shrink-0" />
      <input value={value} onChange={e => onChange(e.target.value)}
        placeholder={placeholder || "Search..."}
        className="flex-1 bg-transparent py-2 text-sm text-white placeholder-white/30 outline-none" />
      {value && (
        <button onClick={() => onChange("")} className="text-white/25 hover:text-white/50 transition-colors">
          <X size={12} />
        </button>
      )}
    </div>
  );
}

function Divider({ className }: { className?: string }) {
  return <div className={cn("border-t border-white/6", className)} />;
}

const CSV_TEMPLATE = [
  "School,Division,Conference,State,Head Coach,Email,Phone,Athletics URL,Recruiting URL,Scholarship Level,Intl Players,Graduating Seniors,Positions Needed,Notes",
  "Example University,NCAA D1,ACC,NC,John Smith,jsmith@example.edu,(555) 000-1234,https://example.edu/athletics,https://example.edu/recruit,Full,3,4,PG|SG,Interested in international players",
].join("\n");

function CoachesPage({ onSendEmail, onStageChange, coaches: propCoaches }: { onSendEmail?: (c: Coach) => void; onStageChange?: (id: string, stage: import("../../types").CRMStage) => void; coaches: Coach[] }) {
  const [coaches, setCoaches] = useState(propCoaches);
  const [search, setSearch] = useState("");
  const [divFilter, setDivFilter] = useState("All");
  const [stateFilter, setStateFilter] = useState("All");
  const [posFilter, setPosFilter] = useState("All");
  const [schFilter, setSchFilter] = useState("All");
  const [researchFilter, setResearchFilter] = useState("All");
  const [selected, setSelected] = useState<Coach | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [importResult, setImportResult] = useState<{ added: number; skipped: number } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const divisions = ["All", "NCAA D1", "NCAA D2", "NCAA D3", "NAIA", "NJCAA D1", "NJCAA D2", "NJCAA D3"];
  const states = ["All", ...Array.from(new Set(propCoaches.map(c => c.state))).sort()];
  const positions = ["All", "PG", "SG", "SF", "PF", "C"];
  const scholarships = ["All", "Full", "Partial", "Academic", "None"];
  const researchOpts = ["All", "Has Emails", "Needs Manual Research"];

  const hasEmail = (c: Coach) => c.staff.some(s => s.email) || !!c.email;
  const needsManual = (c: Coach) => c.notes.includes("Needs manual");

  const filtered = coaches.filter(c => {
    const q = search.toLowerCase();
    return (
      (!q || c.school.toLowerCase().includes(q) || c.staff.some(s => s.name.toLowerCase().includes(q)) || c.conference.toLowerCase().includes(q)) &&
      (divFilter === "All" || c.division === divFilter) &&
      (stateFilter === "All" || c.state === stateFilter) &&
      (posFilter === "All" || c.positionsNeeded.includes(posFilter)) &&
      (schFilter === "All" || c.scholarshipLevel === schFilter) &&
      (researchFilter === "All" || (researchFilter === "Has Emails" ? hasEmail(c) : !hasEmail(c) && needsManual(c)))
    );
  });

  const toggleFav = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setCoaches(prev => prev.map(c => c.id === id ? { ...c, favorited: !c.favorited } : c));
  };

  const activeFilters = [divFilter, stateFilter, posFilter, schFilter, researchFilter].filter(f => f !== "All").length;

  const handleAddProgram = (newCoach: Coach) => {
    setCoaches(prev => [newCoach, ...prev]);
    setSelected(newCoach);
  };

  const downloadTemplate = () => {
    const blob = new Blob([CSV_TEMPLATE], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "scoutflow_import_template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      const lines = text.split(/\r?\n/).filter(l => l.trim());
      if (lines.length < 2) return;

      const headers = lines[0].split(",").map(h => h.trim().toLowerCase());
      const col = (row: string[], name: string) => {
        const i = headers.indexOf(name);
        return i >= 0 ? (row[i] || "").trim() : "";
      };

      let added = 0;
      let skipped = 0;
      const newCoaches: Coach[] = [];

      for (let i = 1; i < lines.length; i++) {
        const row = lines[i].split(",").map(c => c.trim());
        const school = col(row, "school");
        const email = col(row, "email");
        if (!school || !email) continue;

        const existing = [...coaches, ...newCoaches].some(
          c => c.school.toLowerCase() === school.toLowerCase() && c.email.toLowerCase() === email.toLowerCase()
        );
        if (existing) { skipped++; continue; }

        const posStr = col(row, "positions needed");
        const positions = posStr ? posStr.split("|").map(p => p.trim()).filter(Boolean) : [];

        newCoaches.push({
          id: `csv-${Date.now()}-${i}`,
          school,
          division: (col(row, "division") || "NCAA D1") as Division,
          conference: col(row, "conference"),
          state: col(row, "state"),
          headCoach: col(row, "head coach"),
          staff: [{ name: col(row, "head coach") || "Staff", role: "Staff", email }],
          assistants: [],
          recruitingCoordinator: "",
          email,
          phone: col(row, "phone") || undefined,
          athleticsUrl: col(row, "athletics url"),
          recruitingUrl: col(row, "recruiting url") || undefined,
          rosterSize: 13,
          internationalPlayers: parseInt(col(row, "intl players")) || 0,
          graduatingSeniors: parseInt(col(row, "graduating seniors")) || 0,
          positionsNeeded: positions,
          scholarshipLevel: (col(row, "scholarship level") || "Full") as Coach["scholarshipLevel"],
          stage: "Not Contacted",
          favorited: false,
          notes: col(row, "notes"),
          region: "",
        });
        added++;
      }

      setCoaches(prev => [...newCoaches, ...prev]);
      setImportResult({ added, skipped });
      if (fileInputRef.current) fileInputRef.current.value = "";
    };
    reader.readAsText(file);
  };

  return (
    <div className="flex h-full overflow-hidden">
      <div className={cn("flex flex-col overflow-hidden transition-all", selected ? "flex-1" : "flex-1")}>
        {/* Toolbar */}
        <div className="p-4 border-b border-white/6 space-y-3">
          <div className="flex items-center gap-2">
            <SearchBar value={search} onChange={setSearch} placeholder="Search schools, coaches, conferences…" className="flex-1" />
            <Button variant={showFilters || activeFilters > 0 ? "subtle" : "outline"} size="sm" onClick={() => setShowFilters(!showFilters)}>
              <SlidersHorizontal size={12} />
              Filters
              {activeFilters > 0 && <span className="ml-0.5 px-1.5 py-px bg-white/15 rounded-full text-[10px]">{activeFilters}</span>}
            </Button>
            <input ref={fileInputRef} type="file" accept=".csv,text/csv" className="hidden" onChange={handleFileChange} />
            <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}><Upload size={12} /> Import CSV</Button>
            <Button variant="ghost" size="sm" onClick={downloadTemplate}><Download size={12} /> Template</Button>
            <Button variant="primary" size="sm" onClick={() => setShowAddModal(true)}><Plus size={12} /> Add Program</Button>
          </div>

          {showFilters && (
            <div className="flex flex-wrap gap-2 pt-1">
              {[
                { label: "Division", opts: divisions, val: divFilter, set: setDivFilter },
                { label: "State", opts: states, val: stateFilter, set: setStateFilter },
                { label: "Position Needed", opts: positions, val: posFilter, set: setPosFilter },
                { label: "Scholarship", opts: scholarships, val: schFilter, set: setSchFilter },
                { label: "Research", opts: researchOpts, val: researchFilter, set: setResearchFilter },
              ].map(({ label, opts, val, set }) => (
                <div key={label} className="flex items-center gap-1.5">
                  <span className="text-[10px] text-white/30">{label}:</span>
                  <select value={val} onChange={e => set(e.target.value)}
                    className="bg-white/5 border border-white/8 rounded-lg px-2 py-1 text-xs text-white/70 outline-none focus:border-white/20 transition-colors">
                    {opts.map(o => <option key={o} value={o} className="bg-[#131318]">{o}</option>)}
                  </select>
                </div>
              ))}
              {activeFilters > 0 && (
                <Button variant="ghost" size="xs" onClick={() => { setDivFilter("All"); setStateFilter("All"); setPosFilter("All"); setSchFilter("All"); setResearchFilter("All"); }}>
                  <X size={10} /> Clear all
                </Button>
              )}
            </div>
          )}

          <div className="flex items-center gap-3 text-[11px] text-white/30">
            <span className="font-['JetBrains_Mono'] text-white/50 font-medium">{filtered.length}</span>
            <span>programs</span>
            {activeFilters > 0 && <span className="text-white/20">· filtered from {propCoaches.length} total</span>}
          </div>
        </div>

        {/* Table */}
        <div className="flex-1 overflow-auto">
          <table className="w-full">
            <thead className="sticky top-0 bg-[#0b0b0f]/95 backdrop-blur-sm z-10">
              <tr className="border-b border-white/6">
                {["School", "Division", "Head Coach", "Needs", "Intl", "Stage", "Scholarship", "★"].map(h => (
                  <th key={h} className={cn("text-left px-4 py-2.5 text-[10px] font-semibold text-white/25 uppercase tracking-[0.08em] whitespace-nowrap", h === "★" && "text-center w-10")}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((c, i) => (
                <tr key={c.id} onClick={() => setSelected(selected?.id === c.id ? null : c)}
                  className={cn("border-b border-white/4 cursor-pointer transition-colors",
                    selected?.id === c.id ? "bg-white/6" : "hover:bg-white/3")}>
                  <td className="px-4 py-3">
                    <div className="flex flex-col">
                      <span className="text-[13px] font-medium text-white">{c.school}</span>
                      <span className="text-[11px] text-white/35 font-['JetBrains_Mono']">{c.conference} · {c.state}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <Chip variant="ghost" size="xs">{c.division.replace("NCAA ", "").replace("NJCAA ", "JC ")}</Chip>
                      {!hasEmail(c) && needsManual(c) && (
                        <span title="Needs manual research to find coach emails" className="w-1.5 h-1.5 rounded-full bg-amber-400 flex-shrink-0" />
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-[12px] text-white/60">{c.headCoach}</td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1 flex-wrap">
                      {c.positionsNeeded.slice(0, 3).map(p => (
                        <Chip key={p} variant="blue" size="xs">{p}</Chip>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-[12px] font-['JetBrains_Mono'] text-white/40">{c.internationalPlayers}</td>
                  <td className="px-4 py-3"><StagePill stage={c.stage} /></td>
                  <td className="px-4 py-3">
                    <Chip variant={c.scholarshipLevel === "Full" ? "green" : c.scholarshipLevel === "Partial" ? "yellow" : "ghost"} size="xs">
                      {c.scholarshipLevel}
                    </Chip>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <button onClick={e => toggleFav(c.id, e)} className="transition-colors">
                      {c.favorited ? <Star size={13} fill="#fbbf24" className="text-yellow-400" /> : <StarOff size={13} className="text-white/15 hover:text-white/40" />}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail panel */}
      {selected && (
        <div className="w-[360px] flex-shrink-0 border-l border-white/6 flex flex-col overflow-hidden">
          <div className="h-14 flex items-center justify-between px-4 border-b border-white/6">
            <span className="text-sm font-semibold text-white truncate">{selected.school}</span>
            <button onClick={() => setSelected(null)} className="text-white/25 hover:text-white/60 transition-colors ml-2 flex-shrink-0">
              <X size={14} />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto">
            <div className="p-4 space-y-5">
              {/* Stage + quick actions */}
              <div className="flex items-center justify-between">
                <StagePill stage={selected.stage} />
                <div className="flex gap-1.5">
                  <Button variant="subtle" size="xs" onClick={() => onSendEmail?.(selected)}><Send size={10} /> Email</Button>
                  {selected.stage === "Sent" && (
                    <Button variant="subtle" size="xs" onClick={() => onStageChange?.(selected.id, "Replied")}><CheckCircle size={10} /> Mark Replied</Button>
                  )}
                  <Button variant="subtle" size="xs"><Star size={10} /></Button>
                  <Button variant="ghost" size="xs"><MoreHorizontal size={10} /></Button>
                </div>
              </div>

              {!hasEmail(selected) && needsManual(selected) && (
                <div className="p-2.5 rounded-lg bg-amber-400/8 border border-amber-400/20">
                  <div className="text-[11px] text-amber-300/90 leading-relaxed">
                    ⚠️ No coach email found by automated scraping — the athletics site blocks bots. Visit{" "}
                    <a href={selected.athleticsUrl} target="_blank" rel="noreferrer" className="underline hover:text-amber-200">{selected.athleticsUrl.replace(/^https?:\/\//, "")}</a>{" "}
                    to find contacts manually.
                  </div>
                </div>
              )}

              {/* Info grid */}
              <div className="grid grid-cols-2 gap-2">
                {[
                  { k: "Division", v: selected.division },
                  { k: "Conference", v: selected.conference },
                  { k: "State", v: selected.state },
                  { k: "Scholarship", v: selected.scholarshipLevel },
                  { k: "Roster Size", v: selected.rosterSize },
                  { k: "Intl. Players", v: selected.internationalPlayers },
                  { k: "Graduating", v: selected.graduatingSeniors + " seniors" },
                  { k: "Region", v: selected.region },
                ].map(({ k, v }) => (
                  <div key={k} className="p-2.5 rounded-lg bg-white/3 border border-white/5">
                    <div className="text-[9px] text-white/25 uppercase tracking-[0.08em] mb-0.5">{k}</div>
                    <div className="text-xs text-white/75 font-medium">{v}</div>
                  </div>
                ))}
              </div>

              {/* Positions needed */}
              <div>
                <div className="text-[10px] font-semibold text-white/25 uppercase tracking-[0.08em] mb-2">Positions Needed</div>
                <div className="flex gap-1.5 flex-wrap">
                  {selected.positionsNeeded.map(p => <Chip key={p} variant="blue">{p}</Chip>)}
                </div>
              </div>

              <Divider />

              {/* Staff */}
              <div>
                <div className="text-[10px] font-semibold text-white/25 uppercase tracking-[0.08em] mb-2.5">Coaching Staff</div>
                <div className="space-y-2">
                  {selected.staff.map((s, i) => (
                    <div key={i} className="p-2 rounded-lg bg-white/3 border border-white/5">
                      <div className="flex justify-between items-center text-[12px] mb-1">
                        <span className="text-white/30">{s.role}</span>
                        <span className="text-white/70 font-medium">{s.name}</span>
                      </div>
                      {s.email && <div className="text-[11px] text-blue-400/60 font-['JetBrains_Mono'] truncate">{s.email}</div>}
                      {s.phone && <div className="text-[11px] text-white/25 font-['JetBrains_Mono']">{s.phone}</div>}
                    </div>
                  ))}
                </div>
              </div>

              <Divider />

              {/* Contact */}
              <div>
                <div className="text-[10px] font-semibold text-white/25 uppercase tracking-[0.08em] mb-2.5">Contact</div>
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-[12px]">
                    <Mail size={11} className="text-white/25 flex-shrink-0" />
                    <span className="text-white/55 font-['JetBrains_Mono'] text-[11px] flex-1 truncate">{selected.email}</span>
                    <button className="text-white/20 hover:text-white/50 transition-colors flex-shrink-0"><Copy size={10} /></button>
                  </div>
                  {selected.phone && (
                    <div className="flex items-center gap-2 text-[12px]">
                      <Phone size={11} className="text-white/25 flex-shrink-0" />
                      <span className="text-white/55 font-['JetBrains_Mono'] text-[11px]">{selected.phone}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2 text-[12px]">
                    <Globe size={11} className="text-white/25 flex-shrink-0" />
                    <a href={selected.athleticsUrl} className="text-white/40 text-[11px] hover:text-white/70 transition-colors truncate" target="_blank" rel="noopener noreferrer">
                      {selected.athleticsUrl.replace("https://", "")}
                    </a>
                  </div>
                </div>
              </div>

              {selected.notes && (
                <>
                  <Divider />
                  <div>
                    <div className="text-[10px] font-semibold text-white/25 uppercase tracking-[0.08em] mb-2">Notes</div>
                    <p className="text-[12px] text-white/55 leading-relaxed bg-white/3 rounded-lg p-3 border border-white/5">{selected.notes}</p>
                  </div>
                </>
              )}

              {selected.lastContact && (
                <div className="flex items-center gap-2 text-[11px] text-white/25 font-['JetBrains_Mono']">
                  <Clock size={11} />
                  Last contact: {selected.lastContact}
                </div>
              )}
            </div>
          </div>

          <div className="p-4 border-t border-white/6 flex gap-2">
            <Button variant="primary" size="sm" className="flex-1 justify-center" onClick={() => onSendEmail?.(selected)}><Send size={12} /> Send Email</Button>
            {selected.recruitingUrl && (
              <Button variant="outline" size="sm"><ExternalLink size={12} /></Button>
            )}
          </div>
        </div>
      )}

      {/* Add Program Modal */}
      {showAddModal && (
        <AddProgramModal
          onClose={() => setShowAddModal(false)}
          onSave={handleAddProgram}
        />
      )}

      {/* Import Result Toast */}
      {importResult && (
        <ImportToast
          added={importResult.added}
          skipped={importResult.skipped}
          onClose={() => setImportResult(null)}
        />
      )}
    </div>
  );
}

export default CoachesPage;
