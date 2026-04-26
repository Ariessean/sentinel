import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { api } from "@/lib/api";
import { Copy, Check, Send } from "lucide-react";
import { toast } from "sonner";

// ── Types ──────────────────────────────────────────────────────────────────

export interface OutreachEmailModalProps {
  open: boolean;
  onClose: () => void;
  vendorId: string | null;
  opportunityId: string;
  opportunityTitle: string;
}

interface OutreachEmailResponse {
  emailText: string;
  vendorName: string;
}

// ── Component ──────────────────────────────────────────────────────────────

export function OutreachEmailModal({
  open,
  onClose,
  vendorId,
  opportunityId,
  opportunityTitle,
}: OutreachEmailModalProps) {
  const [loading, setLoading] = useState(false);
  const [emailText, setEmailText] = useState<string | null>(null);
  const [vendorName, setVendorName] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch outreach email when modal opens with a valid vendorId
  useEffect(() => {
    if (!open || !vendorId) {
      setEmailText(null);
      setVendorName(null);
      setError(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setEmailText(null);
    setVendorName(null);
    setError(null);
    setCopied(false);

    api
      .post<OutreachEmailResponse>(`/api/vendors/${vendorId}/outreach`, {
        opportunityId,
        opportunityTitle,
      })
      .then((res) => {
        if (cancelled) return;
        setEmailText(res.emailText);
        setVendorName(res.vendorName);
      })
      .catch((err: Error) => {
        if (cancelled) return;
        setError(err.message ?? "Failed to generate outreach email.");
        toast.error("Could not generate outreach email");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, vendorId, opportunityId, opportunityTitle]);

  const handleCopy = () => {
    if (!emailText) return;
    navigator.clipboard.writeText(emailText);
    setCopied(true);
    toast.success("Email copied to clipboard");
    setTimeout(() => setCopied(false), 2000);
  };

  const title = vendorName
    ? `Outreach to ${vendorName}`
    : "Outreach Email";

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent className="max-w-xl w-full flex flex-col gap-0 p-0 overflow-hidden">
        <DialogHeader className="px-5 pt-5 pb-3 border-b border-border">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10">
              <Send className="h-4 w-4 text-emerald-500" />
            </div>
            <DialogTitle className="text-sm font-semibold leading-snug">
              {title}
            </DialogTitle>
          </div>
          {!loading && !error && (
            <p className="text-xs text-muted-foreground mt-1 ml-10">
              Re: {opportunityTitle}
            </p>
          )}
        </DialogHeader>

        {/* ── Body ── */}
        <div className="flex-1 min-h-0 px-5 py-4">
          {loading && (
            <div className="flex flex-col items-center justify-center py-12 gap-3">
              <div className="h-8 w-8 border-2 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin" />
              <p className="text-sm text-muted-foreground">
                Generating outreach email…
              </p>
            </div>
          )}

          {error && !loading && (
            <div className="py-8 text-center">
              <p className="text-sm text-red-500">{error}</p>
              <Button
                variant="outline"
                size="sm"
                className="mt-3"
                onClick={onClose}
              >
                Close
              </Button>
            </div>
          )}

          {emailText && !loading && (
            <ScrollArea className="h-[380px] pr-2">
              <pre className="text-xs font-mono leading-relaxed whitespace-pre-wrap text-foreground/90 bg-muted/40 rounded-lg p-4 border border-border/60">
                {emailText}
              </pre>
            </ScrollArea>
          )}
        </div>

        {/* ── Footer ── */}
        {!loading && !error && emailText && (
          <div className="flex items-center justify-end gap-2 px-5 pb-5 pt-2 border-t border-border">
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={handleCopy}
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy to Clipboard
                </>
              )}
            </Button>
            <Button size="sm" variant="ghost" onClick={onClose}>
              Close
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
