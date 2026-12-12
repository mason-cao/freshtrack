// Formatting shared by the admin analytics sections. Dates are shown in UTC to
// match how the queries bucket days and weeks.
const numberFormatter = new Intl.NumberFormat("en-US");
const dayFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});
const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});
const dateTimeFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "UTC",
  timeZoneName: "short",
});

export function formatNumber(value: number): string {
  return numberFormatter.format(value);
}

/** "Sep 28" for a YYYY-MM-DD day. */
export function formatDay(day: string): string {
  return dayFormatter.format(new Date(`${day}T00:00:00.000Z`));
}

/** "Sep 28, 2026" for a timestamp. */
export function formatDate(value: string): string {
  return dateFormatter.format(new Date(value));
}

/** "Sep 28, 12:30 PM UTC" for a timestamp. */
export function formatDateTime(value: string): string {
  return dateTimeFormatter.format(new Date(value));
}

export function formatPercent(value: number | null): string {
  return value === null ? "-" : `${value}%`;
}
