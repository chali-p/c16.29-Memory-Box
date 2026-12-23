export type FestivalId =
  | 'christmas'
  | 'new_year'
  | 'chinese_new_year'
  | 'valentine'
  | 'white_day'
  | 'songkran'
  | 'mothers_day'
  | 'fathers_day'
  | 'loy_krathong'
  | 'halloween'
  | 'birthday'
  | 'anniversary'
  | 'graduation'
  | 'sorry'
  | 'get_well'
  | 'farewell'
  | 'miss_you'
  | 'gachapon_coupon'
  | 'time_capsule'
  | 'group_card'
  | 'countdown'
  | 'wallpaper'
  | 'couple_set'
  | 'year_pass'
  | 'limited_tee'
  | 'couple_tee'
  | 'keyboard_bag'
  | 'limited_keychain'
  | 'plush_bear'
  | 'sticker_pack'
  | 'handmade_frame';

export type FestivalCategory = 'seasonal' | 'occasion' | 'special';

export type PriceTier =
  | 'standard'
  | 'special'
  | 'wallpaper'
  | 'couple_set'
  | 'year_pass'
  | 'tshirt'
  | 'couple_tee'
  | 'keyboard_bag'
  | 'keychain'
  | 'plush_bear'
  | 'sticker_pack'
  | 'handmade_frame';

export type ShirtSize = 'S' | 'M' | 'L' | 'XL' | 'Oversize';

export type BagEditionYear = '2026' | '2027';

export type StickerStyle = 'annual' | 'custom';

export type TeePrintStyle = 'custom' | 'annual';

export type PhysicalProductId =
  | 'limited_tee'
  | 'couple_tee'
  | 'keyboard_bag'
  | 'limited_keychain'
  | 'plush_bear'
  | 'sticker_pack'
  | 'handmade_frame';

export type ProductBadgeStatus = 'in_stock' | 'pre_order' | 'sold_out';

export interface ProductStatusSetting {
  status: ProductBadgeStatus;
  preorder_note?: string;
}

export type ProductStatusesMap = Partial<Record<PhysicalProductId, ProductStatusSetting>>;

export type FrameStyle = 'clear_minimal' | 'cream_white';

export type FrameCharmId =
  | 'ribbon_bow'
  | 'bear_charm'
  | 'pearl_heart'
  | 'dried_flower'
  | 'sparkle_star'
  | 'letter_initial';

export type FrameCharmsMap = Partial<Record<FrameCharmId, number>>;

export interface FramePlacedCharm {
  id: string;
  type: FrameCharmId;
  x: number;
  y: number;
  rot?: number;
}

export interface ShippingInfo {
  name: string;
  phone: string;
  address: string;
}

export type MelodyId =
  | 'jingle_bells'
  | 'happy_birthday'
  | 'auld_lang_syne'
  | 'spring_festival'
  | 'romantic_waltz'
  | 'loy_krathong'
  | 'cozy_spooky'
  | 'gentle_chimes';

export interface FestivalPalette {
  canvas: string;
  surface: string;
  cardBg: string;
  cardText: string;
  accent: string;
  accentText: string;
  gold: string;
  heart: string;
  ink: string;
  muted: string;
  border: string;
}

export interface AccessoryOption {
  id: string;
  labelTh: string;
  swatch: string;
}

export interface FestivalConfig {
  id: FestivalId;
  nameTh: string;
  nameEn: string;
  category: FestivalCategory;
  priceTier?: PriceTier;
  pinSlots?: number; // 1 default, 2 for couple_set, 5 for year_pass
  shortGreeting: string;
  symbolNameTh: string;
  palette: FestivalPalette;
  melody: MelodyId;
  defaultHat: string;
  defaultNeck: string;
  defaultProp: string;
  hats: AccessoryOption[];
  necks: AccessoryOption[];
  props: AccessoryOption[];
}

export interface BearOutfitSelection {
  hat: string;
  face: string;
  top: string;
  neck: string;
  prop: string;
}

export type TeePinPlacement = 'below' | 'on_bear';

export interface BearCustomization extends BearOutfitSelection {
  pinPlacement?: TeePinPlacement; // 'below' = spec tag below bear, 'on_bear' = PIN inside bear heart
  customText?: string; // Legacy optional field kept for backward compatibility
}

export interface StoreConfig {
  active_home_festival: FestivalId;
  auto_season_theme?: boolean;
  card_price: number; // Standard (Festivals & Occasions)
  price_special: number; // Gachapon, Time Capsule, Group Card, Countdown
  price_wallpaper: number; // Custom Bear Wallpaper
  price_couple_set: number; // Couple Twin Set (2 PINs)
  price_year_pass: number; // All-Year Pass (5 PINs)
  price_tshirt: number; // Limited Custom White Tee + Memory Box
  couple_tee_price: number; // Couple Twin Tees (2 shirts + 2 PINs)
  price_keyboard_bag: number; // Waterproof Limited Carry Bag + Memory Box
  keychain_price: number; // Limited Annual Keychain (2026/2027) + QR/PIN Tag
  plush_bear_price: number; // Collector's Plush Bear (2026/2027) + Neck Tag
  sticker_price: number; // Waterproof PVC Sticker Sheet (A6) + QR/PIN Sticker
  handmade_frame_price: number; // Handmade DIY Card Frame base price (default 159)
  charm_addon_price: number; // Optional DIY charm price per unit (default 20)
  shipping_fee: number; // Flat-rate shipping fee for orders with physical items (default 40)
  promptpay_id: string;
  receiver_name: string;
  custom_qr_url?: string;
  contact_url?: string;
  founder_name?: string;
  brand_story?: string;
  thank_you_note?: string;
  store_open?: boolean;
  store_closed_message?: string;
  physical_sales_open?: boolean;
  physical_closed_message?: string;
  show_physical_tab?: boolean;
  show_about_button?: boolean;
  closed_products?: FestivalId[];
  product_statuses?: ProductStatusesMap;
}

export interface CardImage {
  url: string;
  x: number; // percentage offset -100..100
  y: number; // percentage offset -100..100
  scale: number; // 1..3
}

export interface GroupMessageEntry {
  sender: string;
  message: string;
}

export interface CardExtraData {
  unlock_date?: string; // ISO string for time_capsule
  target_date?: string; // ISO string for countdown
  target_label?: string; // Short event label for countdown
  coupons?: string[]; // Up to 5 coupons for gachapon_coupon
  allow_group_edit?: boolean; // True for group_card while open
  group_entries?: GroupMessageEntry[]; // Friends' appended wishes
  bundle_type?: 'couple_set' | 'year_pass';
}

export type InventorySku =
  | 'custom_tshirt'
  | 'annual_carry_bag_2026'
  | 'annual_carry_bag_2027'
  | 'annual_keychain_2026'
  | 'annual_keychain_2027'
  | 'annual_plush_bear_2026'
  | 'annual_plush_bear_2027'
  | 'sticker_pack'
  | 'handmade_frame';

export interface InventoryItem {
  sku: InventorySku;
  limit: number;
  sold: number;
  last_trans_ref?: string;
  updated_at?: number;
}

export type FreeChristmasThemePreset = 'santa_cozy' | 'reindeer_cocoa' | 'winter_star';

export interface MemoryCard {
  code: string;
  edition: FestivalId;
  category?: FestivalCategory;
  status: 'paid' | 'completed';
  is_completed: boolean;
  is_free_card?: boolean;
  free_theme_preset?: FreeChristmasThemePreset;
  recipient_name: string;
  sender_name: string;
  message: string;
  images: CardImage[];
  extra_data?: CardExtraData;
  is_tshirt_order?: boolean;
  is_couple_tee?: boolean;
  pair_code?: string;
  edition_serial?: string; // e.g., "001/100"
  addon_serial?: string; // e.g., "001/100" when keychain/sticker add-on is paired with another item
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
  shipping_fee?: number;
  total_paid?: number;
  bear_customization?: BearCustomization;
  trans_ref?: string;
  created_at?: number;
  completed_at?: number;
}

export type PinStatus = 'idle' | 'checking' | 'available' | 'taken' | 'duplicate' | 'invalid';

export interface PinSlot {
  slotId: string;
  pin: string;
  pinStatus: PinStatus;
  edition: FestivalId; // Target card edition (customizable inside bundles)
  shirtSize?: ShirtSize; // Per-shirt size for couple_tee
  teeStyle?: TeePrintStyle; // Per-shirt design mode ('custom' | 'annual') for couple_tee
  teeEditionYear?: BagEditionYear; // Per-shirt annual year ('2026' | '2027') for couple_tee
  bearCustomization?: BearCustomization; // Per-shirt bear customization for couple_tee
}

export interface CartItem {
  id: string;
  productId: FestivalId; // Catalog item purchased (e.g. 'christmas', 'couple_set', 'year_pass', 'limited_tee', 'couple_tee', 'keyboard_bag')
  slots: PinSlot[];
  shirtSize?: ShirtSize;
  teeStyle?: TeePrintStyle;
  teeEditionYear?: BagEditionYear;
  bagEditionYear?: BagEditionYear;
  stickerStyle?: StickerStyle;
  bearCustomization?: BearCustomization;
  frameStyle?: FrameStyle;
  frameCharms?: FrameCharmsMap;
  frameCharmLayout?: FramePlacedCharm[];
  frameInitial?: string;
}

export interface SlipVerificationResult {
  valid: boolean;
  reason?: string;
  code?: string;
  trans_ref?: string;
  amount?: number;
  receiver_name?: string;
  transfer_date?: string;
  bank_name?: string;
}

export type AppView =
  | { type: 'home' }
  | { type: 'receiver_entry' }
  | { type: 'card'; code: string }
  | { type: 'free_card'; freeId: string }
  | { type: 'admin' };

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}
