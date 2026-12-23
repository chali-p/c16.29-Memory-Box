import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Dices, Heart, Plus, RotateCcw, Shirt, Sparkles, X, ZoomIn } from 'lucide-react';
import { getFestival } from '../data/festivals';
import { resolveProductSaleState } from '../data/inventory';
import {
  getDefaultOutfit,
  getRandomOutfit,
  getWardrobeOptions,
  WARDROBE_TABS,
  type WardrobeCategory,
} from '../data/wardrobe';
import { playTapChime } from '../lib/musicBox';
import type {
  BagEditionYear,
  BearCustomization,
  BearOutfitSelection,
  ShirtSize,
  StoreConfig,
  TeePrintStyle,
} from '../types';
import { ProductZoomLightbox } from './ProductZoomLightbox';
import { WhiteTeeMockup } from './WhiteTeeMockup';

export interface ConfiguredTeeItem {
  shirtSize: ShirtSize;
  teeStyle: TeePrintStyle;
  editionYear: BagEditionYear;
  bearCustomization?: BearCustomization;
}

interface TShirtDesignerModalProps {
  open: boolean;
  mode?: 'single' | 'couple';
  onClose: () => void;
  storeConfig?: StoreConfig;
  price: number;
  remainingStock?: number;
  stockLimit?: number;
  onAddTShirtToCart: (payload: ConfiguredTeeItem) => void;
  onAddCoupleTeesToCart?: (payload: [ConfiguredTeeItem, ConfiguredTeeItem]) => void;
}

interface TeeDraft {
  teeStyle: TeePrintStyle;
  editionYear: BagEditionYear;
  outfit: BearOutfitSelection;
  shirtSize: ShirtSize;
}

const SHIRT_SIZES: ShirtSize[] = ['S', 'M', 'L', 'XL', 'Oversize'];

function makeSecondDefaultOutfit(base: BearOutfitSelection): BearOutfitSelection {
  return {
    ...base,
    hat: 'crown',
    neck: 'gold_bow',
    prop: 'camera',
  };
}

function getDraftDesignLabel(d: TeeDraft): string {
  return d.teeStyle === 'annual' ? `รุ่นปี ${d.editionYear}` : 'แต่งลายเอง';
}

export function TShirtDesignerModal({
  open,
  mode = 'single',
  onClose,
  storeConfig,
  price,
  remainingStock = 100,
  stockLimit = 100,
  onAddTShirtToCart,
  onAddCoupleTeesToCart,
}: TShirtDesignerModalProps) {
  const isCouple = mode === 'couple';
  const neededUnits = isCouple ? 2 : 1;
  const stockSoldOut = remainingStock < neededUnits;
  const statusState = resolveProductSaleState(
    isCouple ? 'couple_tee' : 'limited_tee',
    storeConfig,
    stockSoldOut,
  );
  const isSoldOut = !statusState.canOrder;
  const teeFest = getFestival(isCouple ? 'couple_tee' : 'limited_tee');
  const pal = teeFest.palette;

  const [tab, setTab] = useState<WardrobeCategory>('hat');
  const [activeShirt, setActiveShirt] = useState<0 | 1>(0);
  const [zoomOpen, setZoomOpen] = useState(false);

  const [drafts, setDrafts] = useState<[TeeDraft, TeeDraft]>(() => {
    const firstOutfit = getDefaultOutfit(getFestival('limited_tee'));
    return [
      { teeStyle: 'annual', editionYear: '2026', outfit: firstOutfit, shirtSize: 'M' },
      {
        teeStyle: 'annual',
        editionYear: '2027',
        outfit: makeSecondDefaultOutfit(firstOutfit),
        shirtSize: 'L',
      },
    ];
  });

  const currentIdx: 0 | 1 = isCouple ? activeShirt : 0;
  const current = drafts[currentIdx];

  const updateCurrent = (updater: (prev: TeeDraft) => TeeDraft) => {
    setDrafts((prev) => {
      const next: [TeeDraft, TeeDraft] = [prev[0], prev[1]];
      next[currentIdx] = updater(prev[currentIdx]);
      return next;
    });
  };

  const options = useMemo(() => getWardrobeOptions(tab, teeFest), [tab, teeFest]);

  const toConfigured = (d: TeeDraft): ConfiguredTeeItem => ({
    shirtSize: d.shirtSize,
    teeStyle: d.teeStyle,
    editionYear: d.editionYear,
    bearCustomization:
      d.teeStyle === 'custom' ? { ...d.outfit, pinPlacement: 'on_bear' } : undefined,
  });

  const handleConfirm = () => {
    if (isSoldOut) return;
    if (isCouple && onAddCoupleTeesToCart) {
      onAddCoupleTeesToCart([toConfigured(drafts[0]), toConfigured(drafts[1])]);
    } else {
      onAddTShirtToCart(toConfigured(drafts[0]));
    }
    playTapChime(3);
    onClose();
  };

  const activePrintPreset =
    current.teeStyle === 'annual' ? current.editionYear : ('custom' as const);

  const selectPrintPreset = (preset: '2026' | '2027' | 'custom') => {
    playTapChime(1);
    if (preset === 'custom') {
      updateCurrent((prev) => ({ ...prev, teeStyle: 'custom' }));
    } else {
      updateCurrent((prev) => ({
        ...prev,
        teeStyle: 'annual',
        editionYear: preset,
      }));
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/45 p-3 sm:p-5 backdrop-blur-[2px]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl shadow-2xl"
            style={{ backgroundColor: pal.canvas, color: pal.ink }}
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div
              className="flex items-center justify-between gap-4 px-5 py-4 sm:px-7"
              style={{ borderBottom: `1px solid ${pal.border}` }}
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[11px] font-medium" style={{ color: pal.muted }}>
                    {isCouple
                      ? 'แพ็คคู่ 2 ตัว · เลือกลาย 2026 / 2027 หรือแต่งแยกคนละตัว + การ์ด 2 รหัส'
                      : 'Limited Edition · เลือกลายรุ่น 2026 / 2027 หรือแต่งลายหมีเอง'}
                  </p>
                  <span
                    className={`rounded-md px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap ${
                      statusState.isSaleClosed
                        ? 'bg-[#24211F] text-white'
                        : statusState.isSoldOut
                          ? 'bg-red-600 text-white'
                          : statusState.isPreOrder
                            ? 'bg-[#2C2520] text-[#F7E5B7]'
                            : 'bg-emerald-50 text-[#255C40] border border-[#255C40]/15'
                    }`}
                  >
                    {statusState.fullBadgeLabel}
                  </span>
                  <span className="rounded-md bg-black/5 px-2 py-0.5 text-[10px] font-semibold tabular-nums text-[#6E6761]">
                    {stockSoldOut
                      ? `ครบ ${stockLimit} ชิ้น`
                      : `จำกัด ${stockLimit} ชิ้น · เหลือ ${remainingStock} ชิ้น`}
                  </span>
                </div>
                <h2 className="font-display text-xl sm:text-2xl font-semibold truncate">
                  {isCouple ? 'ออกแบบเสื้อคู่น้องหมี' : 'ออกแบบเสื้อยืดน้องหมี'}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="ปิด"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl hover:bg-black/5 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Dual Shirt Toggle Bar (Couple Mode Only) */}
            {isCouple && (
              <div className="px-5 pt-3.5 sm:px-7">
                <div
                  className="grid grid-cols-2 gap-1.5 rounded-2xl p-1"
                  style={{ backgroundColor: pal.surface }}
                >
                  {(
                    [
                      { idx: 0 as const, label: 'ตัวที่ 1 (เสื้อตัวแรก)' },
                      { idx: 1 as const, label: 'ตัวที่ 2 (เสื้อตัวที่สอง)' },
                    ] as const
                  ).map((item) => {
                    const active = activeShirt === item.idx;
                    const d = drafts[item.idx];
                    return (
                      <button
                        key={item.idx}
                        type="button"
                        onClick={() => {
                          playTapChime(1);
                          setActiveShirt(item.idx);
                        }}
                        className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition-all ${
                          active ? 'bg-white shadow-sm' : 'opacity-65 hover:opacity-100'
                        }`}
                      >
                        <span className="truncate">{item.label}</span>
                        <span
                          className="rounded-md px-1.5 py-0.5 font-mono text-[10px]"
                          style={{ backgroundColor: pal.surface, color: pal.muted }}
                        >
                          {getDraftDesignLabel(d)} · {d.shirtSize}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-5 py-4 sm:px-7 sm:py-5">
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
                {/* Live Realistic White Crew-Neck T-Shirt Preview */}
                <div
                  className="relative lg:col-span-6 flex flex-col items-center justify-center rounded-3xl py-5 px-3 sm:px-4"
                  style={{ backgroundColor: pal.surface }}
                >
                  <span
                    className={`absolute top-3 left-3 z-10 rounded-md px-2.5 py-0.5 text-[10px] font-semibold whitespace-nowrap ${
                      statusState.isSaleClosed
                        ? 'bg-[#24211F] text-white'
                        : statusState.isSoldOut
                          ? 'bg-red-600 text-white'
                          : statusState.isPreOrder
                            ? 'bg-[#2C2520] text-[#F7E5B7]'
                            : 'bg-white/95 text-[#255C40] border border-[#255C40]/15'
                    }`}
                  >
                    {statusState.cardBadgeLabel}
                  </span>

                  {/* Subtle Top-Right Magnifying Glass Button */}
                  <button
                    type="button"
                    onClick={() => setZoomOpen(true)}
                    aria-label="ซูมดูรายละเอียดเสื้อ"
                    title="ซูมดูรายละเอียด"
                    className="absolute top-3 right-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/85 text-[#24211F] shadow-xs backdrop-blur-xs transition-all hover:scale-105 hover:bg-white"
                  >
                    <ZoomIn className="h-4 w-4" />
                  </button>

                  {isCouple ? (
                    <div className="flex w-full items-end justify-center gap-2 sm:gap-3">
                      {([0, 1] as const).map((idx) => {
                        const selected = activeShirt === idx;
                        const d = drafts[idx];
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => {
                              playTapChime(1);
                              if (selected) {
                                setZoomOpen(true);
                              } else {
                                setActiveShirt(idx);
                              }
                            }}
                            className={`group flex flex-col items-center rounded-2xl p-2 transition-all ${
                              selected
                                ? 'bg-white/80 shadow-md ring-2 cursor-zoom-in'
                                : 'opacity-70 hover:opacity-95 scale-[0.94] cursor-pointer'
                            }`}
                            style={{
                              outlineColor: pal.cardBg,
                              boxShadow: selected ? `0 0 0 2px ${pal.cardBg}` : undefined,
                            }}
                          >
                            <WhiteTeeMockup
                              festival={teeFest}
                              teeStyle={d.teeStyle}
                              editionYear={d.editionYear}
                              customization={d.outfit}
                              size={162}
                            />
                            <span
                              className="mt-1.5 text-[11px] font-semibold tabular-nums"
                              style={{ color: selected ? pal.ink : pal.muted }}
                            >
                              ตัวที่ {idx + 1} · {getDraftDesignLabel(d)} · {d.shirtSize}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => setZoomOpen(true)}
                        aria-label="คลิกเพื่อซูมดูรายละเอียดเสื้อ"
                        className="cursor-zoom-in rounded-2xl transition-transform hover:scale-[1.015] focus:outline-none"
                      >
                        <WhiteTeeMockup
                          festival={teeFest}
                          teeStyle={current.teeStyle}
                          editionYear={current.editionYear}
                          customization={current.outfit}
                          size={296}
                        />
                      </button>
                      <p
                        className="mt-2 text-[11px] font-medium tabular-nums"
                        style={{ color: pal.muted }}
                      >
                        White Crew-Neck · {getDraftDesignLabel(current)} · ไซส์ {current.shirtSize} ·
                        รหัส 4 หลักซ่อนในหัวใจ
                      </p>
                    </>
                  )}
                </div>

                {/* Controls Column */}
                <div className="lg:col-span-6 space-y-4">
                  {statusState.isSaleClosed && (
                    <div
                      className="rounded-2xl px-3.5 py-2.5 text-xs font-medium"
                      style={{
                        backgroundColor: '#FAF2E2',
                        color: '#6E4811',
                        border: '1px solid rgba(180, 128, 48, 0.28)',
                      }}
                    >
                      {statusState.storeClosed
                        ? storeConfig?.store_closed_message?.trim() || 'ขณะนี้ร้านปิดรับออเดอร์ชั่วคราว'
                        : statusState.physicalClosed
                          ? storeConfig?.physical_closed_message?.trim() ||
                            'ขณะนี้เปิดจำหน่ายเฉพาะการ์ดความทรงจำออนไลน์ค่ะ สินค้าจับต้องได้จะเปิดจำหน่ายเร็วๆ นี้'
                          : 'รายการนี้ปิดการขายชั่วคราว คุณสามารถลองแต่งลายดูตัวอย่างก่อนได้ค่ะ'}
                    </div>
                  )}
                  {!statusState.isSaleClosed && statusState.isPreOrder && statusState.preorderNote && (
                    <div
                      className="flex items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5 text-xs"
                      style={{
                        backgroundColor: '#FAF2E2',
                        color: '#6E4811',
                        border: '1px solid rgba(180, 128, 48, 0.28)',
                      }}
                    >
                      <span className="font-semibold">Pre-order (พรีออเดอร์)</span>
                      <span className="font-medium text-right">{statusState.preorderNote}</span>
                    </div>
                  )}

                  {/* Print Edition Switcher: 2026 / 2027 / Custom */}
                  <div
                    className="rounded-2xl bg-white p-1.5 grid grid-cols-3 gap-1.5"
                    style={{ border: `1px solid ${pal.border}` }}
                  >
                    {(
                      [
                        {
                          id: '2026' as const,
                          label: 'ลายรุ่น 2026',
                          sub: 'Navy · Gold',
                        },
                        {
                          id: '2027' as const,
                          label: 'ลายรุ่น 2027',
                          sub: 'Rose · Pearl',
                        },
                        {
                          id: 'custom' as const,
                          label: 'แต่งลายเอง',
                          sub: 'Custom Bear',
                        },
                      ] as const
                    ).map((opt) => {
                      const active = activePrintPreset === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => selectPrintPreset(opt.id)}
                          className={`rounded-xl px-2 py-2 text-center transition-all ${
                            active ? 'text-white shadow-xs' : 'opacity-70 hover:opacity-100'
                          }`}
                          style={{
                            backgroundColor: active ? pal.cardBg : 'transparent',
                            color: active ? '#FFFFFF' : pal.ink,
                          }}
                        >
                          <p className="text-xs font-semibold whitespace-nowrap">{opt.label}</p>
                          <p
                            className="font-mono text-[10px] mt-0.5 truncate"
                            style={{ opacity: active ? 0.8 : 0.6 }}
                          >
                            {opt.sub}
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  {current.teeStyle === 'annual' ? (
                    /* Annual 2026 / 2027 Edition Info Panel */
                    <div
                      className="rounded-2xl bg-white p-4 space-y-3"
                      style={{ border: `1px solid ${pal.border}` }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="font-mono text-[10px] font-semibold uppercase tracking-wider" style={{ color: pal.muted }}>
                            {current.editionYear === '2026' ? '2026 COLLECTOR PRINT' : '2027 COLLECTOR PRINT'}
                          </p>
                          <h3 className="text-sm font-semibold mt-0.5">
                            {current.editionYear === '2026'
                              ? 'ลายน้องหมีรุ่นสะสมปี 2026 (Navy & Gold)'
                              : 'ลายน้องหมีรุ่นสะสมปี 2027 (Cloud Rose & Pearl)'}
                          </h3>
                        </div>
                        <span
                          className="rounded-lg px-2.5 py-1 font-mono text-xs font-bold text-white"
                          style={{
                            backgroundColor:
                              current.editionYear === '2026' ? '#263447' : '#43383F',
                            color: current.editionYear === '2026' ? '#E8C984' : '#F3C7D5',
                          }}
                        >
                          {current.editionYear}
                        </span>
                      </div>

                      <ul className="space-y-1.5">
                        {[
                          {
                            icon: Sparkles,
                            text:
                              current.editionYear === '2026'
                                ? 'เบเร่ต์กำมะหยี่สีกรมท่าเข็มกลัดเลข 26 ทอง คอถักครีม โบว์ซาตินแชมเปญ และซองจดหมาย'
                                : 'เบเร่ต์ชมพูตุ่นแต่งมุกเข็มกลัดเลข 27 ปกเสื้อกะลาสีฟ้าหมอก เข็มกลัดมุก และก้อนเมฆมุก',
                          },
                          {
                            icon: Heart,
                            text: 'สกรีนรหัสลับ 4 หลักของลูกค้าซ่อนอย่างแนบเนียนไว้ในหัวใจสีชมพูกลางพุงน้องหมี',
                          },
                          {
                            icon: Shirt,
                            text: 'พิมพ์ลาย DTG คมชัดลงบนเสื้อยืดคอกลมสีขาวเนื้อคอตตอนนุ่ม พร้อมการ์ดบาร์โค้ดในกล่อง',
                          },
                        ].map(({ icon: Icon, text }) => (
                          <li
                            key={text}
                            className="flex items-start gap-2 rounded-xl px-3 py-2 text-[11px] leading-snug"
                            style={{ backgroundColor: pal.surface, color: pal.ink }}
                          >
                            <Icon
                              className="mt-0.5 h-3.5 w-3.5 shrink-0"
                              style={{ color: pal.accent }}
                              aria-hidden="true"
                            />
                            <span>{text}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    /* Custom Bear 5-Tab Wardrobe + Random / Reset */
                    <div
                      className="rounded-2xl bg-white p-3.5 space-y-3"
                      style={{ border: `1px solid ${pal.border}` }}
                    >
                      <div className="flex items-center gap-1.5">
                        <div
                          className="flex flex-1 items-center gap-1 overflow-x-auto rounded-xl p-1"
                          style={{ backgroundColor: pal.surface }}
                        >
                          {WARDROBE_TABS.map((t) => {
                            const active = tab === t.id;
                            return (
                              <button
                                key={t.id}
                                type="button"
                                onClick={() => setTab(t.id)}
                                className={`flex-1 rounded-lg px-2 py-1.5 text-xs font-medium transition-all whitespace-nowrap ${
                                  active ? 'bg-white shadow-2xs' : 'opacity-65 hover:opacity-100'
                                }`}
                              >
                                {t.labelTh}
                              </button>
                            );
                          })}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            playTapChime(2);
                            updateCurrent((prev) => ({ ...prev, outfit: getRandomOutfit() }));
                          }}
                          title="สุ่มชุด"
                          aria-label="สุ่มชุด"
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl hover:bg-black/5"
                          style={{ border: `1px solid ${pal.border}` }}
                        >
                          <Dices className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            playTapChime(0);
                            const base = getDefaultOutfit(getFestival('limited_tee'));
                            updateCurrent((prev) => ({
                              ...prev,
                              outfit: currentIdx === 1 ? makeSecondDefaultOutfit(base) : base,
                            }));
                          }}
                          title="รีเซ็ต"
                          aria-label="รีเซ็ต"
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl hover:bg-black/5"
                          style={{ border: `1px solid ${pal.border}` }}
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="grid max-h-[164px] grid-cols-3 gap-2 overflow-y-auto pr-0.5">
                        {options.map((opt) => {
                          const selected = current.outfit[tab] === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => {
                                playTapChime(1);
                                updateCurrent((prev) => ({
                                  ...prev,
                                  outfit: { ...prev.outfit, [tab]: opt.id },
                                }));
                              }}
                              className={`flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-left text-[11px] font-medium transition-all ${
                                selected ? 'shadow-xs' : 'hover:opacity-90'
                              }`}
                              style={{
                                backgroundColor: selected ? pal.cardBg : pal.surface,
                                color: selected ? pal.cardText : pal.ink,
                              }}
                            >
                              <span
                                className="h-3 w-3 shrink-0 rounded-full border border-black/15"
                                style={{ backgroundColor: opt.swatch }}
                              />
                              <span className="truncate">{opt.labelTh}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Clean Size Selector Pills */}
                  <div
                    className="rounded-2xl bg-white p-3.5"
                    style={{ border: `1px solid ${pal.border}` }}
                  >
                    <p className="text-xs font-medium mb-2" style={{ color: pal.muted }}>
                      {isCouple ? `เลือกไซส์เสื้อตัวที่ ${currentIdx + 1}` : 'เลือกไซส์เสื้อ'}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {SHIRT_SIZES.map((sz) => {
                        const active = current.shirtSize === sz;
                        return (
                          <button
                            key={sz}
                            type="button"
                            onClick={() => updateCurrent((prev) => ({ ...prev, shirtSize: sz }))}
                            className="rounded-full px-4 py-1.5 text-xs font-semibold transition-all"
                            style={{
                              backgroundColor: active ? pal.cardBg : pal.surface,
                              color: active ? '#FFFFFF' : pal.ink,
                            }}
                          >
                            {sz}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer CTA */}
            <div
              className="flex items-center justify-between gap-4 px-5 py-4 sm:px-7"
              style={{ borderTop: `1px solid ${pal.border}`, backgroundColor: pal.canvas }}
            >
              <div>
                <p className="text-[11px] tabular-nums" style={{ color: pal.muted }}>
                  {isCouple
                    ? `ตัวที่ 1: ${getDraftDesignLabel(drafts[0])} (${drafts[0].shirtSize}) · ตัวที่ 2: ${getDraftDesignLabel(drafts[1])} (${drafts[1].shirtSize}) · การ์ด 2 รหัส`
                    : `${getDraftDesignLabel(current)} · ไซส์ ${current.shirtSize} · รวมการ์ดความทรงจำ`}
                </p>
                <p className="font-mono text-xl font-semibold tabular-nums">฿{price}</p>
              </div>
              <button
                type="button"
                disabled={isSoldOut}
                onClick={handleConfirm}
                className="inline-flex items-center gap-2 rounded-2xl px-6 py-3 text-sm font-medium text-white transition-opacity hover:opacity-90 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-45"
                style={{ backgroundColor: pal.cardBg }}
              >
                <Plus className="h-4 w-4" />
                <span>
                  {isSoldOut ? statusState.fullBadgeLabel : 'เพิ่มลงตะกร้า'}
                </span>
              </button>
            </div>
          </motion.div>

          {/* Interactive Full-Size Detail Lightbox */}
          <ProductZoomLightbox
            open={zoomOpen}
            onClose={() => setZoomOpen(false)}
            title={
              isCouple
                ? `เสื้อคู่ · ตัวที่ ${currentIdx + 1} (${getDraftDesignLabel(current)})`
                : `เสื้อยืดลิมิเต็ด c16.29 · ${getDraftDesignLabel(current)}`
            }
            subtitle={`ไซส์ ${current.shirtSize} · รหัส 4 หลักซ่อนในหัวใจ`}
            surfaceColor={pal.surface}
            headerAction={
              isCouple ? (
                <div className="inline-flex items-center gap-0.5 rounded-full bg-white/88 p-1 shadow-xs backdrop-blur-xs">
                  {([0, 1] as const).map((idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActiveShirt(idx)}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-all ${
                        activeShirt === idx
                          ? 'bg-[#24211F] text-white'
                          : 'text-[#6E6761] hover:text-[#24211F]'
                      }`}
                    >
                      ตัวที่ {idx + 1}
                    </button>
                  ))}
                </div>
              ) : undefined
            }
          >
            <WhiteTeeMockup
              festival={teeFest}
              teeStyle={current.teeStyle}
              editionYear={current.editionYear}
              customization={current.outfit}
              size={440}
              className="max-w-[78vw]"
            />
          </ProductZoomLightbox>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
