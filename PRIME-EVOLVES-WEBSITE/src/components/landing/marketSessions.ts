/** Opening hours of the four main forex sessions, in each city's own local time. */
export interface MarketSession {
  city: string;
  timeZone: string;
  opensAt: number;
  closesAt: number;
}

export const MARKET_SESSIONS: Record<
  "london" | "tokyo" | "sydney" | "newYork",
  MarketSession
> = {
  london: {
    city: "London",
    timeZone: "Europe/London",
    opensAt: 8,
    closesAt: 17,
  },
  tokyo: { city: "Tokyo", timeZone: "Asia/Tokyo", opensAt: 9, closesAt: 18 },
  sydney: {
    city: "Sydney",
    timeZone: "Australia/Sydney",
    opensAt: 9,
    closesAt: 18,
  },
  newYork: {
    city: "New York",
    timeZone: "America/New_York",
    opensAt: 8,
    closesAt: 17,
  },
};

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

const formatters = new Map<string, Intl.DateTimeFormat>();

/** The city's wall clock, written as if it were UTC so that it can be calculated with. */
function toLocal(time: number, timeZone: string): number {
  let format = formatters.get(timeZone);
  if (!format) {
    format = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
    });
    formatters.set(timeZone, format);
  }
  const part = Object.fromEntries(
    format.formatToParts(time).map((p) => [p.type, Number(p.value)]),
  );
  return Date.UTC(
    part.year,
    part.month - 1,
    part.day,
    part.hour,
    part.minute,
    part.second,
  );
}

/** Real time at which the city's clock shows `local`. The second step settles clock changes. */
function fromLocal(local: number, timeZone: string): number {
  const guess = local - (toLocal(local, timeZone) - local);
  return guess - (toLocal(guess, timeZone) - local);
}

export type SessionStatus = { open: true } | { open: false; opensIn: number };

export function getSessionStatus(
  session: MarketSession,
  now: number,
): SessionStatus {
  const local = toLocal(now, session.timeZone);
  const today = Math.floor(local / DAY) * DAY;
  for (let i = 0; i < 8; i += 1) {
    const day = today + i * DAY;
    const weekday = new Date(day).getUTCDay();
    if (weekday === 0 || weekday === 6) continue;
    const opens = fromLocal(
      day + session.opensAt * 60 * MINUTE,
      session.timeZone,
    );
    const closes = fromLocal(
      day + session.closesAt * 60 * MINUTE,
      session.timeZone,
    );
    if (now < opens) return { open: false, opensIn: opens - now };
    if (now < closes) return { open: true };
  }
  return { open: false, opensIn: 0 };
}

/** "1d 3h", "12h 50m" or "50m" */
export function formatCountdown(ms: number): string {
  const minutes = Math.max(1, Math.ceil(ms / MINUTE));
  const hours = Math.floor(minutes / 60);
  if (hours >= 24) return `${Math.floor(hours / 24)}d ${hours % 24}h`;
  if (hours > 0) return `${hours}h ${minutes % 60}m`;
  return `${minutes}m`;
}
