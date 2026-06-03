import { motion } from "motion/react";
import { CheckCircle2, AlertTriangle, ArrowLeft } from "lucide-react";

interface ScheduleConfirmationScreenProps {
  templateName: string;
  scheduledTime: Date;
  recipients: string[];
  onConfirm: () => void;
  onBack: () => void;
  error?: string;
}

export function ScheduleConfirmationScreen({
  templateName,
  scheduledTime,
  recipients,
  onConfirm,
  onBack,
  error,
}: ScheduleConfirmationScreenProps) {
  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="border-b border-border bg-card px-6 py-4 flex-shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-1 hover:bg-muted rounded-lg transition-colors"
          >
            <ArrowLeft size={20} className="text-muted-foreground" />
          </button>
          <h2 className="text-lg font-semibold text-foreground">Confirm Schedule</h2>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6 flex flex-col items-center justify-center">
        {error ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center max-w-sm"
          >
            <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle size={24} className="text-red-600" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-2">Scheduling Failed</h3>
            <p className="text-sm text-red-600 mb-6">{error}</p>
            <button
              onClick={onBack}
              className="text-sm text-primary hover:underline"
            >
              Go back and try again
            </button>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center max-w-sm"
          >
            <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 size={24} className="text-emerald-600" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-2">Email Scheduled!</h3>

            <div className="bg-muted/50 rounded-xl p-4 my-6 space-y-3 text-left">
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">
                  Template
                </p>
                <p className="text-sm text-foreground">{templateName}</p>
              </div>

              <div className="border-t border-border pt-3">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">
                  Scheduled For
                </p>
                <p className="text-sm text-foreground">
                  {scheduledTime.toLocaleDateString("en-US", {
                    weekday: "long",
                    month: "long",
                    day: "numeric",
                    year: "numeric",
                  })} at {scheduledTime.toLocaleTimeString("en-US", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })} IST
                </p>
              </div>

              {recipients.length > 0 && (
                <div className="border-t border-border pt-3">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                    Recipients ({recipients.length})
                  </p>
                  <div className="space-y-1">
                    {recipients.map((recipient, idx) => (
                      <p key={idx} className="text-xs text-foreground bg-background rounded px-2 py-1">
                        {recipient}
                      </p>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <p className="text-sm text-muted-foreground mb-6">
              Your email will be automatically sent at the scheduled time. You can track its delivery in the email history.
            </p>
          </motion.div>
        )}
      </div>

      {/* Footer */}
      <div className="border-t border-border bg-muted/30 px-6 py-4 flex-shrink-0">
        <button
          onClick={onConfirm}
          className="w-full bg-primary text-primary-foreground px-5 py-2.5 rounded-xl text-sm font-medium hover:opacity-90 transition-all"
        >
          {error ? "Back" : "Done"}
        </button>
      </div>
    </div>
  );
}
