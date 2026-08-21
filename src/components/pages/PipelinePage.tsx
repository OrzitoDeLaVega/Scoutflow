import { useState } from "react";
import { ChevronUp, ChevronDown, Clock } from "lucide-react";
import type { Coach, CRMStage } from "../../types";
import { loadCoaches, saveCoaches } from "../../lib/storage";
import { CRM_STAGES, STAGE_CONFIG } from "../../constants";
import { cn } from "../../lib/utils";
import Chip from "../ui/Chip";
import Button from "../ui/Button";
import Card from "../ui/Card";

function PipelinePage({ coaches: propCoaches }: { coaches: Coach[] }) {
  const [coaches, setCoaches] = useState(propCoaches);

  const move = (id: string, dir: 1 | -1) => {
    setCoaches(prev => prev.map(c => {
      if (c.id !== id) return c;
      const idx = CRM_STAGES.indexOf(c.stage);
      const next = CRM_STAGES[Math.max(0, Math.min(CRM_STAGES.length - 1, idx + dir))];
      return { ...c, stage: next };
    }));
  };

  return (
    <div className="h-full overflow-x-auto p-4">
      <div className="flex gap-3 h-full min-w-max">
        {CRM_STAGES.map(stage => {
          const stageCoaches = coaches.filter(c => c.stage === stage);
          const cfg = STAGE_CONFIG[stage];
          return (
            <div key={stage} className="w-56 flex flex-col gap-2 flex-shrink-0">
              <div className="flex items-center justify-between px-1 py-1">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: cfg.dot }} />
                  <span className="text-xs font-medium text-white/60">{stage}</span>
                </div>
                <span className="text-[10px] font-['JetBrains_Mono'] text-white/25">{stageCoaches.length}</span>
              </div>

              <div className="flex-1 flex flex-col gap-2 min-h-[40px]">
                {stageCoaches.map(c => (
                  <Card key={c.id} hover className="p-3 group cursor-default">
                    <div className="flex items-start justify-between gap-1 mb-2">
                      <div className="flex-1 min-w-0">
                        <div className="text-[12px] font-medium text-white/85 truncate">{c.school}</div>
                        <div className="text-[10px] text-white/30 mt-0.5 truncate">{c.headCoach}</div>
                      </div>
                      <div className="flex flex-col gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                        <button onClick={() => move(c.id, -1)} disabled={c.stage === CRM_STAGES[0]}
                          className="w-5 h-5 flex items-center justify-center rounded bg-white/6 hover:bg-white/12 text-white/40 hover:text-white disabled:opacity-20 transition-all">
                          <ChevronUp size={10} />
                        </button>
                        <button onClick={() => move(c.id, 1)} disabled={c.stage === CRM_STAGES[CRM_STAGES.length - 1]}
                          className="w-5 h-5 flex items-center justify-center rounded bg-white/6 hover:bg-white/12 text-white/40 hover:text-white disabled:opacity-20 transition-all">
                          <ChevronDown size={10} />
                        </button>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <Chip variant="ghost" size="xs">{c.division.replace("NCAA ", "").replace("NJCAA ", "JC ")}</Chip>
                      {c.scholarshipLevel === "Full" && <Chip variant="green" size="xs">Full</Chip>}
                    </div>
                    {c.notes && <p className="text-[10px] text-white/30 mt-2 line-clamp-2 leading-relaxed">{c.notes}</p>}
                    {c.lastContact && (
                      <div className="flex items-center gap-1 mt-2 text-[9px] text-white/20 font-['JetBrains_Mono']">
                        <Clock size={9} />
                        {c.lastContact}
                      </div>
                    )}
                  </Card>
                ))}
                {stageCoaches.length === 0 && (
                  <div className="border border-dashed border-white/6 rounded-xl h-16 flex items-center justify-center">
                    <span className="text-[10px] text-white/15">Empty</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default PipelinePage;
