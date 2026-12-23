import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  Minus,
  Move,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  X,
  ZoomIn,
} from 'lucide-react';
import { getFestival } from '../data/festivals';
import { resolveProductSaleState } from '../data/inventory';
import {
  buildCharmsMapFromLayout,
  DEFAULT_CHARM_ANCHORS,
  FRAME_CHARM_OPTIONS,
  FRAME_STYLE_OPTIONS,
  getCharmLabelTh,
  getNextAvailableAnchor,
  isCharmOverlappingSafeZone,
  MAX_FRAME_CHARMS,
} from '../data/handmadeFrame';
import { playTapChime } from '../lib/musicBox';
import type {
  FrameCharmId,
  FrameCharmsMap,
  FramePlacedCharm,
  FrameStyle,
  StoreConfig,
} from '../types';
import { HandmadeFrameMockup } from './HandmadeFrameMockup';
import { ProductZoomLightbox } from './ProductZoomLightbox';

export interface ConfiguredHandmadeFrameItem {
  frameStyle: FrameStyle;
  frameCharms?: FrameCharmsMap;
  frameCharmLayout?: FramePlacedCharm[];
  frameInitial?: string;
}

interface HandmadeFrameDesignerModalProps {
  open: boolean;
  onClose: () => void;
  storeConfig?: StoreConfig;
  basePrice: number;
  charmUnitPrice: number;
  remainingStock?: number;
  stockLimit?: number;
  onAddFrameToCart: (payload: ConfiguredHandmadeFrameItem) => void;
}

export function HandmadeFrameDesignerModal({
  open,
  onClose,
  storeConfig,
  basePrice,
  charmUnitPrice,
  remainingStock = 50,
  stockLimit = 50,
  onAddFrameToCart,
}: HandmadeFrameDesignerModalProps) {
  const stockSoldOut = remainingStock <= 0;
  const statusState = resolveProductSaleState('handmade_frame', storeConfig, stockSoldOut);
  const isSoldOut = !statusState.canOrder;
  const frameFest = getFestival('handmade_frame');
  const pal = frameFest.palette;

  const [frameStyle, setFrameStyle] = useState<FrameStyle>('clear_minimal');
  const [placedCharms, setPlacedCharms] = useState<FramePlacedCharm[]>([]);
  const [selectedCharmId, setSelectedCharmId] = useState<string | null>(null);
  const [frameInitial, setFrameInitial] = useState('A');
  const [zoomOpen, setZoomOpen] = useState(false);

  const frameCharms = buildCharmsMapFromLayout(placedCharms) ?? {};
  const charmCount = placedCharms.length;
  const charmSubtotal = charmCount * charmUnitPrice;
  const totalPrice = basePrice + charmSubtotal;
  const hasInitialCharm = (frameCharms.letter_initial ?? 0) > 0;
  const selectedCharm = placedCharms.find((c) => c.id === selectedCharmId) ?? null;
  const hasSafeZoneOverlap = placedCharms.some((c) => isCharmOverlappingSafeZone(c.x, c.y));

  const adjustCharmQty = (id: FrameCharmId, delta: 1 | -1) => {
    if (delta === 1) {
      if (placedCharms.length >= MAX_FRAME_CHARMS) return;
      const anchor = getNextAvailableAnchor(placedCharms);
      const nextId = `c_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
      const nextCharm: FramePlacedCharm = {
        id: nextId,
        type: id,
        x: anchor.x,
        y: anchor.y,
        rot: anchor.rot,
      };
      setPlacedCharms((prev) => [...prev, nextCharm]);
      setSelectedCharmId(nextId);
      playTapChime(2);
      return;
    }

    setPlacedCharms((prev) => {
      // Remove selected charm first if it matches this type; otherwise remove last instance of this type
      const selectedIdx = prev.findIndex((c) => c.id === selectedCharmId && c.type === id);
      let targetIdx = selectedIdx;
      if (targetIdx === -1) {
        for (let i = prev.length - 1; i >= 0; i--) {
          if (prev[i].type === id) {
            targetIdx = i;
            break;
          }
        }
      }
      if (targetIdx === -1) return prev;
      const removed = prev[targetIdx];
      if (removed.id === selectedCharmId) {
        setSelectedCharmId(null);
      }
      return prev.filter((_, i) => i !== targetIdx);
    });
    playTapChime(0);
  };

  const handleMoveCharm = (id: string, x: number, y: number) => {
    setPlacedCharms((prev) =>
      prev.map((c) => (c.id === id ? { ...c, x, y } : c)),
    );
  };

  const handleRemoveSelectedCharm = () => {
    if (!selectedCharmId) return;
    setPlacedCharms((prev) => prev.filter((c) => c.id !== selectedCharmId));
    setSelectedCharmId(null);
    playTapChime(0);
  };

  const handleResetPositions = () => {
    if (placedCharms.length === 0) return;
    setPlacedCharms((prev) =>
      prev.map((c, idx) => {
        const anchor = DEFAULT_CHARM_ANCHORS[idx % DEFAULT_CHARM_ANCHORS.length];
        return {
          ...c,
          x: anchor.x,
          y: anchor.y,
          rot: anchor.rot,
        };
      }),
    );
    playTapChime(1);
  };

  const handleConfirm = () => {
    if (isSoldOut) return;
    const cleanedMap = buildCharmsMapFromLayout(placedCharms);
    const cleanedLayout = placedCharms.length > 0 ? placedCharms : undefined;
    const cleanedInitial = hasInitialCharm
      ? frameInitial.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 2) || 'A'
      : undefined;
    onAddFrameToCart({
      frameStyle,
      frameCharms: cleanedMap,
      frameCharmLayout: cleanedLayout,
      frameInitial: cleanedInitial,
    });
    setPlacedCharms([]);
    setSelectedCharmId(null);
    playTapChime(3);
    onClose();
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
                    Handmade DIY Card Frame (3×4&quot; B8) + การ์ดความทรงจำ &amp; แท็ก QR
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
                  ออกแบบเฟรมการ์ดแฮนด์เมด (Handmade DIY)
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

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-5 py-4 sm:px-7 sm:py-5">
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
                {/* Left Column: Interactive Drag-and-Drop DIY Frame Canvas */}
                <div
                  className="relative lg:col-span-5 flex flex-col items-center justify-between rounded-3xl pt-4 pb-3.5 px-4"
                  style={{ backgroundColor: '#ECE7DE' }}
                >
                  {/* Top Bar inside Preview Stage */}
                  <div className="flex w-full items-center justify-between gap-2 mb-1">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#5A524C]">
                      <Move className="h-3.5 w-3.5" />
                      <span>ลากวางตำแหน่งบนขอบเฟรมได้อิสระ</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setZoomOpen(true)}
                      aria-label="ซูมดูรายละเอียดเฟรมการ์ด"
                      title="ซูมดูรายละเอียด"
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/85 text-[#24211F] shadow-xs backdrop-blur-xs transition-all hover:scale-105 hover:bg-white"
                    >
                      <ZoomIn className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Interactive 3x4 inch (B8) Frame SVG Canvas */}
                  <div className="my-1 flex items-center justify-center">
                    <HandmadeFrameMockup
                      frameStyle={frameStyle}
                      frameCharmLayout={placedCharms}
                      frameInitial={frameInitial}
                      interactiveDrag
                      showSafeZoneGuide
                      selectedCharmId={selectedCharmId}
                      onSelectCharm={setSelectedCharmId}
                      onMoveCharm={handleMoveCharm}
                      size={246}
                      showSpecLabel
                    />
                  </div>

                  {/* Selected Charm Remove / Reset Positions Controls */}
                  <div className="w-full space-y-2 pt-2 border-t border-black/8">
                    {hasSafeZoneOverlap && (
                      <div className="flex items-center justify-center gap-1.5 rounded-xl bg-amber-50 px-2.5 py-1.5 text-[11px] font-medium text-amber-800">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                        <span>มีของตกแต่งวางทับพื้นที่โชว์รูปการ์ดตรงกลาง</span>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 min-h-[34px]">
                      {selectedCharm ? (
                        <div className="flex flex-1 items-center justify-between gap-2 rounded-xl bg-white px-3 py-1.5 shadow-2xs">
                          <span className="text-[11px] font-semibold truncate text-[#24211F]">
                            เลือก: {getCharmLabelTh(selectedCharm.type)}
                          </span>
                          <button
                            type="button"
                            onClick={handleRemoveSelectedCharm}
                            className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-100 transition-colors shrink-0"
                          >
                            <Trash2 className="h-3 w-3" />
                            <span>ลบชิ้นนี้</span>
                          </button>
                        </div>
                      ) : (
                        <span className="text-[11px] text-[#6E6761]">
                          {charmCount > 0
                            ? 'แตะที่ของตกแต่งเพื่อเลือกหรือย้ายตำแหน่ง'
                            : 'กด + เพื่อเพิ่มของตกแต่ง แล้วลากวางรอบกรอบเฟรม'}
                        </span>
                      )}

                      {charmCount > 0 && (
                        <button
                          type="button"
                          onClick={handleResetPositions}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-white/90 px-3 py-1.5 text-[11px] font-medium text-[#24211F] shadow-2xs hover:bg-white transition-colors shrink-0"
                        >
                          <RotateCcw className="h-3 w-3" />
                          <span>จัดตำแหน่งเริ่มต้น</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right Column: Base Frame Style + Up to 6 Optional Charms */}
                <div className="lg:col-span-7 space-y-4">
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
                          : 'รายการนี้ปิดการขายชั่วคราว คุณสามารถลองจัดวางชาร์มดูตัวอย่างก่อนได้ค่ะ'}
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

                  {/* 1. Base Frame Style Switcher */}
                  <div
                    className="rounded-2xl bg-white p-3.5 space-y-2.5"
                    style={{ border: `1px solid ${pal.border}` }}
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold">1. เลือกสไตล์ฐานเฟรม</p>
                      <span className="font-mono text-[11px] font-semibold tabular-nums" style={{ color: pal.muted }}>
                        ฐานเฟรม ฿{basePrice}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {FRAME_STYLE_OPTIONS.map((opt) => {
                        const active = frameStyle === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              playTapChime(1);
                              setFrameStyle(opt.id);
                            }}
                            className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-left transition-all ${
                              active ? 'shadow-xs' : 'hover:opacity-90'
                            }`}
                            style={{
                              backgroundColor: active ? pal.cardBg : pal.surface,
                              color: active ? '#FFFFFF' : pal.ink,
                            }}
                          >
                            <span
                              className="h-4 w-4 shrink-0 rounded-md border border-black/15"
                              style={{ backgroundColor: opt.swatch }}
                            />
                            <div className="min-w-0">
                              <p className="text-xs font-semibold truncate">{opt.labelTh}</p>
                              <p
                                className="font-mono text-[10px] truncate"
                                style={{ opacity: active ? 0.78 : 0.65 }}
                              >
                                {opt.subLabel}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 2. DIY Charm Add-ons (+฿20 each, max 6) */}
                  <div
                    className="rounded-2xl bg-white p-3.5 space-y-3"
                    style={{ border: `1px solid ${pal.border}` }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold">
                          2. เลือกของตกแต่งแฮนด์เมด (+฿{charmUnitPrice}/ชิ้น)
                        </p>
                        <p className="text-[11px]" style={{ color: pal.muted }}>
                          เพิ่มได้สูงสุด {MAX_FRAME_CHARMS} ชิ้น · ลากวางบนเฟรมตรงตำแหน่งที่ต้องการได้เลย
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span
                          className="rounded-full px-2.5 py-1 font-mono text-[11px] font-semibold tabular-nums"
                          style={{ backgroundColor: pal.surface, color: pal.ink }}
                        >
                          {charmCount}/{MAX_FRAME_CHARMS} ชิ้น
                        </span>
                        {charmCount > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              playTapChime(0);
                              setPlacedCharms([]);
                              setSelectedCharmId(null);
                            }}
                            title="ล้างของตกแต่งทั้งหมด"
                            aria-label="ล้างของตกแต่งทั้งหมด"
                            className="flex h-7 w-7 items-center justify-center rounded-lg hover:bg-black/5"
                            style={{ border: `1px solid ${pal.border}` }}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {FRAME_CHARM_OPTIONS.map((charm) => {
                        const qty = frameCharms[charm.id] ?? 0;
                        const atMax = charmCount >= MAX_FRAME_CHARMS;
                        return (
                          <div
                            key={charm.id}
                            className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 transition-colors"
                            style={{
                              backgroundColor: qty > 0 ? '#F9F3EC' : pal.surface,
                              border: qty > 0 ? `1px solid ${pal.accent}` : '1px solid transparent',
                            }}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className="h-3.5 w-3.5 shrink-0 rounded-full border border-black/15"
                                style={{ backgroundColor: charm.swatch }}
                              />
                              <div className="min-w-0">
                                <p className="text-xs font-semibold truncate">{charm.labelTh}</p>
                                <p className="font-mono text-[10px]" style={{ color: pal.muted }}>
                                  +฿{charmUnitPrice}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                disabled={qty === 0}
                                onClick={() => adjustCharmQty(charm.id, -1)}
                                aria-label={`ลด ${charm.labelTh}`}
                                className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-[#24211F] shadow-2xs transition-opacity disabled:opacity-35"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="w-5 text-center font-mono text-xs font-semibold tabular-nums">
                                {qty}
                              </span>
                              <button
                                type="button"
                                disabled={atMax}
                                onClick={() => adjustCharmQty(charm.id, 1)}
                                aria-label={`เพิ่ม ${charm.labelTh}`}
                                className="flex h-7 w-7 items-center justify-center rounded-lg text-white shadow-2xs transition-opacity disabled:opacity-35"
                                style={{ backgroundColor: pal.cardBg }}
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {hasInitialCharm && (
                      <div
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl px-3 py-2.5"
                        style={{ backgroundColor: pal.surface }}
                      >
                        <div className="flex items-center gap-1.5 text-xs font-medium">
                          <Sparkles className="h-3.5 w-3.5" style={{ color: pal.accent }} />
                          <span>ตัวอักษรย่อบนเฟรม (A–Z)</span>
                        </div>
                        <input
                          type="text"
                          autoCapitalize="characters"
                          maxLength={2}
                          value={frameInitial}
                          onChange={(e) =>
                            setFrameInitial(
                              e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 2),
                            )
                          }
                          placeholder="A"
                          aria-label="ตัวอักษรย่อบนเฟรม"
                          className="w-20 rounded-lg bg-white px-2.5 py-1 text-center font-mono text-sm font-bold uppercase tracking-widest outline-none"
                          style={{ border: `1px solid ${pal.border}` }}
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Footer Price Breakdown & CTA */}
            <div
              className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-7"
              style={{ borderTop: `1px solid ${pal.border}`, backgroundColor: pal.canvas }}
            >
              <div>
                <p className="text-[11px] tabular-nums" style={{ color: pal.muted }}>
                  {charmCount > 0
                    ? `ฐานเฟรม ฿${basePrice} + ของตกแต่ง ${charmCount} ชิ้น (฿${charmSubtotal}) = รวม ฿${totalPrice}`
                    : `ฐานเฟรม ฿${basePrice} (ไม่เพิ่มของตกแต่ง) · รวมการ์ดความทรงจำ & แท็ก QR`}
                </p>
                <p className="font-mono text-xl font-semibold tabular-nums">รวม ฿{totalPrice}</p>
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
            title="เฟรมการ์ดแฮนด์เมด (Handmade DIY)"
            subtitle={`ฐานเฟรม ฿${basePrice} + ของตกแต่ง ${charmCount} ชิ้น (฿${charmSubtotal}) = รวม ฿${totalPrice}`}
            surfaceColor="#ECE7DE"
            headerAction={
              <div className="inline-flex items-center gap-0.5 rounded-full bg-white/88 p-1 shadow-xs backdrop-blur-xs">
                {FRAME_STYLE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setFrameStyle(opt.id)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-all ${
                      frameStyle === opt.id
                        ? 'bg-[#24211F] text-white'
                        : 'text-[#6E6761] hover:text-[#24211F]'
                    }`}
                  >
                    {opt.id === 'clear_minimal' ? 'Clear' : 'Cream'}
                  </button>
                ))}
              </div>
            }
          >
            <HandmadeFrameMockup
              frameStyle={frameStyle}
              frameCharmLayout={placedCharms}
              frameInitial={frameInitial}
              showSafeZoneGuide
              size={360}
              showSpecLabel
              className="max-w-[78vw]"
            />
          </ProductZoomLightbox>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
