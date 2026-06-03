import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowLeft,
  AlertTriangle,
  RefreshCw,
  Calendar,
  X,
} from "lucide-react";
import {
  getTemplateSchema,
  type TemplateField,
  type TemplateSchemaResponse,
} from "../api";

interface TemplateFormScreenProps {
  templateId: string;
  onBack: () => void;
  onSchedule: (
    values: Record<string, string | string[]>
  ) => Promise<void>;
  initialValues?: Record<string, string | string[]>;
}

export function TemplateFormScreen({
  templateId,
  onBack,
  onSchedule,
  initialValues,
}: TemplateFormScreenProps) {
  const [schema, setSchema] =
    useState<TemplateSchemaResponse | null>(null);

  const [values, setValues] = useState<
    Record<string, string | string[]>
  >({});

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [schemaError, setSchemaError] = useState("");

  useEffect(() => {
    const fetchSchema = async () => {
      try {
        setLoading(true);
        setSchemaError("");

        const data = await getTemplateSchema(templateId);

        setSchema(data);

        // Use provided initialValues or create empty ones
        const newValues: Record<
          string,
          string | string[]
        > = initialValues ? { ...initialValues } : {};

        data.fields.forEach((field) => {
          // Only set default if not already in initialValues
          if (!(field.name in newValues)) {
            if (field.type === "email") {
              newValues[field.name] = [""];
            } else {
              newValues[field.name] = "";
            }
          }
        });

        setValues(newValues);
      } catch (err) {
        setSchemaError(
          err instanceof Error
            ? err.message
            : "Unable to load template"
        );
      } finally {
        setLoading(false);
      }
    };

    fetchSchema();
  }, [templateId]);

  const clearFieldError = (fieldName: string) => {
    if (errors[fieldName]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[fieldName];
        return newErrors;
      });
    }
  };

  const handleChange = (
    fieldName: string,
    value: string
  ) => {
    setValues((prev) => ({
      ...prev,
      [fieldName]: value,
    }));

    clearFieldError(fieldName);
  };

  const handleArrayChange = (
    fieldName: string,
    index: number,
    value: string
  ) => {
    setValues((prev) => {
      const emails = [
        ...((prev[fieldName] as string[]) || []),
      ];

      emails[index] = value;

      return {
        ...prev,
        [fieldName]: emails,
      };
    });

    clearFieldError(fieldName);
  };

  const addEmail = (fieldName: string) => {
    setValues((prev) => ({
      ...prev,
      [fieldName]: [
        ...((prev[fieldName] as string[]) || []),
        "",
      ],
    }));
  };

  const removeEmail = (
    fieldName: string,
    index: number
  ) => {
    setValues((prev) => {
      const emails = (
        (prev[fieldName] as string[]) || []
      ).filter((_, i) => i !== index);

      return {
        ...prev,
        [fieldName]: emails.length ? emails : [""],
      };
    });
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!schema) return false;

    schema.fields.forEach((field: TemplateField) => {
      if (field.type === "email") {
        const emails =
          (values[field.name] as string[]) || [];

        const populatedEmails = emails.filter((e) =>
          e.trim()
        );

        if (
          field.required &&
          populatedEmails.length === 0
        ) {
          newErrors[field.name] =
            `${field.label} is required`;
          return;
        }

        const emailRegex =
          /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        for (const email of populatedEmails) {
          if (!emailRegex.test(email.trim())) {
            newErrors[field.name] =
              `${field.label} contains an invalid email`;
            break;
          }
        }

        // Check for duplicate emails
        const normalizedEmails = populatedEmails.map((e) =>
          e.trim().toLowerCase()
        );
        const uniqueEmails = new Set(normalizedEmails);

        if (uniqueEmails.size !== normalizedEmails.length) {
          newErrors[field.name] =
            `${field.label} contains duplicate email addresses`;
          return;
        }

        return;
      }

      const value =
        (values[field.name] as string)?.trim() || "";

      if (field.required && !value) {
        newErrors[field.name] =
          `${field.label} is required`;
        return;
      }

      if (!value) return;

      if (field.type === "date") {
        const dateRegex =
          /^\d{4}-\d{2}-\d{2}$/;

        if (!dateRegex.test(value)) {
          newErrors[field.name] =
            `${field.label} must be in YYYY-MM-DD format`;
          return;
        }

        const date = new Date(value);

        if (isNaN(date.getTime())) {
          newErrors[field.name] =
            `${field.label} is not a valid date`;
        }
      } else if (
        field.type === "text" &&
        field.validation
      ) {
        const minLength =
          field.validation.minLength;
        const maxLength =
          field.validation.maxLength;

        if (
          minLength &&
          value.length < minLength
        ) {
          newErrors[field.name] =
            `${field.label} must be at least ${minLength} characters`;
        }

        if (
          maxLength &&
          value.length > maxLength
        ) {
          newErrors[field.name] =
            `${field.label} must not exceed ${maxLength} characters`;
        }
      }
    });

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    try {
      setSubmitting(true);
      await onSchedule(values);
    } finally {
      setSubmitting(false);
    }
  };

  const isFormEmpty = Object.values(values).every(
    (value) => {
      if (Array.isArray(value)) {
        return value.every((v) => !v.trim());
      }

      return !value.trim();
    }
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <RefreshCw
          size={24}
          className="animate-spin text-muted-foreground"
        />
      </div>
    );
  }

  if (schemaError || !schema) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-6 gap-4">
        <AlertTriangle
          size={32}
          className="text-red-600"
        />
        <p className="text-sm text-red-700 text-center">
          {schemaError}
        </p>
        <button
          onClick={onBack}
          className="text-sm text-primary hover:underline"
        >
          Go back
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div className="border-b border-border bg-card px-6 py-4 flex-shrink-0">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-1 hover:bg-muted rounded-lg transition-colors"
          >
            <ArrowLeft
              size={20}
              className="text-muted-foreground"
            />
          </button>

          <div>
            <h2 className="text-lg font-semibold text-foreground">
              {schema.name}
            </h2>

            {schema.description && (
              <p className="text-sm text-muted-foreground">
                {schema.description}
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-2xl space-y-5">
          <AnimatePresence>
            {schema.fields.map((field, index) => (
              <motion.div
                key={field.name}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  delay: index * 0.05,
                }}
              >
                <label className="block text-sm font-medium text-foreground mb-2">
                  {field.label}
                  {field.required && (
                    <span className="text-red-600 ml-1">
                      *
                    </span>
                  )}
                </label>

                {field.type === "text" && (
                  <textarea
                    value={
                      (values[field.name] as string) ||
                      ""
                    }
                    onChange={(e) =>
                      handleChange(
                        field.name,
                        e.target.value
                      )
                    }
                    rows={3}
                    placeholder={`Enter ${field.label.toLowerCase()}...`}
                    className="w-full bg-white rounded-xl px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground outline-none border border-transparent focus:border-accent-foreground/30 transition-all resize-none"
                  />
                )}

                {field.type === "date" && (
                  <input
                    type="date"
                    value={
                      (values[field.name] as string) ||
                      ""
                    }
                    onChange={(e) =>
                      handleChange(
                        field.name,
                        e.target.value
                      )
                    }
                    className="w-full bg-white rounded-xl px-4 py-2.5 text-sm text-foreground outline-none border border-transparent focus:border-accent-foreground/30 transition-all"
                  />
                )}

                {field.type === "email" && (
                  <div className="space-y-2">
                    {(
                      (values[field.name] as string[]) ||
                      []
                    ).map((email, emailIndex) => (
                      <div
                        key={emailIndex}
                        className="flex gap-2"
                      >
                        <input
                          type="email"
                          value={email}
                          onChange={(e) =>
                            handleArrayChange(
                              field.name,
                              emailIndex,
                              e.target.value
                            )
                          }
                          placeholder="Enter email address..."
                          className="flex-1 bg-white rounded-xl px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground outline-none border border-transparent focus:border-accent-foreground/30 transition-all"
                        />

                        {(
                          values[
                            field.name
                          ] as string[]
                        ).length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              removeEmail(
                                field.name,
                                emailIndex
                              )
                            }
                            className="px-3 border rounded-xl hover:bg-muted"
                          >
                            <X size={14} />
                          </button>
                        )}
                      </div>
                    ))}

                    <button
                      type="button"
                      onClick={() =>
                        addEmail(field.name)
                      }
                      className="text-sm text-primary hover:underline"
                    >
                      + Add Email
                    </button>
                  </div>
                )}

                <AnimatePresence>
                  {errors[field.name] && (
                    <motion.div
                      initial={{
                        opacity: 0,
                        height: 0,
                      }}
                      animate={{
                        opacity: 1,
                        height: "auto",
                      }}
                      exit={{
                        opacity: 0,
                        height: 0,
                      }}
                      className="overflow-hidden mt-2"
                    >
                      <p className="text-xs text-red-600">
                        {errors[field.name]}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>

      <div className="border-t border-border bg-muted/30 px-6 py-4 flex-shrink-0">
        <div className="flex items-center justify-between gap-3">
          <button
            onClick={onBack}
            disabled={submitting}
            className="text-sm text-muted-foreground hover:text-foreground transition-colors disabled:pointer-events-none"
          >
            Back
          </button>

          <button
            onClick={handleSubmit}
            disabled={submitting || isFormEmpty}
            className="flex items-center justify-center gap-2 bg-primary text-primary-foreground px-5 py-2.5 rounded-xl text-sm font-medium hover:opacity-90 disabled:opacity-60 transition-all min-w-[140px]"
          >
            {submitting ? (
              <>
                <RefreshCw
                  size={13}
                  className="animate-spin"
                />
                Scheduling…
              </>
            ) : (
              <>
                <Calendar size={13} />
                Next: Preview
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}