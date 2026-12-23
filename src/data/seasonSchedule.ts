import type { FestivalId, StoreConfig } from '../types';

export interface SeasonWindow {
  id: FestivalId;
  labelTh: string;
  startMonth: number; // 1..12
  startDay: number; // 1..31
  endMonth: number; // 1..12
  endDay: number; // 1..31
  /** Short Thai display label, e.g. '8–26 ธ.ค.' */
  rangeLabelTh: string;
}

const THAI_MONTH_SHORT = [
  '',
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
];

// Accurate Lunar New Year campaign windows by year (avoids clashing with Valentine's Day Feb 14)
const CNY_WINDOWS: Record<number, { sm: number; sd: number; em: number; ed: number }> = {
  2025: { sm: 1, sd: 22, em: 2, ed: 4 },
  2026: { sm: 2, sd: 15, em: 2, ed: 22 },
  2027: { sm: 1, sd: 30, em: 2, ed: 10 },
  2028: { sm: 1, sd: 20, em: 1, ed: 31 },
  2029: { sm: 2, sd: 6, em: 2, ed: 12 },
  2030: { sm: 1, sd: 27, em: 2, ed: 7 },
};

// Accurate Loy Krathong full-moon campaign windows by year (Thailand)
const LOY_KRATHONG_WINDOWS: Record<number, { sm: number; sd: number; em: number; ed: number }> = {
  2025: { sm: 11, sd: 1, em: 11, ed: 9 },
  2026: { sm: 11, sd: 19, em: 11, ed: 27 },
  2027: { sm: 11, sd: 8, em: 11, ed: 16 },
  2028: { sm: 11, sd: 1, em: 11, ed: 5 },
  2029: { sm: 11, sd: 15, em: 11, ed: 23 },
  2030: { sm: 11, sd: 4, em: 11, ed: 12 },
};

function formatRangeTh(sm: number, sd: number, em: number, ed: number): string {
  if (sm === em) {
    return `${sd}–${ed} ${THAI_MONTH_SHORT[sm]}`;
  }
  return `${sd} ${THAI_MONTH_SHORT[sm]} – ${ed} ${THAI_MONTH_SHORT[em]}`;
}

export function getBangkokDateParts(date: Date = new Date()): {
  year: number;
  month: number;
  day: number;
} {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Bangkok',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
    }).formatToParts(date);
    const year = Number(parts.find((p) => p.type === 'year')?.value ?? date.getFullYear());
    const month = Number(parts.find((p) => p.type === 'month')?.value ?? date.getMonth() + 1);
    const day = Number(parts.find((p) => p.type === 'day')?.value ?? date.getDate());
    return { year, month, day };
  } catch {
    return {
      year: date.getFullYear(),
      month: date.getMonth() + 1,
      day: date.getDate(),
    };
  }
}

export function getSeasonalSchedule(year: number): SeasonWindow[] {
  const cny = CNY_WINDOWS[year] ?? { sm: 1, sd: 25, em: 2, ed: 5 };
  const loy = LOY_KRATHONG_WINDOWS[year] ?? { sm: 11, sd: 12, em: 11, ed: 20 };

  return [
    {
      id: 'new_year',
      labelTh: 'ปีใหม่',
      startMonth: 12,
      startDay: 27,
      endMonth: 1,
      endDay: 15,
      rangeLabelTh: formatRangeTh(12, 27, 1, 15),
    },
    {
      id: 'chinese_new_year',
      labelTh: 'ตรุษจีน',
      startMonth: cny.sm,
      startDay: cny.sd,
      endMonth: cny.em,
      endDay: cny.ed,
      rangeLabelTh: formatRangeTh(cny.sm, cny.sd, cny.em, cny.ed),
    },
    {
      id: 'valentine',
      labelTh: 'วาเลนไทน์',
      startMonth: 2,
      startDay: 11,
      endMonth: 2,
      endDay: 16,
      rangeLabelTh: formatRangeTh(2, 11, 2, 16),
    },
    {
      id: 'white_day',
      labelTh: 'ไวท์เดย์',
      startMonth: 3,
      startDay: 1,
      endMonth: 3,
      endDay: 16,
      rangeLabelTh: formatRangeTh(3, 1, 3, 16),
    },
    {
      id: 'songkran',
      labelTh: 'สงกรานต์',
      startMonth: 4,
      startDay: 1,
      endMonth: 4,
      endDay: 20,
      rangeLabelTh: formatRangeTh(4, 1, 4, 20),
    },
    {
      id: 'mothers_day',
      labelTh: 'วันแม่',
      startMonth: 8,
      startDay: 1,
      endMonth: 8,
      endDay: 16,
      rangeLabelTh: formatRangeTh(8, 1, 8, 16),
    },
    {
      id: 'halloween',
      labelTh: 'ฮาโลวีน',
      startMonth: 10,
      startDay: 18,
      endMonth: 10,
      endDay: 31,
      rangeLabelTh: formatRangeTh(10, 18, 10, 31),
    },
    {
      id: 'loy_krathong',
      labelTh: 'ลอยกระทง',
      startMonth: loy.sm,
      startDay: loy.sd,
      endMonth: loy.em,
      endDay: loy.ed,
      rangeLabelTh: formatRangeTh(loy.sm, loy.sd, loy.em, loy.ed),
    },
    {
      id: 'fathers_day',
      labelTh: 'วันพ่อ',
      startMonth: 12,
      startDay: 1,
      endMonth: 12,
      endDay: 7,
      rangeLabelTh: formatRangeTh(12, 1, 12, 7),
    },
    {
      id: 'christmas',
      labelTh: 'คริสต์มาส',
      startMonth: 12,
      startDay: 8,
      endMonth: 12,
      endDay: 26,
      rangeLabelTh: formatRangeTh(12, 8, 12, 26),
    },
  ];
}

function toMonthDayKey(month: number, day: number): number {
  return month * 100 + day;
}

function isInWindow(month: number, day: number, win: SeasonWindow): boolean {
  const current = toMonthDayKey(month, day);
  const start = toMonthDayKey(win.startMonth, win.startDay);
  const end = toMonthDayKey(win.endMonth, win.endDay);
  if (start <= end) {
    return current >= start && current <= end;
  }
  // Wraps across year boundary (e.g. Dec 27 -> Jan 15)
  return current >= start || current <= end;
}

/**
 * Returns the active seasonal festival window for the given date in Thailand time,
 * or null during quiet off-peak weeks.
 */
export function getActiveSeasonWindow(date: Date = new Date()): SeasonWindow | null {
  const { year, month, day } = getBangkokDateParts(date);
  const schedule = getSeasonalSchedule(year);
  // Check Chinese New Year before Valentine's so exact CNY dates (e.g. Feb 15–16, 2026) take priority
  const ordered = [
    ...schedule.filter((w) => w.id === 'chinese_new_year'),
    ...schedule.filter((w) => w.id !== 'chinese_new_year'),
  ];
  return ordered.find((w) => isInWindow(month, day, w)) ?? null;
}

/**
 * Returns the next upcoming seasonal festival window after the given date (Thailand time).
 */
export function getNextSeasonWindow(date: Date = new Date()): SeasonWindow {
  const { year, month, day } = getBangkokDateParts(date);
  const current = toMonthDayKey(month, day);
  const schedule = getSeasonalSchedule(year);

  const upcomingThisYear = schedule
    .map((win) => ({ win, start: toMonthDayKey(win.startMonth, win.startDay) }))
    .filter(({ start }) => start > current)
    .sort((a, b) => a.start - b.start);

  if (upcomingThisYear.length > 0) {
    return upcomingThisYear[0].win;
  }

  // Wrap around to the earliest window next year (New Year or CNY)
  const nextYearSchedule = getSeasonalSchedule(year + 1);
  return (
    nextYearSchedule.find((w) => w.id === 'chinese_new_year') ??
    nextYearSchedule[0]
  );
}

/**
 * Returns whether automatic seasonal theme switching is enabled (default true).
 */
export function isAutoSeasonThemeEnabled(
  storeConfig: StoreConfig | null | undefined,
): boolean {
  return storeConfig?.auto_season_theme !== false;
}

/**
 * Resolves the effective home page festival theme:
 * - When auto_season_theme is enabled (default): uses the active Thai/international festival window,
 *   falling back to storeConfig.active_home_festival during off-peak weeks.
 * - When disabled: uses storeConfig.active_home_festival directly.
 */
export function resolveActiveHomeFestival(
  storeConfig: StoreConfig | null | undefined,
  date: Date = new Date(),
): FestivalId {
  const fallback: FestivalId = storeConfig?.active_home_festival ?? 'christmas';
  if (!isAutoSeasonThemeEnabled(storeConfig)) {
    return fallback;
  }
  const active = getActiveSeasonWindow(date);
  return active ? active.id : fallback;
}
