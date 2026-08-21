import { CheckCircle, X } from "lucide-react";

function ImportToast({ added, skipped, onClose }: { added: number; skipped: number; onClose: () => void }) {
  return (
    <div className="fixed bottom-5 right-5 z-50 flex items-start gap-3 px-4 py-3 rounded-xl border border-white/12 bg-[#111118] shadow-2xl max-w-sm">
      <CheckCircle size={16} className="text-emerald-400 mt-0.5 flex-shrink-0" />
      <div className="flex-1 min-w-0">
        <div className="text-sm font-medium text-white">CSV imported</div>
        <div className="text-xs text-white/45 mt-0.5">
          {added} program{added !== 1 ? "s" : ""} added
          {skipped > 0 && `, ${skipped} duplicate${skipped !== 1 ? "s" : ""} skipped`}
        </div>
      </div>
      <button onClick={onClose} className="text-white/25 hover:text-white/60 flex-shrink-0"><X size={13} /></button>
    </div>
  );
}

export default ImportToast;
