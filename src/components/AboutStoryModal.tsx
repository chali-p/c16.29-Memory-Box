import { AnimatePresence, motion } from 'motion/react';
import { ExternalLink, Heart, PenLine, ShoppingBag, Sparkles, X } from 'lucide-react';
import { DEFAULT_STORE_CONFIG } from '../data/festivals';
import type { FestivalConfig, StoreConfig } from '../types';

interface AboutStoryModalProps {
  open: boolean;
  onClose: () => void;
  storeConfig: StoreConfig;
  activeFestival: FestivalConfig;
  onOpenCatalog: () => void;
}

const HANDCRAFTED_STEPS = [
  {
    num: '01',
    titleTh: 'ออกแบบด้วยใจ',
    titleEn: 'Thoughtfully Designed',
    icon: Sparkles,
  },
  {
    num: '02',
    titleTh: 'ทำมือทีละชิ้น',
    titleEn: 'Handcrafted One by One',
    icon: Heart,
  },
  {
    num: '03',
    titleTh: 'เขียนรหัสลับด้วยลายมือ',
    titleEn: 'Hand-Signed PIN Tag',
    icon: PenLine,
  },
] as const;

export function AboutStoryModal({
  open,
  onClose,
  storeConfig,
  activeFestival,
  onOpenCatalog,
}: AboutStoryModalProps) {
  const pal = activeFestival.palette;
  const founderName =
    storeConfig.founder_name?.trim() || DEFAULT_STORE_CONFIG.founder_name || 'Chali | Founder of c16.29';
  const brandStory =
    storeConfig.brand_story?.trim() || DEFAULT_STORE_CONFIG.brand_story || '';
  const contactUrl =
    storeConfig.contact_url?.trim() && /^https?:\/\//i.test(storeConfig.contact_url.trim())
      ? storeConfig.contact_url.trim()
      : '';

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 sm:p-6 backdrop-blur-[2px]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="about-c1629-title"
            className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl paper-grain shadow-2xl"
            style={{
              backgroundColor: pal.canvas,
              color: pal.ink,
              border: `1px solid ${pal.border}`,
            }}
            initial={{ opacity: 0, y: 14, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.985 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div
              className="flex items-start justify-between gap-4 px-7 pt-7 pb-5 sm:px-9"
              style={{ borderBottom: `1px solid ${pal.border}` }}
            >
              <div>
                <p className="text-[11px] font-medium tracking-[0.18em] uppercase" style={{ color: pal.muted }}>
                  Our Story · c16.29
                </p>
                <h2
                  id="about-c1629-title"
                  className="mt-1 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-balance"
                >
                  เรื่องราวของ c16.29
                </h2>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="ปิดหน้าต่างเรื่องราวของร้าน"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors hover:bg-black/5"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Body */}
            <div className="px-7 py-7 sm:px-9 space-y-7">
              {/* Motto Callout — Minimalist Japanese editorial framing */}
              <div
                className="py-5 text-center space-y-2"
                style={{
                  borderTop: `1px solid ${pal.border}`,
                  borderBottom: `1px solid ${pal.border}`,
                }}
              >
                <p
                  className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-balance"
                  style={{ color: pal.ink }}
                >
                  “ไม่มีอะไรที่เป็นไปไม่ได้”
                </p>
                <p className="text-xs tracking-[0.14em] uppercase" style={{ color: pal.muted }}>
                  Nothing is Impossible · Timeless Keepsakes
                </p>
              </div>

              {/* Brand Story Prose */}
              <div className="space-y-3 text-sm sm:text-[15px] leading-relaxed" style={{ color: pal.ink }}>
                {brandStory.split('\n').map((para, idx) => {
                  const trimmed = para.trim();
                  if (!trimmed) return null;
                  return (
                    <p key={idx} className="leading-relaxed">
                      {trimmed}
                    </p>
                  );
                })}
              </div>

              {/* 3-Step Handcrafted With Care Strip */}
              <div
                className="pt-6 space-y-4"
                style={{ borderTop: `1px solid ${pal.border}` }}
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs font-medium tracking-[0.12em] uppercase" style={{ color: pal.muted }}>
                    Handcrafted With Care
                  </p>
                  <span className="text-xs" style={{ color: pal.muted }}>
                    3 ความใส่ใจจากเรา
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {HANDCRAFTED_STEPS.map((step) => {
                    const Icon = step.icon;
                    return (
                      <div
                        key={step.num}
                        className="rounded-2xl px-4 py-4 space-y-2.5"
                        style={{
                          backgroundColor: pal.surface,
                          border: `1px solid ${pal.border}`,
                        }}
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className="font-mono text-xs font-semibold tabular-nums"
                            style={{ color: pal.muted }}
                          >
                            {step.num}
                          </span>
                          <Icon className="h-4 w-4" style={{ color: pal.accent }} />
                        </div>
                        <div>
                          <p className="text-sm font-semibold leading-snug">{step.titleTh}</p>
                          <p className="mt-0.5 text-[11px]" style={{ color: pal.muted }}>
                            {step.titleEn}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Minimalist Founder Signature & Quiet Actions */}
              <div
                className="pt-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
                style={{ borderTop: `1px solid ${pal.border}` }}
              >
                <div>
                  <p className="font-display text-base sm:text-lg font-medium tracking-tight" style={{ color: pal.ink }}>
                    — {founderName}
                  </p>
                  {contactUrl && (
                    <a
                      href={contactUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 inline-flex items-center gap-1 text-xs underline underline-offset-4 hover:opacity-80"
                      style={{ color: pal.muted }}
                    >
                      <span>ทักทายเจ้าของร้าน (LINE / IG)</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenCatalog();
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs font-medium text-white transition-opacity hover:opacity-90 whitespace-nowrap shrink-0"
                  style={{ backgroundColor: pal.cardBg }}
                >
                  <ShoppingBag className="h-3.5 w-3.5" />
                  <span>เลือกดูของขวัญ &amp; การ์ด</span>
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
