import { isValidLookupPin, sanitizeAlphanumericPin } from '../data/inventory';
import { isValidFreeCardId, sanitizeFreeCardId } from './firebase';

const RESERVED_SINGLE_SEGMENTS = new Set([
  'ADMIN',
  'OPEN',
  'FREE',
  'GIFT',
  'API',
  'ASSETS',
  'SRC',
  'HOME',
  'CART',
  'INDEX',
]);

function getOrigin(): string {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }
  return '';
}

export function buildCardPath(code: string): string {
  const clean = sanitizeAlphanumericPin(code);
  return `/${clean}`;
}

export function buildFreeCardPath(freeId: string): string {
  const clean = sanitizeFreeCardId(freeId);
  return `/${clean}`;
}

export function buildReceiverOpenPath(): string {
  return '/open';
}

export function buildCardShareUrl(code: string): string {
  return `${getOrigin()}${buildCardPath(code)}`;
}

export function buildFreeCardShareUrl(freeId: string): string {
  return `${getOrigin()}${buildFreeCardPath(freeId)}`;
}

export function buildReceiverOpenUrl(): string {
  return `${getOrigin()}${buildReceiverOpenPath()}`;
}

export function extractRouteIdFromPath(pathname: string): {
  kind: 'admin' | 'open' | 'create_free' | 'card' | 'free_card' | 'home';
  id?: string;
} {
  const cleanPath = pathname.replace(/\/+$/, '');
  if (!cleanPath || cleanPath === '/') {
    return { kind: 'home' };
  }

  const segments = cleanPath.split('/').filter(Boolean);
  const firstLower = segments[0]?.toLowerCase() ?? '';

  if (firstLower === 'admin') {
    return { kind: 'admin' };
  }
  if (firstLower === 'open') {
    return { kind: 'open' };
  }
  if ((firstLower === 'free' || firstLower === 'gift') && segments.length === 1) {
    return { kind: 'create_free' };
  }

  // Explicit prefixed short paths: /c/K7A4, /card/K7A4, /g/XM9K4P, /free/XM9K4P
  if (segments.length === 2 && (firstLower === 'c' || firstLower === 'card')) {
    const code = sanitizeAlphanumericPin(segments[1]);
    if (isValidLookupPin(code)) return { kind: 'card', id: code };
  }
  if (segments.length === 2 && (firstLower === 'g' || firstLower === 'free' || firstLower === 'gift')) {
    const freeId = sanitizeFreeCardId(segments[1]);
    if (isValidFreeCardId(freeId)) return { kind: 'free_card', id: freeId };
  }

  // Root-level ultra-short paths: /K7A4 (4 chars) or /XM9K4P (6-16 chars)
  if (segments.length === 1) {
    const rawSeg = segments[0].trim();
    const upper = rawSeg.toUpperCase();
    if (!RESERVED_SINGLE_SEGMENTS.has(upper)) {
      const pinCandidate = sanitizeAlphanumericPin(rawSeg);
      if (rawSeg.length === 4 && isValidLookupPin(pinCandidate)) {
        return { kind: 'card', id: pinCandidate };
      }
      const freeCandidate = sanitizeFreeCardId(rawSeg);
      if (rawSeg.length >= 6 && rawSeg.length <= 16 && isValidFreeCardId(freeCandidate)) {
        return { kind: 'free_card', id: freeCandidate };
      }
    }
  }

  return { kind: 'home' };
}
