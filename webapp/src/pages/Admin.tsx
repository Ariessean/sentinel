import { useState } from "react";
import { motion } from "motion/react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { isSupabaseConfigured, SUPABASE_PROJECT_URL } from "@/lib/supabase";
import { Settings2, Database, Key, Globe, Bell, Shield, RefreshCw, ExternalLink, CheckCircle2, XCircle, AlertTriangle, Server, Cpu, HardDrive } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const stagger = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.05, delayChildren: 0.1 } } };
const fadeUp = { hidden: { opacity: 0, y: 14, filter: "blur(4px)" }, visible: { opacity: 1, y: 0, filter: "blur(0px)", transition: { type: "spring" as const, stiffness: 180, damping: 22 } } };

interface HealthItem { label: string; status: "ok" | "error" | "warning"; detail: string; }

export default function Admin() {
  const [samApiKey, setSamApiKey] = useState("");
  const [openaiKey, setOpenaiKey] = useState("");
  const [notifications, setNotifications] = useState(true);
  const [autoIngest, setAutoIngest] = useState(false);
  const [aiMatch, setAiMatch] = useState(true);

  const health: HealthItem[] = [
    { label: "Supabase", status: isSupabaseConfigured ? "ok" : "error", detail: isSupabaseConfigured ? `Connected to ${SUPABASE_PROJECT_URL}` : "Not connected \u2014 anon key missing" },
    { label: "Backend API", status: "ok", detail: "Hono server running on port 3000" },
    { label: "SAM.gov Proxy", status: "ok", detail: "Proxy routes mounted at /api/sam/*" },
    { label: "OpenAI", status: "warning", detail: "Key present but untested \u2014 verify in Agent Logs" },
  ];

  const HEALTH_STYLE = { ok: { color: "#10B981", icon: CheckCircle2 }, error: { color: "#EF4444", icon: XCircle }, warning: { color: "#F59E0B", icon: AlertTriangle } };

  return (
    <motion.div className="space-y-5" variants={stagger} initial="hidden" animate="visible">
      <motion.div variants={fadeUp}>
        <PageHeader
          eyebrow="Module 10 \u00b7 System"
          title="Admin"
          description="Platform configuration, integration health, and system diagnostics."
          actions={
            <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
              <Button size="sm" className="gap-2 bg-[#38BDF8] hover:bg-[#7DD3FC] text-[#080C14] font-semibold" onClick={() => toast.success("Settings saved")}>
                <Settings2 className="h-3.5 w-3.5" /> Save settings
              </Button>
            </motion.div>
          }
        />
      </motion.div>

      <motion.div variants={fadeUp} className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 space-y-4">
          {/* System Health */}
          <div className="glass rounded-xl p-5">
            <div className="flex items-center gap-2 mb-4">
              <Server className="h-4 w-4 text-primary" />
              <h3 className="font-display text-sm font-semibold text-foreground">System Health</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {health.map((h) => {
                const hs = HEALTH_STYLE[h.status];
                const Icon = hs.icon;
                return (
                  <motion.div key={h.label} whileHover={{ borderColor: "rgba(99,179,237,0.35)" }}
                    className="flex items-start gap-3 rounded-lg border border-border/50 bg-[rgba(255,255,255,0.02)] p-3">
                    <Icon className="h-4 w-4 mt-0.5 shrink-0" style={{ color: hs.color }} />
                    <div>
                      <p className="text-xs font-medium text-foreground">{h.label}</p>
                      <p className="text-[10px] text-[#475569]">{h.detail}</p>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>

          {/* API Keys */}
          <div className="glass rounded-xl p-5">
            <div className="flex items-center gap-2 mb-4">
              <Key className="h-4 w-4 text-[#F59E0B]" />
              <h3 className="font-display text-sm font-semibold text-foreground">API Keys</h3>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-wider text-[#475569] mb-1.5">SAM.gov API Key</label>
                <Input type="password" value={samApiKey} onChange={(e) => setSamApiKey(e.target.value)} placeholder="Enter your SAM.gov API key..."
                  className="bg-[rgba(255,255,255,0.03)] border-border/50 text-foreground placeholder:text-muted-foreground/60 font-mono text-xs focus:border-[rgba(56,189,248,0.35)]" />
                <p className="text-[10px] text-[#475569]/60 mt-1">Register at sam.gov/profile for an API key.</p>
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-wider text-[#475569] mb-1.5">OpenAI API Key</label>
                <Input type="password" value={openaiKey} onChange={(e) => setOpenaiKey(e.target.value)} placeholder="sk-proj-..."
                  className="bg-[rgba(255,255,255,0.03)] border-border/50 text-foreground placeholder:text-muted-foreground/60 font-mono text-xs focus:border-[rgba(56,189,248,0.35)]" />
                <p className="text-[10px] text-[#475569]/60 mt-1">Used for AI match scoring, proposal drafting, and agent runs.</p>
              </div>
            </div>
          </div>

          {/* Feature Toggles */}
          <div className="glass rounded-xl p-5">
            <div className="flex items-center gap-2 mb-4">
              <Cpu className="h-4 w-4 text-[#A78BFA]" />
              <h3 className="font-display text-sm font-semibold text-foreground">Feature Toggles</h3>
            </div>
            <div className="space-y-4">
              <ToggleRow label="Email & Slack notifications" description="Get alerts for deadlines, approvals, and new opportunities" checked={notifications} onChange={setNotifications} />
              <ToggleRow label="Auto-ingest from SAM.gov" description="Automatically pull new opportunities every 6 hours" checked={autoIngest} onChange={setAutoIngest} />
              <ToggleRow label="AI match scoring" description="Score new opportunities against your company profile" checked={aiMatch} onChange={setAiMatch} />
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-4">
          {/* Quick Links */}
          <div className="glass rounded-xl p-5">
            <div className="flex items-center gap-2 mb-4">
              <Globe className="h-4 w-4 text-primary" />
              <h3 className="font-display text-sm font-semibold text-foreground">Quick Links</h3>
            </div>
            <div className="space-y-2">
              {[
                { label: "Supabase Dashboard", href: SUPABASE_PROJECT_URL ? `${SUPABASE_PROJECT_URL}/project/default` : "#" },
                { label: "SAM.gov", href: "https://sam.gov" },
                { label: "api.sam.gov Docs", href: "https://open.gsa.gov/api/sam-api/" },
                { label: "Backend Health", href: "/api/health" },
              ].map((link) => (
                <a key={link.label} href={link.href} target="_blank" rel="noopener noreferrer"
                  className="flex items-center justify-between rounded-lg border border-border/50 bg-[rgba(255,255,255,0.02)] p-2.5 text-xs text-muted-foreground hover:bg-[rgba(56,189,248,0.04)] hover:text-foreground transition">
                  <span>{link.label}</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              ))}
            </div>
          </div>

          {/* Environment Info */}
          <div className="glass rounded-xl p-5">
            <div className="flex items-center gap-2 mb-4">
              <HardDrive className="h-4 w-4 text-[#10B981]" />
              <h3 className="font-display text-sm font-semibold text-foreground">Environment</h3>
            </div>
            <div className="space-y-2 font-mono text-[11px]">
              <InfoRow label="Runtime" value="Bun + Vite" />
              <InfoRow label="Frontend" value="React 18 + Tailwind" />
              <InfoRow label="Backend" value="Hono (port 3000)" />
              <InfoRow label="Database" value={isSupabaseConfigured ? "Supabase \u2705" : "Supabase \u274c"} />
              <InfoRow label="Auth" value="Supabase Auth" />
              <InfoRow label="Mode" value={isSupabaseConfigured ? "LIVE" : "DEMO"} />
            </div>
          </div>

          {/* Danger Zone */}
          <div className="glass rounded-xl p-5 border border-[rgba(239,68,68,0.2)]">
            <div className="flex items-center gap-2 mb-4">
              <Shield className="h-4 w-4 text-[#EF4444]" />
              <h3 className="font-display text-sm font-semibold text-[#EF4444]">Danger Zone</h3>
            </div>
            <div className="space-y-2">
              <Button variant="outline" size="sm" className="w-full justify-start gap-2 text-[#F59E0B] border-[rgba(245,158,11,0.2)] hover:bg-[rgba(245,158,11,0.08)]">
                <RefreshCw className="h-3.5 w-3.5" /> Reset demo data
              </Button>
              <Button variant="outline" size="sm" className="w-full justify-start gap-2 text-[#EF4444] border-[rgba(239,68,68,0.2)] hover:bg-[rgba(239,68,68,0.08)]">
                <XCircle className="h-3.5 w-3.5" /> Purge all data
              </Button>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

function ToggleRow({ label, description, checked, onChange }: { label: string; description: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between">
      <div>
        <p className="text-xs font-medium text-foreground">{label}</p>
        <p className="text-[10px] text-[#475569]">{description}</p>
      </div>
      <Switch checked={checked} onCheckedChange={onChange} />
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-[#475569]">{label}</span>
      <span className="text-foreground">{value}</span>
    </div>
  );
}
