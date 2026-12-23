import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type Auth,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  type Firestore,
} from 'firebase/firestore';
import {
  getDownloadURL,
  getStorage,
  ref as storageRef,
  uploadBytes,
  type FirebaseStorage,
} from 'firebase/storage';
import defaultFirebaseConfig from '../../firebase-applet-config.json';
import { DEFAULT_STORE_CONFIG, DEMO_SAMPLE_CARD, getFestival, isFestivalId } from '../data/festivals';
import { sanitizeFrameCharmLayout, sanitizeFrameCharms } from '../data/handmadeFrame';
import {
  createDefaultInventoryMap,
  DEFAULT_STOCK_LIMIT,
  formatEditionSerial,
  generateRandomAlphanumericPin,
  getDefaultStockLimitForSku,
  getInventorySkuForProduct,
  INVENTORY_SKU_LIST,
  isInventorySku,
  isPhysicalProductId,
  isValidLookupPin,
  sanitizeAlphanumericPin,
} from '../data/inventory';
import { compressImageFile } from './imageCompression';
import {
  OperationType,
  type BagEditionYear,
  type BearCustomization,
  type CardExtraData,
  type CardImage,
  type FestivalCategory,
  type FestivalId,
  type FrameCharmsMap,
  type FramePlacedCharm,
  type FrameStyle,
  type FreeChristmasThemePreset,
  type GroupMessageEntry,
  type InventoryItem,
  type InventorySku,
  type MemoryCard,
  type PhysicalProductId,
  type ProductBadgeStatus,
  type ProductStatusesMap,
  type ShippingInfo,
  type ShirtSize,
  type StickerStyle,
  type StoreConfig,
  type TeePrintStyle,
} from '../types';

const CUSTOM_CONFIG_KEY = 'c1629_custom_firebase_config';
const DEMO_MODE_KEY = 'c1629_demo_mode';
const LOCAL_SETTINGS_KEY = 'c1629_local_settings';
const LOCAL_CARDS_KEY = 'c1629_local_cards';
const LOCAL_FREE_CARDS_KEY = 'c1629_local_free_cards';
const LOCAL_SLIPS_KEY = 'c1629_local_slips';
const LOCAL_INVENTORY_KEY = 'c1629_local_inventory';

export interface CustomFirebaseConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId: string;
  firestoreDatabaseId?: string;
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function getStoredCustomFirebaseConfig(): CustomFirebaseConfig | null {
  try {
    const raw = localStorage.getItem(CUSTOM_CONFIG_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CustomFirebaseConfig;
    if (parsed && parsed.apiKey && parsed.projectId && parsed.appId) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveCustomFirebaseConfig(config: CustomFirebaseConfig | null) {
  if (!config) {
    localStorage.removeItem(CUSTOM_CONFIG_KEY);
  } else {
    localStorage.setItem(CUSTOM_CONFIG_KEY, JSON.stringify(config));
  }
}

export function isDemoModeEnabled(): boolean {
  return localStorage.getItem(DEMO_MODE_KEY) === 'true';
}

export function setDemoModeEnabled(enabled: boolean) {
  if (enabled) {
    localStorage.setItem(DEMO_MODE_KEY, 'true');
  } else {
    localStorage.removeItem(DEMO_MODE_KEY);
  }
}

const activeConfig: CustomFirebaseConfig = getStoredCustomFirebaseConfig() ?? defaultFirebaseConfig;
export const isUsingCustomFirebaseConfig = Boolean(getStoredCustomFirebaseConfig());
export const activeFirebaseProjectId = activeConfig.projectId;

export const firebaseApp: FirebaseApp = initializeApp(activeConfig);
export const db: Firestore = activeConfig.firestoreDatabaseId
  ? getFirestore(firebaseApp, activeConfig.firestoreDatabaseId)
  : getFirestore(firebaseApp);
export const auth: Auth = getAuth(firebaseApp);
export const storage: FirebaseStorage | null = activeConfig.storageBucket
  ? getStorage(firebaseApp)
  : null;

const googleProvider = new GoogleAuthProvider();

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Startup connectivity test mandated for Firestore configuration verification
export async function testFirestoreConnection(): Promise<boolean> {
  if (isDemoModeEnabled()) return false;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
      return false;
    }
    // Permission denied on /test/connection still proves server connectivity
    return true;
  }
}

export async function signInAdminWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutAdmin(): Promise<void> {
  await signOut(auth);
}

// --- Local Demo Mode Helpers ---
function readPrice(val: unknown, fallback: number): number {
  return typeof val === 'number' && Number.isFinite(val) && val >= 0 && val <= 100000 ? val : fallback;
}

function sanitizeProductStatuses(raw: unknown): ProductStatusesMap | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, unknown>;
  const out: ProductStatusesMap = {};
  for (const key of Object.keys(obj)) {
    if (!isPhysicalProductId(key)) continue;
    const entryRaw = obj[key];
    if (!entryRaw || typeof entryRaw !== 'object') continue;
    const entry = entryRaw as Record<string, unknown>;
    const statusRaw = entry.status;
    const status: ProductBadgeStatus =
      statusRaw === 'pre_order' || statusRaw === 'sold_out' || statusRaw === 'in_stock'
        ? statusRaw
        : 'in_stock';
    const note =
      typeof entry.preorder_note === 'string' ? entry.preorder_note.trim().slice(0, 120) : '';
    out[key as PhysicalProductId] = {
      status,
      ...(note ? { preorder_note: note } : {}),
    };
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function readLocalSettings(): StoreConfig {
  try {
    const raw = localStorage.getItem(LOCAL_SETTINGS_KEY);
    if (!raw) return DEFAULT_STORE_CONFIG;
    const parsed = JSON.parse(raw) as Partial<StoreConfig>;
    const cleanStatuses = sanitizeProductStatuses(parsed.product_statuses);
    return {
      active_home_festival:
        parsed.active_home_festival && isFestivalId(parsed.active_home_festival)
          ? parsed.active_home_festival
          : DEFAULT_STORE_CONFIG.active_home_festival,
      card_price: readPrice(parsed.card_price, DEFAULT_STORE_CONFIG.card_price),
      price_special: readPrice(parsed.price_special, DEFAULT_STORE_CONFIG.price_special),
      price_wallpaper: readPrice(parsed.price_wallpaper, DEFAULT_STORE_CONFIG.price_wallpaper),
      price_couple_set: readPrice(parsed.price_couple_set, DEFAULT_STORE_CONFIG.price_couple_set),
      price_year_pass: readPrice(parsed.price_year_pass, DEFAULT_STORE_CONFIG.price_year_pass),
      price_tshirt: readPrice(parsed.price_tshirt, DEFAULT_STORE_CONFIG.price_tshirt),
      couple_tee_price: readPrice(parsed.couple_tee_price, DEFAULT_STORE_CONFIG.couple_tee_price),
      price_keyboard_bag: readPrice(
        parsed.price_keyboard_bag,
        DEFAULT_STORE_CONFIG.price_keyboard_bag,
      ),
      keychain_price: readPrice(parsed.keychain_price, DEFAULT_STORE_CONFIG.keychain_price),
      plush_bear_price: readPrice(parsed.plush_bear_price, DEFAULT_STORE_CONFIG.plush_bear_price),
      sticker_price: readPrice(parsed.sticker_price, DEFAULT_STORE_CONFIG.sticker_price),
      handmade_frame_price: readPrice(
        parsed.handmade_frame_price,
        DEFAULT_STORE_CONFIG.handmade_frame_price,
      ),
      charm_addon_price: readPrice(
        parsed.charm_addon_price,
        DEFAULT_STORE_CONFIG.charm_addon_price,
      ),
      shipping_fee: readPrice(parsed.shipping_fee, DEFAULT_STORE_CONFIG.shipping_fee),
      promptpay_id:
        parsed.promptpay_id && parsed.promptpay_id !== '0812345678'
          ? parsed.promptpay_id
          : DEFAULT_STORE_CONFIG.promptpay_id,
      receiver_name: parsed.receiver_name ?? DEFAULT_STORE_CONFIG.receiver_name,
      custom_qr_url: parsed.custom_qr_url ?? '',
      contact_url: typeof parsed.contact_url === 'string' ? parsed.contact_url.trim().slice(0, 240) : '',
      founder_name:
        typeof parsed.founder_name === 'string' && parsed.founder_name.trim()
          ? parsed.founder_name.trim().slice(0, 100)
          : DEFAULT_STORE_CONFIG.founder_name,
      brand_story:
        typeof parsed.brand_story === 'string' && parsed.brand_story.trim()
          ? parsed.brand_story.trim().slice(0, 1000)
          : DEFAULT_STORE_CONFIG.brand_story,
      thank_you_note:
        typeof parsed.thank_you_note === 'string' && parsed.thank_you_note.trim()
          ? parsed.thank_you_note.trim().slice(0, 500)
          : DEFAULT_STORE_CONFIG.thank_you_note,
      store_open: typeof parsed.store_open === 'boolean' ? parsed.store_open : true,
      store_closed_message:
        typeof parsed.store_closed_message === 'string' && parsed.store_closed_message.trim()
          ? parsed.store_closed_message.trim().slice(0, 240)
          : DEFAULT_STORE_CONFIG.store_closed_message,
      physical_sales_open:
        typeof parsed.physical_sales_open === 'boolean' ? parsed.physical_sales_open : false,
      physical_closed_message:
        typeof parsed.physical_closed_message === 'string' && parsed.physical_closed_message.trim()
          ? parsed.physical_closed_message.trim().slice(0, 240)
          : DEFAULT_STORE_CONFIG.physical_closed_message,
      show_physical_tab:
        typeof parsed.show_physical_tab === 'boolean' ? parsed.show_physical_tab : false,
      show_about_button:
        typeof parsed.show_about_button === 'boolean' ? parsed.show_about_button : false,
      auto_season_theme:
        typeof parsed.auto_season_theme === 'boolean' ? parsed.auto_season_theme : true,
      closed_products: Array.isArray(parsed.closed_products)
        ? Array.from(
            new Set(
              parsed.closed_products.filter(
                (id): id is FestivalId => typeof id === 'string' && isFestivalId(id),
              ),
            ),
          ).slice(0, 35)
        : [],
      ...(cleanStatuses ? { product_statuses: cleanStatuses } : {}),
    };
  } catch {
    return DEFAULT_STORE_CONFIG;
  }
}

function writeLocalSettings(config: StoreConfig) {
  localStorage.setItem(LOCAL_SETTINGS_KEY, JSON.stringify(config));
}

function readLocalCards(): Record<string, MemoryCard> {
  try {
    const raw = localStorage.getItem(LOCAL_CARDS_KEY);
    const parsed = raw ? (JSON.parse(raw) as Record<string, MemoryCard>) : {};
    if (!parsed['2512']) {
      parsed['2512'] = DEMO_SAMPLE_CARD;
    }
    return parsed;
  } catch {
    return { '2512': DEMO_SAMPLE_CARD };
  }
}

function writeLocalCards(cards: Record<string, MemoryCard>) {
  localStorage.setItem(LOCAL_CARDS_KEY, JSON.stringify(cards));
}

function readLocalSlips(): Record<string, { code: string; verified_at: number }> {
  try {
    const raw = localStorage.getItem(LOCAL_SLIPS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeLocalSlips(slips: Record<string, { code: string; verified_at: number }>) {
  localStorage.setItem(LOCAL_SLIPS_KEY, JSON.stringify(slips));
}

function readLocalInventory(): Record<InventorySku, InventoryItem> {
  const base = createDefaultInventoryMap();
  try {
    const raw = localStorage.getItem(LOCAL_INVENTORY_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<Record<InventorySku, Partial<InventoryItem>>>;
    for (const meta of INVENTORY_SKU_LIST) {
      const entry = parsed?.[meta.sku];
      if (entry && typeof entry === 'object') {
        const limit =
          typeof entry.limit === 'number' && Number.isFinite(entry.limit)
            ? Math.max(0, Math.min(10000, Math.floor(entry.limit)))
            : meta.defaultLimit;
        const sold =
          typeof entry.sold === 'number' && Number.isFinite(entry.sold)
            ? Math.max(0, Math.min(limit, Math.floor(entry.sold)))
            : 0;
        base[meta.sku] = {
          sku: meta.sku,
          limit,
          sold,
          ...(typeof entry.last_trans_ref === 'string' ? { last_trans_ref: entry.last_trans_ref } : {}),
          ...(typeof entry.updated_at === 'number' ? { updated_at: entry.updated_at } : {}),
        };
      }
    }
    return base;
  } catch {
    return base;
  }
}

function writeLocalInventory(inv: Record<InventorySku, InventoryItem>) {
  localStorage.setItem(LOCAL_INVENTORY_KEY, JSON.stringify(inv));
}

function toMillis(val: unknown): number | undefined {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  return undefined;
}

function sanitizeExtraData(raw?: unknown): CardExtraData | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, unknown>;
  const out: CardExtraData = {};

  if (typeof obj.unlock_date === 'string' && obj.unlock_date.trim()) {
    out.unlock_date = obj.unlock_date.trim().slice(0, 40);
  }
  if (typeof obj.target_date === 'string' && obj.target_date.trim()) {
    out.target_date = obj.target_date.trim().slice(0, 40);
  }
  if (typeof obj.target_label === 'string' && obj.target_label.trim()) {
    out.target_label = obj.target_label.trim().slice(0, 80);
  }
  if (typeof obj.allow_group_edit === 'boolean') {
    out.allow_group_edit = obj.allow_group_edit;
  }
  if (obj.bundle_type === 'couple_set' || obj.bundle_type === 'year_pass') {
    out.bundle_type = obj.bundle_type;
  }
  if (Array.isArray(obj.coupons)) {
    const cleaned = obj.coupons
      .filter((c): c is string => typeof c === 'string')
      .map((c) => c.trim().slice(0, 120))
      .filter((c) => c.length > 0)
      .slice(0, 5);
    if (cleaned.length > 0) out.coupons = cleaned;
  }
  if (Array.isArray(obj.group_entries)) {
    const entries: GroupMessageEntry[] = obj.group_entries
      .filter((e): e is Record<string, unknown> => Boolean(e && typeof e === 'object'))
      .map((e) => ({
        sender: String(e.sender ?? '').trim().slice(0, 80),
        message: String(e.message ?? '').trim().slice(0, 400),
      }))
      .filter((e) => e.sender.length > 0 || e.message.length > 0)
      .slice(0, 20);
    out.group_entries = entries;
  }

  return Object.keys(out).length > 0 ? out : undefined;
}

function isValidCategory(val: unknown): val is FestivalCategory {
  return val === 'seasonal' || val === 'occasion' || val === 'special';
}

function isValidShirtSize(val: unknown): val is ShirtSize {
  return val === 'S' || val === 'M' || val === 'L' || val === 'XL' || val === 'Oversize';
}

function isValidBagEditionYear(val: unknown): val is BagEditionYear {
  return val === '2026' || val === '2027';
}

function isValidProductType(val: unknown): val is 'annual_plush_bear' {
  return val === 'annual_plush_bear';
}

function isValidStickerStyle(val: unknown): val is StickerStyle {
  return val === 'annual' || val === 'custom';
}

function isValidTeePrintStyle(val: unknown): val is TeePrintStyle {
  return val === 'custom' || val === 'annual';
}

function isValidFrameStyle(val: unknown): val is FrameStyle {
  return val === 'clear_minimal' || val === 'cream_white';
}

function sanitizeFrameInitial(val: unknown): string | undefined {
  if (typeof val !== 'string') return undefined;
  const clean = val.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
  return clean || undefined;
}

function sanitizeShippingInfo(raw?: unknown): ShippingInfo | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, unknown>;
  const name = String(obj.name ?? '').trim().slice(0, 120);
  const phone = String(obj.phone ?? '').trim().slice(0, 30);
  const address = String(obj.address ?? '').trim().slice(0, 500);
  if (!name || !phone || !address) return undefined;
  return { name, phone, address };
}

function sanitizeBearCustomization(raw?: unknown): BearCustomization | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const obj = raw as Record<string, unknown>;
  const hat = String(obj.hat ?? 'none').trim().slice(0, 40) || 'none';
  const face = String(obj.face ?? 'none').trim().slice(0, 40) || 'none';
  const top = String(obj.top ?? 'none').trim().slice(0, 40) || 'none';
  const neck = String(obj.neck ?? 'none').trim().slice(0, 40) || 'none';
  const prop = String(obj.prop ?? 'none').trim().slice(0, 40) || 'none';
  const pinPlacement =
    obj.pinPlacement === 'below' || obj.pinPlacement === 'on_bear'
      ? obj.pinPlacement
      : undefined;
  const result: BearCustomization = { hat, face, top, neck, prop };
  if (pinPlacement) result.pinPlacement = pinPlacement;
  if (typeof obj.customText === 'string' && obj.customText.trim()) {
    result.customText = obj.customText.trim().slice(0, 6);
  }
  return result;
}

function parseCardDoc(code: string, data: Record<string, unknown>): MemoryCard {
  const editionRaw = String(data.edition ?? 'christmas');
  const imagesRaw = Array.isArray(data.images) ? data.images : [];
  const images: CardImage[] = imagesRaw.slice(0, 5).map((item) => {
    const obj = (item ?? {}) as Record<string, unknown>;
    return {
      url: String(obj.url ?? ''),
      x: Number(obj.x ?? 0),
      y: Number(obj.y ?? 0),
      scale: Number(obj.scale ?? 1),
    };
  });
  const edition: FestivalId = isFestivalId(editionRaw) ? editionRaw : 'christmas';
  const extra_data = sanitizeExtraData(data.extra_data);
  const shipping_info = sanitizeShippingInfo(data.shipping_info);
  const bear_customization = sanitizeBearCustomization(data.bear_customization);
  const shirt_size = isValidShirtSize(data.shirt_size) ? data.shirt_size : undefined;
  const tee_style = isValidTeePrintStyle(data.tee_style) ? data.tee_style : undefined;
  const tee_edition_year = isValidBagEditionYear(data.tee_edition_year)
    ? data.tee_edition_year
    : undefined;
  const bag_edition_year = isValidBagEditionYear(data.bag_edition_year)
    ? data.bag_edition_year
    : undefined;
  const has_keychain_addon =
    typeof data.has_keychain_addon === 'boolean' ? data.has_keychain_addon : undefined;
  const keychain_year = isValidBagEditionYear(data.keychain_year)
    ? data.keychain_year
    : undefined;
  const product_type = isValidProductType(data.product_type) ? data.product_type : undefined;
  const bear_edition_year = isValidBagEditionYear(data.bear_edition_year)
    ? data.bear_edition_year
    : undefined;
  const sticker_style = isValidStickerStyle(data.sticker_style) ? data.sticker_style : undefined;
  const sticker_year = isValidBagEditionYear(data.sticker_year) ? data.sticker_year : undefined;
  const has_sticker_addon =
    typeof data.has_sticker_addon === 'boolean' ? data.has_sticker_addon : undefined;
  const frame_style = isValidFrameStyle(data.frame_style) ? data.frame_style : undefined;
  const frame_charms = sanitizeFrameCharms(data.frame_charms);
  const frame_charm_layout = sanitizeFrameCharmLayout(data.frame_charm_layout);
  const frame_initial = sanitizeFrameInitial(data.frame_initial);
  const is_tshirt_order = typeof data.is_tshirt_order === 'boolean' ? data.is_tshirt_order : undefined;
  const is_couple_tee = typeof data.is_couple_tee === 'boolean' ? data.is_couple_tee : undefined;
  const shipping_fee =
    typeof data.shipping_fee === 'number' && Number.isFinite(data.shipping_fee) && data.shipping_fee >= 0
      ? data.shipping_fee
      : undefined;
  const total_paid =
    typeof data.total_paid === 'number' && Number.isFinite(data.total_paid) && data.total_paid >= 0
      ? data.total_paid
      : undefined;
  const pair_code =
    typeof data.pair_code === 'string' && isValidLookupPin(data.pair_code)
      ? data.pair_code
      : undefined;
  const edition_serial =
    typeof data.edition_serial === 'string' && data.edition_serial.trim()
      ? data.edition_serial.trim().slice(0, 24)
      : undefined;
  const addon_serial =
    typeof data.addon_serial === 'string' && data.addon_serial.trim()
      ? data.addon_serial.trim().slice(0, 24)
      : undefined;
  const transRefStr = data.trans_ref ? String(data.trans_ref) : undefined;
  const isFreeCard = Boolean(data.is_free_card) || Boolean(transRefStr?.startsWith('FREE_XMAS_'));
  return {
    code: String(data.code ?? code),
    edition,
    category: isValidCategory(data.category) ? data.category : undefined,
    status: data.status === 'completed' ? 'completed' : 'paid',
    is_completed: Boolean(data.is_completed),
    ...(isFreeCard ? { is_free_card: true } : {}),
    recipient_name: String(data.recipient_name ?? ''),
    sender_name: String(data.sender_name ?? ''),
    message: String(data.message ?? ''),
    images,
    extra_data,
    ...(is_tshirt_order !== undefined ? { is_tshirt_order } : {}),
    ...(is_couple_tee !== undefined ? { is_couple_tee } : {}),
    ...(pair_code ? { pair_code } : {}),
    ...(edition_serial ? { edition_serial } : {}),
    ...(addon_serial ? { addon_serial } : {}),
    ...(shirt_size ? { shirt_size } : {}),
    ...(tee_style ? { tee_style } : {}),
    ...(tee_edition_year ? { tee_edition_year } : {}),
    ...(bag_edition_year ? { bag_edition_year } : {}),
    ...(has_keychain_addon !== undefined ? { has_keychain_addon } : {}),
    ...(keychain_year ? { keychain_year } : {}),
    ...(product_type ? { product_type } : {}),
    ...(bear_edition_year ? { bear_edition_year } : {}),
    ...(sticker_style ? { sticker_style } : {}),
    ...(sticker_year ? { sticker_year } : {}),
    ...(has_sticker_addon !== undefined ? { has_sticker_addon } : {}),
    ...(frame_style ? { frame_style } : {}),
    ...(frame_charms ? { frame_charms } : {}),
    ...(frame_charm_layout ? { frame_charm_layout } : {}),
    ...(frame_initial ? { frame_initial } : {}),
    ...(shipping_info ? { shipping_info } : {}),
    ...(shipping_fee !== undefined ? { shipping_fee } : {}),
    ...(total_paid !== undefined ? { total_paid } : {}),
    ...(bear_customization ? { bear_customization } : {}),
    trans_ref: data.trans_ref ? String(data.trans_ref) : undefined,
    created_at: toMillis(data.created_at),
    completed_at: toMillis(data.completed_at),
  };
}

// --- Repository API ---

export async function fetchStoreConfig(): Promise<StoreConfig> {
  if (isDemoModeEnabled()) {
    return readLocalSettings();
  }
  try {
    const snap = await getDoc(doc(db, 'settings', 'store_config'));
    if (!snap.exists()) {
      return readLocalSettings();
    }
    const data = snap.data();
    const fest = String(data.active_home_festival ?? 'christmas');
    const cleanStatuses = sanitizeProductStatuses(data.product_statuses);
    return {
      active_home_festival: isFestivalId(fest) ? fest : 'christmas',
      card_price: readPrice(data.card_price, DEFAULT_STORE_CONFIG.card_price),
      price_special: readPrice(data.price_special, DEFAULT_STORE_CONFIG.price_special),
      price_wallpaper: readPrice(data.price_wallpaper, DEFAULT_STORE_CONFIG.price_wallpaper),
      price_couple_set: readPrice(data.price_couple_set, DEFAULT_STORE_CONFIG.price_couple_set),
      price_year_pass: readPrice(data.price_year_pass, DEFAULT_STORE_CONFIG.price_year_pass),
      price_tshirt: readPrice(data.price_tshirt, DEFAULT_STORE_CONFIG.price_tshirt),
      couple_tee_price: readPrice(data.couple_tee_price, DEFAULT_STORE_CONFIG.couple_tee_price),
      price_keyboard_bag: readPrice(
        data.price_keyboard_bag,
        DEFAULT_STORE_CONFIG.price_keyboard_bag,
      ),
      keychain_price: readPrice(data.keychain_price, DEFAULT_STORE_CONFIG.keychain_price),
      plush_bear_price: readPrice(data.plush_bear_price, DEFAULT_STORE_CONFIG.plush_bear_price),
      sticker_price: readPrice(data.sticker_price, DEFAULT_STORE_CONFIG.sticker_price),
      handmade_frame_price: readPrice(
        data.handmade_frame_price,
        DEFAULT_STORE_CONFIG.handmade_frame_price,
      ),
      charm_addon_price: readPrice(
        data.charm_addon_price,
        DEFAULT_STORE_CONFIG.charm_addon_price,
      ),
      shipping_fee: readPrice(data.shipping_fee, DEFAULT_STORE_CONFIG.shipping_fee),
      promptpay_id: String(data.promptpay_id ?? DEFAULT_STORE_CONFIG.promptpay_id),
      receiver_name: String(data.receiver_name ?? DEFAULT_STORE_CONFIG.receiver_name),
      custom_qr_url: data.custom_qr_url ? String(data.custom_qr_url) : '',
      contact_url: data.contact_url ? String(data.contact_url).trim().slice(0, 240) : '',
      founder_name:
        typeof data.founder_name === 'string' && data.founder_name.trim()
          ? data.founder_name.trim().slice(0, 100)
          : DEFAULT_STORE_CONFIG.founder_name,
      brand_story:
        typeof data.brand_story === 'string' && data.brand_story.trim()
          ? data.brand_story.trim().slice(0, 1000)
          : DEFAULT_STORE_CONFIG.brand_story,
      thank_you_note:
        typeof data.thank_you_note === 'string' && data.thank_you_note.trim()
          ? data.thank_you_note.trim().slice(0, 500)
          : DEFAULT_STORE_CONFIG.thank_you_note,
      store_open: typeof data.store_open === 'boolean' ? data.store_open : true,
      store_closed_message:
        typeof data.store_closed_message === 'string' && data.store_closed_message.trim()
          ? data.store_closed_message.trim().slice(0, 240)
          : DEFAULT_STORE_CONFIG.store_closed_message,
      physical_sales_open:
        typeof data.physical_sales_open === 'boolean' ? data.physical_sales_open : false,
      physical_closed_message:
        typeof data.physical_closed_message === 'string' && data.physical_closed_message.trim()
          ? data.physical_closed_message.trim().slice(0, 240)
          : DEFAULT_STORE_CONFIG.physical_closed_message,
      show_physical_tab:
        typeof data.show_physical_tab === 'boolean' ? data.show_physical_tab : false,
      show_about_button:
        typeof data.show_about_button === 'boolean' ? data.show_about_button : false,
      auto_season_theme:
        typeof data.auto_season_theme === 'boolean' ? data.auto_season_theme : true,
      closed_products: Array.isArray(data.closed_products)
        ? Array.from(
            new Set(
              data.closed_products.filter(
                (id): id is FestivalId => typeof id === 'string' && isFestivalId(id),
              ),
            ),
          ).slice(0, 35)
        : [],
      ...(cleanStatuses ? { product_statuses: cleanStatuses } : {}),
    };
  } catch (error) {
    console.warn('Fallback to local store config:', error);
    return readLocalSettings();
  }
}

export async function saveStoreConfig(config: StoreConfig): Promise<void> {
  const cleanStatuses = sanitizeProductStatuses(config.product_statuses);
  const normalizedConfig: StoreConfig = {
    ...config,
    ...(cleanStatuses ? { product_statuses: cleanStatuses } : {}),
  };
  if (!cleanStatuses) {
    delete normalizedConfig.product_statuses;
  }
  writeLocalSettings(normalizedConfig);
  if (isDemoModeEnabled()) return;

  const path = 'settings/store_config';
  try {
    const clampPrice = (v: number, fallback: number) =>
      Math.max(0, Math.min(100000, Number.isFinite(Number(v)) ? Number(v) : fallback));
    const payload: Record<string, unknown> = {
      active_home_festival: normalizedConfig.active_home_festival,
      card_price: clampPrice(normalizedConfig.card_price, DEFAULT_STORE_CONFIG.card_price),
      price_special: clampPrice(normalizedConfig.price_special, DEFAULT_STORE_CONFIG.price_special),
      price_wallpaper: clampPrice(
        normalizedConfig.price_wallpaper,
        DEFAULT_STORE_CONFIG.price_wallpaper,
      ),
      price_couple_set: clampPrice(
        normalizedConfig.price_couple_set,
        DEFAULT_STORE_CONFIG.price_couple_set,
      ),
      price_year_pass: clampPrice(
        normalizedConfig.price_year_pass,
        DEFAULT_STORE_CONFIG.price_year_pass,
      ),
      price_tshirt: clampPrice(normalizedConfig.price_tshirt, DEFAULT_STORE_CONFIG.price_tshirt),
      couple_tee_price: clampPrice(
        normalizedConfig.couple_tee_price,
        DEFAULT_STORE_CONFIG.couple_tee_price,
      ),
      price_keyboard_bag: clampPrice(
        normalizedConfig.price_keyboard_bag,
        DEFAULT_STORE_CONFIG.price_keyboard_bag,
      ),
      keychain_price: clampPrice(
        normalizedConfig.keychain_price,
        DEFAULT_STORE_CONFIG.keychain_price,
      ),
      plush_bear_price: clampPrice(
        normalizedConfig.plush_bear_price,
        DEFAULT_STORE_CONFIG.plush_bear_price,
      ),
      sticker_price: clampPrice(normalizedConfig.sticker_price, DEFAULT_STORE_CONFIG.sticker_price),
      handmade_frame_price: clampPrice(
        normalizedConfig.handmade_frame_price,
        DEFAULT_STORE_CONFIG.handmade_frame_price,
      ),
      charm_addon_price: clampPrice(
        normalizedConfig.charm_addon_price,
        DEFAULT_STORE_CONFIG.charm_addon_price,
      ),
      shipping_fee: clampPrice(normalizedConfig.shipping_fee, DEFAULT_STORE_CONFIG.shipping_fee),
      promptpay_id: normalizedConfig.promptpay_id.trim().slice(0, 40),
      receiver_name: normalizedConfig.receiver_name.trim().slice(0, 120),
      updated_at: serverTimestamp(),
    };
    if (normalizedConfig.custom_qr_url) {
      payload.custom_qr_url = normalizedConfig.custom_qr_url.slice(0, 350000);
    }
    const cleanContactUrl = (normalizedConfig.contact_url ?? '').trim().slice(0, 240);
    if (cleanContactUrl) {
      payload.contact_url = cleanContactUrl;
    }
    const cleanFounderName = (normalizedConfig.founder_name ?? '').trim().slice(0, 100);
    if (cleanFounderName) {
      payload.founder_name = cleanFounderName;
    }
    const cleanBrandStory = (normalizedConfig.brand_story ?? '').trim().slice(0, 1000);
    if (cleanBrandStory) {
      payload.brand_story = cleanBrandStory;
    }
    const cleanThankYouNote = (normalizedConfig.thank_you_note ?? '').trim().slice(0, 500);
    if (cleanThankYouNote) {
      payload.thank_you_note = cleanThankYouNote;
    }
    payload.store_open = normalizedConfig.store_open !== false;
    const cleanClosedMsg = (normalizedConfig.store_closed_message ?? '').trim().slice(0, 240);
    if (cleanClosedMsg) {
      payload.store_closed_message = cleanClosedMsg;
    }
    payload.physical_sales_open = normalizedConfig.physical_sales_open === true;
    const cleanPhysicalClosedMsg = (normalizedConfig.physical_closed_message ?? '').trim().slice(0, 240);
    if (cleanPhysicalClosedMsg) {
      payload.physical_closed_message = cleanPhysicalClosedMsg;
    }
    payload.show_physical_tab = normalizedConfig.show_physical_tab === true;
    payload.show_about_button = normalizedConfig.show_about_button === true;
    payload.auto_season_theme = normalizedConfig.auto_season_theme !== false;
    const cleanClosedProducts = Array.isArray(normalizedConfig.closed_products)
      ? Array.from(
          new Set(
            normalizedConfig.closed_products.filter(
              (id): id is FestivalId => typeof id === 'string' && isFestivalId(id),
            ),
          ),
        ).slice(0, 35)
      : [];
    payload.closed_products = cleanClosedProducts;
    if (cleanStatuses) {
      payload.product_statuses = cleanStatuses;
    }
    await setDoc(doc(db, 'settings', 'store_config'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchInventory(): Promise<Record<InventorySku, InventoryItem>> {
  const base = createDefaultInventoryMap();
  if (isDemoModeEnabled()) {
    return readLocalInventory();
  }
  try {
    const snap = await getDocs(query(collection(db, 'inventory'), limit(20)));
    for (const d of snap.docs) {
      if (!isInventorySku(d.id)) continue;
      const data = d.data() as Record<string, unknown>;
      const fallbackLimit = getDefaultStockLimitForSku(d.id);
      const limitVal =
        typeof data.limit === 'number' && Number.isFinite(data.limit)
          ? Math.max(0, Math.min(10000, Math.floor(data.limit)))
          : fallbackLimit;
      const soldVal =
        typeof data.sold === 'number' && Number.isFinite(data.sold)
          ? Math.max(0, Math.min(limitVal, Math.floor(data.sold)))
          : 0;
      base[d.id] = {
        sku: d.id,
        limit: limitVal,
        sold: soldVal,
        ...(typeof data.last_trans_ref === 'string' ? { last_trans_ref: data.last_trans_ref } : {}),
        updated_at: toMillis(data.updated_at),
      };
    }
    return base;
  } catch (error) {
    console.warn('Fallback to default inventory map:', error);
    return readLocalInventory();
  }
}

export async function saveInventoryItem(
  sku: InventorySku,
  limitCount: number,
  soldCount: number,
): Promise<InventoryItem> {
  const safeLimit = Math.max(0, Math.min(10000, Math.floor(Number(limitCount) || 0)));
  const safeSold = Math.max(0, Math.min(safeLimit, Math.floor(Number(soldCount) || 0)));
  const now = Date.now();
  const nextItem: InventoryItem = {
    sku,
    limit: safeLimit,
    sold: safeSold,
    updated_at: now,
  };
  const localInv = readLocalInventory();
  localInv[sku] = nextItem;
  writeLocalInventory(localInv);

  if (isDemoModeEnabled()) {
    return nextItem;
  }

  const path = `inventory/${sku}`;
  try {
    await setDoc(doc(db, 'inventory', sku), {
      sku,
      limit: safeLimit,
      sold: safeSold,
      updated_at: serverTimestamp(),
    });
    return nextItem;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function checkPinAvailable(code: string): Promise<boolean> {
  const clean = sanitizeAlphanumericPin(code);
  if (!isValidLookupPin(clean)) return false;
  if (isDemoModeEnabled()) {
    const local = readLocalCards();
    return !local[clean];
  }
  const path = `cards/${clean}`;
  try {
    const snap = await getDoc(doc(db, 'cards', clean));
    return !snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function findRandomAvailablePin(exclude: string[] = []): Promise<string> {
  const excluded = new Set(exclude.map((c) => sanitizeAlphanumericPin(c)));
  for (let attempt = 0; attempt < 30; attempt++) {
    const candidate = generateRandomAlphanumericPin();
    if (excluded.has(candidate) || candidate === '2512') continue;
    const available = await checkPinAvailable(candidate);
    if (available) return candidate;
  }
  throw new Error('ไม่พบรหัสว่าง กรุณาลองอีกครั้ง');
}

export async function checkSlipUsed(transRef: string): Promise<boolean> {
  const cleanRef = transRef.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  if (!cleanRef) return true;
  if (isDemoModeEnabled()) {
    const slips = readLocalSlips();
    return Boolean(slips[cleanRef]);
  }
  const path = `used_slips/${cleanRef}`;
  try {
    const snap = await getDoc(doc(db, 'used_slips', cleanRef));
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

function getItemPrimaryInventorySku(item: {
  edition: FestivalId;
  is_couple_tee?: boolean;
  bag_edition_year?: BagEditionYear;
  keychain_year?: BagEditionYear;
  product_type?: 'annual_plush_bear';
  bear_edition_year?: BagEditionYear;
  sticker_year?: BagEditionYear;
}): InventorySku | null {
  if (item.edition === 'limited_tee' || item.edition === 'couple_tee' || item.is_couple_tee) {
    return 'custom_tshirt';
  }
  if (item.edition === 'keyboard_bag') {
    return getInventorySkuForProduct('keyboard_bag', item.bag_edition_year ?? '2026');
  }
  if (item.edition === 'limited_keychain') {
    return getInventorySkuForProduct('limited_keychain', item.keychain_year ?? '2026');
  }
  if (item.edition === 'plush_bear' || item.product_type === 'annual_plush_bear') {
    return getInventorySkuForProduct('plush_bear', item.bear_edition_year ?? '2026');
  }
  if (item.edition === 'sticker_pack') {
    return 'sticker_pack';
  }
  if (item.edition === 'handmade_frame') {
    return 'handmade_frame';
  }
  return null;
}

export async function reserveCardsWithSlip(params: {
  items: {
    code: string;
    edition: FestivalId;
    category?: FestivalCategory;
    extra_data?: CardExtraData;
    is_tshirt_order?: boolean;
    is_couple_tee?: boolean;
    pair_code?: string;
    shirt_size?: ShirtSize;
    tee_style?: TeePrintStyle;
    tee_edition_year?: BagEditionYear;
    bag_edition_year?: BagEditionYear;
    has_keychain_addon?: boolean;
    keychain_year?: BagEditionYear;
    product_type?: 'annual_plush_bear';
    bear_edition_year?: BagEditionYear;
    sticker_style?: StickerStyle;
    sticker_year?: BagEditionYear;
    has_sticker_addon?: boolean;
    frame_style?: FrameStyle;
    frame_charms?: FrameCharmsMap;
    frame_charm_layout?: FramePlacedCharm[];
    frame_initial?: string;
    shipping_info?: ShippingInfo;
    bear_customization?: BearCustomization;
  }[];
  transRef: string;
  amount: number;
  shippingFee?: number;
}): Promise<MemoryCard[]> {
  const cleanRef = params.transRef.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  const normalizedItems = params.items.map((item) => ({
    ...item,
    code: sanitizeAlphanumericPin(item.code),
    pair_code: item.pair_code ? sanitizeAlphanumericPin(item.pair_code) : undefined,
  }));
  const codesJoined = normalizedItems.map((i) => i.code).join(',').slice(0, 120);
  const now = Date.now();
  const safeTotalPaid = Math.max(
    0,
    Math.min(1000000, Number.isFinite(Number(params.amount)) ? Number(params.amount) : 0),
  );
  const safeShippingFee = Math.max(
    0,
    Math.min(100000, Number.isFinite(Number(params.shippingFee)) ? Number(params.shippingFee) : 0),
  );

  // Collect total units needed per physical SKU across all order items & add-ons
  const skuDemand = new Map<InventorySku, number>();
  const addDemand = (sku: InventorySku | null) => {
    if (!sku) return;
    skuDemand.set(sku, (skuDemand.get(sku) ?? 0) + 1);
  };
  for (const item of normalizedItems) {
    const primarySku = getItemPrimaryInventorySku(item);
    addDemand(primarySku);
    if (item.has_keychain_addon) {
      addDemand(getInventorySkuForProduct('limited_keychain', item.keychain_year ?? '2026'));
    }
    if (item.has_sticker_addon) {
      addDemand('sticker_pack');
    }
  }
  const requiredSkus = Array.from(skuDemand.keys());
  const skuMetaMap = new Map(INVENTORY_SKU_LIST.map((m) => [m.sku, m.labelTh]));

  if (isDemoModeEnabled()) {
    const cards = readLocalCards();
    const slips = readLocalSlips();
    const inventory = readLocalInventory();
    if (slips[cleanRef]) {
      throw new Error('สลิปนี้ถูกใช้งานแล้ว');
    }
    for (const item of normalizedItems) {
      if (!isValidLookupPin(item.code)) {
        throw new Error(`รหัส ${item.code} ไม่ถูกต้อง`);
      }
      if (cards[item.code]) {
        throw new Error(`รหัส ${item.code} ถูกใช้ไปแล้ว`);
      }
    }
    for (const [sku, qty] of skuDemand.entries()) {
      const entry = inventory[sku];
      const rem = Math.max(0, entry.limit - entry.sold);
      if (rem < qty) {
        const label = skuMetaMap.get(sku) ?? sku;
        throw new Error(`ขออภัย ${label} สินค้าหมดหรือเหลือไม่พอ (เหลือ ${rem} ชิ้น)`);
      }
    }

    const skuCursor = new Map<InventorySku, { sold: number; limit: number }>();
    for (const sku of requiredSkus) {
      skuCursor.set(sku, { sold: inventory[sku].sold, limit: inventory[sku].limit });
    }
    const nextSerialFor = (sku: InventorySku | null): string | undefined => {
      if (!sku) return undefined;
      const c = skuCursor.get(sku);
      if (!c) return undefined;
      c.sold += 1;
      return formatEditionSerial(c.sold, c.limit);
    };

    slips[cleanRef] = { code: codesJoined, verified_at: now };
    const created: MemoryCard[] = normalizedItems.map((item) => {
      const primarySku = getItemPrimaryInventorySku(item);
      let edition_serial = nextSerialFor(primarySku);
      let addon_serial: string | undefined;

      if (item.has_keychain_addon) {
        const kSku = getInventorySkuForProduct('limited_keychain', item.keychain_year ?? '2026');
        const kSerial = nextSerialFor(kSku);
        if (!edition_serial) {
          edition_serial = kSerial;
        } else if (kSerial) {
          addon_serial = kSerial;
        }
      }
      if (item.has_sticker_addon) {
        const sSerial = nextSerialFor('sticker_pack');
        if (!edition_serial) {
          edition_serial = sSerial;
        } else if (sSerial) {
          addon_serial = addon_serial ? `${addon_serial}, ${sSerial}` : sSerial;
        }
      }

      const cleanExtra = sanitizeExtraData(item.extra_data);
      const cleanShipping = sanitizeShippingInfo(item.shipping_info);
      const cleanBear = sanitizeBearCustomization(item.bear_customization);
      const cleanSize = isValidShirtSize(item.shirt_size) ? item.shirt_size : undefined;
      const cleanTeeStyle = isValidTeePrintStyle(item.tee_style) ? item.tee_style : undefined;
      const cleanTeeEditionYear = isValidBagEditionYear(item.tee_edition_year)
        ? item.tee_edition_year
        : undefined;
      const cleanBagYear = isValidBagEditionYear(item.bag_edition_year)
        ? item.bag_edition_year
        : undefined;
      const cleanKeychainYear = isValidBagEditionYear(item.keychain_year)
        ? item.keychain_year
        : undefined;
      const cleanProductType = isValidProductType(item.product_type)
        ? item.product_type
        : undefined;
      const cleanBearEditionYear = isValidBagEditionYear(item.bear_edition_year)
        ? item.bear_edition_year
        : undefined;
      const cleanStickerStyle = isValidStickerStyle(item.sticker_style)
        ? item.sticker_style
        : undefined;
      const cleanStickerYear = isValidBagEditionYear(item.sticker_year)
        ? item.sticker_year
        : undefined;
      const cleanFrameStyle = isValidFrameStyle(item.frame_style) ? item.frame_style : undefined;
      const cleanFrameCharms = sanitizeFrameCharms(item.frame_charms);
      const cleanFrameCharmLayout = sanitizeFrameCharmLayout(item.frame_charm_layout);
      const cleanFrameInitial = sanitizeFrameInitial(item.frame_initial);
      const category = item.category ?? getFestival(item.edition).category;
      const card: MemoryCard = {
        code: item.code,
        edition: item.edition,
        category,
        status: 'paid',
        is_completed: false,
        recipient_name: '',
        sender_name: '',
        message: '',
        images: [],
        ...(cleanExtra ? { extra_data: cleanExtra } : {}),
        ...(item.is_tshirt_order ? { is_tshirt_order: true } : {}),
        ...(item.is_couple_tee ? { is_couple_tee: true } : {}),
        ...(item.pair_code && isValidLookupPin(item.pair_code) ? { pair_code: item.pair_code } : {}),
        ...(edition_serial ? { edition_serial } : {}),
        ...(addon_serial ? { addon_serial: addon_serial.slice(0, 24) } : {}),
        ...(cleanSize ? { shirt_size: cleanSize } : {}),
        ...(cleanTeeStyle ? { tee_style: cleanTeeStyle } : {}),
        ...(cleanTeeEditionYear ? { tee_edition_year: cleanTeeEditionYear } : {}),
        ...(cleanBagYear ? { bag_edition_year: cleanBagYear } : {}),
        ...(item.has_keychain_addon ? { has_keychain_addon: true } : {}),
        ...(cleanKeychainYear ? { keychain_year: cleanKeychainYear } : {}),
        ...(cleanProductType ? { product_type: cleanProductType } : {}),
        ...(cleanBearEditionYear ? { bear_edition_year: cleanBearEditionYear } : {}),
        ...(cleanStickerStyle ? { sticker_style: cleanStickerStyle } : {}),
        ...(cleanStickerYear ? { sticker_year: cleanStickerYear } : {}),
        ...(item.has_sticker_addon ? { has_sticker_addon: true } : {}),
        ...(cleanFrameStyle ? { frame_style: cleanFrameStyle } : {}),
        ...(cleanFrameCharms ? { frame_charms: cleanFrameCharms } : {}),
        ...(cleanFrameCharmLayout ? { frame_charm_layout: cleanFrameCharmLayout } : {}),
        ...(cleanFrameInitial ? { frame_initial: cleanFrameInitial } : {}),
        ...(cleanShipping ? { shipping_info: cleanShipping } : {}),
        shipping_fee: safeShippingFee,
        total_paid: safeTotalPaid,
        ...(cleanBear ? { bear_customization: cleanBear } : {}),
        trans_ref: cleanRef,
        created_at: now,
      };
      cards[item.code] = card;
      return card;
    });

    for (const [sku, cursor] of skuCursor.entries()) {
      inventory[sku] = {
        sku,
        limit: cursor.limit,
        sold: cursor.sold,
        last_trans_ref: cleanRef,
        updated_at: now,
      };
    }

    writeLocalInventory(inventory);
    writeLocalSlips(slips);
    writeLocalCards(cards);
    return created;
  }

  // Atomic Firestore runTransaction: verifies slip + PINs + stock, decrements inventory, assigns edition_serial, and saves cards
  const path = `used_slips/${cleanRef}`;
  try {
    return await runTransaction(db, async (tx) => {
      const slipRef = doc(db, 'used_slips', cleanRef);
      const slipSnap = await tx.get(slipRef);
      if (slipSnap.exists()) {
        throw new Error('สลิปนี้ถูกใช้งานแล้ว');
      }

      for (const item of normalizedItems) {
        if (!isValidLookupPin(item.code)) {
          throw new Error(`รหัส ${item.code} ไม่ถูกต้อง`);
        }
        const cardSnap = await tx.get(doc(db, 'cards', item.code));
        if (cardSnap.exists()) {
          throw new Error(`รหัส ${item.code} ถูกใช้ไปแล้ว`);
        }
      }

      // Read all required inventory docs BEFORE any writes
      const invState = new Map<
        InventorySku,
        { exists: boolean; limit: number; sold: number }
      >();
      for (const sku of requiredSkus) {
        const invRef = doc(db, 'inventory', sku);
        const invSnap = await tx.get(invRef);
        const defaultLimit = getDefaultStockLimitForSku(sku);
        let limitVal = defaultLimit;
        let soldVal = 0;
        if (invSnap.exists()) {
          const d = invSnap.data() as Record<string, unknown>;
          limitVal =
            typeof d.limit === 'number' && Number.isFinite(d.limit)
              ? Math.max(0, Math.min(10000, Math.floor(d.limit)))
              : defaultLimit;
          soldVal =
            typeof d.sold === 'number' && Number.isFinite(d.sold)
              ? Math.max(0, Math.min(limitVal, Math.floor(d.sold)))
              : 0;
        }
        const needed = skuDemand.get(sku) ?? 0;
        const remaining = Math.max(0, limitVal - soldVal);
        if (remaining < needed) {
          const label = skuMetaMap.get(sku) ?? sku;
          throw new Error(`ขออภัย ${label} สินค้าหมดหรือเหลือไม่พอ (เหลือ ${remaining} ชิ้น)`);
        }
        invState.set(sku, { exists: invSnap.exists(), limit: limitVal, sold: soldVal });
      }

      const nextSerialFor = (sku: InventorySku | null): string | undefined => {
        if (!sku) return undefined;
        const st = invState.get(sku);
        if (!st) return undefined;
        st.sold += 1;
        return formatEditionSerial(st.sold, st.limit);
      };

      // Write used_slips/{transRef}
      tx.set(slipRef, {
        code: codesJoined,
        amount: Number(params.amount) || 0,
        verified_at: serverTimestamp(),
      });

      // Write cards/{code} with sequential edition_serial
      const resultCards: MemoryCard[] = [];
      for (const item of normalizedItems) {
        const primarySku = getItemPrimaryInventorySku(item);
        let edition_serial = nextSerialFor(primarySku);
        let addon_serial: string | undefined;

        if (item.has_keychain_addon) {
          const kSku = getInventorySkuForProduct('limited_keychain', item.keychain_year ?? '2026');
          const kSerial = nextSerialFor(kSku);
          if (!edition_serial) {
            edition_serial = kSerial;
          } else if (kSerial) {
            addon_serial = kSerial;
          }
        }
        if (item.has_sticker_addon) {
          const sSerial = nextSerialFor('sticker_pack');
          if (!edition_serial) {
            edition_serial = sSerial;
          } else if (sSerial) {
            addon_serial = addon_serial ? `${addon_serial}, ${sSerial}` : sSerial;
          }
        }
        const cleanAddonSerial = addon_serial ? addon_serial.slice(0, 24) : undefined;

        const cleanExtra = sanitizeExtraData(item.extra_data);
        const cleanShipping = sanitizeShippingInfo(item.shipping_info);
        const cleanBear = sanitizeBearCustomization(item.bear_customization);
        const cleanSize = isValidShirtSize(item.shirt_size) ? item.shirt_size : undefined;
        const cleanTeeStyle = isValidTeePrintStyle(item.tee_style) ? item.tee_style : undefined;
        const cleanTeeEditionYear = isValidBagEditionYear(item.tee_edition_year)
          ? item.tee_edition_year
          : undefined;
        const cleanBagYear = isValidBagEditionYear(item.bag_edition_year)
          ? item.bag_edition_year
          : undefined;
        const cleanKeychainYear = isValidBagEditionYear(item.keychain_year)
          ? item.keychain_year
          : undefined;
        const cleanProductType = isValidProductType(item.product_type)
          ? item.product_type
          : undefined;
        const cleanBearEditionYear = isValidBagEditionYear(item.bear_edition_year)
          ? item.bear_edition_year
          : undefined;
        const cleanStickerStyle = isValidStickerStyle(item.sticker_style)
          ? item.sticker_style
          : undefined;
        const cleanStickerYear = isValidBagEditionYear(item.sticker_year)
          ? item.sticker_year
          : undefined;
        const cleanFrameStyle = isValidFrameStyle(item.frame_style) ? item.frame_style : undefined;
        const cleanFrameCharms = sanitizeFrameCharms(item.frame_charms);
        const cleanFrameCharmLayout = sanitizeFrameCharmLayout(item.frame_charm_layout);
        const cleanFrameInitial = sanitizeFrameInitial(item.frame_initial);
        const category = item.category ?? getFestival(item.edition).category;
        const docPayload: Record<string, unknown> = {
          code: item.code,
          edition: item.edition,
          category,
          status: 'paid',
          is_completed: false,
          recipient_name: '',
          sender_name: '',
          message: '',
          images: [],
          shipping_fee: safeShippingFee,
          total_paid: safeTotalPaid,
          trans_ref: cleanRef,
          created_at: serverTimestamp(),
        };
        if (cleanExtra) docPayload.extra_data = cleanExtra;
        if (item.is_tshirt_order) docPayload.is_tshirt_order = true;
        if (item.is_couple_tee) docPayload.is_couple_tee = true;
        if (item.pair_code && isValidLookupPin(item.pair_code)) {
          docPayload.pair_code = item.pair_code;
        }
        if (edition_serial) docPayload.edition_serial = edition_serial;
        if (cleanAddonSerial) docPayload.addon_serial = cleanAddonSerial;
        if (cleanSize) docPayload.shirt_size = cleanSize;
        if (cleanTeeStyle) docPayload.tee_style = cleanTeeStyle;
        if (cleanTeeEditionYear) docPayload.tee_edition_year = cleanTeeEditionYear;
        if (cleanBagYear) docPayload.bag_edition_year = cleanBagYear;
        if (item.has_keychain_addon) docPayload.has_keychain_addon = true;
        if (cleanKeychainYear) docPayload.keychain_year = cleanKeychainYear;
        if (cleanProductType) docPayload.product_type = cleanProductType;
        if (cleanBearEditionYear) docPayload.bear_edition_year = cleanBearEditionYear;
        if (cleanStickerStyle) docPayload.sticker_style = cleanStickerStyle;
        if (cleanStickerYear) docPayload.sticker_year = cleanStickerYear;
        if (item.has_sticker_addon) docPayload.has_sticker_addon = true;
        if (cleanFrameStyle) docPayload.frame_style = cleanFrameStyle;
        if (cleanFrameCharms) docPayload.frame_charms = cleanFrameCharms;
        if (cleanFrameCharmLayout) docPayload.frame_charm_layout = cleanFrameCharmLayout;
        if (cleanFrameInitial) docPayload.frame_initial = cleanFrameInitial;
        if (cleanShipping) docPayload.shipping_info = cleanShipping;
        if (cleanBear) docPayload.bear_customization = cleanBear;

        tx.set(doc(db, 'cards', item.code), docPayload);

        resultCards.push({
          code: item.code,
          edition: item.edition,
          category,
          status: 'paid',
          is_completed: false,
          recipient_name: '',
          sender_name: '',
          message: '',
          images: [],
          ...(cleanExtra ? { extra_data: cleanExtra } : {}),
          ...(item.is_tshirt_order ? { is_tshirt_order: true } : {}),
          ...(item.is_couple_tee ? { is_couple_tee: true } : {}),
          ...(item.pair_code && isValidLookupPin(item.pair_code) ? { pair_code: item.pair_code } : {}),
          ...(edition_serial ? { edition_serial } : {}),
          ...(cleanAddonSerial ? { addon_serial: cleanAddonSerial } : {}),
          ...(cleanSize ? { shirt_size: cleanSize } : {}),
          ...(cleanTeeStyle ? { tee_style: cleanTeeStyle } : {}),
          ...(cleanTeeEditionYear ? { tee_edition_year: cleanTeeEditionYear } : {}),
          ...(cleanBagYear ? { bag_edition_year: cleanBagYear } : {}),
          ...(item.has_keychain_addon ? { has_keychain_addon: true } : {}),
          ...(cleanKeychainYear ? { keychain_year: cleanKeychainYear } : {}),
          ...(cleanProductType ? { product_type: cleanProductType } : {}),
          ...(cleanBearEditionYear ? { bear_edition_year: cleanBearEditionYear } : {}),
          ...(cleanStickerStyle ? { sticker_style: cleanStickerStyle } : {}),
          ...(cleanStickerYear ? { sticker_year: cleanStickerYear } : {}),
          ...(item.has_sticker_addon ? { has_sticker_addon: true } : {}),
          ...(cleanFrameStyle ? { frame_style: cleanFrameStyle } : {}),
          ...(cleanFrameCharms ? { frame_charms: cleanFrameCharms } : {}),
          ...(cleanFrameCharmLayout ? { frame_charm_layout: cleanFrameCharmLayout } : {}),
          ...(cleanFrameInitial ? { frame_initial: cleanFrameInitial } : {}),
          ...(cleanShipping ? { shipping_info: cleanShipping } : {}),
          shipping_fee: safeShippingFee,
          total_paid: safeTotalPaid,
          ...(cleanBear ? { bear_customization: cleanBear } : {}),
          trans_ref: cleanRef,
          created_at: now,
        });
      }

      // Write updated inventory counts atomically
      for (const [sku, st] of invState.entries()) {
        const invRef = doc(db, 'inventory', sku);
        if (st.exists) {
          tx.update(invRef, {
            sold: st.sold,
            last_trans_ref: cleanRef,
            updated_at: serverTimestamp(),
          });
        } else {
          tx.set(invRef, {
            sku,
            limit: st.limit,
            sold: st.sold,
            last_trans_ref: cleanRef,
            updated_at: serverTimestamp(),
          });
        }
      }

      return resultCards;
    });
  } catch (error) {
    if (error instanceof Error && (error.message.includes('สลิป') || error.message.includes('รหัส') || error.message.includes('ขออภัย'))) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchCardByCode(code: string): Promise<MemoryCard | null> {
  const clean = sanitizeAlphanumericPin(code);
  if (!isValidLookupPin(clean)) return null;
  if (isDemoModeEnabled()) {
    const local = readLocalCards();
    return local[clean] ?? null;
  }
  const path = `cards/${clean}`;
  try {
    const snap = await getDoc(doc(db, 'cards', clean));
    if (!snap.exists()) {
      // Provide built-in sample card 2512 so visitors can preview the receiver mini-game immediately
      if (clean === '2512') return DEMO_SAMPLE_CARD;
      return null;
    }
    return parseCardDoc(clean, snap.data() as Record<string, unknown>);
  } catch (error) {
    if (clean === '2512') return DEMO_SAMPLE_CARD;
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function uploadCardPhoto(
  code: string,
  index: number,
  file: File,
): Promise<{ url: string; sizeKB: number; storedIn: 'storage' | 'inline' }> {
  const compressed = await compressImageFile(file, { maxDimension: 1080, maxKB: 210 });

  if (!isDemoModeEnabled() && storage) {
    try {
      const ext = compressed.mimeType === 'image/webp' ? 'webp' : 'jpg';
      const fileRef = storageRef(storage, `cards/${code}/img_${index}.${ext}`);
      await uploadBytes(fileRef, compressed.blob, {
        contentType: compressed.mimeType,
        cacheControl: 'public, max-age=31536000',
      });
      const url = await getDownloadURL(fileRef);
      return { url, sizeKB: compressed.sizeKB, storedIn: 'storage' };
    } catch (err) {
      console.warn('Storage upload unavailable, using compact inline WebP fallback:', err);
    }
  }

  // Compact fallback strictly bounded for Firestore 1MB doc limit (<= 115KB per image * 5 <= 575KB)
  const compact = await compressImageFile(file, { maxDimension: 720, maxKB: 110 });
  return { url: compact.dataUrl, sizeKB: compact.sizeKB, storedIn: 'inline' };
}

function sanitizeCardImages(images: CardImage[]): CardImage[] {
  return images.slice(0, 5).map((img) => ({
    url: img.url.slice(0, 180000),
    x: Math.max(-500, Math.min(500, Number(img.x) || 0)),
    y: Math.max(-500, Math.min(500, Number(img.y) || 0)),
    scale: Math.max(0.5, Math.min(5, Number(img.scale) || 1)),
  }));
}

export async function saveGroupCardDraft(params: {
  code: string;
  recipient_name: string;
  sender_name: string;
  message: string;
  images: CardImage[];
  extra_data: CardExtraData;
}): Promise<MemoryCard> {
  const sanitizedImages = sanitizeCardImages(params.images);
  const recipient = params.recipient_name.trim().slice(0, 100);
  const sender = params.sender_name.trim().slice(0, 100);
  const message = params.message.trim().slice(0, 800);
  const cleanExtra = sanitizeExtraData({ ...params.extra_data, allow_group_edit: true }) ?? {
    allow_group_edit: true,
    group_entries: [],
  };

  if (isDemoModeEnabled()) {
    const cards = readLocalCards();
    const existing = cards[params.code];
    if (!existing) throw new Error('ไม่พบการ์ดรหัสนี้');
    const updated: MemoryCard = {
      ...existing,
      recipient_name: recipient,
      sender_name: sender,
      message,
      images: sanitizedImages,
      extra_data: cleanExtra,
    };
    cards[params.code] = updated;
    writeLocalCards(cards);
    return updated;
  }

  const path = `cards/${params.code}`;
  try {
    await updateDoc(doc(db, 'cards', params.code), {
      recipient_name: recipient,
      sender_name: sender,
      message,
      images: sanitizedImages,
      extra_data: cleanExtra,
    });
    const fresh = await fetchCardByCode(params.code);
    if (!fresh) throw new Error('ไม่พบการ์ดหลังบันทึก');
    return fresh;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function completeCard(params: {
  code: string;
  recipient_name: string;
  sender_name: string;
  message: string;
  images: CardImage[];
  extra_data?: CardExtraData;
}): Promise<MemoryCard> {
  const sanitizedImages = sanitizeCardImages(params.images);
  const recipient = params.recipient_name.trim().slice(0, 100);
  const sender = params.sender_name.trim().slice(0, 100);
  const message = params.message.trim().slice(0, 800);
  const cleanExtra = sanitizeExtraData(params.extra_data);

  if (isDemoModeEnabled()) {
    const cards = readLocalCards();
    const existing = cards[params.code];
    if (!existing) throw new Error('ไม่พบการ์ดรหัสนี้');
    const updated: MemoryCard = {
      ...existing,
      recipient_name: recipient,
      sender_name: sender,
      message,
      images: sanitizedImages,
      ...(cleanExtra ? { extra_data: cleanExtra } : {}),
      status: 'completed',
      is_completed: true,
      completed_at: Date.now(),
    };
    cards[params.code] = updated;
    writeLocalCards(cards);
    return updated;
  }

  const path = `cards/${params.code}`;
  try {
    const payload: Record<string, unknown> = {
      recipient_name: recipient,
      sender_name: sender,
      message,
      images: sanitizedImages,
      status: 'completed',
      is_completed: true,
      completed_at: serverTimestamp(),
    };
    if (cleanExtra) {
      payload.extra_data = cleanExtra;
    }
    await updateDoc(doc(db, 'cards', params.code), payload);
    const fresh = await fetchCardByCode(params.code);
    if (!fresh) throw new Error('ไม่พบการ์ดหลังบันทึก');
    return fresh;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function listAllCards(): Promise<MemoryCard[]> {
  if (isDemoModeEnabled()) {
    const cards = Object.values(readLocalCards());
    return cards.sort((a, b) => (b.created_at ?? 0) - (a.created_at ?? 0));
  }
  const path = 'cards';
  try {
    const q = query(collection(db, 'cards'), orderBy('created_at', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => parseCardDoc(d.id, d.data() as Record<string, unknown>));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createAdminCard(rawCode: string, edition: FestivalId): Promise<MemoryCard> {
  const code = sanitizeAlphanumericPin(rawCode);
  if (!isValidLookupPin(code)) throw new Error('กรุณากรอกรหัส 4 ตัวอักษร/ตัวเลข (เช่น K7A4)');
  const now = Date.now();
  const category = getFestival(edition).category;
  const extra_data: CardExtraData | undefined =
    edition === 'group_card' ? { allow_group_edit: true, group_entries: [] } : undefined;

  if (isDemoModeEnabled()) {
    const cards = readLocalCards();
    if (cards[code]) throw new Error(`รหัส ${code} ถูกใช้ไปแล้ว`);
    const card: MemoryCard = {
      code,
      edition,
      category,
      status: 'paid',
      is_completed: false,
      recipient_name: '',
      sender_name: '',
      message: '',
      images: [],
      ...(extra_data ? { extra_data } : {}),
      trans_ref: `ADMIN_${now}`,
      created_at: now,
    };
    cards[code] = card;
    writeLocalCards(cards);
    return card;
  }

  const path = `cards/${code}`;
  try {
    const payload: Record<string, unknown> = {
      code,
      edition,
      category,
      status: 'paid',
      is_completed: false,
      recipient_name: '',
      sender_name: '',
      message: '',
      images: [],
      trans_ref: `ADMIN_${now}`,
      created_at: serverTimestamp(),
    };
    if (extra_data) {
      payload.extra_data = extra_data;
    }
    await setDoc(doc(db, 'cards', code), payload);
    return {
      code,
      edition,
      category,
      status: 'paid',
      is_completed: false,
      recipient_name: '',
      sender_name: '',
      message: '',
      images: [],
      ...(extra_data ? { extra_data } : {}),
      trans_ref: `ADMIN_${now}`,
      created_at: now,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteCardByCode(code: string): Promise<void> {
  if (isDemoModeEnabled()) {
    const cards = readLocalCards();
    delete cards[code];
    writeLocalCards(cards);
    return;
  }
  const path = `cards/${code}`;
  try {
    await deleteDoc(doc(db, 'cards', code));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Free Christmas Gift Campaign Cards (/free_cards/{freeId}) ---

const FREE_CARD_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

export function sanitizeFreeCardId(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 16);
}

export function isValidFreeCardId(raw: string): boolean {
  return /^[A-Z0-9]{6,16}$/.test(raw);
}

function generateFreeCardId(): string {
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += FREE_CARD_ALPHABET[Math.floor(Math.random() * FREE_CARD_ALPHABET.length)];
  }
  return `XM${suffix}`;
}

function isValidFreeThemePreset(val: unknown): val is FreeChristmasThemePreset {
  return val === 'santa_cozy' || val === 'reindeer_cocoa' || val === 'winter_star';
}

function readLocalFreeCards(): Record<string, MemoryCard> {
  try {
    const raw = localStorage.getItem(LOCAL_FREE_CARDS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, MemoryCard>) : {};
  } catch {
    return {};
  }
}

function writeLocalFreeCards(cards: Record<string, MemoryCard>) {
  localStorage.setItem(LOCAL_FREE_CARDS_KEY, JSON.stringify(cards));
}

function mapFreeCardDoc(freeId: string, data: Record<string, unknown>): MemoryCard {
  const bearCustomization = sanitizeBearCustomization(data.bear_customization);
  const preset = isValidFreeThemePreset(data.theme_preset) ? data.theme_preset : 'santa_cozy';
  return {
    code: String(data.id ?? freeId),
    edition: 'christmas',
    category: 'seasonal',
    status: 'completed',
    is_completed: true,
    is_free_card: true,
    free_theme_preset: preset,
    recipient_name: String(data.recipient_name ?? '').slice(0, 100),
    sender_name: String(data.sender_name ?? '').slice(0, 100),
    message: String(data.message ?? '').slice(0, 800),
    images: [],
    ...(bearCustomization ? { bear_customization: bearCustomization } : {}),
    created_at: toMillis(data.created_at),
    completed_at: toMillis(data.created_at),
  };
}

function isPermissionDeniedError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  return msg.includes('permission') || msg.includes('insufficient') || msg.includes('permission-denied');
}

export async function createFreeChristmasCard(params: {
  sender_name: string;
  recipient_name: string;
  message: string;
  theme_preset: FreeChristmasThemePreset;
  bear_customization: BearCustomization;
}): Promise<{ card: MemoryCard; shareType: 'free' | 'code' }> {
  const sender = params.sender_name.trim().slice(0, 100);
  const recipient = params.recipient_name.trim().slice(0, 100);
  const message = params.message.trim().slice(0, 800);
  if (!sender || !recipient || !message) {
    throw new Error('กรุณากรอกชื่อผู้ส่ง ชื่อผู้รับ และข้อความอวยพรให้ครบถ้วน');
  }

  const preset: FreeChristmasThemePreset = isValidFreeThemePreset(params.theme_preset)
    ? params.theme_preset
    : 'santa_cozy';
  const cleanBear = sanitizeBearCustomization(params.bear_customization) ?? {
    hat: 'santa',
    face: 'none',
    top: 'none',
    neck: 'red_scarf',
    prop: 'candy_cane',
  };
  const now = Date.now();
  const freeId = generateFreeCardId();

  if (isDemoModeEnabled()) {
    const local = readLocalFreeCards();
    const card: MemoryCard = {
      code: freeId,
      edition: 'christmas',
      category: 'seasonal',
      status: 'completed',
      is_completed: true,
      is_free_card: true,
      free_theme_preset: preset,
      recipient_name: recipient,
      sender_name: sender,
      message,
      images: [],
      bear_customization: cleanBear,
      created_at: now,
      completed_at: now,
    };
    local[freeId] = card;
    writeLocalFreeCards(local);
    return { card, shareType: 'free' };
  }

  const path = `free_cards/${freeId}`;
  try {
    await setDoc(doc(db, 'free_cards', freeId), {
      id: freeId,
      edition: 'christmas',
      theme_preset: preset,
      recipient_name: recipient,
      sender_name: sender,
      message,
      bear_customization: cleanBear,
      is_free_card: true,
      created_at: serverTimestamp(),
    });

    const card: MemoryCard = {
      code: freeId,
      edition: 'christmas',
      category: 'seasonal',
      status: 'completed',
      is_completed: true,
      is_free_card: true,
      free_theme_preset: preset,
      recipient_name: recipient,
      sender_name: sender,
      message,
      images: [],
      bear_customization: cleanBear,
      created_at: now,
      completed_at: now,
    };
    return { card, shareType: 'free' };
  } catch (error) {
    // If updated firestore.rules for /free_cards has not been deployed yet on this project,
    // persist seamlessly into existing /cards + /used_slips (FREE_XMAS_...) with 0 THB.
    if (isPermissionDeniedError(error)) {
      const code = await findRandomAvailablePin();
      const transRef = `FREE_XMAS_${code}_${Date.now().toString(36).toUpperCase()}`.slice(0, 120);
      await reserveCardsWithSlip({
        items: [
          {
            code,
            edition: 'christmas',
            category: 'seasonal',
            bear_customization: cleanBear,
          },
        ],
        transRef,
        amount: 0,
        shippingFee: 0,
      });
      const completed = await completeCard({
        code,
        recipient_name: recipient,
        sender_name: sender,
        message,
        images: [],
      });
      return {
        card: {
          ...completed,
          is_free_card: true,
          free_theme_preset: preset,
        },
        shareType: 'code',
      };
    }
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchFreeCardById(rawId: string): Promise<MemoryCard | null> {
  const cleanId = sanitizeFreeCardId(rawId);
  if (!isValidFreeCardId(cleanId)) return null;

  if (isDemoModeEnabled()) {
    const local = readLocalFreeCards();
    return local[cleanId] ?? null;
  }

  const path = `free_cards/${cleanId}`;
  try {
    const snap = await getDoc(doc(db, 'free_cards', cleanId));
    if (!snap.exists()) return null;
    return mapFreeCardDoc(cleanId, snap.data() as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

