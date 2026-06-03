import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { RefreshCw, AlertTriangle } from "lucide-react";

export interface PreviewData {
  subject: string;
  body: string;
}

interface EmailPreviewPanelProps {
  templateId: string;
  fieldValues: Record<string, string>;
  scheduledTime?: Date;
  schedulingOffsetDays?: number;
  schedulingTargetField?: string;
}

const DEBOUNCE_MS = 500;
const TOKEN_KEY = "mailo_access_token";

function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function EmailPreviewPanel({ templateId, fieldValues, scheduledTime, schedulingOffsetDays, schedulingTargetField }: EmailPreviewPanelProps) {
  const [preview, setPreview] = useState<PreviewData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>("");
useEffect(() => {
  const timer = setTimeout(async () => {
    if (!Object.values(fieldValues).some((v) => v.trim())) {
      setPreview(null);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const token = getStoredToken();

      if (!token) {
        throw new Error("You are not signed in.");
      }

      const response = await fetch(
        `${import.meta.env.VITE_API_BASE_URL}/api/emails/preview`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            templateId,
            fieldValues,
          }),
        }
      );

      if (!response.ok) {
        let errorMessage = "Failed to generate preview";

        try {
          const errorData = await response.json();

          errorMessage =
            errorData?.detail ??
            errorData?.title ??
            errorData?.error ??
            errorMessage;
        } catch {
          // ignore parse errors
        }

        throw new Error(errorMessage);
      }

      const data: PreviewData = await response.json();
      setPreview(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to generate preview"
      );
      setPreview(null);
    } finally {
      setLoading(false);
    }
  }, DEBOUNCE_MS);

  return () => clearTimeout(timer);
}, [templateId, fieldValues]);

  return (
    <div className="flex flex-col h-full bg-card border border-border rounded-xl overflow-hidden">
      {/* Header */}
      <div className="border-b border-border bg-muted/30 px-6 py-4 flex-shrink-0">
        <h3 className="text-sm font-semibold text-foreground">Email Preview</h3>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6">
        {loading && !preview ? (
          <div className="flex items-center justify-center h-full">
            <RefreshCw size={20} className="animate-spin text-muted-foreground" />
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center h-full gap-2">
            <AlertTriangle size={24} className="text-red-600" />
            <p className="text-xs text-red-600 text-center">{error}</p>
          </div>
        ) : !preview ? (
          <div className="flex items-center justify-center h-full">
            <p className="text-sm text-muted-foreground">Fill in the form above to preview your email</p>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={preview.subject}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-4"
            >
              {/* Subject */}
              <div>
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2 block">
                  Subject
                </label>
                <p className="text-sm text-foreground font-medium bg-muted/50 rounded-lg px-4 py-3">
                  {preview.subject}
                </p>
              </div>

              {/* Body */}
              <div>
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2 block">
                  Message
                </label>
                <div className="text-sm text-foreground bg-muted/50 rounded-lg px-4 py-3 whitespace-pre-wrap font-mono text-xs leading-relaxed max-h-64 overflow-y-auto">
                  {preview.body}
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}
