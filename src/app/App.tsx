import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Send,
  LogOut,
  Plus,
  X,
  CheckCircle2,
  XCircle,
  Clock,
  RefreshCw,
  ChevronRight,
  Mail,
  AlertTriangle,
  Calendar,
} from "lucide-react";
import {
  clearSession,
  completeGoogleLogin,
  getEmailHistory,
  getProfile,
  getStoredToken,
  sendEmail,
  startGoogleLogin,
  type EmailAttemptDto,
  type UserProfileDto,
  ApiValidationError,
  type ValidationError,
} from "./api";
import { ScheduleTemplateScreen } from "./components/ScheduleTemplateScreen";

type EmailStatus = "sent" | "failed" | "pending";

interface User {
  name: string;
  email: string;
  initials: string;
}

interface SentEmail {
  id: string;
  to: string;
  toName: string;
  subject: string;
  body: string;
  sentAt: Date;
  status: EmailStatus;
  errorMessage?: string | null;
}

function initialsFrom(value: string): string {
  const initials = value
    .split(/[.\s_-]+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return initials || "ME";
}

function displayNameFromEmail(email: string): string {
  return email
    .split("@")[0]
    .replace(/[._-]/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function mapUser(profile: UserProfileDto): User {
  const name = profile.displayName?.trim() || displayNameFromEmail(profile.email);
  return {
    name,
    email: profile.email,
    initials: initialsFrom(name),
  };
}

function mapStatus(status: EmailAttemptDto["status"]): EmailStatus {
  if (status === "Sent") return "sent";
  if (status === "Failed") return "failed";
  return "pending";
}

function mapEmail(email: EmailAttemptDto): SentEmail {
  console.log("Mapping email attempt:", email);
  // recipientEmails is an array from the backend
  const recipientEmail = email.recipientEmails?.[0] || "";
  
  return {
    id: email.id,
    to: recipientEmail,
    toName: displayNameFromEmail(recipientEmail),
    subject: email.subject,
    body: email.message || "",
    sentAt: new Date(email.sentAt || email.failedAt || email.createdAt),
    status: mapStatus(email.status),
    errorMessage: email.errorMessage,
  };
}

function formatRelativeTime(date: Date): string {
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const hours = diff / (1000 * 60 * 60);
  if (hours < 24) {
    return date.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
  }
  if (hours < 48) return "Yesterday";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function formatFullDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  }) + " at " + date.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
}

const AVATAR_COLORS = [
  "bg-blue-100 text-blue-700",
  "bg-violet-100 text-violet-700",
  "bg-rose-100 text-rose-700",
  "bg-teal-100 text-teal-700",
  "bg-amber-100 text-amber-700",
  "bg-indigo-100 text-indigo-700",
];

function RecipientAvatar({ name, size = "md" }: { name: string; size?: "sm" | "md" | "lg" }) {
  const initials = name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const color = AVATAR_COLORS[name.charCodeAt(0) % AVATAR_COLORS.length];
  const sizeClass = size === "sm" ? "w-7 h-7 text-[11px]" : size === "lg" ? "w-11 h-11 text-sm" : "w-8 h-8 text-xs";
  return (
    <div className={`${sizeClass} ${color} rounded-full flex items-center justify-center font-semibold flex-shrink-0`}>
      {initials}
    </div>
  );
}

function StatusBadge({ status }: { status: EmailStatus }) {
  if (status === "sent") {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
        <CheckCircle2 size={10} />
        Delivered
      </span>
    );
  }
  if (status === "failed") {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-red-50 text-red-700 border border-red-200">
        <XCircle size={10} />
        Failed
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-50 text-amber-700 border border-amber-200">
      <Clock size={10} />
      Pending
    </span>
  );
}

// ── Login Screen ──────────────────────────────────────────────────────────────

function LoginScreen({ onLogin }: { onLogin: () => Promise<void> }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleClick = async () => {
    setLoading(true);
    setError("");

    try {
      await onLogin();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Google sign-in failed.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6">
      <div className="w-full max-w-[380px]">
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-primary mb-5 shadow-sm">
            <Mail className="text-primary-foreground" size={26} />
          </div>
          <h1
            className="text-[2.2rem] font-bold tracking-tight text-foreground leading-none mb-3"
            style={{ fontFamily: "'Fraunces', serif" }}
          >
            Mailo
          </h1>
          <p className="text-muted-foreground text-sm leading-relaxed">
            Send from Gmail. Track everything.<br />Simple as that.
          </p>
        </div>

        <div className="bg-card border border-border rounded-2xl p-8 shadow-sm">
          <h2 className="text-base font-semibold text-foreground mb-1">Sign in to continue</h2>
          <p className="text-sm text-muted-foreground mb-6">
            Connect your Gmail account to get started.
          </p>

          <button
            onClick={handleClick}
            disabled={loading}
            className="w-full flex items-center justify-center gap-3 bg-white border border-[rgba(0,0,0,0.14)] rounded-xl px-4 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50 hover:border-[rgba(0,0,0,0.22)] transition-all duration-150 shadow-sm disabled:opacity-70"
          >
            {loading ? (
              <RefreshCw size={16} className="animate-spin text-gray-400" />
            ) : (
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                <path d="M17.64 9.205c0-.639-.057-1.252-.164-1.841H9v3.481h4.844a4.14 4.14 0 01-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615z" fill="#4285F4" />
                <path d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 009 18z" fill="#34A853" />
                <path d="M3.964 10.71A5.41 5.41 0 013.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 000 9c0 1.452.348 2.827.957 4.042l3.007-2.332z" fill="#FBBC05" />
                <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 00.957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z" fill="#EA4335" />
              </svg>
            )}
            {loading ? "Connecting…" : "Continue with Google"}
          </button>

          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden mt-4"
              >
                <div className="flex items-center gap-2 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-2.5">
                  <AlertTriangle size={14} className="flex-shrink-0" />
                  {error}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <p className="text-center text-xs text-muted-foreground mt-5 leading-relaxed">
            By continuing you agree to our{" "}
            <span className="underline underline-offset-2 cursor-pointer hover:text-foreground transition-colors">Terms</span>
            {" "}and{" "}
            <span className="underline underline-offset-2 cursor-pointer hover:text-foreground transition-colors">Privacy Policy</span>.
          </p>
        </div>

        <p className="text-center text-xs text-muted-foreground mt-5">
          Your credentials are never stored on our servers.
        </p>
      </div>
    </div>
  );
}

// ── Compose Modal ─────────────────────────────────────────────────────────────

function ComposeModal({
  onClose,
  onSend,
}: {
  onClose: () => void;
  onSend: (email: { recipientEmails: string[]; subject: string; body: string }) => Promise<void>;
}) {
  const [recipients, setRecipients] = useState<string[]>([""]); // Array for multiple recipients
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [validationErrors, setValidationErrors] = useState<ValidationError[]>([]);

  const handleRecipientChange = (index: number, value: string) => {
    setRecipients((prev) => {
      const updated = [...prev];
      updated[index] = value;
      return updated;
    });
    clearErrors();
  };

  const addRecipient = () => {
    setRecipients((prev) => [...prev, ""]);
  };

  const removeRecipient = (index: number) => {
    setRecipients((prev) => {
      const updated = prev.filter((_, i) => i !== index);
      return updated.length ? updated : [""];
    });
  };

  const clearErrors = () => {
    setError("");
    setValidationErrors([]);
  };

  const handleSend = async () => {
    clearErrors();
    const populatedRecipients = recipients.filter((e) => e.trim());

    if (!populatedRecipients.length || !subject.trim() || !body.trim()) {
      setError("Please fill in all fields before sending.");
      return;
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    for (const email of populatedRecipients) {
      if (!emailRegex.test(email.trim())) {
        setError("Please enter valid email addresses.");
        return;
      }
    }

    // Check for duplicate emails (case-insensitive)
    const normalizedEmails = populatedRecipients.map((e) => e.trim().toLowerCase());
    const uniqueEmails = new Set(normalizedEmails);
    if (uniqueEmails.size !== normalizedEmails.length) {
      setError("Recipients contain duplicate email addresses.");
      return;
    }

    setSending(true);
    try {
      await onSend({
        recipientEmails: populatedRecipients.map((e) => e.trim()),
        subject: subject.trim(),
        body: body.trim(),
      });
    } catch (err) {
      if (err instanceof ApiValidationError) {
        setValidationErrors(err.validationErrors);
        setError(err.message);
      } else {
        setError(err instanceof Error ? err.message : "Unable to send email.");
      }
      setSending(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 backdrop-blur-sm bg-black/40"
      onClick={(e) => e.target === e.currentTarget && !sending && onClose()}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 8 }}
        transition={{ type: "spring", stiffness: 420, damping: 32 }}
        className="bg-card border border-border rounded-t-3xl sm:rounded-2xl shadow-2xl w-full sm:max-w-xl max-h-[92svh] flex flex-col overflow-hidden"
      >
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-border flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center">
              <Send size={13} className="text-primary-foreground" />
            </div>
            <h2 className="font-semibold text-foreground text-sm">New Message</h2>
          </div>
          <button
            onClick={onClose}
            disabled={sending}
            className="text-muted-foreground hover:text-foreground transition-colors p-1.5 rounded-lg hover:bg-muted disabled:pointer-events-none"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-4 overflow-y-auto">
          <div>
            <label className="block text-[11px] font-semibold text-muted-foreground uppercase tracking-widest mb-2">
              To
            </label>
            <div className="space-y-2">
              {recipients.map((recipient, index) => (
                <div key={index} className="flex gap-2">
                  <input
                    type="email"
                    value={recipient}
                    onChange={(e) => handleRecipientChange(index, e.target.value)}
                    placeholder="recipient@example.com"
                    className="flex-1 bg-input-background rounded-xl px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground outline-none border border-transparent focus:border-accent-foreground/30 focus:bg-white transition-all"
                  />
                  {recipients.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeRecipient(index)}
                      className="flex items-center justify-center px-3 py-2.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded-xl border border-transparent transition-all"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
              ))}
              <button
                type="button"
                onClick={addRecipient}
                className="text-sm text-primary hover:underline mt-2"
              >
                + Add Recipient
              </button>
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-muted-foreground uppercase tracking-widest mb-2">
              Subject
            </label>
            <input
              type="text"
              value={subject}
              onChange={(e) => { setSubject(e.target.value); clearErrors(); }}
              placeholder="Your subject line"
              className="w-full bg-input-background rounded-xl px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground outline-none border border-transparent focus:border-accent-foreground/30 focus:bg-white transition-all"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-muted-foreground uppercase tracking-widest mb-2">
              Message
            </label>
            <textarea
              value={body}
              onChange={(e) => { setBody(e.target.value); clearErrors(); }}
              placeholder="Write your message here…"
              rows={7}
              className="w-full bg-input-background rounded-xl px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground outline-none border border-transparent focus:border-accent-foreground/30 focus:bg-white transition-all resize-none"
            />
          </div>

          <AnimatePresence>
            {(error || validationErrors.length > 0) && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3 space-y-2">
                  {error && (
                    <div className="flex items-center gap-2 font-medium">
                      <AlertTriangle size={14} className="flex-shrink-0" />
                      {error}
                    </div>
                  )}
                  {validationErrors.length > 0 && (
                    <ul className="space-y-1 ml-6">
                      {validationErrors.map((err) =>
                        err.messages.map((message, idx) => (
                          <li key={`${err.field}-${idx}`}>
                            <span className="font-medium">{err.field}:</span> {message}
                          </li>
                        ))
                      )}
                    </ul>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4 border-t border-border bg-muted/30 flex-shrink-0">
          <button
            onClick={onClose}
            disabled={sending}
            className="text-sm text-muted-foreground hover:text-foreground transition-colors disabled:pointer-events-none"
          >
            Discard
          </button>
          <button
            onClick={handleSend}
            disabled={sending}
            className="flex items-center justify-center gap-2 bg-primary text-primary-foreground px-5 py-2.5 rounded-xl text-sm font-medium hover:opacity-90 disabled:opacity-60 transition-all min-w-[132px]"
          >
            {sending ? (
              <>
                <RefreshCw size={13} className="animate-spin" />
                Sending…
              </>
            ) : (
              <>
                <Send size={13} />
                Send Email
              </>
            )}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ── Detail Modal ──────────────────────────────────────────────────────────────

function DetailModal({
  email,
  onClose,
  onRetry,
}: {
  email: SentEmail;
  onClose: () => void;
  onRetry: (email: SentEmail) => Promise<void>;
}) {
  const [retrying, setRetrying] = useState(false);
  const [retryError, setRetryError] = useState("");

  const handleRetry = async () => {
    setRetrying(true);
    setRetryError("");

    try {
      await onRetry(email);
    } catch (err) {
      setRetryError(err instanceof Error ? err.message : "Retry failed.");
    } finally {
      setRetrying(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 backdrop-blur-sm bg-black/40"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        initial={{ opacity: 0, y: 32 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 24 }}
        transition={{ type: "spring", stiffness: 400, damping: 34 }}
        className="bg-card border border-border rounded-t-3xl sm:rounded-2xl shadow-2xl w-full sm:max-w-lg max-h-[92svh] flex flex-col overflow-hidden"
      >
        <div className="flex items-center gap-3 px-4 sm:px-6 py-4 border-b border-border flex-shrink-0">
          <button
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground transition-colors p-1.5 rounded-lg hover:bg-muted -ml-1"
          >
            <X size={16} />
          </button>
          <span className="font-semibold text-foreground flex-1 text-sm">Email Details</span>
          <StatusBadge status={email.status} />
        </div>

        <div className="flex-1 overflow-y-auto">
          <div className="p-4 sm:p-6">
            <div className="flex items-start gap-3.5 mb-5 sm:mb-6">
              <RecipientAvatar name={email.toName} size="lg" />
              <div className="flex-1 min-w-0 pt-0.5">
                <p className="font-semibold text-foreground">{email.toName}</p>
                <p className="text-sm text-muted-foreground">{email.to}</p>
              </div>
            </div>

            <h3 className="font-semibold text-foreground text-lg leading-snug mb-3">
              {email.subject}
            </h3>

            <p
              className="text-xs text-muted-foreground mb-6"
              style={{ fontFamily: "'JetBrains Mono', monospace" }}
            >
              {formatFullDate(email.sentAt)}
            </p>

            <div className="bg-muted/50 rounded-xl p-4 sm:p-5 border border-border/60">
              <p className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">
                {email.body}
              </p>
            </div>

            {email.status === "failed" && (
              <div className="mt-5 flex items-start gap-3 bg-red-50 border border-red-200 rounded-xl p-4">
                <AlertTriangle size={15} className="text-red-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-red-800">Delivery failed</p>
                  <p className="text-xs text-red-600 mt-0.5">
                    {email.errorMessage || "This email was not delivered. You can retry sending it below."}
                  </p>
                </div>
              </div>
            )}

            {retryError && (
              <div className="mt-5 flex items-start gap-3 bg-red-50 border border-red-200 rounded-xl p-4">
                <AlertTriangle size={15} className="text-red-600 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-red-700">{retryError}</p>
              </div>
            )}
          </div>
        </div>

        {email.status === "failed" && (
          <div className="px-4 sm:px-6 py-4 border-t border-border flex-shrink-0">
            <button
              onClick={handleRetry}
              disabled={retrying}
              className="w-full flex items-center justify-center gap-2 bg-primary text-primary-foreground py-2.5 rounded-xl text-sm font-medium hover:opacity-90 disabled:opacity-60 transition-all"
            >
              <RefreshCw size={13} className={retrying ? "animate-spin" : ""} />
              {retrying ? "Retrying…" : "Retry Send"}
            </button>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}

// ── Empty State ───────────────────────────────────────────────────────────────

function EmptyState({ onCompose }: { onCompose: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 sm:py-24 text-center px-6">
      <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl sm:rounded-3xl bg-muted flex items-center justify-center mb-5 sm:mb-6 border border-border">
        <Mail className="text-muted-foreground" size={28} />
      </div>
      <h3 className="font-semibold text-foreground text-lg sm:text-xl mb-2">No emails sent yet</h3>
      <p className="text-sm text-muted-foreground max-w-[260px] leading-relaxed mb-7">
        Your sent history will appear here. Compose your first email to get started.
      </p>
      <button
        onClick={onCompose}
        className="flex items-center gap-2 bg-primary text-primary-foreground px-5 py-2.5 rounded-xl text-sm font-medium hover:opacity-90 transition-all"
      >
        <Plus size={15} />
        Compose Email
      </button>
    </div>
  );
}

// ── Dashboard ─────────────────────────────────────────────────────────────────

function Dashboard({
  user,
  emails,
  onLogout,
  onCompose,
  onSchedule,
  onSelectEmail,
}: {
  user: User;
  emails: SentEmail[];
  onLogout: () => void;
  onCompose: () => void;
  onSchedule: () => void;
  onSelectEmail: (email: SentEmail) => void;
}) {
  const ITEMS_PER_PAGE = 15;
  const [currentPage, setCurrentPage] = useState(1);

  // Calculate pagination
  const totalPages = Math.ceil(emails.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const paginatedEmails = emails.slice(startIndex, endIndex);

  // Reset to page 1 if current page exceeds total pages
  useEffect(() => {
    if (currentPage > totalPages && totalPages > 0) {
      setCurrentPage(1);
    }
  }, [totalPages, currentPage]);

  const goToPage = (page: number) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)));
  };
  return (
    <div className="min-h-screen bg-background flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full lg:w-[220px] flex-shrink-0 border-b lg:border-b-0 lg:border-r border-border bg-card flex flex-col lg:h-screen lg:sticky lg:top-0 overflow-hidden z-20">
        {/* Brand */}
        <div className="px-4 sm:px-5 py-3 lg:py-5 border-b border-border flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <Mail className="text-primary-foreground" size={15} />
            </div>
            <span
              className="font-bold text-[1.25rem] text-foreground tracking-tight leading-none"
              style={{ fontFamily: "'Fraunces', serif" }}
            >
              Mailo
            </span>
          </div>
        </div>

        {/* Nav */}
        <nav className="hidden lg:block p-3 flex-1">
          <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-accent text-accent-foreground text-sm font-medium cursor-default">
            <Send size={14} className="flex-shrink-0" />
            <span>Sent Mail</span>
            {emails.length > 0 && (
              <span className="ml-auto text-xs bg-accent-foreground/10 text-accent-foreground rounded-full px-1.5 py-0.5 font-semibold">
                {emails.length}
              </span>
            )}
          </div>
        </nav>

        {/* Compose CTA */}
        <div className="hidden lg:block px-3 pb-3 space-y-2">
          <button
            onClick={onCompose}
            className="w-full flex items-center justify-center gap-2 bg-primary text-primary-foreground py-2.5 rounded-xl text-sm font-medium hover:opacity-90 transition-all"
          >
            <Plus size={14} />
            Compose
          </button>
          <button
            onClick={onSchedule}
            className="w-full flex items-center justify-center gap-2 bg-secondary text-secondary-foreground py-2.5 rounded-xl text-sm font-medium hover:opacity-90 transition-all"
          >
            <Calendar size={14} />
            Schedule
          </button>
        </div>

        {/* User Footer */}
        <div className="px-4 py-3 lg:py-4 border-t lg:border-t border-border flex-shrink-0 flex lg:block items-center gap-3">
          <div className="flex items-center gap-3 lg:mb-3">
            <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-[11px] font-bold flex-shrink-0">
              {user.initials}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground truncate">{user.name}</p>
              <p className="text-xs text-muted-foreground truncate">{user.email}</p>
            </div>
          </div>
          <button
            onClick={onLogout}
            className="ml-auto lg:ml-0 lg:w-full flex items-center justify-center lg:justify-start gap-2 text-xs text-muted-foreground hover:text-foreground transition-colors px-2 py-1.5 rounded-lg hover:bg-muted flex-shrink-0"
          >
            <LogOut size={13} />
            <span className="hidden sm:inline">Sign out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-h-0 lg:min-h-screen flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 lg:px-8 py-4 lg:py-5 border-b border-border bg-card flex-shrink-0 sticky top-0 lg:top-0 z-10">
          <div>
            <h1 className="font-semibold text-foreground text-lg sm:text-xl">Sent Mail</h1>
            <p className="text-xs text-muted-foreground mt-0.5" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
              {emails.length} {emails.length === 1 ? "message" : "messages"}
              {totalPages > 1 && ` • Page ${currentPage} of ${totalPages}`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onSchedule}
              className="flex items-center justify-center gap-2 bg-secondary text-secondary-foreground px-3 sm:px-4 py-2.5 rounded-xl text-sm font-medium hover:opacity-90 transition-all flex-shrink-0"
            >
              <Calendar size={14} />
              <span className="hidden sm:inline">Schedule</span>
              <span className="sm:hidden">+</span>
            </button>
            <button
              onClick={onCompose}
              className="flex items-center justify-center gap-2 bg-primary text-primary-foreground px-3 sm:px-4 py-2.5 rounded-xl text-sm font-medium hover:opacity-90 transition-all flex-shrink-0"
            >
              <Plus size={14} />
              <span className="hidden sm:inline">New Email</span>
              <span className="sm:hidden">New</span>
            </button>
          </div>
        </div>

        {/* Column Headers */}
        {paginatedEmails.length > 0 && (
          <div className="hidden md:grid grid-cols-[auto_minmax(0,1fr)_minmax(0,1.25fr)_110px_100px_24px] lg:grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)_140px_110px_32px] gap-4 items-center px-6 lg:px-8 py-2.5 border-b border-border bg-muted/40">
            <div className="w-8" />
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-widest">Recipient</p>
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-widest">Subject</p>
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-widest">Sent</p>
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-widest">Status</p>
            <div />
          </div>
        )}

        {/* Email List */}
        <div className="flex-1 overflow-y-auto flex flex-col">
          {emails.length === 0 ? (
            <EmptyState onCompose={onCompose} />
          ) : (
            <>
              <div className="divide-y divide-border flex-1 overflow-y-auto">
                {paginatedEmails.map((email, i) => (
                  <motion.button
                    key={email.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05, duration: 0.25 }}
                    onClick={() => onSelectEmail(email)}
                    className="w-full text-left group"
                  >
                    <div className="grid grid-cols-[auto_minmax(0,1fr)] md:grid-cols-[auto_minmax(0,1fr)_minmax(0,1.25fr)_110px_100px_24px] lg:grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)_140px_110px_32px] gap-3 sm:gap-4 items-center px-4 sm:px-6 lg:px-8 py-4 hover:bg-card transition-colors">
                      <RecipientAvatar name={email.toName} />

                      {/* Mobile: stacked layout */}
                      <div className="md:contents flex flex-col gap-0.5 min-w-0">
                        {/* Recipient */}
                        <div className="md:block min-w-0">
                          <p className="text-sm font-semibold text-foreground truncate">{email.toName}</p>
                          <p className="text-xs text-muted-foreground truncate">{email.to}</p>
                        </div>

                        {/* Subject */}
                        <div className="min-w-0 hidden md:block">
                          <p className="text-sm text-foreground font-medium truncate">{email.subject}</p>
                          <p className="text-xs text-muted-foreground truncate mt-0.5">
                            {email.body.split("\n").filter(Boolean)[2] || email.body.substring(0, 70) + "…"}
                          </p>
                        </div>
                        {/* Subject (mobile) */}
                        <p className="text-xs text-muted-foreground truncate md:hidden">{email.subject}</p>

                        {/* Time */}
                        <div className="hidden md:block flex-shrink-0">
                          <p
                            className="text-xs text-muted-foreground"
                            style={{ fontFamily: "'JetBrains Mono', monospace" }}
                          >
                            {formatRelativeTime(email.sentAt)}
                          </p>
                        </div>

                        {/* Status */}
                        <div className="hidden md:block flex-shrink-0">
                          <StatusBadge status={email.status} />
                        </div>

                        {/* Mobile: time + status row */}
                        <div className="flex items-center gap-2 mt-1 md:hidden">
                          <span
                            className="text-xs text-muted-foreground"
                            style={{ fontFamily: "'JetBrains Mono', monospace" }}
                          >
                            {formatRelativeTime(email.sentAt)}
                          </span>
                          <StatusBadge status={email.status} />
                        </div>
                      </div>

                      {/* Chevron */}
                      <ChevronRight
                        size={15}
                        className="hidden md:block text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0"
                      />
                    </div>
                  </motion.button>
                ))}
              </div>

              {/* Pagination Controls */}
              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 px-4 sm:px-6 lg:px-8 py-4 border-t border-border bg-muted/30 flex-shrink-0">
                  <button
                    onClick={() => goToPage(currentPage - 1)}
                    disabled={currentPage === 1}
                    className="flex items-center justify-center gap-1.5 px-3 py-1.5 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed rounded-lg transition-all"
                  >
                    <ChevronRight size={16} className="rotate-180" />
                    <span className="hidden sm:inline">Previous</span>
                  </button>

                  <div className="flex items-center gap-1">
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                      <button
                        key={page}
                        onClick={() => goToPage(page)}
                        className={`w-8 h-8 rounded-lg text-xs font-medium transition-all ${
                          page === currentPage
                            ? "bg-primary text-primary-foreground"
                            : "text-muted-foreground hover:text-foreground hover:bg-muted"
                        }`}
                      >
                        {page}
                      </button>
                    ))}
                  </div>

                  <button
                    onClick={() => goToPage(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    className="flex items-center justify-center gap-1.5 px-3 py-1.5 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed rounded-lg transition-all"
                  >
                    <span className="hidden sm:inline">Next</span>
                    <ChevronRight size={16} />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}

// ── App Root ──────────────────────────────────────────────────────────────────

export default function App() {
  const [screen, setScreen] = useState<"login" | "dashboard">("login");
  const [user, setUser] = useState<User | null>(null);
  const [emails, setEmails] = useState<SentEmail[]>([]);
  const [composing, setComposing] = useState(false);
  const [scheduling, setScheduling] = useState(false);
  const [selectedEmail, setSelectedEmail] = useState<SentEmail | null>(null);
  const [booting, setBooting] = useState(true);
  const [appError, setAppError] = useState("");

  useEffect(() => {
    void initializeSession();
  }, []);

  const initializeSession = async () => {
    setBooting(true);
    setAppError("");

    try {
      const params = new URLSearchParams(window.location.search);
      const code = params.get("code");
      const state = params.get("state");

      if (code && state) {
        const auth = await completeGoogleLogin(code, state);
        setUser(mapUser(auth.user));
        window.history.replaceState({}, document.title, window.location.pathname);
      } else if (getStoredToken()) {
        setUser(mapUser(await getProfile()));
      }

      if (getStoredToken()) {
        const history = await getEmailHistory();
        setEmails(history.map(mapEmail));
        setScreen("dashboard");
      } else {
        setScreen("login");
      }
    } catch (err) {
      clearSession();
      setScreen("login");
      setAppError(err instanceof Error ? err.message : "Unable to restore your session.");
    } finally {
      setBooting(false);
    }
  };

  const handleLogin = () => startGoogleLogin();

  const handleLogout = () => {
    clearSession();
    setScreen("login");
    setUser(null);
    setEmails([]);
    setComposing(false);
    setSelectedEmail(null);
    setAppError("");
  };

  const handleSend = async (data: { recipientEmails: string[]; subject: string; body: string }) => {
    const attempt = await sendEmail({
      recipientEmails: data.recipientEmails,
      subject: data.subject,
      message: data.body,
    });

    const mapped = mapEmail(attempt);
    setEmails((prev) => [mapped, ...prev]);

    if (mapped.status === "failed") {
      throw new Error(mapped.errorMessage || "Gmail could not send this email.");
    }

    setComposing(false);
  };

  const handleRetry = async (email: SentEmail) => {
    const attempt = await sendEmail({
      recipientEmail: [email.to],
      subject: email.subject,
      message: email.body,
    });

    const mapped = mapEmail(attempt);
    setEmails((prev) => [mapped, ...prev]);
    setSelectedEmail(mapped);

    if (mapped.status === "failed") {
      throw new Error(mapped.errorMessage || "Gmail could not send this email.");
    }
  };

  if (booting) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <RefreshCw size={24} className="animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <>
      {appError && screen === "login" && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 max-w-md w-[calc(100%-2rem)] flex items-center gap-2 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3 shadow-sm">
          <AlertTriangle size={14} className="flex-shrink-0" />
          {appError}
        </div>
      )}

      <AnimatePresence mode="wait">
        {screen === "login" ? (
          <motion.div
            key="login"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <LoginScreen onLogin={handleLogin} />
          </motion.div>
        ) : (
          <motion.div
            key="dashboard"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            {user && (
              <Dashboard
                user={user}
                emails={emails}
                onLogout={handleLogout}
                onCompose={() => setComposing(true)}
                onSchedule={() => setScheduling(true)}
                onSelectEmail={setSelectedEmail}
              />
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {composing && (
          <ComposeModal onClose={() => setComposing(false)} onSend={handleSend} />
        )}
        {scheduling && (
          <ScheduleTemplateScreen
            onClose={() => setScheduling(false)}
            onScheduleSuccess={async () => {
              const history = await getEmailHistory();
              setEmails(history.map(mapEmail));
            }}
          />
        )}
        {selectedEmail && (
          <DetailModal
            email={selectedEmail}
            onClose={() => setSelectedEmail(null)}
            onRetry={handleRetry}
          />
        )}
      </AnimatePresence>
    </>
  );
}

