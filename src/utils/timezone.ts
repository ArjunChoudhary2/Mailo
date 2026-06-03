/**
 * Timezone utilities for IST (Indian Standard Time) handling
 * All functions work with IST (UTC+5:30) unless otherwise specified
 */

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000; // 5 hours 30 minutes in milliseconds

/**
 * Get current time in IST
 */
export function getNowInIST(): Date {
  const now = new Date();
  const utcTime = now.getTime();
  const istTime = new Date(utcTime + IST_OFFSET_MS);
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
 * Format IST datetime in readable format
 * Example: "Mon, 25 Jun 2026 at 10:30 AM IST"
 */
export function formatISTDatetime(date: Date): string {
  const dayName = date.toLocaleDateString("en-US", { weekday: "short" });
  const monthName = date.toLocaleDateString("en-US", { month: "short" });
  const dayNum = date.getDate();
  const year = date.getFullYear();
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const ampm = date.getHours() >= 12 ? "PM" : "AM";
  const displayHours = date.getHours() % 12 || 12;

  return `${dayName}, ${dayNum} ${monthName} ${year} at ${displayHours}:${minutes} ${ampm} IST`;
}

/**
 * Create DateTimeOffset string for API (ISO 8601 with +05:30 offset)
 * Example: "2026-06-01T10:30:00+05:30"
 */
export function createDateTimeOffsetString(istDate: Date): string {
  const year = istDate.getFullYear();
  const month = String(istDate.getMonth() + 1).padStart(2, "0");
  const day = String(istDate.getDate()).padStart(2, "0");
  const hours = String(istDate.getHours()).padStart(2, "0");
  const minutes = String(istDate.getMinutes()).padStart(2, "0");
  const seconds = String(istDate.getSeconds()).padStart(2, "0");

  return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}+05:30`;
}

/**
 * Check if a datetime is in the future
 */
export function isDatetimeInFuture(date: Date): boolean {
  const now = getNowInIST();
  return date.getTime() > now.getTime();
}

/**
 * Get relative time string (e.g., "in 2 hours", "in 3 days")
 */
export function getRelativeTimeString(targetDate: Date, baseDate?: Date): string {
  const now = baseDate || getNowInIST();
  const diffMs = targetDate.getTime() - now.getTime();

  if (diffMs < 0) {
    return "in the past";
  }

  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) {
    return "in less than a minute";
  }
  if (diffMins < 60) {
    return `in ${diffMins} minute${diffMins !== 1 ? "s" : ""}`;
  }
  if (diffHours < 24) {
    return `in ${diffHours} hour${diffHours !== 1 ? "s" : ""}`;
  }
  if (diffDays < 30) {
    return `in ${diffDays} day${diffDays !== 1 ? "s" : ""}`;
  }

  const diffMonths = Math.floor(diffDays / 30);
  return `in ${diffMonths} month${diffMonths !== 1 ? "s" : ""}`;
}
