import type { FrameCharmId, FrameCharmsMap, FramePlacedCharm, FrameStyle } from '../types';

export const MAX_FRAME_CHARMS = 6;

/** Playable SVG canvas coordinate bounds for placing charms around the B8 card frame */
export const FRAME_CHARM_BOUNDS = {
  minX: 34,
  maxX: 186,
  minY: 42,
  maxY: 250,
} as const;

/** Inner 3x4 inch (B8) card photo window safe-zone inside the 260x306 frame SVG */
export const FRAME_SAFE_ZONE = {
  x: 63,
  y: 72,
  width: 94,
  height: 146,
} as const;

/** Clean non-overlapping default border anchor positions around the frame */
export const DEFAULT_CHARM_ANCHORS: { x: number; y: number; rot: number }[] = [
  { x: 52, y: 62, rot: -12 },   // top-left corner
  { x: 166, y: 66, rot: 11 },   // top-right corner
  { x: 48, y: 146, rot: -8 },   // mid-left bezel
  { x: 172, y: 156, rot: 10 },  // mid-right bezel
  { x: 54, y: 230, rot: -9 },   // bottom-left corner
  { x: 164, y: 230, rot: 8 },   // bottom-right corner
];

export interface FrameStyleMeta {
  id: FrameStyle;
  labelTh: string;
  subLabel: string;
  swatch: string;
}

export const FRAME_STYLE_OPTIONS: FrameStyleMeta[] = [
  {
    id: 'clear_minimal',
    labelTh: 'เฟรมใสขอบมินิมอล',
    subLabel: 'Clear Minimal',
    swatch: '#F3F7FB',
  },
  {
    id: 'cream_white',
    labelTh: 'เฟรมขาวละมุน',
    subLabel: 'Cream White',
    swatch: '#FAF4EA',
  },
];

export interface FrameCharmMeta {
  id: FrameCharmId;
  labelTh: string;
  subLabel: string;
  swatch: string;
}

export const FRAME_CHARM_OPTIONS: FrameCharmMeta[] = [
  {
    id: 'ribbon_bow',
    labelTh: 'โบว์ริบบิ้นจิ๋ว',
    subLabel: 'Mini Satin Bow',
    swatch: '#EFA8B8',
  },
  {
    id: 'bear_charm',
    labelTh: 'ชาร์มหมี c16.29',
    subLabel: 'Signature Bear',
    swatch: '#B68A67',
  },
  {
    id: 'pearl_heart',
    labelTh: 'หัวใจมุก',
    subLabel: 'Pearl Heart',
    swatch: '#F8EFE8',
  },
  {
    id: 'dried_flower',
    labelTh: 'ดอกไม้แห้งมินิมอล',
    subLabel: 'Pressed Daisy',
    swatch: '#E6C99E',
  },
  {
    id: 'sparkle_star',
    labelTh: 'ดาววิ้งคอลเลกชัน',
    subLabel: 'Golden Sparkle',
    swatch: '#DFBE6F',
  },
  {
    id: 'letter_initial',
    labelTh: 'ตัวอักษรย่อชื่อ',
    subLabel: 'Custom Initial',
    swatch: '#2C3848',
  },
];

export const FRAME_CHARM_IDS: FrameCharmId[] = FRAME_CHARM_OPTIONS.map((c) => c.id);

export function getFrameStyleLabel(style?: FrameStyle): string {
  return FRAME_STYLE_OPTIONS.find((s) => s.id === style)?.labelTh ?? 'เฟรมใสขอบมินิมอล (Clear Minimal)';
}

export function getCharmLabelTh(id: FrameCharmId): string {
  return FRAME_CHARM_OPTIONS.find((c) => c.id === id)?.labelTh ?? id;
}

export function clampCharmPoint(x: number, y: number): { x: number; y: number } {
  const cx = Math.max(FRAME_CHARM_BOUNDS.minX, Math.min(FRAME_CHARM_BOUNDS.maxX, x));
  const cy = Math.max(FRAME_CHARM_BOUNDS.minY, Math.min(FRAME_CHARM_BOUNDS.maxY, y));
  return {
    x: Math.round(cx * 10) / 10,
    y: Math.round(cy * 10) / 10,
  };
}

export function isCharmOverlappingSafeZone(x: number, y: number, margin = 2): boolean {
  return (
    x > FRAME_SAFE_ZONE.x + margin &&
    x < FRAME_SAFE_ZONE.x + FRAME_SAFE_ZONE.width - margin &&
    y > FRAME_SAFE_ZONE.y + margin &&
    y < FRAME_SAFE_ZONE.y + FRAME_SAFE_ZONE.height - margin
  );
}

/** Picks the nearest unoccupied default border anchor for a newly added charm */
export function getNextAvailableAnchor(existing: FramePlacedCharm[]): { x: number; y: number; rot: number } {
  for (const anchor of DEFAULT_CHARM_ANCHORS) {
    const occupied = existing.some((c) => Math.hypot(c.x - anchor.x, c.y - anchor.y) < 18);
    if (!occupied) return anchor;
  }
  const fallback = DEFAULT_CHARM_ANCHORS[existing.length % DEFAULT_CHARM_ANCHORS.length];
  return {
    x: fallback.x + ((existing.length % 3) - 1) * 8,
    y: fallback.y + 6,
    rot: fallback.rot,
  };
}

/** Converts placed charm coordinates into a grouped quantity map */
export function buildCharmsMapFromLayout(layout?: FramePlacedCharm[]): FrameCharmsMap | undefined {
  if (!layout || layout.length === 0) return undefined;
  const out: FrameCharmsMap = {};
  for (const item of layout.slice(0, MAX_FRAME_CHARMS)) {
    out[item.type] = (out[item.type] ?? 0) + 1;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

/** Converts a legacy quantity map into default-anchored placed charms */
export function buildDefaultLayoutFromCharmsMap(charms?: FrameCharmsMap): FramePlacedCharm[] {
  if (!charms) return [];
  const list: FramePlacedCharm[] = [];
  for (const id of FRAME_CHARM_IDS) {
    const qty = Math.max(0, Math.floor(Number(charms[id] ?? 0)));
    for (let i = 0; i < qty; i++) {
      if (list.length >= MAX_FRAME_CHARMS) break;
      const anchor = DEFAULT_CHARM_ANCHORS[list.length % DEFAULT_CHARM_ANCHORS.length];
      list.push({
        id: `c${list.length + 1}`,
        type: id,
        x: anchor.x,
        y: anchor.y,
        rot: anchor.rot,
      });
    }
  }
  return list;
}

/** Describes a charm's SVG coordinate as a clear Thai placement zone for craftsman reference */
export function describeFrameZone(x: number, y: number): string {
  const horiz = x < 82 ? 'ซ้าย' : x > 138 ? 'ขวา' : 'กลาง';
  const vert = y < 100 ? 'บน' : y > 192 ? 'ล่าง' : 'กลาง';
  if (vert === 'กลาง' && horiz === 'กลาง') return 'กลางการ์ด (โซนรูป)';
  if (vert === 'บน' && horiz === 'กลาง') return 'ขอบบนตรงกลาง';
  if (vert === 'ล่าง' && horiz === 'กลาง') return 'ขอบล่างตรงกลาง';
  if (vert === 'กลาง') return horiz === 'ซ้าย' ? 'ขอบซ้าย' : 'ขอบขวา';
  return `มุม${vert}${horiz}`;
}

export function getFrameCharmCount(charms?: FrameCharmsMap): number {
  if (!charms) return 0;
  let total = 0;
  for (const id of FRAME_CHARM_IDS) {
    const qty = Number(charms[id] ?? 0);
    if (Number.isFinite(qty) && qty > 0) {
      total += Math.floor(qty);
    }
  }
  return Math.min(MAX_FRAME_CHARMS, total);
}

export function sanitizeFrameCharms(raw?: unknown): FrameCharmsMap | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, unknown>;
  const out: FrameCharmsMap = {};
  let remaining = MAX_FRAME_CHARMS;

  for (const id of FRAME_CHARM_IDS) {
    if (remaining <= 0) break;
    const rawQty = obj[id];
    if (typeof rawQty === 'number' && Number.isFinite(rawQty) && rawQty > 0) {
      const clamped = Math.min(remaining, Math.floor(rawQty));
      if (clamped > 0) {
        out[id] = clamped;
        remaining -= clamped;
      }
    }
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

export function sanitizeFrameCharmLayout(raw?: unknown): FramePlacedCharm[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const validIds = new Set<string>(FRAME_CHARM_IDS);
  const out: FramePlacedCharm[] = [];

  for (let i = 0; i < raw.length && out.length < MAX_FRAME_CHARMS; i++) {
    const entry = raw[i];
    if (!entry || typeof entry !== 'object') continue;
    const obj = entry as Record<string, unknown>;
    const type = typeof obj.type === 'string' && validIds.has(obj.type) ? (obj.type as FrameCharmId) : null;
    const xRaw = Number(obj.x);
    const yRaw = Number(obj.y);
    if (!type || !Number.isFinite(xRaw) || !Number.isFinite(yRaw)) continue;

    const clampedX = Math.max(0, Math.min(260, Math.round(xRaw * 10) / 10));
    const clampedY = Math.max(0, Math.min(306, Math.round(yRaw * 10) / 10));
    const idRaw = typeof obj.id === 'string' ? obj.id.trim().slice(0, 24) : '';
    const rotRaw = typeof obj.rot === 'number' && Number.isFinite(obj.rot) ? obj.rot : undefined;

    out.push({
      id: idRaw || `c${out.length + 1}`,
      type,
      x: clampedX,
      y: clampedY,
      ...(rotRaw !== undefined ? { rot: Math.max(-90, Math.min(90, Math.round(rotRaw))) } : {}),
    });
  }

  return out.length > 0 ? out : undefined;
}

export function formatFrameCharmsSummary(
  charms?: FrameCharmsMap,
  initial?: string,
): string {
  if (!charms) return 'ไม่เพิ่มของตกแต่ง (เฟรมเปล่า)';
  const parts: string[] = [];
  for (const opt of FRAME_CHARM_OPTIONS) {
    const qty = charms[opt.id] ?? 0;
    if (qty > 0) {
      if (opt.id === 'letter_initial' && initial?.trim()) {
        parts.push(`${opt.labelTh} "${initial.trim()}" ×${qty}`);
      } else {
        parts.push(`${opt.labelTh} ×${qty}`);
      }
    }
  }
  return parts.length > 0 ? parts.join(', ') : 'ไม่เพิ่มของตกแต่ง (เฟรมเปล่า)';
}
