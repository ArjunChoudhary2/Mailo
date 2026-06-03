import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ChevronRight, AlertTriangle, RefreshCw, ArrowLeft } from "lucide-react";
import { getTemplates } from "../api";

export interface TemplateMetadata {
  id: string;
  name: string;
  description?: string;
}

interface TemplateSelectionScreenProps {
  onSelectTemplate: (templateId: string) => void;
  onBack: () => void;
}

export function TemplateSelectionScreen({ onSelectTemplate, onBack }: TemplateSelectionScreenProps) {
  const [templates, setTemplates] = useState<TemplateMetadata[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>("");

  useEffect(() => {
    const fetchTemplates = async () => {
  try {
    setLoading(true);
    setError("");

    const data = await getTemplates();

    console.log("Templates:", data);

    setTemplates(data);
  } catch (err) {
    setError(err instanceof Error ? err.message : "Unable to load templates");
  } finally {
    setLoading(false);
  }
};

    fetchTemplates();
  }, []);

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
          <div>
            <h2 className="text-lg font-semibold text-foreground">Select Template</h2>
            <p className="text-sm text-muted-foreground">Choose an email template to get started</p>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <RefreshCw size={24} className="animate-spin text-muted-foreground" />
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center h-full p-6 gap-4">
            <AlertTriangle size={32} className="text-red-600" />
            <p className="text-sm text-red-700 text-center">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="text-sm text-primary hover:underline"
            >
              Try again
            </button>
          </div>
        ) : templates.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full p-6 gap-2">
            <p className="text-sm text-muted-foreground">No templates available</p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            <AnimatePresence>
              {templates.map((template, index) => (
                <motion.button
                  key={template.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  onClick={() => onSelectTemplate(template.id)}
                  className="w-full text-left px-6 py-4 hover:bg-muted/50 transition-colors group flex items-center justify-between"
                >
                  <div className="flex-1">
                    <h3 className="font-medium text-foreground group-hover:text-accent-foreground transition-colors">
                      {template.name}
                    </h3>
                    {template.description && (
                      <p className="text-sm text-muted-foreground mt-1">{template.description}</p>
                    )}
                  </div>
                  <ChevronRight
                    size={20}
                    className="text-muted-foreground group-hover:text-foreground transition-colors flex-shrink-0 ml-3"
                  />
                </motion.button>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}
