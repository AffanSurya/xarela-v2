/**
 * Utility for managing custom monthly budget/billing cycles (e.g., payday on the 26th).
 */

export interface BillingCycleRange {
  startDate: Date;
  endDate: Date;
  label: string; // e.g. "26 Okt - 25 Nov 2026" or "November 2026"
  daysLeft: number;
  totalDays: number;
}

/**
 * Returns the number of days in a specific year and month (0-indexed month).
 */
export function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

/**
 * Returns the active cycle month and year for a given reference date and resetDay.
 * For example, if resetDay = 26:
 * - On 15 Nov 2026: cycle ends 25 Nov 2026 -> cycle month = 11, year = 2026
 * - On 28 Nov 2026: cycle ends 25 Dec 2026 -> cycle month = 12, year = 2026
 * - On 15 Jan 2027: cycle ends 25 Jan 2027 -> cycle month = 1, year = 2027
 * If resetDay = 1:
 * - On 15 Nov 2026: cycle month = 11, year = 2026
 */
export function getActiveCycleMonthYear(
  date: Date = new Date(),
  resetDay: number = 1
): { month: number; year: number } {
  if (resetDay <= 1) {
    return { month: date.getMonth() + 1, year: date.getFullYear() };
  }

  const day = date.getDate();
  if (day >= resetDay) {
    // Current date is on or after reset day -> active cycle ends in the next month
    const nextMonth = date.getMonth() + 2; // 1-indexed next month (1-13)
    if (nextMonth > 12) {
      return { month: 1, year: date.getFullYear() + 1 };
    }
    return { month: nextMonth, year: date.getFullYear() };
  } else {
    // Current date is before reset day -> active cycle ends in the current month
    return { month: date.getMonth() + 1, year: date.getFullYear() };
  }
}

/**
 * Computes the exact start and end Date for a cycle given month (1-12), year, and resetDay (1-31).
 */
export function getBillingCycleForMonthYear(
  month: number,
  year: number,
  resetDay: number = 1,
  locale: "en" | "id" = "id"
): BillingCycleRange {
  // If standard calendar month (resetDay === 1)
  if (resetDay <= 1) {
    const startDate = new Date(year, month - 1, 1, 0, 0, 0, 0);
    const endDate = new Date(year, month, 0, 23, 59, 59, 999);
    const now = new Date();
    const daysLeft = Math.max(0, Math.ceil((endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));
    const totalDays = endDate.getDate();
    const label = new Intl.DateTimeFormat(locale === "id" ? "id-ID" : "en-US", {
      month: "long",
      year: "numeric",
    }).format(startDate);

    return { startDate, endDate, label, daysLeft, totalDays };
  }

  // If custom reset day (e.g. 26th)
  // The cycle corresponding to (month, year) started in the previous month on `resetDay`
  // and ends in `month` on `resetDay - 1`.
  let prevMonth = month - 2; // 0-indexed previous month
  let prevYear = year;
  if (prevMonth < 0) {
    prevMonth = 11;
    prevYear -= 1;
  }

  const endMonth = month - 1; // 0-indexed end month
  const endYear = year;

  const maxPrevDays = getDaysInMonth(prevYear, prevMonth);
  const actualStartDay = Math.min(resetDay, maxPrevDays);
  const startDate = new Date(prevYear, prevMonth, actualStartDay, 0, 0, 0, 0);

  const maxEndDays = getDaysInMonth(endYear, endMonth);
  const actualEndDay = Math.min(resetDay - 1, maxEndDays);
  const endDate = new Date(endYear, endMonth, actualEndDay, 23, 59, 59, 999);

  const now = new Date();
  const daysLeft = Math.max(0, Math.ceil((endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));
  const totalDays = Math.max(1, Math.round((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)));

  // Format label: e.g. "26 Okt - 25 Nov 2026"
  const startMonthStr = new Intl.DateTimeFormat(locale === "id" ? "id-ID" : "en-US", {
    month: "short",
  }).format(startDate);
  const endMonthStr = new Intl.DateTimeFormat(locale === "id" ? "id-ID" : "en-US", {
    month: "short",
  }).format(endDate);

  const label = `${actualStartDay} ${startMonthStr} - ${actualEndDay} ${endMonthStr} ${endYear}`;

  return { startDate, endDate, label, daysLeft, totalDays };
}

/**
 * Returns the active current cycle range for a given resetDay.
 */
export function getCurrentBillingCycle(
  resetDay: number = 1,
  locale: "en" | "id" = "id"
): BillingCycleRange {
  const { month, year } = getActiveCycleMonthYear(new Date(), resetDay);
  return getBillingCycleForMonthYear(month, year, resetDay, locale);
}
