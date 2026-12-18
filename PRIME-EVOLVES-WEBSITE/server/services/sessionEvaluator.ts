import type { TradingSessionSchedule } from '../types/market.js';

export interface SessionEvaluation {
  isOpen: boolean;
  reason: string;
}

function toUtcMinutes(hours: number, minutes: number): number {
  return hours * 60 + minutes;
}

function parseHm(hm: string): number {
  const [h, m] = hm.split(':').map(Number);
  return toUtcMinutes(h || 0, m || 0);
}

/**
 * Evaluates whether a market trading session is currently open based on UTC time.
 * Never assumes a market is open without checking its configured schedule.
 */
export function evaluateMarketSession(
  schedule: TradingSessionSchedule,
  now: Date = new Date()
): SessionEvaluation {
  const day = now.getUTCDay(); // 0 = Sun, 6 = Sat
  const mins = toUtcMinutes(now.getUTCHours(), now.getUTCMinutes());

  if (schedule.mode === '24/7' || schedule.mode === 'OTC_24_7') {
    return { isOpen: true, reason: schedule.description };
  }

  if (schedule.mode === '24/5') {
    // Closed Saturday all day, Sunday before 22:00 UTC, Friday at/after 22:00 UTC
    if (day === 6) {
      return { isOpen: false, reason: 'Weekend closure (reopens Sun 22:00 UTC)' };
    }
    if (day === 0 && mins < toUtcMinutes(22, 0)) {
      return { isOpen: false, reason: 'Weekend closure (opens Sun 22:00 UTC)' };
    }
    if (day === 5 && mins >= toUtcMinutes(22, 0)) {
      return { isOpen: false, reason: 'Weekend closure (closed Fri 22:00 UTC)' };
    }
    return { isOpen: true, reason: '24/5 Forex session active' };
  }

  if (schedule.mode === 'COMMODITIES_GLOBAL') {
    if (day === 6) {
      return { isOpen: false, reason: 'Weekend closure (reopens Sun 23:00 UTC)' };
    }
    if (day === 0 && mins < toUtcMinutes(23, 0)) {
      return { isOpen: false, reason: 'Weekend closure (opens Sun 23:00 UTC)' };
    }
    if (day === 5 && mins >= toUtcMinutes(22, 0)) {
      return { isOpen: false, reason: 'Weekend closure (closed Fri 22:00 UTC)' };
    }
    // Daily 1-hour settlement/maintenance break 22:00 - 23:00 UTC (Mon-Thu)
    if (day >= 1 && day <= 4 && mins >= toUtcMinutes(22, 0) && mins < toUtcMinutes(23, 0)) {
      return { isOpen: false, reason: 'Daily settlement break (22:00–23:00 UTC)' };
    }
    return { isOpen: true, reason: 'Commodities global session active' };
  }

  // Daily window sessions (US_EQUITIES, EU_INDICES, JP_INDICES)
  const activeDays = schedule.activeDays ?? [1, 2, 3, 4, 5];
  if (!activeDays.includes(day)) {
    return { isOpen: false, reason: `Market closed (${schedule.description})` };
  }

  if (schedule.openUtc && schedule.closeUtc) {
    const openMins = parseHm(schedule.openUtc);
    const closeMins = parseHm(schedule.closeUtc);
    if (mins < openMins || mins >= closeMins) {
      return { isOpen: false, reason: `Outside trading hours (${schedule.description})` };
    }
  }

  return { isOpen: true, reason: `Session active (${schedule.description})` };
}
