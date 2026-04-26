import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Shield, Mail, Lock, Eye, EyeOff, Loader2, AlertCircle, Fingerprint } from "lucide-react";
import { cn } from "@/lib/utils";

const fadeUp = { hidden: { opacity: 0, y: 20, filter: "blur(6px)" }, visible: { opacity: 1, y: 0, filter: "blur(0px)", transition: { type: "spring" as const, stiffness: 160, damping: 20 } } };

export default function Login() {
  const { signIn, signUp } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setError(null); setLoading(true);
    let result: { error: string | null };
    if (mode === "signin") { result = await signIn(email, password); } else { result = await signUp(email, password, fullName); }
    setLoading(false);
    if (result.error) { setError(result.error); } else {
      if (mode === "signup") { setError(null); setMode("signin"); setError("Account created. Check your email to confirm, then sign in."); } else { navigate("/"); }
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-4" style={{ background: "radial-gradient(ellipse at 50% 30%, rgba(56,189,248,0.06) 0%, #080C14 70%)" }}>
      <motion.div className="w-full max-w-md" variants={{ hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.1, delayChildren: 0.15 } } }} initial="hidden" animate="visible">
        {/* Logo */}
        <motion.div variants={fadeUp} className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-gradient-to-br from-[#38BDF8] to-[#6366F1] ring-1 ring-[rgba(255,255,255,0.1)] shadow-lg shadow-[rgba(56,189,248,0.2)]">
            <Shield className="h-7 w-7 text-white" />
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#F0F6FF]">SENTINEL</h1>
          <p className="font-mono text-[10px] uppercase tracking-[0.25em] text-[#475569] mt-1">Federal Procurement Command</p>
        </motion.div>

        {/* Auth card */}
        <motion.div variants={fadeUp} className="glass rounded-2xl p-8">
          <h2 className="text-lg font-semibold mb-1 text-[#F0F6FF]">{mode === "signin" ? "Welcome back" : "Create account"}</h2>
          <p className="text-sm text-[#94A3B8] mb-6">{mode === "signin" ? "Sign in to access your command dashboard." : "Register for Sentinel access."}</p>

          {error && (
            <div className={cn("flex items-start gap-2 rounded-lg border px-4 py-3 text-sm mb-4",
              error.includes("created") ? "border-[rgba(16,185,129,0.3)] bg-[rgba(16,185,129,0.08)] text-[#10B981]" : "border-[rgba(239,68,68,0.3)] bg-[rgba(239,68,68,0.08)] text-[#EF4444]")}>
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" /> <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "signup" && (
              <div>
                <label className="block text-[11px] font-mono uppercase tracking-wider text-[#475569] mb-1.5">Full Name</label>
                <div className="relative">
                  <Fingerprint className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#475569]" />
                  <Input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Your full name" required
                    className="pl-10 bg-[rgba(255,255,255,0.03)] border-[rgba(255,255,255,0.07)] text-[#F0F6FF] placeholder:text-[#475569] focus:border-[rgba(56,189,248,0.35)]" />
                </div>
              </div>
            )}
            <div>
              <label className="block text-[11px] font-mono uppercase tracking-wider text-[#475569] mb-1.5">Email</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#475569]" />
                <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="operator@agency.gov" required
                  className="pl-10 bg-[rgba(255,255,255,0.03)] border-[rgba(255,255,255,0.07)] text-[#F0F6FF] placeholder:text-[#475569] focus:border-[rgba(56,189,248,0.35)]" />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-mono uppercase tracking-wider text-[#475569] mb-1.5">Password</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#475569]" />
                <Input type={showPw ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022" required minLength={6}
                  className="pl-10 pr-10 bg-[rgba(255,255,255,0.03)] border-[rgba(255,255,255,0.07)] text-[#F0F6FF] placeholder:text-[#475569] focus:border-[rgba(56,189,248,0.35)]" />
                <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#475569] hover:text-[#F0F6FF]">
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <motion.div whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }}>
              <Button type="submit" className="w-full gap-2 bg-[#38BDF8] hover:bg-[#7DD3FC] text-[#080C14] font-semibold" disabled={loading}>
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Shield className="h-4 w-4" />}
                {mode === "signin" ? "Sign In" : "Create Account"}
              </Button>
            </motion.div>
          </form>

          <div className="mt-6 text-center">
            <button onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setError(null); }}
              className="text-sm text-[#38BDF8] hover:text-[#7DD3FC] transition">
              {mode === "signin" ? "Need an account? Register" : "Already have access? Sign in"}
            </button>
          </div>
        </motion.div>

        <motion.p variants={fadeUp} className="mt-6 text-center text-[10px] font-mono text-[#475569]/50 uppercase tracking-wider">
          Sentinel Command \u00b7 Classified Access Portal
        </motion.p>
      </motion.div>
    </div>
  );
}
