import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  Droplets,
  Gift,
  Heart,
  Laptop,
  MessageCircleQuestion,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Tag,
  X,
  ZoomIn,
} from 'lucide-react';
import { FESTIVALS, getEditionPrice, getFestival, getFestivalDescription } from '../data/festivals';
import {
  getInventorySkuForProduct,
  getInventoryUnitsNeeded,
  getRemainingStock,
  isPhysicalSalesOpen,
  isPhysicalTabVisible,
  isStoreOpen,
  resolveProductSaleState,
} from '../data/inventory';
import type {
  BagEditionYear,
  CartItem,
  FestivalConfig,
  FestivalId,
  InventoryItem,
  InventorySku,
  StoreConfig,
} from '../types';
import { BearMascot } from './BearMascot';
import { BagCompatibilityBadges, CanvasBagMockup } from './CanvasBagMockup';
import { HandmadeFrameMockup } from './HandmadeFrameMockup';
import { KeychainMockup } from './KeychainMockup';
import { PlushBearMockup } from './PlushBearMockup';
import { ProductZoomLightbox } from './ProductZoomLightbox';
import { StickerSheetMockup } from './StickerSheetMockup';
import { WhiteTeeMockup } from './WhiteTeeMockup';

interface CatalogDrawerProps {
  open: boolean;
  onClose: () => void;
  storeConfig: StoreConfig;
  activeFestival: FestivalConfig;
  cartCount: number;
  cart: CartItem[];
  inventory: Record<InventorySku, InventoryItem>;
  onAddToCart: (edition: FestivalId) => void;
  onOpenTShirtDesigner: () => void;
  onOpenCoupleTeeDesigner: () => void;
  onOpenStickerDesigner: () => void;
  onOpenHandmadeFrameDesigner: () => void;
  onAddKeyboardBagToCart: (editionYear: BagEditionYear) => void;
  onAddKeychainToCart: (editionYear: BagEditionYear) => void;
  onAddPlushBearToCart: (editionYear: BagEditionYear) => void;
  onOpenCart: () => void;
  onOpenAssistant?: () => void;
  onOpenFreeChristmas?: () => void;
  openSeasonalKey?: number;
}

type CatalogTabId = 'seasonal' | 'occasion' | 'special' | 'apparel';

const CATALOG_TABS: { id: CatalogTabId; label: string }[] = [
  { id: 'seasonal', label: 'เทศกาล' },
  { id: 'occasion', label: 'วันสำคัญ' },
  { id: 'special', label: 'รุ่นพิเศษ' },
  { id: 'apparel', label: 'เสื้อ / กระเป๋า / พวงกุญแจ / ตุ๊กตา / สติ๊กเกอร์ / เฟรมการ์ด' },
];

export function CatalogDrawer({
  open,
  onClose,
  storeConfig,
  activeFestival,
  cartCount,
  cart,
  inventory,
  onAddToCart,
  onOpenTShirtDesigner,
  onOpenCoupleTeeDesigner,
  onOpenStickerDesigner,
  onOpenHandmadeFrameDesigner,
  onAddKeyboardBagToCart,
  onAddKeychainToCart,
  onAddPlushBearToCart,
  onOpenCart,
  onOpenAssistant,
  onOpenFreeChristmas,
  openSeasonalKey,
}: CatalogDrawerProps) {
  const [filter, setFilter] = useState<CatalogTabId>('seasonal');
  const [justAdded, setJustAdded] = useState<FestivalId | null>(null);
  const [detailFest, setDetailFest] = useState<FestivalConfig | null>(null);
  const [bagYear, setBagYear] = useState<BagEditionYear>('2026');
  const [teePreview, setTeePreview] = useState<'2026' | '2027' | 'custom'>('2026');
  const [zoomOpen, setZoomOpen] = useState(false);

  useEffect(() => {
    if (openSeasonalKey && openSeasonalKey > 0) {
      setFilter('seasonal');
      setDetailFest(null);
    }
  }, [openSeasonalKey]);

  const storeOpen = isStoreOpen(storeConfig);
  const storeClosedMessage =
    storeConfig.store_closed_message?.trim() ||
    'ขณะนี้ร้านปิดรับออเดอร์ชั่วคราว ขออภัยในความไม่สะดวกนะคะ';
  const physicalSalesOpen = isPhysicalSalesOpen(storeConfig);
  const showPhysicalTab = isPhysicalTabVisible(storeConfig);
  const activeFilter: CatalogTabId = !showPhysicalTab && filter === 'apparel' ? 'seasonal' : filter;
  const visibleTabs = showPhysicalTab
    ? CATALOG_TABS
    : CATALOG_TABS.filter((tab) => tab.id !== 'apparel');
  const physicalClosedMessage =
    storeConfig.physical_closed_message?.trim() ||
    'ขณะนี้พร้อมจำหน่ายเฉพาะการ์ดความทรงจำออนไลน์ค่ะ สินค้าจับต้องได้จะเปิดจำหน่ายเร็วๆ นี้';

  const cartReservedBySku = cart.reduce((acc, item) => {
    const sku = getInventorySkuForProduct(item.productId, item.bagEditionYear ?? '2026');
    if (sku) {
      acc[sku] = (acc[sku] ?? 0) + getInventoryUnitsNeeded(item.productId);
    }
    return acc;
  }, {} as Partial<Record<InventorySku, number>>);

  const getProductStock = (festId: FestivalId, year: BagEditionYear = bagYear) => {
    const sku = getInventorySkuForProduct(festId, year);
    if (!sku) {
      return {
        isPhysical: false as const,
        limit: 0,
        remaining: Infinity,
        needed: 0,
        soldOut: false,
      };
    }
    const { limit, remaining: dbRemaining } = getRemainingStock(inventory, sku);
    const inCart = cartReservedBySku[sku] ?? 0;
    const remaining = Math.max(0, dbRemaining - inCart);
    const needed = getInventoryUnitsNeeded(festId);
    return {
      isPhysical: true as const,
      limit,
      remaining,
      needed,
      soldOut: remaining < needed,
    };
  };

  const items = FESTIVALS.filter((f) => {
    const isApparel =
      f.priceTier === 'tshirt' ||
      f.priceTier === 'couple_tee' ||
      f.priceTier === 'keyboard_bag' ||
      f.priceTier === 'keychain' ||
      f.priceTier === 'plush_bear' ||
      f.priceTier === 'sticker_pack' ||
      f.priceTier === 'handmade_frame' ||
      f.id === 'limited_tee' ||
      f.id === 'couple_tee' ||
      f.id === 'keyboard_bag' ||
      f.id === 'limited_keychain' ||
      f.id === 'plush_bear' ||
      f.id === 'sticker_pack' ||
      f.id === 'handmade_frame';
    if (activeFilter === 'apparel') return isApparel;
    if (activeFilter === 'special') return f.category === 'special' && !isApparel;
    return f.category === activeFilter;
  });

  const minTabPrice =
    items.length > 0
      ? Math.min(...items.map((f) => getEditionPrice(f.id, storeConfig)))
      : storeConfig.card_price;

  const paidItems = items.filter((f) => f.id !== 'christmas');
  const minPaidPrice =
    paidItems.length > 0
      ? Math.min(...paidItems.map((f) => getEditionPrice(f.id, storeConfig)))
      : minTabPrice;
  const hasFreeChristmasInTab = items.some((f) => f.id === 'christmas');

  const handleAdd = (id: FestivalId) => {
    onAddToCart(id);
    setJustAdded(id);
    window.setTimeout(() => {
      setJustAdded((curr) => (curr === id ? null : curr));
    }, 850);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex justify-end bg-black/35 backdrop-blur-[2px]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="relative flex h-full w-full max-w-4xl flex-col overflow-hidden shadow-2xl"
            style={{ backgroundColor: activeFestival.palette.canvas, color: activeFestival.palette.ink }}
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div
              className="flex items-center justify-between gap-4 px-6 py-5 sm:px-8"
              style={{ borderBottom: `1px solid ${activeFestival.palette.border}` }}
            >
              <div className="min-w-0">
                <h2 className="font-display text-2xl font-semibold tracking-tight">
                  เลือกการ์ด
                </h2>
                <p className="text-xs mt-0.5 tabular-nums" style={{ color: activeFestival.palette.muted }}>
                  {activeFilter === 'apparel' && !physicalSalesOpen
                    ? `${items.length} แบบ · เปิดจำหน่ายเร็วๆ นี้`
                    : hasFreeChristmasInTab
                      ? `${items.length} แบบ · คริสต์มาสฟรี · อื่นๆ เริ่มต้น ฿${minPaidPrice}`
                      : `${items.length} แบบ · ${items.length > 1 ? `เริ่มต้น ฿${minTabPrice}` : `฿${minTabPrice}`}`}
                </p>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                {onOpenAssistant && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenAssistant();
                    }}
                    aria-label="ถามไวตอบไว"
                    title="ถามไวตอบไว"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-medium transition-colors hover:bg-black/5 whitespace-nowrap"
                    style={{
                      color: activeFestival.palette.ink,
                      border: `1px solid ${activeFestival.palette.border}`,
                    }}
                  >
                    <MessageCircleQuestion className="h-4 w-4" />
                    <span className="hidden sm:inline">ถามไวตอบไว</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenCart();
                  }}
                  className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-opacity hover:opacity-90 whitespace-nowrap"
                  style={{
                    backgroundColor: activeFestival.palette.cardBg,
                    color: activeFestival.palette.cardText,
                  }}
                >
                  <ShoppingBag className="h-4 w-4" />
                  <span className="tabular-nums">ตะกร้า ({cartCount})</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="ปิด"
                  className="flex h-10 w-10 items-center justify-center rounded-xl transition-colors hover:bg-black/5"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* 4 Concise Category Tabs */}
            <div className="px-6 pt-4 pb-2 sm:px-8">
              <div
                className="inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-xl p-1"
                style={{ backgroundColor: activeFestival.palette.surface }}
              >
                {visibleTabs.map((tab) => {
                  const active = activeFilter === tab.id;
                  const tabLabel =
                    tab.id === 'apparel' && !physicalSalesOpen
                      ? 'สินค้าจริง (เร็วๆ นี้)'
                      : tab.label;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setFilter(tab.id)}
                      className={`rounded-lg px-4 py-1.5 text-xs font-medium transition-all whitespace-nowrap ${
                        active ? 'bg-white shadow-sm' : 'opacity-70 hover:opacity-100'
                      }`}
                      style={{ color: activeFestival.palette.ink }}
                    >
                      {tabLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Store Temporarily Closed Notice */}
            {!storeOpen && (
              <div className="px-6 pt-2 sm:px-8">
                <div
                  className="rounded-xl px-4 py-2.5 text-xs font-medium"
                  style={{
                    backgroundColor: '#FAF2E2',
                    color: '#6E4811',
                    border: '1px solid rgba(180, 128, 48, 0.28)',
                  }}
                >
                  {storeClosedMessage} (ผู้รับการ์ดยังคงเปิดดูการ์ดที่มีอยู่ได้ตามปกติค่ะ)
                </div>
              </div>
            )}

            {/* Online Cards Only Notice on Physical Tab */}
            {storeOpen && showPhysicalTab && activeFilter === 'apparel' && !physicalSalesOpen && (
              <div className="px-6 pt-2 sm:px-8">
                <div
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-2.5 text-xs"
                  style={{
                    backgroundColor: '#FAF2E2',
                    color: '#6E4811',
                    border: '1px solid rgba(180, 128, 48, 0.28)',
                  }}
                >
                  <span className="font-medium">{physicalClosedMessage}</span>
                  <button
                    type="button"
                    onClick={() => setFilter('seasonal')}
                    className="rounded-lg bg-[#24211F] px-3 py-1.5 text-[11px] font-medium text-white transition-opacity hover:opacity-90 whitespace-nowrap shrink-0"
                  >
                    ดูการ์ดออนไลน์
                  </button>
                </div>
              </div>
            )}

            {/* Uniform Product Grid */}
            <div className="flex-1 overflow-y-auto px-6 py-5 sm:px-8">
              <div className="grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 md:gap-6">
                {items.map((fest) => {
                  const added = justAdded === fest.id;
                  const isFreeChristmas = fest.id === 'christmas';
                  const itemPrice = getEditionPrice(fest.id, storeConfig);
                  const slots = fest.pinSlots ?? 1;
                  const desc = getFestivalDescription(fest.id);
                  const isYearItem =
                    fest.id === 'keyboard_bag' ||
                    fest.id === 'limited_keychain' ||
                    fest.id === 'plush_bear';
                  const stockPrimary = getProductStock(fest.id, '2026');
                  const stock2027 = isYearItem ? getProductStock(fest.id, '2027') : null;
                  const stockSoldOut = isYearItem
                    ? stockPrimary.soldOut && Boolean(stock2027?.soldOut)
                    : stockPrimary.soldOut;
                  const statusState = resolveProductSaleState(
                    fest.id,
                    storeConfig,
                    stockSoldOut,
                  );
                  const isGridSoldOut = !statusState.canOrder;
                  const activeYearStock =
                    isYearItem && stockPrimary.soldOut && stock2027 && !stock2027.soldOut
                      ? stock2027
                      : stockPrimary;
                  const badgeYearSuffix =
                    isYearItem && stockPrimary.soldOut && stock2027 && !stock2027.soldOut
                      ? 'รุ่น 2027 · '
                      : '';
                  return (
                    <div
                      key={fest.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => {
                        if (isYearItem && stockPrimary.soldOut && stock2027 && !stock2027.soldOut) {
                          setBagYear('2027');
                        }
                        setDetailFest(fest);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          if (isYearItem && stockPrimary.soldOut && stock2027 && !stock2027.soldOut) {
                            setBagYear('2027');
                          }
                          setDetailFest(fest);
                        }
                      }}
                      className={`group flex cursor-pointer flex-col overflow-hidden rounded-2xl bg-white text-left transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 ${
                        statusState.physicalClosed ? 'opacity-80' : ''
                      }`}
                      style={{ border: `1px solid ${activeFestival.palette.border}` }}
                    >
                      {/* Lead with illustration */}
                      <div
                        className="relative flex aspect-[4/3.5] items-center justify-center p-4"
                        style={{
                          backgroundColor:
                            fest.id === 'limited_tee' ||
                            fest.id === 'couple_tee' ||
                            fest.id === 'keyboard_bag' ||
                            fest.id === 'limited_keychain' ||
                            fest.id === 'plush_bear' ||
                            fest.id === 'sticker_pack' ||
                            fest.id === 'handmade_frame'
                              ? '#ECE7DE'
                              : fest.palette.cardBg,
                        }}
                      >
                        {fest.id === 'keyboard_bag' ? (
                          <CanvasBagMockup
                            editionYear={bagYear}
                            size={172}
                            className="transition-transform duration-300 group-hover:scale-105"
                          />
                        ) : fest.id === 'limited_keychain' ? (
                          <KeychainMockup
                            editionYear={bagYear}
                            size={132}
                            className="transition-transform duration-300 group-hover:scale-105"
                          />
                        ) : fest.id === 'plush_bear' ? (
                          <PlushBearMockup
                            editionYear={bagYear}
                            size={138}
                            className="transition-transform duration-300 group-hover:scale-105"
                          />
                        ) : fest.id === 'sticker_pack' ? (
                          <StickerSheetMockup
                            stickerStyle="annual"
                            editionYear="2026"
                            size={104}
                            className="transition-transform duration-300 group-hover:scale-105"
                          />
                        ) : fest.id === 'handmade_frame' ? (
                          <HandmadeFrameMockup
                            frameStyle="clear_minimal"
                            previewDefaultCharms
                            size={122}
                            className="transition-transform duration-300 group-hover:scale-105"
                          />
                        ) : fest.id === 'couple_tee' ? (
                          <div className="flex items-center justify-center -space-x-5 transition-transform duration-300 group-hover:scale-105">
                            <WhiteTeeMockup
                              festival={getFestival('limited_tee')}
                              teeStyle="annual"
                              editionYear="2026"
                              size={102}
                            />
                            <WhiteTeeMockup
                              festival={fest}
                              teeStyle="annual"
                              editionYear="2027"
                              size={102}
                            />
                          </div>
                        ) : fest.id === 'limited_tee' ? (
                          <WhiteTeeMockup
                            festival={fest}
                            teeStyle="annual"
                            editionYear={bagYear}
                            size={128}
                            className="transition-transform duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <BearMascot
                            festival={fest}
                            size={124}
                            className="transition-transform duration-300 group-hover:scale-105"
                          />
                        )}
                        {isFreeChristmas ? (
                          <span
                            className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold tracking-wide shadow-2xs"
                            style={{ backgroundColor: '#FCE8EB', color: '#B84A4A' }}
                          >
                            <Gift className="h-3 w-3" />
                            <span>Free</span>
                          </span>
                        ) : fest.id === activeFestival.id ? (
                          <span
                            className="absolute top-3 left-3 text-[11px] font-medium tracking-wide"
                            style={{ color: fest.palette.gold }}
                          >
                            แนะนำ
                          </span>
                        ) : null}
                        {(statusState.isPhysical || statusState.isSaleClosed) && (
                          <span
                            className={`absolute top-2.5 right-2.5 rounded-md px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap shadow-2xs ${
                              statusState.isSaleClosed
                                ? 'bg-[#24211F]/90 text-white'
                                : statusState.isSoldOut
                                  ? 'bg-red-600 text-white'
                                  : statusState.isPreOrder
                                    ? 'bg-[#2C2520] text-[#F7E5B7]'
                                    : 'bg-white/95 text-[#255C40] border border-[#255C40]/15'
                            }`}
                          >
                            {statusState.cardBadgeLabel}
                          </span>
                        )}
                        {(fest.id === 'limited_tee' ||
                          fest.id === 'couple_tee' ||
                          fest.id === 'keyboard_bag' ||
                          fest.id === 'limited_keychain' ||
                          fest.id === 'plush_bear' ||
                          fest.id === 'sticker_pack' ||
                          fest.id === 'handmade_frame') && (
                          <span
                            className="absolute top-3 left-3 text-[10px] font-semibold tracking-wider uppercase"
                            style={{ color: fest.palette.muted }}
                          >
                            {fest.id === 'couple_tee'
                              ? 'แพ็คคู่ · 2026 / 2027'
                              : fest.id === 'limited_tee'
                                ? '2026 / 2027 · Custom'
                                : fest.id === 'keyboard_bag' ||
                                    fest.id === 'limited_keychain' ||
                                    fest.id === 'plush_bear'
                                  ? '2026 / 2027'
                                  : fest.id === 'sticker_pack'
                                    ? 'PVC A6'
                                    : fest.id === 'handmade_frame'
                                      ? 'DIY 50 ชิ้น'
                                      : 'Limited'}
                          </span>
                        )}
                      </div>

                      {/* Concise card metadata + 1-line Thai subtitle + Add action */}
                      <div className="flex flex-1 flex-col justify-between gap-3 p-3.5 sm:p-4">
                        <div className="min-w-0">
                          <p className="text-[11px] truncate" style={{ color: activeFestival.palette.muted }}>
                            {slots > 1 ? `${fest.nameEn} · ${slots} รหัส` : fest.nameEn}
                          </p>
                          <h3 className="text-sm font-semibold mt-0.5 truncate" style={{ color: activeFestival.palette.ink }}>
                            {fest.nameTh}
                          </h3>
                          <p
                            className="mt-1 text-[11px] leading-snug truncate"
                            style={{ color: activeFestival.palette.muted }}
                            title={desc}
                          >
                            {desc}
                          </p>
                          {statusState.isSaleClosed ? (
                            <p className="mt-1 text-[10px] font-medium truncate text-[#6E6761]">
                              {statusState.physicalClosed
                                ? 'เปิดจำหน่ายเร็วๆ นี้'
                                : statusState.fullBadgeLabel}
                            </p>
                          ) : (
                            statusState.isPhysical && (
                              <p
                                className={`mt-1 text-[10px] font-medium tabular-nums truncate ${
                                  isGridSoldOut
                                    ? 'text-red-600'
                                    : statusState.isPreOrder
                                      ? 'text-[#8A5A12]'
                                      : ''
                                }`}
                                style={
                                  isGridSoldOut || statusState.isPreOrder
                                    ? undefined
                                    : { color: activeFestival.palette.muted }
                                }
                              >
                                {isGridSoldOut
                                  ? stockSoldOut
                                    ? `สินค้าหมด (ครบ ${stockPrimary.limit} ชิ้น)`
                                    : 'สินค้าหมด (Sold Out)'
                                  : statusState.isPreOrder
                                    ? `${statusState.preorderNote ? `${statusState.preorderNote} · ` : 'พรีออเดอร์ · '}เหลือ ${activeYearStock.remaining}/${activeYearStock.limit}`
                                    : `${badgeYearSuffix}จำกัด ${activeYearStock.limit} ชิ้น · เหลือ ${activeYearStock.remaining} ชิ้น`}
                              </p>
                            )
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1">
                          {isFreeChristmas ? (
                            <span className="text-sm font-semibold" style={{ color: '#B84A4A' }}>
                              ฟรี
                            </span>
                          ) : (
                            <span className="font-mono text-sm font-semibold tabular-nums" style={{ color: activeFestival.palette.ink }}>
                              ฿{itemPrice}
                            </span>
                          )}
                          <button
                            type="button"
                            disabled={isGridSoldOut}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (isGridSoldOut) return;
                              if (isFreeChristmas && onOpenFreeChristmas) {
                                onClose();
                                onOpenFreeChristmas();
                              } else if (fest.id === 'limited_tee') {
                                onOpenTShirtDesigner();
                              } else if (fest.id === 'couple_tee') {
                                onOpenCoupleTeeDesigner();
                              } else if (fest.id === 'sticker_pack') {
                                onOpenStickerDesigner();
                              } else if (fest.id === 'handmade_frame') {
                                onOpenHandmadeFrameDesigner();
                              } else if (
                                fest.id === 'keyboard_bag' ||
                                fest.id === 'limited_keychain' ||
                                fest.id === 'plush_bear'
                              ) {
                                if (stockPrimary.soldOut && stock2027 && !stock2027.soldOut) {
                                  setBagYear('2027');
                                }
                                setDetailFest(fest);
                              } else {
                                handleAdd(fest.id);
                              }
                            }}
                            className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium transition-all whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-45"
                            style={{
                              backgroundColor: isGridSoldOut
                                ? '#8C847E'
                                : isFreeChristmas
                                  ? '#D97B86'
                                  : added
                                    ? '#2B6E4C'
                                    : fest.palette.cardBg,
                              color: '#FFFFFF',
                            }}
                          >
                            {isGridSoldOut ? (
                              <span>
                                {statusState.physicalClosed
                                  ? 'ยังไม่เปิดขาย'
                                  : statusState.isSaleClosed
                                    ? statusState.cardBadgeLabel
                                    : 'สินค้าหมด'}
                              </span>
                            ) : isFreeChristmas ? (
                              <>
                                <Gift className="h-3.5 w-3.5" />
                                <span>ส่งฟรี</span>
                              </>
                            ) : fest.id === 'limited_tee' || fest.id === 'couple_tee' ? (
                              <span>ออกแบบ</span>
                            ) : fest.id === 'handmade_frame' ? (
                              <span>แต่งเฟรม DIY</span>
                            ) : fest.id === 'sticker_pack' ? (
                              <span>เลือกลาย</span>
                            ) : fest.id === 'keyboard_bag' ||
                                fest.id === 'limited_keychain' ||
                                fest.id === 'plush_bear' ? (
                              <span>เลือกรุ่น</span>
                            ) : added ? (
                              <>
                                <Check className="h-3.5 w-3.5" />
                                <span>เพิ่มแล้ว</span>
                              </>
                            ) : (
                              <>
                                <Plus className="h-3.5 w-3.5" />
                                <span>เลือก</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.div>

          {/* Clean Product Detail Info Pop-up Modal */}
          <AnimatePresence>
            {detailFest && (
              <motion.div
                className="fixed inset-0 z-[60] flex items-center justify-center bg-black/45 p-5 backdrop-blur-[2px]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={(e) => {
                  e.stopPropagation();
                  setDetailFest(null);
                }}
              >
                <motion.div
                  className={`relative w-full max-h-[90vh] overflow-y-auto rounded-3xl bg-white shadow-2xl ${
                    detailFest.id === 'keyboard_bag' || detailFest.id === 'plush_bear'
                      ? 'max-w-md'
                      : 'max-w-sm'
                  }`}
                  style={{ color: activeFestival.palette.ink }}
                  initial={{ opacity: 0, scale: 0.92, y: 14 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.94, y: 10 }}
                  transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => setDetailFest(null)}
                    aria-label="ปิดรายละเอียด"
                    className="absolute top-3.5 right-3.5 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-black/20 text-white backdrop-blur-xs hover:bg-black/35 transition-colors"
                  >
                    <X className="h-4 w-4" />
                  </button>

                  <div
                    className="relative flex flex-col items-center justify-center px-6 py-8"
                    style={{
                      backgroundColor:
                        detailFest.id === 'limited_tee' ||
                        detailFest.id === 'couple_tee' ||
                        detailFest.id === 'keyboard_bag' ||
                        detailFest.id === 'limited_keychain' ||
                        detailFest.id === 'plush_bear' ||
                        detailFest.id === 'sticker_pack' ||
                        detailFest.id === 'handmade_frame'
                          ? '#ECE7DE'
                          : detailFest.palette.cardBg,
                    }}
                  >
                    {(() => {
                      const ds = getProductStock(detailFest.id, bagYear);
                      const dState = resolveProductSaleState(
                        detailFest.id,
                        storeConfig,
                        ds.soldOut,
                      );
                      if (!dState.isPhysical && !dState.isSaleClosed) return null;
                      return (
                        <span
                          className={`absolute top-3.5 left-3.5 z-10 rounded-md px-2.5 py-0.5 text-[10px] font-semibold whitespace-nowrap shadow-2xs ${
                            dState.isSaleClosed
                              ? 'bg-[#24211F]/90 text-white'
                              : dState.isSoldOut
                                ? 'bg-red-600 text-white'
                                : dState.isPreOrder
                                  ? 'bg-[#2C2520] text-[#F7E5B7]'
                                  : 'bg-white/95 text-[#255C40] border border-[#255C40]/15'
                          }`}
                        >
                          {dState.cardBadgeLabel}
                        </span>
                      );
                    })()}
                    {(detailFest.id === 'keyboard_bag' ||
                      detailFest.id === 'limited_keychain' ||
                      detailFest.id === 'plush_bear' ||
                      detailFest.id === 'sticker_pack' ||
                      detailFest.id === 'handmade_frame' ||
                      detailFest.id === 'limited_tee' ||
                      detailFest.id === 'couple_tee') && (
                      <button
                        type="button"
                        onClick={() => setZoomOpen(true)}
                        aria-label="ซูมดูรายละเอียดสินค้า"
                        title="ซูมดูรายละเอียด"
                        className="absolute top-3.5 right-13 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/85 text-[#24211F] shadow-xs backdrop-blur-xs transition-all hover:scale-105 hover:bg-white"
                      >
                        <ZoomIn className="h-4 w-4" />
                      </button>
                    )}

                    {detailFest.id === 'keyboard_bag' ? (
                      <button
                        type="button"
                        onClick={() => setZoomOpen(true)}
                        aria-label="คลิกเพื่อซูมดูกระเป๋าและพวงกุญแจ"
                        className="cursor-zoom-in rounded-2xl transition-transform hover:scale-[1.015] focus:outline-none"
                      >
                        <CanvasBagMockup editionYear={bagYear} size={292} showDimensions />
                      </button>
                    ) : detailFest.id === 'limited_keychain' ? (
                      <button
                        type="button"
                        onClick={() => setZoomOpen(true)}
                        aria-label="คลิกเพื่อซูมดูพวงกุญแจและแท็ก QR"
                        className="cursor-zoom-in rounded-2xl transition-transform hover:scale-[1.015] focus:outline-none"
                      >
                        <KeychainMockup editionYear={bagYear} size={208} />
                      </button>
                    ) : detailFest.id === 'plush_bear' ? (
                      <button
                        type="button"
                        onClick={() => setZoomOpen(true)}
                        aria-label="คลิกเพื่อซูมดูตุ๊กตาหมีและป้ายคล้องคอ"
                        className="cursor-zoom-in rounded-2xl transition-transform hover:scale-[1.015] focus:outline-none"
                      >
                        <PlushBearMockup editionYear={bagYear} size={216} showSpecLabel />
                      </button>
                    ) : detailFest.id === 'sticker_pack' ? (
                      <button
                        type="button"
                        onClick={() => setZoomOpen(true)}
                        aria-label="คลิกเพื่อซูมดูแผ่นสติ๊กเกอร์"
                        className="cursor-zoom-in rounded-2xl transition-transform hover:scale-[1.015] focus:outline-none"
                      >
                        <StickerSheetMockup
                          stickerStyle="annual"
                          editionYear={bagYear}
                          size={186}
                          showSpecLabel
                        />
                      </button>
                    ) : detailFest.id === 'handmade_frame' ? (
                      <button
                        type="button"
                        onClick={() => setZoomOpen(true)}
                        aria-label="คลิกเพื่อซูมดูเฟรมการ์ดแฮนด์เมด"
                        className="cursor-zoom-in rounded-2xl transition-transform hover:scale-[1.015] focus:outline-none"
                      >
                        <HandmadeFrameMockup
                          frameStyle="clear_minimal"
                          previewDefaultCharms
                          size={196}
                          showSpecLabel
                        />
                      </button>
                    ) : detailFest.id === 'couple_tee' ? (
                      <button
                        type="button"
                        onClick={() => setZoomOpen(true)}
                        aria-label="คลิกเพื่อซูมดูเสื้อคู่"
                        className="flex cursor-zoom-in items-center justify-center -space-x-6 rounded-2xl transition-transform hover:scale-[1.015] focus:outline-none"
                      >
                        {teePreview === 'custom' ? (
                          <>
                            <WhiteTeeMockup festival={getFestival('limited_tee')} size={146} />
                            <WhiteTeeMockup
                              festival={detailFest}
                              customization={{
                                hat: 'crown',
                                face: 'none',
                                top: 'none',
                                neck: 'gold_bow',
                                prop: 'camera',
                              }}
                              size={146}
                            />
                          </>
                        ) : (
                          <>
                            <WhiteTeeMockup
                              festival={getFestival('limited_tee')}
                              teeStyle="annual"
                              editionYear="2026"
                              size={146}
                            />
                            <WhiteTeeMockup
                              festival={detailFest}
                              teeStyle="annual"
                              editionYear="2027"
                              size={146}
                            />
                          </>
                        )}
                      </button>
                    ) : detailFest.id === 'limited_tee' ? (
                      <button
                        type="button"
                        onClick={() => setZoomOpen(true)}
                        aria-label="คลิกเพื่อซูมดูเสื้อยืด"
                        className="cursor-zoom-in rounded-2xl transition-transform hover:scale-[1.015] focus:outline-none"
                      >
                        <WhiteTeeMockup
                          festival={detailFest}
                          teeStyle={teePreview === 'custom' ? 'custom' : 'annual'}
                          editionYear={teePreview === '2027' ? '2027' : '2026'}
                          size={186}
                        />
                      </button>
                    ) : (
                      <BearMascot festival={detailFest} size={172} />
                    )}
                  </div>

                  <div className="p-6 space-y-4">
                    <div>
                      <p className="text-xs" style={{ color: activeFestival.palette.muted }}>
                        {detailFest.nameEn}
                        {(detailFest.pinSlots ?? 1) > 1
                          ? ` · ${detailFest.pinSlots} รหัส`
                          : ''}
                      </p>
                      <h3 className="font-display text-xl sm:text-2xl font-semibold mt-0.5 leading-snug">
                        {detailFest.nameTh}
                      </h3>
                      {(() => {
                        const ds = getProductStock(detailFest.id, bagYear);
                        const dState = resolveProductSaleState(
                          detailFest.id,
                          storeConfig,
                          ds.soldOut,
                        );
                        if (!dState.isPhysical && !dState.isSaleClosed) return null;
                        return (
                          <div className="mt-2 space-y-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`inline-flex items-center rounded-md px-2.5 py-1 text-[11px] font-semibold ${
                                  dState.isSaleClosed
                                    ? 'bg-[#24211F] text-white'
                                    : dState.isSoldOut
                                      ? 'bg-red-600 text-white'
                                      : dState.isPreOrder
                                        ? 'bg-[#2C2520] text-[#F7E5B7]'
                                        : 'bg-emerald-50 text-[#255C40] border border-[#255C40]/15'
                                }`}
                              >
                                {dState.fullBadgeLabel}
                              </span>
                              {dState.isPhysical && !dState.physicalClosed && (
                                <span className="inline-flex items-center rounded-md bg-black/5 px-2.5 py-1 text-[11px] font-semibold tabular-nums text-[#5A524C]">
                                  {ds.soldOut
                                    ? `ครบ ${ds.limit} ชิ้น`
                                    : `จำกัด ${ds.limit} ชิ้น · เหลือ ${ds.remaining} ชิ้น`}
                                </span>
                              )}
                            </div>
                            {dState.physicalClosed && !dState.storeClosed && (
                              <div
                                className="rounded-xl px-3 py-2 text-xs font-medium"
                                style={{
                                  backgroundColor: '#FAF2E2',
                                  color: '#6E4811',
                                  border: '1px solid rgba(180, 128, 48, 0.28)',
                                }}
                              >
                                {physicalClosedMessage}
                              </div>
                            )}
                            {!dState.isSaleClosed && dState.isPreOrder && dState.preorderNote && (
                              <div
                                className="rounded-xl px-3 py-2 text-xs font-medium"
                                style={{
                                  backgroundColor: '#FAF2E2',
                                  color: '#6E4811',
                                  border: '1px solid rgba(180, 128, 48, 0.28)',
                                }}
                              >
                                รอบจัดส่งพรีออเดอร์: {dState.preorderNote}
                              </div>
                            )}
                          </div>
                        );
                      })()}
                      <p
                        className="mt-2 text-sm leading-relaxed"
                        style={{ color: activeFestival.palette.muted }}
                      >
                        {getFestivalDescription(detailFest.id)}
                      </p>

                      {(detailFest.id === 'limited_tee' || detailFest.id === 'couple_tee') && (
                        <div className="mt-4">
                          <p
                            className="text-[11px] font-medium mb-1.5"
                            style={{ color: activeFestival.palette.muted }}
                          >
                            ตัวอย่างลายเสื้อ (เลือกลายจริงได้ในหน้าออกแบบ)
                          </p>
                          <div
                            className="grid grid-cols-3 gap-1.5 rounded-xl p-1"
                            style={{ backgroundColor: activeFestival.palette.surface }}
                          >
                            {(
                              [
                                { id: '2026' as const, label: 'รุ่น 2026' },
                                { id: '2027' as const, label: 'รุ่น 2027' },
                                { id: 'custom' as const, label: 'แต่งหมีเอง' },
                              ] as const
                            ).map((opt) => {
                              const active = teePreview === opt.id;
                              return (
                                <button
                                  key={opt.id}
                                  type="button"
                                  onClick={() => setTeePreview(opt.id)}
                                  className={`rounded-lg px-2 py-1.5 text-xs font-semibold transition-all ${
                                    active ? 'bg-white shadow-sm' : 'opacity-65 hover:opacity-100'
                                  }`}
                                >
                                  {opt.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {(detailFest.id === 'keyboard_bag' ||
                        detailFest.id === 'limited_keychain' ||
                        detailFest.id === 'plush_bear') && (
                        <div className="mt-4 space-y-3">
                          {/* Annual Edition Selector (2026 / 2027) */}
                          <div>
                            <p
                              className="text-[11px] font-medium mb-1.5"
                              style={{ color: activeFestival.palette.muted }}
                            >
                              {detailFest.id === 'plush_bear'
                                ? 'เลือกรุ่นตุ๊กตาหมี'
                                : 'เลือกรุ่นพวงกุญแจหมี'}
                            </p>
                            <div
                              className="grid grid-cols-2 gap-1.5 rounded-xl p-1"
                              style={{ backgroundColor: activeFestival.palette.surface }}
                            >
                              {(
                                [
                                  { year: '2026' as const, label: 'รุ่น 2026', sub: '2026 Edition' },
                                  { year: '2027' as const, label: 'รุ่น 2027', sub: '2027 Edition' },
                                ] as const
                              ).map((opt) => {
                                const selected = bagYear === opt.year;
                                const yrStock = getProductStock(detailFest.id, opt.year);
                                return (
                                  <button
                                    key={opt.year}
                                    type="button"
                                    onClick={() => setBagYear(opt.year)}
                                    className={`flex flex-col items-center rounded-lg px-2 py-2 text-center transition-all ${
                                      selected ? 'bg-white shadow-sm' : 'opacity-65 hover:opacity-100'
                                    }`}
                                  >
                                    <span className="text-xs font-semibold">{opt.label}</span>
                                    <span
                                      className={`font-mono text-[10px] ${
                                        yrStock.soldOut ? 'text-red-600 font-semibold' : ''
                                      }`}
                                      style={
                                        yrStock.soldOut
                                          ? undefined
                                          : { color: activeFestival.palette.muted }
                                      }
                                    >
                                      {yrStock.soldOut
                                        ? 'สินค้าหมด'
                                        : `${opt.sub} · เหลือ ${yrStock.remaining}`}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          {detailFest.id === 'plush_bear' && (
                            <ul className="space-y-1.5 pt-0.5">
                              {[
                                {
                                  icon: Heart,
                                  text: 'ตุ๊กตาหมีขนนุ่มขนาด 22 ซม. ปักหัวใจชมพูกลางพุง',
                                },
                                {
                                  icon: Sparkles,
                                  text: 'ชุดลิมิเต็ดออกแบบพิเศษเฉพาะปี 2026 / 2027 (ไม่มีในตู้เสื้อผ้าออนไลน์)',
                                },
                                {
                                  icon: Tag,
                                  text: 'มาพร้อมป้ายคล้องคอ c16.29 (QR Code + รหัส 4 หลัก) เปิดการ์ดความทรงจำ',
                                },
                              ].map(({ icon: Icon, text }) => (
                                <li
                                  key={text}
                                  className="flex items-start gap-2 rounded-xl px-2.5 py-2 text-[11px] leading-snug"
                                  style={{
                                    backgroundColor: activeFestival.palette.surface,
                                    color: activeFestival.palette.ink,
                                  }}
                                >
                                  <Icon
                                    className="mt-0.5 h-3.5 w-3.5 shrink-0"
                                    style={{ color: detailFest.palette.accent }}
                                    aria-hidden="true"
                                  />
                                  <span>{text}</span>
                                </li>
                              ))}
                            </ul>
                          )}

                          {detailFest.id === 'keyboard_bag' && (
                            <>
                              {/* 3 Clean Minimalist Compatibility Badges */}
                              <BagCompatibilityBadges
                                surfaceColor={activeFestival.palette.surface}
                                textColor={activeFestival.palette.ink}
                                compact
                              />

                              {/* 4 Concise Product Highlights */}
                              <ul className="space-y-1.5 pt-0.5">
                                {[
                                  {
                                    icon: Droplets,
                                    text: 'ผ้าไนลอนพรีเมียมสะท้อนน้ำ (Water-Repellent) เบา เช็ดทำความสะอาดง่าย',
                                  },
                                  {
                                    icon: ShieldCheck,
                                    text: 'บุฟองน้ำนุ่มกันกระแทกรอบใบ พร้อมซิปกันน้ำสีขาวคลีน',
                                  },
                                  {
                                    icon: Laptop,
                                    text: 'ความจุครบชุด: ใส่คีย์บอร์ดไซส์มาตรฐาน (100%), แท็บเล็ต และ MacBook Neo ได้พอดี',
                                  },
                                  {
                                    icon: Gift,
                                    text: 'แถมพวงกุญแจหมีรุ่นสะสมประจำปี + แท็ก QR Code & รหัส 4 หลักเปิดการ์ดความทรงจำ',
                                  },
                                ].map(({ icon: Icon, text }) => (
                                  <li
                                    key={text}
                                    className="flex items-start gap-2 rounded-xl px-2.5 py-2 text-[11px] leading-snug"
                                    style={{
                                      backgroundColor: activeFestival.palette.surface,
                                      color: activeFestival.palette.ink,
                                    }}
                                  >
                                    <Icon
                                      className="mt-0.5 h-3.5 w-3.5 shrink-0"
                                      style={{ color: detailFest.palette.accent }}
                                      aria-hidden="true"
                                    />
                                    <span>{text}</span>
                                  </li>
                                ))}
                              </ul>
                            </>
                          )}
                        </div>
                      )}
                    </div>

                    {(() => {
                      const detailStock = getProductStock(detailFest.id, bagYear);
                      const detailState = resolveProductSaleState(
                        detailFest.id,
                        storeConfig,
                        detailStock.soldOut,
                      );
                      const detailSoldOut = !detailState.canOrder;
                      const isDetailFreeChristmas = detailFest.id === 'christmas';
                      return (
                        <div
                          className="flex items-center justify-between gap-3 pt-3"
                          style={{ borderTop: `1px solid ${activeFestival.palette.border}` }}
                        >
                          {isDetailFreeChristmas ? (
                            <div className="flex items-center gap-2">
                              <span className="font-display text-xl font-semibold" style={{ color: '#B84A4A' }}>
                                ฟรี
                              </span>
                              <span
                                className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                                style={{ backgroundColor: '#FCE8EB', color: '#B84A4A' }}
                              >
                                Christmas Gift
                              </span>
                            </div>
                          ) : (
                            <span className="font-mono text-xl font-semibold tabular-nums">
                              ฿{getEditionPrice(detailFest.id, storeConfig)}
                            </span>
                          )}
                          <button
                            type="button"
                            disabled={detailSoldOut}
                            onClick={() => {
                              if (detailSoldOut) return;
                              const id = detailFest.id;
                              setDetailFest(null);
                              if (id === 'christmas' && onOpenFreeChristmas) {
                                onClose();
                                onOpenFreeChristmas();
                              } else if (id === 'limited_tee') {
                                onOpenTShirtDesigner();
                              } else if (id === 'couple_tee') {
                                onOpenCoupleTeeDesigner();
                              } else if (id === 'sticker_pack') {
                                onOpenStickerDesigner();
                              } else if (id === 'handmade_frame') {
                                onOpenHandmadeFrameDesigner();
                              } else if (id === 'keyboard_bag') {
                                onAddKeyboardBagToCart(bagYear);
                              } else if (id === 'limited_keychain') {
                                onAddKeychainToCart(bagYear);
                              } else if (id === 'plush_bear') {
                                onAddPlushBearToCart(bagYear);
                              } else {
                                handleAdd(id);
                              }
                            }}
                            className="inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
                            style={{
                              backgroundColor: detailSoldOut
                                ? '#8C847E'
                                : isDetailFreeChristmas
                                  ? '#D97B86'
                                  : detailFest.palette.cardBg,
                            }}
                          >
                            {!detailSoldOut &&
                              (isDetailFreeChristmas ? (
                                <Gift className="h-4 w-4" />
                              ) : (
                                <Plus className="h-4 w-4" />
                              ))}
                            <span>
                              {detailSoldOut
                                ? detailState.physicalClosed
                                  ? 'ยังไม่เปิดขาย'
                                  : detailState.fullBadgeLabel
                                : isDetailFreeChristmas
                                  ? 'ส่งการ์ดฟรีเลย'
                                  : detailFest.id === 'keyboard_bag' ||
                                      detailFest.id === 'limited_keychain' ||
                                      detailFest.id === 'plush_bear'
                                    ? `เพิ่มรุ่น ${bagYear}`
                                    : detailFest.id === 'handmade_frame'
                                      ? 'ออกแบบเฟรม DIY'
                                      : detailFest.id === 'sticker_pack'
                                        ? 'เลือกลายสติ๊กเกอร์'
                                        : detailFest.id === 'couple_tee'
                                          ? 'ออกแบบเสื้อคู่'
                                          : detailFest.id === 'limited_tee'
                                            ? 'ออกแบบเสื้อ'
                                            : 'เพิ่มลงตะกร้า'}
                            </span>
                          </button>
                        </div>
                      );
                    })()}
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Interactive Full-Size Detail Lightbox for Physical Products */}
          <ProductZoomLightbox
            open={
              zoomOpen &&
              Boolean(
                detailFest &&
                  (detailFest.id === 'keyboard_bag' ||
                    detailFest.id === 'limited_keychain' ||
                    detailFest.id === 'plush_bear' ||
                    detailFest.id === 'sticker_pack' ||
                    detailFest.id === 'handmade_frame' ||
                    detailFest.id === 'limited_tee' ||
                    detailFest.id === 'couple_tee'),
              )
            }
            onClose={() => setZoomOpen(false)}
            title={detailFest?.nameTh}
            subtitle={
              detailFest?.id === 'keyboard_bag'
                ? `พวงกุญแจหมีรุ่นปี ${bagYear} · ผ้าไนลอนกันน้ำบุกันกระแทก`
                : detailFest?.id === 'limited_keychain'
                  ? `พวงกุญแจหมีรุ่นปี ${bagYear} + แท็ก QR Code & รหัส 4 หลัก`
                  : detailFest?.id === 'plush_bear'
                    ? `ตุ๊กตาหมีขนนุ่มรุ่นปี ${bagYear} + ป้ายคล้องคอ QR Code & รหัส 4 หลัก`
                    : detailFest?.id === 'sticker_pack'
                      ? 'สติ๊กเกอร์ไดคัท PVC กันน้ำ 1 แผ่น (A6) + ดวงสติ๊กเกอร์ QR Code & รหัส 4 หลัก'
                      : detailFest?.id === 'handmade_frame'
                        ? `เฟรมใส่การ์ดแฮนด์เมด (เลือกของตกแต่งเพิ่ม +฿${storeConfig.charm_addon_price}/ชิ้น) + แท็ก QR & รหัสลับ`
                        : 'รหัส 4 หลักซ่อนในหัวใจน้องหมี'
            }
            surfaceColor="#ECE7DE"
            headerAction={
              detailFest?.id === 'keyboard_bag' ||
              detailFest?.id === 'limited_keychain' ||
              detailFest?.id === 'plush_bear' ? (
                <div className="inline-flex items-center gap-0.5 rounded-full bg-white/88 p-1 shadow-xs backdrop-blur-xs">
                  {(['2026', '2027'] as const).map((yr) => (
                    <button
                      key={yr}
                      type="button"
                      onClick={() => setBagYear(yr)}
                      className={`rounded-full px-2.5 py-1 font-mono text-[11px] font-semibold transition-all ${
                        bagYear === yr
                          ? 'bg-[#24211F] text-white'
                          : 'text-[#6E6761] hover:text-[#24211F]'
                      }`}
                    >
                      {yr}
                    </button>
                  ))}
                </div>
              ) : detailFest?.id === 'limited_tee' || detailFest?.id === 'couple_tee' ? (
                <div className="inline-flex items-center gap-0.5 rounded-full bg-white/88 p-1 shadow-xs backdrop-blur-xs">
                  {(
                    [
                      { id: '2026' as const, label: '2026' },
                      { id: '2027' as const, label: '2027' },
                      { id: 'custom' as const, label: 'Custom' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setTeePreview(opt.id)}
                      className={`rounded-full px-2.5 py-1 font-mono text-[11px] font-semibold transition-all ${
                        teePreview === opt.id
                          ? 'bg-[#24211F] text-white'
                          : 'text-[#6E6761] hover:text-[#24211F]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              ) : undefined
            }
          >
            {detailFest?.id === 'keyboard_bag' ? (
              <CanvasBagMockup
                editionYear={bagYear}
                size={480}
                showDimensions
                className="max-w-[82vw]"
              />
            ) : detailFest?.id === 'limited_keychain' ? (
              <KeychainMockup
                editionYear={bagYear}
                size={360}
                className="max-w-[78vw]"
              />
            ) : detailFest?.id === 'plush_bear' ? (
              <PlushBearMockup
                editionYear={bagYear}
                size={360}
                showSpecLabel
                className="max-w-[78vw]"
              />
            ) : detailFest?.id === 'sticker_pack' ? (
              <StickerSheetMockup
                stickerStyle="annual"
                editionYear={bagYear}
                size={340}
                showSpecLabel
                className="max-w-[78vw]"
              />
            ) : detailFest?.id === 'handmade_frame' ? (
              <HandmadeFrameMockup
                frameStyle="clear_minimal"
                previewDefaultCharms
                size={340}
                showSpecLabel
                className="max-w-[78vw]"
              />
            ) : detailFest?.id === 'couple_tee' ? (
              <div className="flex items-center justify-center -space-x-8">
                {teePreview === 'custom' ? (
                  <>
                    <WhiteTeeMockup festival={getFestival('limited_tee')} size={250} />
                    <WhiteTeeMockup
                      festival={detailFest}
                      customization={{
                        hat: 'crown',
                        face: 'none',
                        top: 'none',
                        neck: 'gold_bow',
                        prop: 'camera',
                      }}
                      size={250}
                    />
                  </>
                ) : (
                  <>
                    <WhiteTeeMockup
                      festival={getFestival('limited_tee')}
                      teeStyle="annual"
                      editionYear="2026"
                      size={250}
                    />
                    <WhiteTeeMockup
                      festival={detailFest}
                      teeStyle="annual"
                      editionYear="2027"
                      size={250}
                    />
                  </>
                )}
              </div>
            ) : detailFest?.id === 'limited_tee' ? (
              <WhiteTeeMockup
                festival={detailFest}
                teeStyle={teePreview === 'custom' ? 'custom' : 'annual'}
                editionYear={teePreview === '2027' ? '2027' : '2026'}
                size={420}
                className="max-w-[78vw]"
              />
            ) : null}
          </ProductZoomLightbox>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
