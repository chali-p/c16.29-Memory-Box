import type {
  BagEditionYear,
  FestivalId,
  InventoryItem,
  InventorySku,
  PhysicalProductId,
  ProductBadgeStatus,
  StoreConfig,
} from '../types';

export const DEFAULT_STOCK_LIMIT = 100;
export const HANDMADE_FRAME_STOCK_LIMIT = 50;

/**
 * Unambiguous 32-character uppercase alphanumeric set:
 * A-Z (excluding O, I) and 2-9 (excluding 0, 1).
 */
export const UNAMBIGUOUS_PIN_CHARSET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export interface InventorySkuMeta {
  sku: InventorySku;
  labelTh: string;
  subLabel: string;
  defaultLimit: number;
}

export const INVENTORY_SKU_LIST: InventorySkuMeta[] = [
  {
    sku: 'custom_tshirt',
    labelTh: 'เสื้อยืดน้องหมี Limited',
    subLabel: 'Single & Couple Tees',
    defaultLimit: DEFAULT_STOCK_LIMIT,
  },
  {
    sku: 'annual_carry_bag_2026',
    labelTh: 'กระเป๋าผ้ากันน้ำ รุ่น 2026',
    subLabel: 'Carry Bag · 2026 Edition',
    defaultLimit: DEFAULT_STOCK_LIMIT,
  },
  {
    sku: 'annual_carry_bag_2027',
    labelTh: 'กระเป๋าผ้ากันน้ำ รุ่น 2027',
    subLabel: 'Carry Bag · 2027 Edition',
    defaultLimit: DEFAULT_STOCK_LIMIT,
  },
  {
    sku: 'annual_keychain_2026',
    labelTh: 'พวงกุญแจหมีลิมิเต็ด รุ่น 2026',
    subLabel: 'Keychain & Add-On · 2026',
    defaultLimit: DEFAULT_STOCK_LIMIT,
  },
  {
    sku: 'annual_keychain_2027',
    labelTh: 'พวงกุญแจหมีลิมิเต็ด รุ่น 2027',
    subLabel: 'Keychain · 2027 Edition',
    defaultLimit: DEFAULT_STOCK_LIMIT,
  },
  {
    sku: 'annual_plush_bear_2026',
    labelTh: 'ตุ๊กตาหมีลิมิเต็ด รุ่น 2026',
    subLabel: 'Collector Plush Bear · 2026',
    defaultLimit: DEFAULT_STOCK_LIMIT,
  },
  {
    sku: 'annual_plush_bear_2027',
    labelTh: 'ตุ๊กตาหมีลิมิเต็ด รุ่น 2027',
    subLabel: 'Collector Plush Bear · 2027',
    defaultLimit: DEFAULT_STOCK_LIMIT,
  },
  {
    sku: 'sticker_pack',
    labelTh: 'สติ๊กเกอร์กันน้ำ PVC (A6)',
    subLabel: 'Sticker Pack & Add-On',
    defaultLimit: DEFAULT_STOCK_LIMIT,
  },
  {
    sku: 'handmade_frame',
    labelTh: 'เฟรมการ์ดแฮนด์เมด DIY',
    subLabel: 'Handmade Card Frame · Limited 50',
    defaultLimit: HANDMADE_FRAME_STOCK_LIMIT,
  },
];

export function getDefaultStockLimitForSku(sku: InventorySku): number {
  return sku === 'handmade_frame' ? HANDMADE_FRAME_STOCK_LIMIT : DEFAULT_STOCK_LIMIT;
}

export const INVENTORY_SKU_SET = new Set<string>(INVENTORY_SKU_LIST.map((m) => m.sku));

export function isInventorySku(val: string): val is InventorySku {
  return INVENTORY_SKU_SET.has(val);
}

export function createDefaultInventoryMap(): Record<InventorySku, InventoryItem> {
  const out = {} as Record<InventorySku, InventoryItem>;
  for (const meta of INVENTORY_SKU_LIST) {
    out[meta.sku] = {
      sku: meta.sku,
      limit: meta.defaultLimit,
      sold: 0,
    };
  }
  return out;
}

export function getInventorySkuForProduct(
  productId: FestivalId,
  editionYear: BagEditionYear = '2026',
): InventorySku | null {
  switch (productId) {
    case 'limited_tee':
    case 'couple_tee':
      return 'custom_tshirt';
    case 'keyboard_bag':
      return editionYear === '2027' ? 'annual_carry_bag_2027' : 'annual_carry_bag_2026';
    case 'limited_keychain':
      return editionYear === '2027' ? 'annual_keychain_2027' : 'annual_keychain_2026';
    case 'plush_bear':
      return editionYear === '2027' ? 'annual_plush_bear_2027' : 'annual_plush_bear_2026';
    case 'sticker_pack':
      return 'sticker_pack';
    case 'handmade_frame':
      return 'handmade_frame';
    default:
      return null;
  }
}

export function getInventoryUnitsNeeded(productId: FestivalId): number {
  return productId === 'couple_tee' ? 2 : 1;
}

export function getRemainingStock(
  inventory: Partial<Record<InventorySku, InventoryItem>> | null | undefined,
  sku: InventorySku,
): { limit: number; sold: number; remaining: number } {
  const entry = inventory?.[sku];
  const fallbackLimit = getDefaultStockLimitForSku(sku);
  const limit = entry ? Math.max(0, entry.limit) : fallbackLimit;
  const sold = entry ? Math.max(0, entry.sold) : 0;
  return {
    limit,
    sold,
    remaining: Math.max(0, limit - sold),
  };
}

export function formatEditionSerial(seq: number, limit = DEFAULT_STOCK_LIMIT): string {
  const safeSeq = Math.max(1, Math.floor(seq));
  const safeLimit = Math.max(1, Math.floor(limit));
  return `${String(safeSeq).padStart(3, '0')}/${String(safeLimit)}`;
}

export function sanitizeAlphanumericPin(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
}

/**
 * Strips confusing 0/O and 1/I characters for newly reserved PINs.
 */
export function sanitizeStrictNewPin(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^ABCDEFGHJKLMNPQRSTUVWXYZ23456789]/g, '')
    .slice(0, 4);
}

export function isValidLookupPin(code: string): boolean {
  return /^[A-Z0-9]{4}$/.test(code);
}

export function isValidUnambiguousPin(code: string): boolean {
  return /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4}$/.test(code);
}

export function generateRandomAlphanumericPin(): string {
  const len = UNAMBIGUOUS_PIN_CHARSET.length;
  let result = '';
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const buf = new Uint32Array(4);
    crypto.getRandomValues(buf);
    for (let i = 0; i < 4; i++) {
      result += UNAMBIGUOUS_PIN_CHARSET[buf[i] % len];
    }
    return result;
  }
  for (let i = 0; i < 4; i++) {
    result += UNAMBIGUOUS_PIN_CHARSET[Math.floor(Math.random() * len)];
  }
  return result;
}

export interface PhysicalProductMeta {
  id: PhysicalProductId;
  labelTh: string;
  subLabel: string;
}

export const PHYSICAL_PRODUCT_META: PhysicalProductMeta[] = [
  { id: 'limited_tee', labelTh: 'เสื้อยืด', subLabel: 'Limited White Tee' },
  { id: 'couple_tee', labelTh: 'เสื้อคู่', subLabel: 'Couple Twin Tees' },
  { id: 'keyboard_bag', labelTh: 'กระเป๋าผ้ากันน้ำ', subLabel: 'Carry Bag 2026 / 2027' },
  { id: 'limited_keychain', labelTh: 'พวงกุญแจ', subLabel: 'Bear Keychain 2026 / 2027' },
  { id: 'plush_bear', labelTh: 'ตุ๊กตาหมี', subLabel: "Collector's Plush Bear" },
  { id: 'sticker_pack', labelTh: 'สติ๊กเกอร์', subLabel: 'Waterproof PVC A6' },
  { id: 'handmade_frame', labelTh: 'เฟรมการ์ดแฮนด์เมด', subLabel: 'Handmade Frame DIY' },
];

export const PHYSICAL_PRODUCT_ID_SET = new Set<string>(PHYSICAL_PRODUCT_META.map((m) => m.id));

export function isPhysicalProductId(id: string): id is PhysicalProductId {
  return PHYSICAL_PRODUCT_ID_SET.has(id);
}

export interface ResolvedProductStatus {
  isPhysical: boolean;
  configuredStatus: ProductBadgeStatus;
  effectiveStatus: ProductBadgeStatus;
  forcedSoldOut: boolean;
  isSoldOut: boolean;
  isPreOrder: boolean;
  cardBadgeLabel: string;
  fullBadgeLabel: string;
  preorderNote?: string;
}

export function resolvePhysicalProductState(
  productId: FestivalId,
  storeConfig: StoreConfig | null | undefined,
  stockSoldOut: boolean,
): ResolvedProductStatus {
  if (!isPhysicalProductId(productId)) {
    return {
      isPhysical: false,
      configuredStatus: 'in_stock',
      effectiveStatus: 'in_stock',
      forcedSoldOut: false,
      isSoldOut: false,
      isPreOrder: false,
      cardBadgeLabel: '',
      fullBadgeLabel: '',
    };
  }
  const setting = storeConfig?.product_statuses?.[productId];
  const configuredStatus: ProductBadgeStatus = setting?.status ?? 'in_stock';
  const forcedSoldOut = configuredStatus === 'sold_out';
  const rawNote = setting?.preorder_note?.trim() || undefined;

  if (forcedSoldOut || stockSoldOut) {
    return {
      isPhysical: true,
      configuredStatus,
      effectiveStatus: 'sold_out',
      forcedSoldOut,
      isSoldOut: true,
      isPreOrder: false,
      cardBadgeLabel: 'Sold Out',
      fullBadgeLabel: 'Sold Out (สินค้าหมด)',
    };
  }

  if (configuredStatus === 'pre_order') {
    return {
      isPhysical: true,
      configuredStatus,
      effectiveStatus: 'pre_order',
      forcedSoldOut: false,
      isSoldOut: false,
      isPreOrder: true,
      cardBadgeLabel: 'Pre-order',
      fullBadgeLabel: 'Pre-order (พรีออเดอร์)',
      ...(rawNote ? { preorderNote: rawNote } : {}),
    };
  }

  return {
    isPhysical: true,
    configuredStatus,
    effectiveStatus: 'in_stock',
    forcedSoldOut: false,
    isSoldOut: false,
    isPreOrder: false,
    cardBadgeLabel: 'พร้อมส่ง',
    fullBadgeLabel: 'พร้อมส่ง',
  };
}

export function isStoreOpen(storeConfig: StoreConfig | null | undefined): boolean {
  return storeConfig?.store_open !== false;
}

export function isPhysicalSalesOpen(storeConfig: StoreConfig | null | undefined): boolean {
  return storeConfig?.physical_sales_open === true;
}

export function isPhysicalTabVisible(storeConfig: StoreConfig | null | undefined): boolean {
  return storeConfig?.show_physical_tab === true;
}

export function isProductSaleClosed(
  productId: FestivalId,
  storeConfig: StoreConfig | null | undefined,
): boolean {
  if (!isStoreOpen(storeConfig)) return true;
  if (isPhysicalProductId(productId) && !isPhysicalSalesOpen(storeConfig)) return true;
  return Boolean(storeConfig?.closed_products?.includes(productId));
}

export function resolveProductSaleState(
  productId: FestivalId,
  storeConfig: StoreConfig | null | undefined,
  stockSoldOut: boolean,
) {
  const storeClosed = !isStoreOpen(storeConfig);
  const physicalClosed =
    isPhysicalProductId(productId) && !isPhysicalSalesOpen(storeConfig);
  const productClosed = Boolean(storeConfig?.closed_products?.includes(productId));
  const physical = resolvePhysicalProductState(productId, storeConfig, stockSoldOut);
  const isSaleClosed = storeClosed || physicalClosed || productClosed;
  const canOrder = !isSaleClosed && !(physical.isPhysical && physical.isSoldOut);

  let cardBadgeLabel = physical.cardBadgeLabel;
  let fullBadgeLabel = physical.fullBadgeLabel;

  if (storeClosed) {
    cardBadgeLabel = 'ปิดร้าน';
    fullBadgeLabel = 'ร้านปิดรับออเดอร์ชั่วคราว';
  } else if (physicalClosed) {
    cardBadgeLabel = 'เร็วๆ นี้';
    fullBadgeLabel = 'ยังไม่เปิดขาย (เปิดเฉพาะการ์ดออนไลน์)';
  } else if (productClosed) {
    cardBadgeLabel = 'ปิดการขาย';
    fullBadgeLabel = 'ปิดการขายชั่วคราว';
  }

  return {
    ...physical,
    storeClosed,
    physicalClosed,
    productClosed,
    isSaleClosed,
    canOrder,
    cardBadgeLabel,
    fullBadgeLabel,
  };
}

