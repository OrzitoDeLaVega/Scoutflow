import { useState, useEffect } from "react";
import { cn } from "../../lib/utils";
import { CheckCircle, XCircle } from "lucide-react";

interface ToastMsg {
  msg: string;
  type: "success" | "error";
}

let _toast: ((m: ToastMsg) => void) | null = null;

function pushToast(msg: string, type: "success" | "error" = "success") {
  if (_toast) _toast({ msg, type });
}

function ToastBar() {
  const [toast, setToast] = useState<ToastMsg | null>(null);
  const [hiding, setHiding] = useState(false);
  useEffect(() => { _toast = (m) => { setToast(m); setHiding(false); }; return () => { _toast = null; }; }, []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => { setHiding(true); setTimeout(() => setToast(null), 300); }, 3500);
    return () => clearTimeout(t);
  }, [toast]);
  if (!toast) return null;
  return (
    <div className={cn("fixed bottom-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-2xl border shadow-2xl backdrop-blur-xl",
      hiding ? "animate-slide-out" : "animate-slide-in",
      toast.type === "success" ? "bg-emerald-900/50 border-emerald-500/30" : "bg-red-900/50 border-red-500/30")}>
      {toast.type === "success" ? <CheckCircle size={16} className="text-emerald-400" /> : <XCircle size={16} className="text-red-400" />}
      <span className="text-sm text-white/90">{toast.msg}</span>
    </div>
  );
}

export { ToastBar, pushToast };
export type { ToastMsg };
