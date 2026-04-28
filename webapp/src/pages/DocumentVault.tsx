import { useState } from "react";
import { motion } from "motion/react";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FileText, FolderLock, Cloud, ShieldCheck, FileBox, Building2, Download, Eye, Link2, Search, Upload } from "lucide-react";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";
import { UploadModal } from "@/components/modals/UploadModal";

const stagger = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.04, delayChildren: 0.1 } } };
const fadeUp = { hidden: { opacity: 0, y: 14, filter: "blur(4px)" }, visible: { opacity: 1, y: 0, filter: "blur(0px)", transition: { type: "spring" as const, stiffness: 180, damping: 22 } } };

interface BucketDef { id: string; name: string; icon: LucideIcon; fileCount: number; totalBytes: string; lastUpdated: string; description: string; color: string; }

const BUCKETS: BucketDef[] = [
  { id: "proposal-drafts", name: "Proposal Drafts", icon: FileText, fileCount: 47, totalBytes: "284 MB", lastUpdated: "12 min ago", description: "Working drafts, redlines, version history", color: "#38BDF8" },
  { id: "final-proposals", name: "Final Proposals", icon: ShieldCheck, fileCount: 23, totalBytes: "1.4 GB", lastUpdated: "3 hours ago", description: "Locked, submitted volumes", color: "#10B981" },
  { id: "sam-attachments", name: "SAM Attachments", icon: Cloud, fileCount: 412, totalBytes: "3.8 GB", lastUpdated: "8 min ago", description: "Solicitation packages, amendments, Q&A", color: "#3B82F6" },
  { id: "parsed-documents", name: "Parsed Documents", icon: FileBox, fileCount: 188, totalBytes: "92 MB", lastUpdated: "2 min ago", description: "AI-extracted Section L/M, attachments", color: "#A78BFA" },
  { id: "company-documents", name: "Company Documents", icon: Building2, fileCount: 64, totalBytes: "412 MB", lastUpdated: "yesterday", description: "Capability statements, financials, certs", color: "#F59E0B" },
  { id: "compliance-documents", name: "Compliance Documents", icon: FolderLock, fileCount: 31, totalBytes: "186 MB", lastUpdated: "4 days ago", description: "FAR/DFARS, CMMC, FedRAMP evidence", color: "#EF4444" },
  { id: "exports", name: "Exports", icon: Download, fileCount: 9, totalBytes: "38 MB", lastUpdated: "32 min ago", description: "Compiled briefs, PDFs, board reports", color: "#94A3B8" },
];

interface FileEntry { name: string; type: string; size: string; date: string; status: "indexed" | "parsing" | "locked" | "pending"; link?: string; bucket: string; }

const FILES: FileEntry[] = [
  { name: "W912DY-26-R-0042 Section L.pdf", type: "PDF", size: "4.2 MB", date: "Apr 24, 14:08", status: "indexed", link: "APT Detection", bucket: "sam-attachments" },
  { name: "Maritime Phase III \u2014 Vol I Tech v7.docx", type: "DOCX", size: "1.8 MB", date: "Apr 25, 09:21", status: "parsing", link: "Maritime III", bucket: "proposal-drafts" },
  { name: "Past Performance \u2014 AFRL Software Factory.pdf", type: "PDF", size: "612 KB", date: "Apr 22, 16:11", status: "indexed", link: "Tactical Edge III", bucket: "company-documents" },
  { name: "FedRAMP-High SSP Excerpt.docx", type: "DOCX", size: "3.4 MB", date: "Apr 20, 11:42", status: "locked", link: "NIH Genomic", bucket: "compliance-documents" },
  { name: "USCG MDA Final Submission.zip", type: "ZIP", size: "82 MB", date: "Apr 24, 18:00", status: "locked", link: "USCG MDA", bucket: "final-proposals" },
  { name: "Q1 Pipeline Report.pdf", type: "PDF", size: "2.1 MB", date: "Apr 25, 06:30", status: "indexed", bucket: "exports" },
  { name: "Section M attachment B.pdf", type: "PDF", size: "640 KB", date: "Apr 23, 22:14", status: "parsing", link: "APT Detection", bucket: "parsed-documents" },
];

const STATUS_STYLE: Record<FileEntry["status"], { color: string; bg: string }> = {
  indexed: { color: "#10B981", bg: "rgba(16,185,129,0.10)" },
  parsing: { color: "#38BDF8", bg: "rgba(56,189,248,0.10)" },
  locked: { color: "#A78BFA", bg: "rgba(167,139,250,0.10)" },
  pending: { color: "#F59E0B", bg: "rgba(245,158,11,0.10)" },
};

export default function DocumentVault() {
  const [selected, setSelected] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [uploadOpen, setUploadOpen] = useState(false);
  const visible = FILES.filter((f) => (!selected || f.bucket === selected) && (!search || f.name.toLowerCase().includes(search.toLowerCase())));

  return (
    <motion.div className="space-y-5" variants={stagger} initial="hidden" animate="visible">
      <motion.div variants={fadeUp}>
        <PageHeader
          eyebrow="Module 06 \u00b7 Vault"
          title="Document Vault"
          description="Storage, indexing, and AI parsing across all proposal artifacts."
          actions={
            <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
              <Button size="sm" className="gap-2 bg-[#38BDF8] hover:bg-[#7DD3FC] text-[#080C14] font-semibold" onClick={() => setUploadOpen(true)}>
                <Upload className="h-3.5 w-3.5" /> Upload
              </Button>
            </motion.div>
          }
        />
      </motion.div>

      <motion.div variants={fadeUp} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-3">
        {BUCKETS.map((b) => {
          const Icon = b.icon;
          const isSel = selected === b.id;
          return (
            <motion.button
              key={b.id}
              whileHover={{ y: -3, boxShadow: `0 8px 30px -12px ${b.color}40` }}
              onClick={() => setSelected(isSel ? null : b.id)}
              className={cn(
                "relative overflow-hidden rounded-xl p-4 text-left border transition-all",
                isSel ? "border-[rgba(56,189,248,0.35)] bg-[rgba(56,189,248,0.06)]" : "border-border/50 bg-[rgba(13,20,33,0.4)]"
              )}
            >
              <div className="absolute top-0 left-0 w-16 h-16 opacity-15 pointer-events-none" style={{ background: `radial-gradient(circle at top left, ${b.color}, transparent 70%)` }} />
              <div className="flex items-center justify-between">
                <Icon className="h-5 w-5" style={{ color: b.color }} />
                <span className="font-mono text-[11px] text-muted-foreground">{b.fileCount}</span>
              </div>
              <div className="mt-3 font-display text-sm font-semibold text-foreground">{b.name}</div>
              <div className="mt-1 line-clamp-2 text-[11px] text-[#475569]">{b.description}</div>
              <div className="mt-3 flex items-center justify-between font-mono text-[10px] text-[#475569]">
                <span>{b.totalBytes}</span>
                <span>{b.lastUpdated}</span>
              </div>
            </motion.button>
          );
        })}
      </motion.div>

      <motion.div variants={fadeUp} className="glass rounded-xl p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between mb-4">
          <div className="flex items-center gap-3">
            <h3 className="font-display text-sm font-semibold text-foreground">
              {selected ? BUCKETS.find((b) => b.id === selected)?.name : "All files"}
            </h3>
            <span className="font-mono text-[11px] text-[#475569]">{visible.length} items</span>
          </div>
          <div className="relative max-w-sm w-full">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#475569]" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search files..."
              className="pl-10 bg-[rgba(255,255,255,0.03)] border-border/50 text-foreground placeholder:text-muted-foreground/60 focus:border-[rgba(56,189,248,0.35)]" />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border/50 text-left font-mono text-[10px] uppercase tracking-[0.14em] text-[#475569]">
                <th className="px-3 py-2.5">File</th>
                <th className="px-3 py-2.5">Type</th>
                <th className="px-3 py-2.5">Size</th>
                <th className="px-3 py-2.5 hidden md:table-cell">Date</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5 hidden lg:table-cell">Linked</th>
                <th className="px-3 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((f) => {
                const st = STATUS_STYLE[f.status];
                return (
                  <tr key={f.name} className="border-b border-border/30 hover:bg-[rgba(56,189,248,0.03)] transition-colors">
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2">
                        <FileText className="h-3.5 w-3.5 text-primary" />
                        <span className="truncate font-medium text-foreground">{f.name}</span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 font-mono text-[11px] text-muted-foreground">{f.type}</td>
                    <td className="px-3 py-2.5 font-mono text-[11px] text-muted-foreground">{f.size}</td>
                    <td className="px-3 py-2.5 hidden md:table-cell font-mono text-[11px] text-[#475569]">{f.date}</td>
                    <td className="px-3 py-2.5">
                      <span className="inline-flex rounded-md px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider ring-1"
                        style={{ background: st.bg, color: st.color, borderColor: st.color + "30" }}>
                        {f.status}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 hidden lg:table-cell text-[11px] text-[#475569]">
                      {f.link ? <span className="inline-flex items-center gap-1"><Link2 className="h-3 w-3 text-primary" /> {f.link}</span> : "\u2014"}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <div className="flex justify-end gap-1">
                        <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-[#475569] hover:text-foreground hover:bg-foreground/[0.04]"><Eye className="h-3.5 w-3.5" /></Button>
                        <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-[#475569] hover:text-foreground hover:bg-foreground/[0.04]"><Download className="h-3.5 w-3.5" /></Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </motion.div>
      <UploadModal open={uploadOpen} onClose={() => setUploadOpen(false)} />
    </motion.div>
  );
}
