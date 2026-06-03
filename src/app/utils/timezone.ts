/**
 * Timezone utilities for IST (Asia/Kolkata) handling
 * Default timezone: IST (UTC+5:30)
 */

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000; // 5 hours 30 minutes in milliseconds

/**
 * Get current date/time in IST
 */
export function getNowInIST(): Date {
  const now = new Date();
  const istTime = new Date(now.getTime() + (now.getTimezoneOffset() * 60 * 1000) + IST_OFFSET_MS);
  return istTime;
}

/**
 * Convert UTC date to IST
 */
export function convertUTCToIST(utcDate: Date): Date {
  return new Date(utcDate.getTime() + IST_OFFSET_MS);
}

/**
 * Convert IST date to UTC
 */
export function convertISTToUTC(istDate: Date): Date {
  return new Date(istDate.getTime() - IST_OFFSET_MS);
}

/**
 * Format date as ISO string (YYYY-MM-DD)
 */
export function formatDateISO(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Format datetime for display in IST with timezone indicator
 */
export function formatISTDatetime(date: Date): string {
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }) + " at " + date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  }) + " IST";
}

/**
 * Parse date string (YYYY-MM-DD) and return Date object
 */
export function parseDateISO(dateString: string): Date {
  const [year, month, day] = dateString.split("-").map(Number);
  return new Date(year, month - 1, day);
}

/**
 * Create a DateTimeOffset string for API requests
 * Input: IST date selected by user
 * Output: ISO string with +05:30 offset
 */
export function createDateTimeOffsetString(istDate: Date): string {
  const year = istDate.getFullYear();
  const month = String(istDate.getMonth() + 1).padStart(2, "0");
  const day = String(istDate.getDate()).padStart(2, "0");
  const hours = String(istDate.getHours()).padStart(2, "0");
  const minutes = String(istDate.getMinutes()).padStart(2, "0");
  const seconds = String(istDate.getSeconds()).padStart(2, "0");
  
  // IST offset is +05:30
  return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}+05:30`;
}

/**
 * Validate that selected datetime is in the future
 */
export function isDatetimeInFuture(date: Date): boolean {
  return date.getTime() > Date.now();
}

/**
 * Calculate relative time string (e.g., "in 2 hours", "in 3 days")
 */
export function getRelativeTimeString(targetDate: Date, referenceDate: Date = new Date()): string {
  const diffMs = targetDate.getTime() - referenceDate.getTime();
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffMins < 1) return "in a moment";
  if (diffMins < 60) return `in ${diffMins} minute${diffMins > 1 ? "s" : ""}`;
  if (diffHours < 24) return `in ${diffHours} hour${diffHours > 1 ? "s" : ""}`;
  if (diffDays < 30) return `in ${diffDays} day${diffDays > 1 ? "s" : ""}`;

  const diffMonths = Math.floor(diffDays / 30);
  return `in ${diffMonths} month${diffMonths > 1 ? "s" : ""}`;
}
