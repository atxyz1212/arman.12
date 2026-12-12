export interface EvaluatedStoreStatus {
  isOpen: boolean;
  isManualOverride: boolean;
  badgeText: string;
  hoursSummary: string;
  opensText: string;
  closesText: string;
}

const LEGACY_DEFAULT_HOURS = 'Today: 11 AM - 11 PM';
export const DEFAULT_SCHEDULE_SUMMARY = 'Today: 12 PM - 11 PM';

export function normalizeHoursSummary(raw?: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed || trimmed === LEGACY_DEFAULT_HOURS) {
    return DEFAULT_SCHEDULE_SUMMARY;
  }
  return trimmed;
}

function getIndiaClockHour(): number {
  const now = new Date();
  const istMs = now.getTime() + (330 + now.getTimezoneOffset()) * 60000;
  const ist = new Date(istMs);
  return ist.getHours() + ist.getMinutes() / 60;
}

function to24Hour(hourStr: string, minStr: string | undefined, ampm: string): number {
  const base = Number(hourStr) % 12 + (/pm/i.test(ampm) ? 12 : 0);
  const mins = minStr ? Number(minStr) / 60 : 0;
  return base + mins;
}

function formatClockLabel(hourStr: string, minStr: string | undefined, ampm: string): string {
  const h = Number(hourStr);
  const m = minStr && Number(minStr) > 0 ? `:${minStr}` : '';
  return `${h}${m} ${ampm.toUpperCase()}`;
}

export function parseTimeWindow(summary?: string): {
  openHour: number;
  closeHour: number;
  opensText: string;
  closesText: string;
} {
  const normalized = normalizeHoursSummary(summary);
  const match = /(\d{1,2})(?::(\d{2}))?\s*(AM|PM)\s*[-–to]+\s*(\d{1,2})(?::(\d{2}))?\s*(AM|PM)/i.exec(
    normalized
  );

  if (!match) {
    return {
      openHour: 12,
      closeHour: 23,
      opensText: '12 PM',
      closesText: '11 PM',
    };
  }

  const openHour = to24Hour(match[1], match[2], match[3]);
  let closeHour = to24Hour(match[4], match[5], match[6]);
  if (closeHour <= openHour) {
    closeHour += 24;
  }

  return {
    openHour,
    closeHour,
    opensText: formatClockLabel(match[1], match[2], match[3]),
    closesText: formatClockLabel(match[4], match[5], match[6]),
  };
}

export function evaluateStoreStatus(
  settings: {
    isOpen: boolean;
    statusBadgeText: string;
    hoursSummary: string;
  },
  currentIstHour: number = getIndiaClockHour()
): EvaluatedStoreStatus {
  const normalizedSummary = normalizeHoursSummary(settings.hoursSummary);
  const { openHour, closeHour, opensText, closesText } = parseTimeWindow(normalizedSummary);

  // Respect explicit manual override set from Admin Panel
  const badgeLower = (settings.statusBadgeText || '').toLowerCase();
  const isManualClosed =
    !settings.isOpen &&
    (badgeLower.includes('manual') ||
      badgeLower.includes('closed today') ||
      badgeLower.includes('holiday'));

  if (isManualClosed) {
    return {
      isOpen: false,
      isManualOverride: true,
      badgeText: settings.statusBadgeText || `Closed today · Opens ${opensText}`,
      hoursSummary: normalizedSummary,
      opensText,
      closesText,
    };
  }

  // Automatic IST schedule check (handles overnight ranges too if closeHour > 24)
  const isOpenNow =
    closeHour > 24
      ? currentIstHour >= openHour || currentIstHour < closeHour - 24
      : currentIstHour >= openHour && currentIstHour < closeHour;

  return {
    isOpen: isOpenNow,
    isManualOverride: false,
    badgeText: isOpenNow ? `Open now · till ${closesText}` : `Closed now · opens ${opensText}`,
    hoursSummary: normalizedSummary,
    opensText,
    closesText,
  };
}

export { getIndiaClockHour };
