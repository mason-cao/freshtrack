// When expiry reminder emails go out: in each user's local morning, at most
// once per local day, for items expiring today through REMINDER_WINDOW_DAYS out.
import { localDateAndHour } from "./time-zone";

/** Local hours [start, end) in which a reminder may be sent. */
export const REMINDER_SEND_HOURS = { start: 8, end: 21 } as const;
/** Items expiring today through this many days from today are included. */
export const REMINDER_WINDOW_DAYS = 2;

export function isReminderDue({
  now,
  timeZone,
  lastReminderOn,
}: {
  now: Date;
  timeZone: string;
  lastReminderOn: string | null;
}): { due: boolean; today: string } {
  const { date: today, hour } = localDateAndHour(now, timeZone);
  const inSendHours = hour >= REMINDER_SEND_HOURS.start && hour < REMINDER_SEND_HOURS.end;
  const alreadySentToday = lastReminderOn !== null && lastReminderOn >= today;
  return { due: inSendHours && !alreadySentToday, today };
}

type SchedulerEnv = Partial<Record<"NODE_ENV" | "NEXT_PHASE" | "REMINDER_SCHEDULER", string>>;

/** The in-process scheduler runs in the production server unless switched off. */
export function shouldRunReminderScheduler(env: SchedulerEnv): boolean {
  if (env.NEXT_PHASE === "phase-production-build") return false;
  if (env.REMINDER_SCHEDULER === "off") return false;
  return env.NODE_ENV === "production" || env.REMINDER_SCHEDULER === "on";
}
