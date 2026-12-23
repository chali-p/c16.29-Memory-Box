import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Dices, Droplets, Plus, QrCode, RotateCcw, Sparkles, X, ZoomIn } from 'lucide-react';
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
  StickerStyle,
  StoreConfig,
} from '../types';
import { ProductZoomLightbox } from './ProductZoomLightbox';
import { StickerSheetMockup } from './StickerSheetMockup';

export interface ConfiguredStickerItem {
  stickerStyle: StickerStyle;
  editionYear: BagEditionYear;
  bearCustomization?: BearCustomization;
}

interface StickerDesignerModalProps {
  open: boolean;
  onClose: () => void;
  storeConfig?: StoreConfig;
  price: number;
  remainingStock?: number;
  stockLimit?: number;
  onAddStickerToCart: (payload: ConfiguredStickerItem) => void;
}

export function StickerDesignerModal({
  open,
  onClose,
  storeConfig,
  price,
  remainingStock = 100,
  stockLimit = 100,
  onAddStickerToCart,
}: StickerDesignerModalProps) {
  const stockSoldOut = remainingStock <= 0;
  const statusState = resolveProductSaleState('sticker_pack', storeConfig, stockSoldOut);
  const isSoldOut = !statusState.canOrder;
  const stickerFest = getFestival('sticker_pack');
  const pal = stickerFest.palette;

  const [stickerStyle, setStickerStyle] = useState<StickerStyle>('annual');
  const [editionYear, setEditionYear] = useState<BagEditionYear>('2026');
  const [tab, setTab] = useState<WardrobeCategory>('hat');
  const [outfit, setOutfit] = useState<BearOutfitSelection>(() => getDefaultOutfit(stickerFest));
  const [zoomOpen, setZoomOpen] = useState(false);

  const options = useMemo(() => getWardrobeOptions(tab, stickerFest), [tab, stickerFest]);

  const handleConfirm = () => {
    if (isSoldOut) return;
    onAddStickerToCart({
      stickerStyle,
      editionYear,
      bearCustomization:
        stickerStyle === 'custom' ? { ...outfit, pinPlacement: 'on_bear' } : undefined,
    });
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
                    Waterproof PVC Sticker Sheet · A6 + การ์ดความทรงจำ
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
                  สติ๊กเกอร์กันน้ำน้องหมีลิมิเต็ด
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
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
                {/* Left Column: Die-Cut A6 Sticker Sheet Preview */}
                <div
                  className="relative lg:col-span-6 flex flex-col items-center justify-center rounded-3xl py-6 px-4"
                  style={{ backgroundColor: '#ECE7DE' }}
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

                  <button
                    type="button"
                    onClick={() => setZoomOpen(true)}
                    aria-label="ซูมดูรายละเอียดสติ๊กเกอร์"
                    title="ซูมดูรายละเอียด"
                    className="absolute top-3 right-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/85 text-[#24211F] shadow-xs backdrop-blur-xs transition-all hover:scale-105 hover:bg-white"
                  >
                    <ZoomIn className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setZoomOpen(true)}
                    aria-label="คลิกเพื่อซูมดูแผ่นสติ๊กเกอร์"
                    className="cursor-zoom-in rounded-2xl transition-transform hover:scale-[1.015] focus:outline-none"
                  >
                    <StickerSheetMockup
                      stickerStyle={stickerStyle}
                      editionYear={editionYear}
                      customization={outfit}
                      size={224}
                      showSpecLabel
                    />
                  </button>
                </div>

                {/* Right Column: Style Toggle (Annual 2026/2027 vs Custom Bear Wardrobe) */}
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
                  {/* Style Mode Switcher */}
                  <div
                    className="rounded-2xl bg-white p-1.5 grid grid-cols-2 gap-1.5"
                    style={{ border: `1px solid ${pal.border}` }}
                  >
                    {(
                      [
                        {
                          id: 'annual' as const,
                          label: 'ลายสะสมประจำปี',
                          sub: '2026 / 2027 Edition',
                        },
                        {
                          id: 'custom' as const,
                          label: 'ลายหมีแต่งตัวเอง',
                          sub: 'Custom Bear',
                        },
                      ] as const
                    ).map((opt) => {
                      const active = stickerStyle === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            playTapChime(1);
                            setStickerStyle(opt.id);
                          }}
                          className={`rounded-xl px-3 py-2.5 text-center transition-all ${
                            active ? 'text-white shadow-xs' : 'opacity-70 hover:opacity-100'
                          }`}
                          style={{
                            backgroundColor: active ? pal.cardBg : 'transparent',
                            color: active ? '#FFFFFF' : pal.ink,
                          }}
                        >
                          <p className="text-xs font-semibold">{opt.label}</p>
                          <p
                            className="font-mono text-[10px] mt-0.5"
                            style={{ opacity: active ? 0.78 : 0.6 }}
                          >
                            {opt.sub}
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  {stickerStyle === 'annual' ? (
                    <div
                      className="rounded-2xl bg-white p-4 space-y-3"
                      style={{ border: `1px solid ${pal.border}` }}
                    >
                      <div>
                        <p className="text-xs font-medium mb-2" style={{ color: pal.muted }}>
                          เลือกรุ่นสติ๊กเกอร์ประจำปี
                        </p>
                        <div
                          className="grid grid-cols-2 gap-2 rounded-xl p-1"
                          style={{ backgroundColor: pal.surface }}
                        >
                          {(
                            [
                              { year: '2026' as const, label: 'รุ่น 2026', sub: 'Navy · Gold Letter' },
                              { year: '2027' as const, label: 'รุ่น 2027', sub: 'Rose · Pearl Cloud' },
                            ] as const
                          ).map((yr) => {
                            const selected = editionYear === yr.year;
                            return (
                              <button
                                key={yr.year}
                                type="button"
                                onClick={() => {
                                  playTapChime(1);
                                  setEditionYear(yr.year);
                                }}
                                className={`flex flex-col items-center rounded-lg px-2 py-2.5 text-center transition-all ${
                                  selected ? 'bg-white shadow-sm' : 'opacity-65 hover:opacity-100'
                                }`}
                              >
                                <span className="text-xs font-semibold">{yr.label}</span>
                                <span
                                  className="font-mono text-[10px]"
                                  style={{ color: pal.muted }}
                                >
                                  {yr.sub}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <ul className="space-y-1.5 pt-1">
                        {[
                          {
                            icon: Droplets,
                            text: 'สติ๊กเกอร์ PVC กันน้ำ ทนรอยขีดข่วน ติดเคสมือถือ ไอแพด หรือโน้ตบุ๊กได้',
                          },
                          {
                            icon: Sparkles,
                            text: 'ไดคัทขอบขาว 1 แผ่น (ขนาด A6) พร้อมไอคอน c16.29 & ป้าย NO. 4 หลัก',
                          },
                          {
                            icon: QrCode,
                            text: 'รวมดวงสติ๊กเกอร์ QR Code & รหัส 4 หลัก สแกนเปิดการ์ดได้ทันที',
                          },
                        ].map(({ icon: Icon, text }) => (
                          <li
                            key={text}
                            className="flex items-start gap-2 rounded-xl px-2.5 py-2 text-[11px] leading-snug"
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
                            setOutfit(getRandomOutfit());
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
                            setOutfit(getDefaultOutfit(stickerFest));
                          }}
                          title="รีเซ็ต"
                          aria-label="รีเซ็ต"
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl hover:bg-black/5"
                          style={{ border: `1px solid ${pal.border}` }}
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="grid max-h-[196px] grid-cols-3 gap-2 overflow-y-auto pr-0.5">
                        {options.map((opt) => {
                          const selected = outfit[tab] === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => {
                                playTapChime(1);
                                setOutfit((prev) => ({ ...prev, [tab]: opt.id }));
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

                      <p className="text-[11px]" style={{ color: pal.muted }}>
                        แผ่นขนาด A6 ไดคัทขอบขาว · รวมแท็ก c16.29 | NO. 4 หลัก &amp; ดวงสติ๊กเกอร์ QR
                      </p>
                    </div>
                  )}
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
                  {stickerStyle === 'annual'
                    ? `ลายสะสมประจำปี · รุ่น ${editionYear} · รวมการ์ดความทรงจำ`
                    : 'ลายหมีแต่งตัวเอง · Custom Bear · รวมการ์ดความทรงจำ'}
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
            title="สติ๊กเกอร์กันน้ำน้องหมี c16.29"
            subtitle={
              stickerStyle === 'annual'
                ? `ขนาด A6 PVC กันน้ำ · รุ่นปี ${editionYear} + ดวงสติ๊กเกอร์ QR & PIN`
                : 'ขนาด A6 PVC กันน้ำ · หมีแต่งตัวเอง + แท็ก NO. 4 หลัก'
            }
            surfaceColor="#ECE7DE"
            headerAction={
              stickerStyle === 'annual' ? (
                <div className="inline-flex items-center gap-0.5 rounded-full bg-white/88 p-1 shadow-xs backdrop-blur-xs">
                  {(['2026', '2027'] as const).map((yr) => (
                    <button
                      key={yr}
                      type="button"
                      onClick={() => setEditionYear(yr)}
                      className={`rounded-full px-2.5 py-1 font-mono text-[11px] font-semibold transition-all ${
                        editionYear === yr
                          ? 'bg-[#24211F] text-white'
                          : 'text-[#6E6761] hover:text-[#24211F]'
                      }`}
                    >
                      {yr}
                    </button>
                  ))}
                </div>
              ) : undefined
            }
          >
            <StickerSheetMockup
              stickerStyle={stickerStyle}
              editionYear={editionYear}
              customization={outfit}
              size={340}
              showSpecLabel
              className="max-w-[78vw]"
            />
          </ProductZoomLightbox>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
