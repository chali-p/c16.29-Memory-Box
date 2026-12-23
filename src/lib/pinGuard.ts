const PIN_GUARD_STORAGE_KEY = 'c1629_pin_guard_v1';
export const MAX_CONSECUTIVE_PIN_FAILS = 5;
export const PIN_LOCKOUT_MS = 15 * 60 * 1000; // 15 minutes

interface StoredPinGuard {
  failedAttempts: number;
  lockedUntil: number;
}

export interface PinGuardStatus {
  failedAttempts: number;
  remainingAttempts: number;
  lockedUntil: number;
  isLocked: boolean;
  remainingMs: number;
}

function readRawGuard(): StoredPinGuard {
  try {
    const raw = localStorage.getItem(PIN_GUARD_STORAGE_KEY);
    if (!raw) return { failedAttempts: 0, lockedUntil: 0 };
    const parsed = JSON.parse(raw) as Partial<StoredPinGuard>;
    return {
      failedAttempts: typeof parsed.failedAttempts === 'number' ? Math.max(0, parsed.failedAttempts) : 0,
      lockedUntil: typeof parsed.lockedUntil === 'number' ? Math.max(0, parsed.lockedUntil) : 0,
    };
  } catch {
    return { failedAttempts: 0, lockedUntil: 0 };
  }
}

function writeRawGuard(data: StoredPinGuard): void {
  try {
    localStorage.setItem(PIN_GUARD_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage errors
  }
}

export function getPinGuardStatus(now = Date.now()): PinGuardStatus {
  const raw = readRawGuard();
  if (raw.lockedUntil > 0 && now >= raw.lockedUntil) {
    // Lockout expired — reset attempts cleanly
    writeRawGuard({ failedAttempts: 0, lockedUntil: 0 });
    return {
      failedAttempts: 0,
      remainingAttempts: MAX_CONSECUTIVE_PIN_FAILS,
      lockedUntil: 0,
      isLocked: false,
      remainingMs: 0,
    };
  }

  const isLocked = raw.lockedUntil > now;
  const remainingMs = isLocked ? raw.lockedUntil - now : 0;
  return {
    failedAttempts: raw.failedAttempts,
    remainingAttempts: Math.max(0, MAX_CONSECUTIVE_PIN_FAILS - raw.failedAttempts),
    lockedUntil: raw.lockedUntil,
    isLocked,
    remainingMs,
  };
}

export function recordPinFailure(now = Date.now()): PinGuardStatus {
  const current = getPinGuardStatus(now);
  if (current.isLocked) {
    return current;
  }
  const nextAttempts = current.failedAttempts + 1;
  if (nextAttempts >= MAX_CONSECUTIVE_PIN_FAILS) {
    const lockedUntil = now + PIN_LOCKOUT_MS;
    writeRawGuard({ failedAttempts: nextAttempts, lockedUntil });
    return {
      failedAttempts: nextAttempts,
      remainingAttempts: 0,
      lockedUntil,
      isLocked: true,
      remainingMs: PIN_LOCKOUT_MS,
    };
  }
  writeRawGuard({ failedAttempts: nextAttempts, lockedUntil: 0 });
  return {
    failedAttempts: nextAttempts,
    remainingAttempts: MAX_CONSECUTIVE_PIN_FAILS - nextAttempts,
    lockedUntil: 0,
    isLocked: false,
    remainingMs: 0,
  };
}

export function resetPinGuard(): void {
  try {
    localStorage.removeItem(PIN_GUARD_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function formatLockoutCountdown(remainingMs: number): string {
  const totalSec = Math.max(0, Math.ceil(remainingMs / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
