import { useState } from "react";
import { TemplateSelectionScreen } from "./TemplateSelectionScreen";
import { TemplateFormScreen } from "./TemplateFormScreen";
import { EmailPreviewPanel } from "./EmailPreviewPanel";
import { DateTimePickerPanel } from "./DateTimePickerPanel";
import { ScheduleConfirmationScreen } from "./ScheduleConfirmationScreen";
import { createDateTimeOffsetString, isDatetimeInFuture } from "../utils/timezone";
import { getTemplateSchema, scheduleEmail } from "../api";

type ScheduleStep = "select" | "form" | "preview" | "confirm";

interface ScheduleTemplateScreenProps {
  onClose: () => void;
  onScheduleSuccess: () => void;
}

export function ScheduleTemplateScreen({ onClose, onScheduleSuccess }: ScheduleTemplateScreenProps) {
  const [step, setStep] = useState<ScheduleStep>("select");
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>("");
  const [templateName, setTemplateName] = useState<string>("");
  const [schedulingOffsetDays, setSchedulingOffsetDays] = useState<number | undefined>();
  const [schedulingTargetField, setSchedulingTargetField] = useState<string | undefined>();
  
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [scheduledTime, setScheduledTime] = useState<Date | null>(null);
  const [calculatedScheduledTime, setCalculatedScheduledTime] = useState<Date | null>(null);
  const [error, setError] = useState<string>("");

  const handleSelectTemplate = (templateId: string) => {
    setSelectedTemplateId(templateId);
    // Fetch template name and scheduling config from API
    getTemplateSchema(templateId)
      .then((data) => {
        setTemplateName(data.name);
        setSchedulingOffsetDays(data.schedulingOffsetDays);
        setSchedulingTargetField(data.schedulingTargetField);
      });
    setStep("form");
  };

  // Calculate scheduled time whenever form values or offset config changes
  const calculateScheduledTime = (values: Record<string, string>) => {
    if (!schedulingOffsetDays || !schedulingTargetField) {
      // No offset configured, don't auto-calculate
      setCalculatedScheduledTime(null);
      return;
    }

    const targetFieldValue = values[schedulingTargetField];
    if (!targetFieldValue) {
      setCalculatedScheduledTime(null);
      return;
    }

    try {
      // Parse the date field
      const targetDate = new Date(targetFieldValue);
      if (isNaN(targetDate.getTime())) {
        setCalculatedScheduledTime(null);
        return;
      }

      // Calculate scheduled time: subtract offset days
      const calculated = new Date(targetDate);
      calculated.setDate(calculated.getDate() - schedulingOffsetDays);
      // Set to 9:00 AM IST by default
      calculated.setHours(9, 0, 0, 0);
      
      setCalculatedScheduledTime(calculated);
    } catch {
      setCalculatedScheduledTime(null);
    }
  };

  const handleFormSubmit = async (values: Record<string, string>) => {
    try {
      setFormValues(values);
      calculateScheduledTime(values);
      // Move to datetime selection step integrated in preview
      setStep("preview");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to proceed");
    }
  };

  const handleSchedule = async (datetime: Date) => {
    if (!isDatetimeInFuture(datetime)) {
      setError("Scheduled time must be in the future");
      return;
    }

    try {
      setError("");
      const datetimeString = createDateTimeOffsetString(datetime);
      
      // Extract recipient emails - handle both array and string formats
      let recipientEmails: string[] = [];
      
      // Look for recipientEmail or recipientEmails field
      const emailFieldValue = formValues.recipientEmails ?? formValues.recipientEmail;
      
      if (emailFieldValue) {
        if (Array.isArray(emailFieldValue)) {
          recipientEmails = (emailFieldValue as string[]).filter((e) => e?.trim());
        } else if (typeof emailFieldValue === 'string') {
          recipientEmails = emailFieldValue
            .split(";")
            .map((e) => e.trim())
            .filter(Boolean);
        }
      }

      await scheduleEmail({
        templateId: selectedTemplateId,
        fieldValues: formValues,
        recipientEmails,
        scheduledAt: datetimeString,
      });

      setScheduledTime(datetime);
      setStep("confirm");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to schedule email");
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-background rounded-2xl shadow-lg w-full max-w-4xl h-[95vh] md:max-h-[90vh] flex flex-col overflow-hidden">
        {step === "select" && (
          <TemplateSelectionScreen
            onSelectTemplate={handleSelectTemplate}
            onBack={onClose}
          />
        )}

        {step === "form" && (
          <TemplateFormScreen
            templateId={selectedTemplateId}
            onBack={() => setStep("select")}
            onSchedule={handleFormSubmit}
            initialValues={formValues}
          />
        )}

        {step === "preview" && (
          <div className="flex flex-col h-full">
            {/* Header */}
            <div className="border-b border-border bg-card px-6 py-4 flex-shrink-0">
              <h2 className="text-lg font-semibold text-foreground">Preview & Schedule</h2>
              <p className="text-sm text-muted-foreground">Choose when to send your email</p>
            </div>

            {/* Two-column layout: Form on left, Preview on right */}
            <div className="flex-1 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-6 p-6">
              {/* Date/Time Picker Panel */}
              <DateTimePickerPanel
                onDateTimeChange={setScheduledTime}
                onValidationChange={(isValid) => {
                  if (!isValid) setError("Invalid date or time");
                  else setError("");
                }}
                initialTime={calculatedScheduledTime || undefined}
                schedulingOffsetDays={schedulingOffsetDays}
                schedulingTargetField={schedulingTargetField}
              />

              {/* Preview Panel */}
              <EmailPreviewPanel
                templateId={selectedTemplateId}
                fieldValues={formValues}
                scheduledTime={scheduledTime || undefined}
                schedulingOffsetDays={schedulingOffsetDays}
                schedulingTargetField={schedulingTargetField}
              />
            </div>

            {/* Footer */}
            <div className="border-t border-border bg-muted/30 px-6 py-4 flex-shrink-0 flex items-center justify-between gap-3">
              <button
                onClick={() => setStep("form")}
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                Back to Form
              </button>
              <button
                onClick={() => scheduledTime && handleSchedule(scheduledTime)}
                disabled={!scheduledTime}
                className="flex items-center justify-center gap-2 bg-primary text-primary-foreground px-5 py-2.5 rounded-xl text-sm font-medium hover:opacity-90 disabled:opacity-60 transition-all min-w-[140px]"
              >
                Schedule Email
              </button>
            </div>
          </div>
        )}

        {step === "confirm" && (
          <ScheduleConfirmationScreen
            templateName={templateName}
            scheduledTime={scheduledTime!}
            recipients={(() => {
              const emailFieldValue = formValues.recipientEmails ?? formValues.recipientEmail;
              if (Array.isArray(emailFieldValue)) {
                return (emailFieldValue as string[]).filter((e) => e?.trim());
              }
              return emailFieldValue?.split(";").map((e: string) => e.trim()) || [];
            })()}
            onConfirm={() => {
              onScheduleSuccess();
              onClose();
            }}
            onBack={() => setStep("preview")}
            error={error}
          />
        )}
      </div>
    </div>
  );
}
