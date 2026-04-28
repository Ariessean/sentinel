import { useState, useCallback, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "motion/react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Upload, X, CheckCircle2, AlertTriangle, Loader2, FolderOpen, File, Cloud } from "lucide-react";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const BUCKET_OPTIONS = [
  { id: "proposal-drafts", label: "Proposal Drafts" },
  { id: "final-proposals", label: "Final Proposals" },
  { id: "sam-attachments", label: "SAM Attachments" },
  { id: "parsed-documents", label: "Parsed Documents" },
  { id: "company-documents", label: "Company Documents" },
  { id: "compliance-documents", label: "Compliance Documents" },
  { id: "exports", label: "Exports" },
];

type UploadPhase = "idle" | "uploading" | "done" | "error";

interface UploadFile {
  file: File;
  id: string;
  progress: number;
  phase: UploadPhase;
  error?: string;
  url?: string;
}

const backdrop = { hidden: { opacity: 0 }, visible: { opacity: 1 }, exit: { opacity: 0 } };
const modal = {
  hidden: { opacity: 0, scale: 0.95, y: 20, filter: "blur(4px)" },
  visible: { opacity: 1, scale: 1, y: 0, filter: "blur(0px)", transition: { type: "spring" as const, stiffness: 200, damping: 24 } },
  exit: { opacity: 0, scale: 0.97, y: 10, filter: "blur(4px)", transition: { duration: 0.15 } },
};

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function UploadModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [bucket, setBucket] = useState("company-documents");
  const [files, setFiles] = useState<UploadFile[]>([]);
  const [dragging, setDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const addFiles = useCallback((incoming: File[]) => {
    const newEntries: UploadFile[] = incoming.map((f) => ({
      file: f,
      id: crypto.randomUUID(),
      progress: 0,
      phase: "idle",
    }));
    setFiles((prev) => [...prev, ...newEntries]);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(false);
      const dropped = Array.from(e.dataTransfer.files);
      if (dropped.length) addFiles(dropped);
    },
    [addFiles]
  );

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files ?? []);
    if (selected.length) addFiles(selected);
    e.target.value = "";
  };

  const removeFile = (id: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== id));
  };

  const uploadAll = useCallback(async () => {
    if (!files.length) return;

    if (!isSupabaseConfigured || !supabase) {
      toast.error("Supabase not configured", { description: "Set VITE_SUPABASE_ANON_KEY in your .env to enable uploads." });
      return;
    }

    // Mark all as uploading
    setFiles((prev) => prev.map((f) => ({ ...f, phase: "uploading" as UploadPhase, progress: 0 })));

    let successCount = 0;
    let failCount = 0;

    for (const entry of files) {
      const timestamp = Date.now();
      const safeName = entry.file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const path = `${bucket}/${timestamp}_${safeName}`;

      setFiles((prev) =>
        prev.map((f) => (f.id === entry.id ? { ...f, progress: 10 } : f))
      );

      try {
        // Attempt upload to the `documents` bucket using service_role via backend
        // Or directly via anon key if bucket is public-write
        const { data, error } = await supabase.storage
          .from("documents")
          .upload(path, entry.file, {
            cacheControl: "3600",
            upsert: false,
          });

        if (error) {
          // If bucket doesn't exist or RLS blocks, try creating bucket path
          throw new Error(error.message);
        }

        // Get public URL
        const { data: urlData } = supabase.storage.from("documents").getPublicUrl(path);

        setFiles((prev) =>
          prev.map((f) =>
            f.id === entry.id
              ? { ...f, phase: "done", progress: 100, url: urlData?.publicUrl }
              : f
          )
        );
        successCount++;
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Upload failed";
        setFiles((prev) =>
          prev.map((f) =>
            f.id === entry.id ? { ...f, phase: "error", error: msg, progress: 0 } : f
          )
        );
        failCount++;
      }
    }

    if (successCount > 0) {
      toast.success(
        `${successCount} file${successCount > 1 ? "s" : ""} uploaded`,
        { description: `Stored in ${BUCKET_OPTIONS.find((b) => b.id === bucket)?.label ?? bucket}` }
      );
    }
    if (failCount > 0) {
      toast.error(`${failCount} upload${failCount > 1 ? "s" : ""} failed`);
    }
  }, [files, bucket]);

  const handleClose = () => {
    setFiles([]);
    setBucket("company-documents");
    setDragging(false);
    onClose();
  };

  const allDone = files.length > 0 && files.every((f) => f.phase === "done" || f.phase === "error");
  const anyUploading = files.some((f) => f.phase === "uploading");

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[9999] flex items-center justify-center p-4"
          onClick={handleClose}
          variants={backdrop}
          initial="hidden"
          animate="visible"
          exit="exit"
        >
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
          <motion.div
            variants={modal}
            className="relative w-full max-w-lg rounded-2xl border border-border/50 bg-card shadow-2xl max-h-[calc(100dvh-48px)] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-border/50 px-5 py-4 shrink-0">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[rgba(56,189,248,0.12)] ring-1 ring-[rgba(56,189,248,0.2)]">
                  <Cloud className="h-4 w-4 text-primary" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-foreground">Upload to Document Vault</h2>
                  <p className="text-[11px] font-mono text-[#475569]">Supabase Storage · documents bucket</p>
                </div>
              </div>
              <button
                onClick={handleClose}
                className="flex h-7 w-7 items-center justify-center rounded-md border border-border/50 text-[#475569] hover:bg-foreground/[0.04] hover:text-foreground transition ml-2"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Body */}
            <div className="px-5 py-4 space-y-4 overflow-y-auto flex-1">
              {/* Bucket selector */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-mono uppercase tracking-widest text-[#475569]">Destination bucket</label>
                <Select value={bucket} onValueChange={setBucket}>
                  <SelectTrigger className="bg-[rgba(255,255,255,0.03)] border-border/50 text-foreground">
                    <div className="flex items-center gap-2">
                      <FolderOpen className="h-3.5 w-3.5 text-primary shrink-0" />
                      <SelectValue />
                    </div>
                  </SelectTrigger>
                  <SelectContent className="bg-card border-border/50 text-foreground">
                    {BUCKET_OPTIONS.map((b) => (
                      <SelectItem key={b.id} value={b.id}>{b.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Drop zone */}
              <div
                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={cn(
                  "relative flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-8 cursor-pointer transition-all",
                  dragging
                    ? "border-primary bg-[rgba(56,189,248,0.08)]"
                    : "border-border/50 bg-[rgba(255,255,255,0.02)] hover:border-primary/40 hover:bg-[rgba(56,189,248,0.03)]"
                )}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  className="hidden"
                  onChange={handleFileInput}
                />
                <div className={cn(
                  "flex h-12 w-12 items-center justify-center rounded-xl transition-colors",
                  dragging ? "bg-[rgba(56,189,248,0.15)]" : "bg-[rgba(255,255,255,0.04)]"
                )}>
                  <Upload className={cn("h-5 w-5 transition-colors", dragging ? "text-primary" : "text-[#475569]")} />
                </div>
                <div className="text-center">
                  <p className="text-sm font-medium text-foreground">
                    {dragging ? "Drop to upload" : "Drag & drop files here"}
                  </p>
                  <p className="text-xs text-[#475569] mt-0.5">or click to browse · PDF, DOCX, ZIP, XLSX supported</p>
                </div>
              </div>

              {/* File list */}
              {files.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[11px] font-mono uppercase tracking-widest text-[#475569]">
                    {files.length} file{files.length > 1 ? "s" : ""} queued
                  </p>
                  <div className="space-y-1.5 max-h-52 overflow-y-auto">
                    {files.map((f) => (
                      <motion.div
                        key={f.id}
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="flex items-center gap-3 rounded-lg border border-border/50 bg-[rgba(255,255,255,0.02)] px-3 py-2.5"
                      >
                        <File className={cn("h-4 w-4 shrink-0",
                          f.phase === "done" ? "text-[#10B981]"
                          : f.phase === "error" ? "text-[#EF4444]"
                          : "text-primary"
                        )} />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium text-foreground truncate">{f.file.name}</p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-[10px] font-mono text-[#475569]">{formatBytes(f.file.size)}</span>
                            {f.phase === "uploading" && (
                              <div className="flex-1 h-1 rounded-full bg-foreground/[0.06] overflow-hidden">
                                <motion.div
                                  className="h-full rounded-full bg-primary"
                                  initial={{ width: "0%" }}
                                  animate={{ width: `${f.progress}%` }}
                                  transition={{ duration: 0.5 }}
                                />
                              </div>
                            )}
                            {f.phase === "done" && <span className="text-[10px] text-[#10B981]">✓ Uploaded</span>}
                            {f.phase === "error" && <span className="text-[10px] text-[#EF4444] truncate">{f.error}</span>}
                          </div>
                        </div>
                        <div className="shrink-0 flex items-center gap-1.5">
                          {f.phase === "uploading" && <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />}
                          {f.phase === "done" && <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981]" />}
                          {f.phase === "error" && <AlertTriangle className="h-3.5 w-3.5 text-[#EF4444]" />}
                          {f.phase === "idle" && (
                            <button
                              onClick={() => removeFile(f.id)}
                              className="h-5 w-5 flex items-center justify-center rounded text-[#475569] hover:text-foreground hover:bg-foreground/[0.06] transition"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="border-t border-border/50 px-5 py-3.5 flex items-center gap-2.5 shrink-0">
              {allDone ? (
                <Button onClick={handleClose} className="flex-1 h-9 gap-2 bg-[#38BDF8] hover:bg-[#7DD3FC] text-[#080C14] font-semibold text-sm">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Done
                </Button>
              ) : (
                <>
                  <Button onClick={handleClose} variant="outline" className="h-9 px-4 text-sm border-border/50 text-muted-foreground hover:bg-foreground/[0.04]">
                    Cancel
                  </Button>
                  <Button
                    onClick={uploadAll}
                    disabled={files.length === 0 || anyUploading}
                    className="flex-1 h-9 gap-2 bg-[#38BDF8] hover:bg-[#7DD3FC] text-[#080C14] font-semibold text-sm disabled:opacity-50"
                  >
                    {anyUploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                    {anyUploading ? "Uploading…" : files.length === 0 ? "Select files first" : `Upload ${files.length} file${files.length > 1 ? "s" : ""}`}
                  </Button>
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
