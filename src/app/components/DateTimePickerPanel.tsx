import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { AlertTriangle, Calendar } from "lucide-react";
import {
  formatDateISO,
  getNowInIST,
  isDatetimeInFuture,
  formatISTDatetime,
  getRelativeTimeString,
} from "../utils/timezone";

interface DateTimePickerPanelProps {
  onDateTimeChange: (datetime: Date) => void;
  onValidationChange?: (isValid: boolean) => void;
  initialTime?: Date;
  schedulingOffsetDays?: number;
  schedulingTargetField?: string;
}

export function DateTimePickerPanel({ onDateTimeChange, onValidationChange, initialTime, schedulingOffsetDays, schedulingTargetField }: DateTimePickerPanelProps) {
  const now = getNowInIST();
  const [selectedDate, setSelectedDate] = useState(formatDateISO(initialTime || now));
  
  // Parse initial time to get hours and minutes
  const getInitialHours = () => {
    const date = initialTime || now;
    let hours = date.getHours();
    return hours % 12 || 12;
  };
  
  const getInitialMinutes = () => {
    const date = initialTime || now;
    return date.getMinutes();
  };
  
  const getInitialAMPM = () => {
    const date = initialTime || now;
    return date.getHours() >= 12 ? "PM" : "AM";
  };
  
  const [selectedHours, setSelectedHours] = useState(String(getInitialHours()).padStart(2, "0"));
  const [selectedMinutes, setSelectedMinutes] = useState(String(getInitialMinutes()).padStart(2, "0"));
  const [selectedAMPM, setSelectedAMPM] = useState(getInitialAMPM());
  const [error, setError] = useState<string>("");
  const [datetime, setDatetime] = useState<Date | null>(null);

  useEffect(() => {
    try {
      setError("");
      const [year, month, day] = selectedDate.split("-").map(Number);
      
      let hours = parseInt(selectedHours);
      const minutes = parseInt(selectedMinutes);
      
      // Convert to 24-hour format
      if (selectedAMPM === "PM" && hours !== 12) hours += 12;
      if (selectedAMPM === "AM" && hours === 12) hours = 0;

      const combined = new Date(year, month - 1, day, hours, minutes, 0);

      if (!isDatetimeInFuture(combined)) {
        setError("Scheduled time must be in the future");
        setDatetime(null);
        onValidationChange?.(false);
        return;
      }

      setDatetime(combined);
      onDateTimeChange(combined);
      onValidationChange?.(true);
    } catch (err) {
      setError("Invalid date or time");
      setDatetime(null);
      onValidationChange?.(false);
    }
  }, [selectedDate, selectedHours, selectedMinutes, selectedAMPM, onDateTimeChange, onValidationChange]);

  return (
    <div className="flex flex-col h-full bg-card border border-border rounded-xl overflow-hidden">
      {/* Header */}
      <div className="border-b border-border bg-muted/30 px-6 py-4 flex-shrink-0">
        <div className="flex items-center gap-2 mb-2">
          <Calendar size={16} className="text-muted-foreground" />
          <h3 className="text-sm font-semibold text-foreground">Schedule Time</h3>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6 space-y-5">
        {/* Date Picker */}
        <div>
          <label className="block text-sm font-medium text-foreground mb-2">Date</label>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            min={formatDateISO(now)}
            className="w-full bg-white rounded-xl px-4 py-2.5 text-sm text-foreground outline-none border border-transparent focus:border-accent-foreground/30 transition-all"
          />
        </div>

        {/* Time Picker */}
        <div>
          <label className="block text-sm font-medium text-foreground mb-2">Time</label>
          <div className="flex gap-3 items-end">
            {/* Hours */}
            <div className="flex-1">
              <label className="block text-xs text-muted-foreground mb-1">Hours</label>
              <select
                value={selectedHours}
                onChange={(e) => setSelectedHours(e.target.value)}
                className="w-full bg-white rounded-xl px-3 py-2.5 text-sm text-foreground outline-none border border-transparent focus:border-accent-foreground/30 transition-all"
              >
                {Array.from({ length: 12 }, (_, i) => {
                  const hour = String(i + 1).padStart(2, "0");
                  return (
                    <option key={hour} value={hour}>
                      {hour}
                    </option>
                  );
                })}
              </select>
            </div>

            {/* Minutes */}
            <div className="flex-1">
              <label className="block text-xs text-muted-foreground mb-1">Minutes</label>
              <select
                value={selectedMinutes}
                onChange={(e) => setSelectedMinutes(e.target.value)}
                className="w-full bg-white rounded-xl px-3 py-2.5 text-sm text-foreground outline-none border border-transparent focus:border-accent-foreground/30 transition-all"
              >
                {Array.from({ length: 60 }, (_, i) => {
                  const minute = String(i).padStart(2, "0");
                  return (
                    <option key={minute} value={minute}>
                      {minute}
                    </option>
                  );
                })}
              </select>
            </div>

            {/* AM/PM Toggle */}
            <div className="flex-1">
              <label className="block text-xs text-muted-foreground mb-1">Period</label>
              <div className="flex gap-2 bg-muted/30 rounded-xl p-1">
                <button
                  onClick={() => setSelectedAMPM("AM")}
                  className={`flex-1 py-1.5 rounded-lg text-sm font-medium transition-all ${
                    selectedAMPM === "AM"
                      ? "bg-white text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  AM
                </button>
                <button
                  onClick={() => setSelectedAMPM("PM")}
                  className={`flex-1 py-1.5 rounded-lg text-sm font-medium transition-all ${
                    selectedAMPM === "PM"
                      ? "bg-white text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  PM
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Error Message */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="flex items-start gap-2 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
                <AlertTriangle size={14} className="flex-shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Scheduled Time Summary */}
        <AnimatePresence>
          {datetime && !error && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 space-y-2"
            >
              <p className="text-xs font-semibold text-emerald-700 uppercase tracking-wide">Scheduled</p>
              <p className="text-sm text-emerald-900 font-medium">{formatISTDatetime(datetime)}</p>
              <p className="text-xs text-emerald-700">
                Email will be sent {getRelativeTimeString(datetime, now).toLowerCase()}
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
