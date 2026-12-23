import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, ArrowRight, Loader2, Lock, X } from 'lucide-react';
import { isValidLookupPin, sanitizeAlphanumericPin } from '../data/inventory';
import { fetchCardByCode } from '../lib/firebase';
import { playTapChime } from '../lib/musicBox';
import {
  formatLockoutCountdown,
  getPinGuardStatus,
  recordPinFailure,
  resetPinGuard,
  type PinGuardStatus,
} from '../lib/pinGuard';
import type { FestivalConfig } from '../types';

interface PinLookupModalProps {
  open: boolean;
  onClose: () => void;
  festival: FestivalConfig;
  onSubmitPin: (code: string) => void;
  showSampleHint?: boolean;
}

export function PinLookupModal({
  open,
  onClose,
  festival,
  onSubmitPin,
  showSampleHint = true,
}: PinLookupModalProps) {
  const [pin, setPin] = useState('');
  const [checking, setChecking] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [guard, setGuard] = useState<PinGuardStatus>(() => getPinGuardStatus());
  const inputRef = useRef<HTMLInputElement | null>(null);
  const pal = festival.palette;

  // Refresh lockout status whenever modal opens and tick countdown every second while locked
  useEffect(() => {
    if (!open) {
      setPin('');
      setErrorMsg('');
      setChecking(false);
      return;
    }

    const syncGuard = () => setGuard(getPinGuardStatus());
    syncGuard();

    const timer = window.setInterval(syncGuard, 1000);
    const focusTimer = window.setTimeout(() => {
      if (!getPinGuardStatus().isLocked) {
        inputRef.current?.focus();
      }
    }, 120);

    return () => {
      window.clearInterval(timer);
      window.clearTimeout(focusTimer);
    };
  }, [open]);

  // Escape to close
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const handlePinChange = (raw: string) => {
    if (guard.isLocked || checking) return;
    const clean = sanitizeAlphanumericPin(raw);
    if (clean.length > pin.length) {
      playTapChime(1);
    }
    setPin(clean);
    if (errorMsg) setErrorMsg('');
  };

  const submit = async (rawCode: string) => {
    const latestGuard = getPinGuardStatus();
    setGuard(latestGuard);
    if (latestGuard.isLocked) {
      setErrorMsg('กรอกรหัสผิดเกินกำหนด กรุณารอสักครู่');
      return;
    }

    const code = sanitizeAlphanumericPin(rawCode);
    if (!isValidLookupPin(code) || checking) return;

    setChecking(true);
    setErrorMsg('');
    try {
      const card = await fetchCardByCode(code);
      if (card) {
        resetPinGuard();
        setGuard(getPinGuardStatus());
        playTapChime(3);
        onSubmitPin(code);
        setPin('');
        onClose();
        return;
      }

      const nextGuard = recordPinFailure();
      setGuard(nextGuard);
      setPin('');
      if (nextGuard.isLocked) {
        setErrorMsg('');
      } else {
        setErrorMsg(
          `ไม่พบรหัส #${code} (เหลือโอกาสอีก ${nextGuard.remainingAttempts} ครั้ง)`,
        );
        window.setTimeout(() => inputRef.current?.focus(), 60);
      }
    } catch {
      setErrorMsg('ตรวจสอบรหัสไม่สำเร็จ กรุณาลองอีกครั้ง');
    } finally {
      setChecking(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="w-full max-w-xs rounded-3xl p-6 shadow-2xl"
            style={{ backgroundColor: pal.canvas, color: pal.ink }}
            initial={{ opacity: 0, scale: 0.92, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 8 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-display text-lg font-semibold">รหัสเปิดการ์ด 4 หลัก</h2>
                <p className="text-[11px]" style={{ color: pal.muted }}>
                  ตัวอักษรภาษาอังกฤษหรือตัวเลข (เช่น K7A4)
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="ปิด"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl hover:bg-black/5 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {guard.isLocked ? (
              <div
                className="rounded-2xl bg-white p-5 text-center space-y-3 mb-4"
                style={{ border: `1px solid ${pal.border}` }}
              >
                <div
                  className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-amber-50 text-amber-700"
                >
                  <Lock className="h-5 w-5" />
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-amber-900">
                    กรอกรหัสผิดติดต่อกัน 5 ครั้ง
                  </p>
                  <p className="text-[11px] leading-relaxed" style={{ color: pal.muted }}>
                    ระบบระงับการกรอกรหัสชั่วคราว 15 นาที เพื่อความปลอดภัยของการ์ดความทรงจำ
                  </p>
                </div>
                <div
                  className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-mono text-base font-bold tabular-nums"
                  style={{ backgroundColor: pal.surface, color: pal.cardBg }}
                >
                  <span>รออีก {formatLockoutCountdown(guard.remainingMs)}</span>
                </div>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submit(pin);
                }}
                className="space-y-4"
              >
                {/* 4 Clean Tappable Alphanumeric Character Boxes backed by a synced uppercase input */}
                <div
                  className="relative cursor-text"
                  onClick={() => inputRef.current?.focus()}
                >
                  <input
                    ref={inputRef}
                    type="text"
                    autoCapitalize="characters"
                    autoComplete="off"
                    autoCorrect="off"
                    spellCheck={false}
                    maxLength={4}
                    value={pin}
                    disabled={checking}
                    onChange={(e) => handlePinChange(e.target.value)}
                    aria-label="กรอกรหัสเปิดการ์ด 4 ตัว"
                    className="absolute inset-0 z-10 h-full w-full cursor-text opacity-0"
                  />
                  <div className="grid grid-cols-4 gap-2.5" aria-hidden="true">
                    {[0, 1, 2, 3].map((i) => {
                      const char = pin[i] ?? '';
                      const active = pin.length === i || (pin.length === 4 && i === 3);
                      return (
                        <div
                          key={i}
                          className="flex h-14 items-center justify-center rounded-2xl bg-white font-mono text-2xl font-bold uppercase tabular-nums transition-all shadow-2xs"
                          style={{
                            border: `1.5px solid ${
                              errorMsg
                                ? '#DC2626'
                                : active
                                  ? pal.cardBg
                                  : pal.border
                            }`,
                            color: pal.cardBg,
                          }}
                        >
                          {char || (
                            <span
                              className="h-2 w-2 rounded-full opacity-20"
                              style={{ backgroundColor: pal.ink }}
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {errorMsg && (
                  <p className="flex items-start gap-1.5 text-[11px] font-medium text-red-600 leading-snug">
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{errorMsg}</span>
                  </p>
                )}

                <button
                  type="submit"
                  disabled={!isValidLookupPin(pin) || checking}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-35"
                  style={{ backgroundColor: pal.cardBg }}
                >
                  {checking ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>กำลังตรวจสอบ...</span>
                    </>
                  ) : (
                    <>
                      <span>เปิดการ์ด</span>
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </form>
            )}

            {showSampleHint && !guard.isLocked && (
              <div
                className="mt-4 pt-3 text-center"
                style={{ borderTop: `1px solid ${pal.border}` }}
              >
                <button
                  type="button"
                  disabled={checking}
                  onClick={() => submit('2512')}
                  className="text-xs font-medium underline-offset-4 hover:underline disabled:opacity-40"
                  style={{ color: pal.muted }}
                >
                  ตัวอย่าง #2512
                </button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
