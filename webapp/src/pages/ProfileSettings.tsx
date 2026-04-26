import { useState, useRef, useCallback, useEffect } from "react";
import { motion } from "motion/react";
import { useAuth, type Profile } from "@/contexts/AuthContext";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Save, Upload, Camera, User, Building2, Shield, Bell, Lock, Loader2, Check, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

const stagger = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.06, delayChildren: 0.1 } } };
const fadeUp = { hidden: { opacity: 0, y: 14, filter: "blur(4px)" }, visible: { opacity: 1, y: 0, filter: "blur(0px)", transition: { type: "spring" as const, stiffness: 180, damping: 22 } } };

function getInitials(name: string | null | undefined, email: string | null | undefined): string {
  if (name?.trim()) return name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  if (email) return email[0].toUpperCase();
  return "?";
}

export default function ProfileSettings() {
  const { user, profile, updateProfile, uploadAvatar } = useAuth();
  const fileRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState<Partial<Profile>>({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [toastMsg, setToastMsg] = useState<{ type: "success" | "error"; msg: string } | null>(null);

  useEffect(() => {
    if (profile) {
      setForm({
        full_name: profile.full_name || "", phone: profile.phone || "", job_title: profile.job_title || "",
        company_name: profile.company_name || "", department: profile.department || "",
        timezone: profile.timezone || "America/Los_Angeles",
        email_notifications: profile.email_notifications ?? true, in_app_notifications: profile.in_app_notifications ?? true,
        opportunity_alerts: profile.opportunity_alerts ?? true, proposal_alerts: profile.proposal_alerts ?? true,
        approval_alerts: profile.approval_alerts ?? true, system_alerts: profile.system_alerts ?? true,
      });
    }
  }, [profile]);

  const update = (key: string, value: unknown) => setForm((prev) => ({ ...prev, [key]: value }));

  const handleSave = async () => {
    setSaving(true); setToastMsg(null);
    const { error } = await updateProfile(form); setSaving(false);
    setToastMsg(error ? { type: "error", msg: error } : { type: "success", msg: "Profile updated successfully." });
    setTimeout(() => setToastMsg(null), 4000);
  };

  const handleAvatarUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    setUploading(true); setToastMsg(null);
    const { error } = await uploadAvatar(file); setUploading(false);
    setToastMsg(error ? { type: "error", msg: error } : { type: "success", msg: "Avatar updated." });
    setTimeout(() => setToastMsg(null), 4000);
  }, [uploadAvatar]);

  if (!user) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <Shield className="h-12 w-12 text-[#475569] mx-auto mb-4" />
          <h2 className="text-lg font-semibold mb-2 text-foreground">Authentication Required</h2>
          <p className="text-sm text-muted-foreground">Sign in to access profile settings.</p>
        </div>
      </div>
    );
  }

  return (
    <motion.div className="space-y-5 max-w-4xl" variants={stagger} initial="hidden" animate="visible">
      <motion.div variants={fadeUp}>
        <PageHeader
          eyebrow="Settings \u00b7 Profile"
          title="Profile & Settings"
          description="Manage your identity, organization info, notification preferences, and security."
          actions={
            <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
              <Button size="sm" className="gap-2 bg-[#38BDF8] hover:bg-[#7DD3FC] text-[#080C14] font-semibold" onClick={handleSave} disabled={saving}>
                {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />} Save Changes
              </Button>
            </motion.div>
          }
        />
      </motion.div>

      {toastMsg && (
        <motion.div variants={fadeUp} className={cn(
          "flex items-center gap-2 rounded-lg border px-4 py-3 text-sm",
          toastMsg.type === "success" ? "border-[rgba(16,185,129,0.3)] bg-[rgba(16,185,129,0.08)] text-[#10B981]" : "border-[rgba(239,68,68,0.3)] bg-[rgba(239,68,68,0.08)] text-[#EF4444]"
        )}>
          {toastMsg.type === "success" ? <Check className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />} {toastMsg.msg}
        </motion.div>
      )}

      {/* Profile Photo */}
      <motion.section variants={fadeUp} className="glass rounded-xl p-6">
        <SectionTitle icon={Camera} title="Profile Photo" />
        <div className="flex items-center gap-6 mt-4">
          <div className="relative group">
            <Avatar className="h-20 w-20">
              {profile?.avatar_url && <AvatarImage src={profile.avatar_url} />}
              <AvatarFallback className="bg-gradient-to-br from-[#38BDF8] to-[#6366F1] text-white font-display text-xl">
                {getInitials(profile?.full_name, user.email)}
              </AvatarFallback>
            </Avatar>
            <button onClick={() => fileRef.current?.click()}
              className="absolute inset-0 flex items-center justify-center rounded-full bg-black/50 opacity-0 group-hover:opacity-100 transition">
              {uploading ? <Loader2 className="h-5 w-5 text-white animate-spin" /> : <Upload className="h-5 w-5 text-white" />}
            </button>
            <input ref={fileRef} type="file" accept=".png,.jpg,.jpeg,.webp" className="hidden" onChange={handleAvatarUpload} />
          </div>
          <div>
            <Button variant="outline" size="sm" className="gap-2 border-border/50 text-muted-foreground hover:bg-foreground/[0.04]"
              onClick={() => fileRef.current?.click()} disabled={uploading}>
              <Upload className="h-3.5 w-3.5" /> {uploading ? "Uploading..." : "Upload photo"}
            </Button>
            <p className="text-[11px] text-[#475569] mt-2">PNG, JPG, or WebP. Max 5MB.</p>
          </div>
        </div>
      </motion.section>

      {/* Personal Information */}
      <motion.section variants={fadeUp} className="glass rounded-xl p-6">
        <SectionTitle icon={User} title="Personal Information" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
          <Field label="Full Name" value={form.full_name} onChange={(v) => update("full_name", v)} />
          <Field label="Email" value={user.email || ""} disabled hint="Managed by authentication" />
          <Field label="Phone" value={form.phone} onChange={(v) => update("phone", v)} placeholder="+1 (555) 000-0000" />
          <Field label="Timezone" value={form.timezone} onChange={(v) => update("timezone", v)} />
        </div>
      </motion.section>

      {/* Company */}
      <motion.section variants={fadeUp} className="glass rounded-xl p-6">
        <SectionTitle icon={Building2} title="Company / Organization" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
          <Field label="Company Name" value={form.company_name} onChange={(v) => update("company_name", v)} />
          <Field label="Department" value={form.department} onChange={(v) => update("department", v)} />
          <Field label="Job Title" value={form.job_title} onChange={(v) => update("job_title", v)} />
        </div>
      </motion.section>

      {/* Role & Access */}
      <motion.section variants={fadeUp} className="glass rounded-xl p-6">
        <SectionTitle icon={Shield} title="Role & Access" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
          <div>
            <label className="block text-[11px] font-mono uppercase tracking-wider text-[#475569] mb-1.5">Role</label>
            <div className="flex items-center gap-2 rounded-lg border border-border/50 bg-[rgba(255,255,255,0.03)] px-3 py-2.5 text-sm text-foreground">
              <Shield className="h-4 w-4 text-primary" /> <span className="capitalize">{profile?.role || "member"}</span>
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-mono uppercase tracking-wider text-[#475569] mb-1.5">Access Level</label>
            <div className="flex items-center gap-2 rounded-lg border border-border/50 bg-[rgba(255,255,255,0.03)] px-3 py-2.5 text-sm text-foreground">
              <Lock className="h-4 w-4 text-[#F59E0B]" /> <span className="capitalize">{profile?.access_level || "standard"}</span>
            </div>
          </div>
        </div>
        <p className="text-[11px] text-[#475569] mt-3">Role and access level are managed by your organization administrator.</p>
      </motion.section>

      {/* Notification Preferences */}
      <motion.section variants={fadeUp} className="glass rounded-xl p-6">
        <SectionTitle icon={Bell} title="Notification Preferences" />
        <div className="space-y-3 mt-4">
          <Toggle label="Email Notifications" desc="Receive notifications via email" checked={form.email_notifications ?? true} onChange={(v) => update("email_notifications", v)} />
          <Toggle label="In-App Notifications" desc="Show notification badges and popover" checked={form.in_app_notifications ?? true} onChange={(v) => update("in_app_notifications", v)} />
          <div className="border-t border-border/50 my-4" />
          <Toggle label="Opportunity Alerts" desc="New matched opportunities from SAM.gov" checked={form.opportunity_alerts ?? true} onChange={(v) => update("opportunity_alerts", v)} />
          <Toggle label="Proposal Alerts" desc="Proposal drafts, reviews, and deadlines" checked={form.proposal_alerts ?? true} onChange={(v) => update("proposal_alerts", v)} />
          <Toggle label="Approval Alerts" desc="Approval requests and decisions" checked={form.approval_alerts ?? true} onChange={(v) => update("approval_alerts", v)} />
          <Toggle label="System Alerts" desc="System health, agent runs, and data ingestion" checked={form.system_alerts ?? true} onChange={(v) => update("system_alerts", v)} />
        </div>
      </motion.section>

      {/* Security */}
      <motion.section variants={fadeUp} className="glass rounded-xl p-6">
        <SectionTitle icon={Lock} title="Security" />
        <div className="mt-4 space-y-4">
          <div>
            <p className="text-sm font-medium text-foreground">Password</p>
            <p className="text-[11px] text-[#475569] mt-1">Password changes are managed through Supabase authentication.</p>
            <Button variant="outline" size="sm" className="mt-3 gap-2 border-border/50 text-muted-foreground hover:bg-foreground/[0.04]">
              <Lock className="h-3.5 w-3.5" /> Request password reset
            </Button>
          </div>
          <div className="border-t border-border/50 pt-4">
            <p className="text-sm font-medium text-foreground">Sessions</p>
            <p className="text-[11px] text-[#475569] mt-1">
              User ID: <code className="text-[10px] font-mono bg-foreground/[0.04] text-primary px-1.5 py-0.5 rounded">{user.id}</code>
            </p>
            <p className="text-[11px] text-[#475569] mt-1">
              Last sign in: {user.last_sign_in_at ? new Date(user.last_sign_in_at).toLocaleString() : "\u2014"}
            </p>
          </div>
        </div>
      </motion.section>
    </motion.div>
  );
}

function SectionTitle({ icon: Icon, title }: { icon: typeof User; title: string }) {
  return (
    <div className="flex items-center gap-2">
      <Icon className="h-4 w-4 text-primary" />
      <h3 className="font-display text-base font-semibold text-foreground">{title}</h3>
    </div>
  );
}

function Field({ label, value, onChange, disabled, placeholder, hint }: { label: string; value?: string; onChange?: (v: string) => void; disabled?: boolean; placeholder?: string; hint?: string }) {
  return (
    <div>
      <label className="block text-[11px] font-mono uppercase tracking-wider text-[#475569] mb-1.5">{label}</label>
      <Input value={value || ""} onChange={(e) => onChange?.(e.target.value)} disabled={disabled} placeholder={placeholder}
        className={cn("bg-[rgba(255,255,255,0.03)] border-border/50 text-foreground placeholder:text-muted-foreground/60 text-sm focus:border-[rgba(56,189,248,0.35)]", disabled && "opacity-60 cursor-not-allowed")} />
      {hint && <p className="text-[10px] text-[#475569]/60 mt-1">{hint}</p>}
    </div>
  );
}

function Toggle({ label, desc, checked, onChange }: { label: string; desc: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm font-medium text-foreground">{label}</p>
        <p className="text-[11px] text-[#475569]">{desc}</p>
      </div>
      <button onClick={() => onChange(!checked)}
        className={cn("relative h-6 w-11 rounded-full transition-colors duration-200", checked ? "bg-[#38BDF8]" : "bg-[rgba(255,255,255,0.08)]")}>
        <span className={cn("absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-200", checked && "translate-x-5")} />
      </button>
    </div>
  );
}
