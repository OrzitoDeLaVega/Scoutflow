import { useState } from "react";
import { Target } from "lucide-react";
import { register, login } from "../../services/auth";
import { cn } from "../../lib/utils";

export default function LoginPage({ onLogin }: { onLogin: () => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isRegister, setIsRegister] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    await new Promise(r => setTimeout(r, 300));
    setLoading(false);
    if (isRegister) {
      const ok = register(email, password);
      if (!ok) { setError("An account with this email already exists"); return; }
    } else {
      const ok = login(email, password);
      if (!ok) { setError("Invalid email or password"); return; }
    }
    onLogin();
  };
  return (
    <div className="min-h-screen bg-[#0b0b0f] text-[#f2f2f7] flex items-center justify-center p-4" style={{ fontFamily: "'Inter', sans-serif" }}>
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-violet-600/4 rounded-full blur-[120px]" />
        <div className="absolute bottom-0 right-0 w-[400px] h-[300px] bg-blue-600/3 rounded-full blur-[100px]" />
      </div>
      <div className="relative w-full max-w-sm">
        <div className="flex items-center gap-3 justify-center mb-8">
          <div className="w-8 h-8 rounded-md bg-white flex items-center justify-center"><Target size={16} className="text-[#0b0b0f]" /></div>
          <span className="text-xl font-bold text-white font-['Plus_Jakarta_Sans']">ScoutFlow</span>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4 bg-[#111118] border border-white/10 rounded-2xl p-6 shadow-2xl">
          <h2 className="text-base font-semibold text-white font-['Plus_Jakarta_Sans']">{isRegister ? "Create Account" : "Sign In"}</h2>
          <p className="text-xs text-white/40 -mt-2">{isRegister ? "Create your recruiting CRM account" : "Sign in to your recruiting CRM"}</p>
          <div>
            <label className="block text-xs text-white/40 mb-1">Email</label>
            <input value={email} onChange={e => setEmail(e.target.value)} type="email" required placeholder="you@example.com"
              className="w-full bg-white/4 border border-white/8 rounded-lg px-3 py-2 text-sm text-white placeholder-white/25 outline-none focus:border-white/22 transition-colors" />
          </div>
          <div>
            <label className="block text-xs text-white/40 mb-1">Password</label>
            <input value={password} onChange={e => setPassword(e.target.value)} type="password" required placeholder="At least 6 characters" minLength={6}
              className="w-full bg-white/4 border border-white/8 rounded-lg px-3 py-2 text-sm text-white placeholder-white/25 outline-none focus:border-white/22 transition-colors" />
          </div>
          {error && <div className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">{error}</div>}
          <button type="submit" disabled={loading}
            className="w-full bg-white text-[#0b0b0f] rounded-lg py-2.5 text-sm font-semibold hover:bg-white/90 active:scale-[0.98] transition-all disabled:opacity-50">
            {loading ? "Please wait..." : isRegister ? "Create Account" : "Sign In"}
          </button>
          <div className="text-center text-xs text-white/30">
            {isRegister ? "Already have an account?" : "Don't have an account?"}{" "}
            <button type="button" onClick={() => { setIsRegister(!isRegister); setError(""); }} className="text-violet-400 hover:text-violet-300 transition-colors underline underline-offset-2">
              {isRegister ? "Sign in" : "Register"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
