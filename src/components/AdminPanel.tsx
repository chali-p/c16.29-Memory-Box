import { useEffect, useRef, useState, type FormEvent } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  ArrowLeft,
  Calendar,
  Check,
  Copy,
  Database,
  Download,
  ExternalLink,
  Loader2,
  Lock,
  LogOut,
  Package,
  Play,
  Plus,
  Printer,
  RefreshCw,
  Save,
  Trash2,
  Upload,
  X,
  ZoomIn,
} from 'lucide-react';
import {
  FESTIVALS,
  getFestival,
  getFestivalDescription,
  HOME_FESTIVALS,
  SINGLE_CARD_EDITIONS,
} from '../data/festivals';
import { buildAdminPreviewCard, buildAdminSenderPreviewCard } from '../data/previewCards';
import {
  getActiveSeasonWindow,
  getBangkokDateParts,
  getNextSeasonWindow,
  getSeasonalSchedule,
  isAutoSeasonThemeEnabled,
  resolveActiveHomeFestival,
} from '../data/seasonSchedule';
import {
  buildDefaultLayoutFromCharmsMap,
  describeFrameZone,
  formatFrameCharmsSummary,
  FRAME_CHARM_OPTIONS,
  getCharmLabelTh,
  getFrameStyleLabel,
} from '../data/handmadeFrame';
import {
  getRemainingStock,
  INVENTORY_SKU_LIST,
  PHYSICAL_PRODUCT_META,
  sanitizeStrictNewPin,
} from '../data/inventory';
import {
  activeFirebaseProjectId,
  auth,
  createAdminCard,
  deleteCardByCode,
  findRandomAvailablePin,
  getStoredCustomFirebaseConfig,
  isDemoModeEnabled,
  isUsingCustomFirebaseConfig,
  listAllCards,
  saveCustomFirebaseConfig,
  saveInventoryItem,
  saveStoreConfig,
  setDemoModeEnabled,
  signInAdminWithGoogle,
  signOutAdmin,
  type CustomFirebaseConfig,
} from '../lib/firebase';
import { buildCardShareUrl, buildReceiverOpenUrl } from '../lib/cardLinks';
import { compressImageFile } from '../lib/imageCompression';
import {
  generateBatchHandwritableTagsPng,
  generateHandmadeFrameBlueprintPng,
  generateKeychainTagPng,
  generatePlushNeckTagPng,
  generateStickerSheetPng,
  generateTransparentBearPrintPng,
  generateTShirtBoxInsertDataUrl,
  printImageDataUrl,
} from '../lib/qrCardExporter';
import type {
  FestivalId,
  InventoryItem,
  InventorySku,
  MemoryCard,
  PhysicalProductId,
  ProductBadgeStatus,
  StoreConfig,
} from '../types';
import { BearMascot } from './BearMascot';
import { CanvasBagMockup } from './CanvasBagMockup';
import { HandmadeFrameMockup } from './HandmadeFrameMockup';
import { KeychainMockup } from './KeychainMockup';
import { PlushBearMockup } from './PlushBearMockup';
import { ProductZoomLightbox } from './ProductZoomLightbox';
import { ReceiverExperience } from './ReceiverExperience';
import { SenderCreator } from './SenderCreator';
import { AnnualStickerBearSvg, StickerSheetMockup } from './StickerSheetMockup';
import { WhiteTeeMockup } from './WhiteTeeMockup';

interface AdminPanelProps {
  storeConfig: StoreConfig;
  inventory: Record<InventorySku, InventoryItem>;
  onConfigUpdated: (next: StoreConfig) => void;
  onInventoryUpdated: (sku: InventorySku, next: InventoryItem) => void;
  onRefreshInventory: () => void;
  onOpenCard: (code: string) => void;
  onBackHome: () => void;
}

const ADMIN_PIN_KEY = 'c1629_admin_unlocked';
const DEFAULT_ADMIN_PIN = '1629';

export function AdminPanel({
  storeConfig,
  inventory,
  onConfigUpdated,
  onInventoryUpdated,
  onRefreshInventory,
  onOpenCard,
  onBackHome,
}: AdminPanelProps) {
  const [pinUnlocked, setPinUnlocked] = useState(
    () => sessionStorage.getItem(ADMIN_PIN_KEY) === 'true',
  );
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');

  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [demoMode, setDemoMode] = useState(isDemoModeEnabled);
  const [tab, setTab] = useState<'store' | 'cards' | 'tshirt' | 'preview' | 'firebase'>('store');
  const [previewRole, setPreviewRole] = useState<'receiver' | 'sender'>('receiver');
  const [previewCard, setPreviewCard] = useState<MemoryCard | null>(null);
  const [senderPreviewCard, setSenderPreviewCard] = useState<MemoryCard | null>(null);
  const [timeCapsuleLockedPreview, setTimeCapsuleLockedPreview] = useState(false);

  // Store config draft
  const [draft, setDraft] = useState<StoreConfig>(storeConfig);
  const [savingConfig, setSavingConfig] = useState(false);
  const [configMsg, setConfigMsg] = useState('');
  const [savingStatuses, setSavingStatuses] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [savingSales, setSavingSales] = useState(false);
  const [salesMsg, setSalesMsg] = useState('');
  const qrInputRef = useRef<HTMLInputElement | null>(null);

  // Stock inventory draft
  const [invDraft, setInvDraft] = useState<Record<InventorySku, InventoryItem>>(inventory);
  const [savingSku, setSavingSku] = useState<InventorySku | null>(null);
  const [invMsg, setInvMsg] = useState('');

  // Cards list
  const [cards, setCards] = useState<MemoryCard[]>([]);
  const [loadingCards, setLoadingCards] = useState(false);
  const [cardsError, setCardsError] = useState('');
  const [newCode, setNewCode] = useState('');
  const [newEdition, setNewEdition] = useState<FestivalId>(storeConfig.active_home_festival);
  const [creatingCard, setCreatingCard] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // T-Shirt & Sticker fulfillment export refs & loading key
  const teeBearRefs = useRef<Record<string, SVGSVGElement | null>>({});
  const stickerBearRefs = useRef<Record<string, SVGSVGElement | null>>({});
  const [exportingKey, setExportingKey] = useState<string | null>(null);
  const [blueprintCard, setBlueprintCard] = useState<MemoryCard | null>(null);

  // Custom Firebase config JSON
  const [customJson, setCustomJson] = useState(() => {
    const existing = getStoredCustomFirebaseConfig();
    return existing ? JSON.stringify(existing, null, 2) : '';
  });
  const [firebaseMsg, setFirebaseMsg] = useState('');

  const autoThemeEnabled = isAutoSeasonThemeEnabled(draft);
  const activeSeasonWin = getActiveSeasonWindow();
  const nextSeasonWin = getNextSeasonWindow();
  const bangkokYear = getBangkokDateParts().year;
  const seasonalCalendar = getSeasonalSchedule(bangkokYear);
  const activeFest = getFestival(resolveActiveHomeFestival(draft));
  const pal = activeFest.palette;

  useEffect(() => {
    setDraft(storeConfig);
  }, [storeConfig]);

  useEffect(() => {
    setInvDraft(inventory);
  }, [inventory]);

  useEffect(() => {
    return onAuthStateChanged(auth, (nextUser) => setUser(nextUser));
  }, []);

  const canWriteFirestore = demoMode || Boolean(user);

  const loadCards = async () => {
    if (!canWriteFirestore) return;
    setLoadingCards(true);
    setCardsError('');
    try {
      const list = await listAllCards();
      setCards(list);
    } catch (err) {
      setCardsError(
        err instanceof Error && err.message.includes('permission')
          ? 'บัญชีนี้ไม่มีสิทธิ์ดูรายการการ์ด กรุณาเข้าสู่ระบบด้วยบัญชีแอดมิน'
          : 'โหลดรายการการ์ดไม่สำเร็จ',
      );
    } finally {
      setLoadingCards(false);
    }
  };

  useEffect(() => {
    if (pinUnlocked && (tab === 'cards' || tab === 'tshirt') && canWriteFirestore) {
      loadCards();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pinUnlocked, tab, demoMode, user?.uid]);

  const handlePinSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (pinInput === DEFAULT_ADMIN_PIN) {
      sessionStorage.setItem(ADMIN_PIN_KEY, 'true');
      setPinUnlocked(true);
      setPinError('');
    } else {
      setPinError('รหัส PIN ไม่ถูกต้อง');
    }
  };

  const handleSaveConfig = async () => {
    setSavingConfig(true);
    setConfigMsg('');
    try {
      await saveStoreConfig(draft);
      onConfigUpdated(draft);
      setConfigMsg('บันทึกเรียบร้อย');
      window.setTimeout(() => setConfigMsg(''), 2000);
    } catch (err) {
      setConfigMsg(
        err instanceof Error && err.message.includes('permission')
          ? 'กรุณาเข้าสู่ระบบ Google แอดมินก่อนบันทึก'
          : 'บันทึกไม่สำเร็จ',
      );
    } finally {
      setSavingConfig(false);
    }
  };

  const handleSaveProductStatuses = async () => {
    setSavingStatuses(true);
    setStatusMsg('');
    try {
      await saveStoreConfig(draft);
      onConfigUpdated(draft);
      setStatusMsg('บันทึกสถานะสินค้าแล้ว');
      window.setTimeout(() => setStatusMsg(''), 2200);
    } catch (err) {
      setStatusMsg(
        err instanceof Error && err.message.includes('permission')
          ? 'กรุณาเข้าสู่ระบบ Google แอดมินก่อนบันทึก'
          : 'บันทึกสถานะสินค้าไม่สำเร็จ',
      );
    } finally {
      setSavingStatuses(false);
    }
  };

  const handleSaveSalesControl = async () => {
    setSavingSales(true);
    setSalesMsg('');
    try {
      await saveStoreConfig(draft);
      onConfigUpdated(draft);
      setSalesMsg('บันทึกสถานะการเปิด-ปิดขายแล้ว');
      window.setTimeout(() => setSalesMsg(''), 2200);
    } catch (err) {
      setSalesMsg(
        err instanceof Error && err.message.includes('permission')
          ? 'กรุณาเข้าสู่ระบบ Google แอดมินก่อนบันทึก'
          : 'บันทึกไม่สำเร็จ',
      );
    } finally {
      setSavingSales(false);
    }
  };

  const toggleProductSaleOpen = (productId: FestivalId) => {
    setDraft((prev) => {
      const closed = new Set<FestivalId>(prev.closed_products ?? []);
      if (closed.has(productId)) {
        closed.delete(productId);
      } else {
        closed.add(productId);
      }
      return {
        ...prev,
        closed_products: Array.from(closed),
      };
    });
  };

  const setGroupProductsSaleOpen = (productIds: FestivalId[], open: boolean) => {
    setDraft((prev) => {
      const closed = new Set<FestivalId>(prev.closed_products ?? []);
      for (const id of productIds) {
        if (open) {
          closed.delete(id);
        } else {
          closed.add(id);
        }
      }
      return {
        ...prev,
        closed_products: Array.from(closed),
      };
    });
  };

  const updateProductBadgeStatus = (
    productId: PhysicalProductId,
    status: ProductBadgeStatus,
  ) => {
    setDraft((prev) => {
      const prevEntry = prev.product_statuses?.[productId];
      return {
        ...prev,
        product_statuses: {
          ...(prev.product_statuses ?? {}),
          [productId]: {
            ...(prevEntry ?? {}),
            status,
          },
        },
      };
    });
  };

  const updateProductPreorderNote = (productId: PhysicalProductId, preorder_note: string) => {
    setDraft((prev) => {
      const prevEntry = prev.product_statuses?.[productId];
      return {
        ...prev,
        product_statuses: {
          ...(prev.product_statuses ?? {}),
          [productId]: {
            status: prevEntry?.status ?? 'pre_order',
            preorder_note: preorder_note.slice(0, 120),
          },
        },
      };
    });
  };

  const handleQrUpload = async (file: File) => {
    try {
      const compressed = await compressImageFile(file, { maxDimension: 520, maxKB: 140 });
      setDraft((prev) => ({ ...prev, custom_qr_url: compressed.dataUrl }));
    } catch {
      setConfigMsg('อัปโหลดรูป QR ไม่สำเร็จ');
    }
  };

  const handleCreateCard = async () => {
    setCardsError('');
    setCreatingCard(true);
    try {
      const code = newCode.trim() || (await findRandomAvailablePin());
      const created = await createAdminCard(code, newEdition);
      setCards((prev) => [created, ...prev]);
      setNewCode('');
    } catch (err) {
      setCardsError(err instanceof Error ? err.message : 'สร้างการ์ดไม่สำเร็จ');
    } finally {
      setCreatingCard(false);
    }
  };

  const handleDeleteCard = async (code: string) => {
    try {
      await deleteCardByCode(code);
      setCards((prev) => prev.filter((c) => c.code !== code));
    } catch {
      setCardsError('ลบการ์ดไม่สำเร็จ');
    }
  };

  const triggerDownload = (dataUrl: string, filename: string) => {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const handleDownloadTransparentPng = async (card: MemoryCard) => {
    const bearSvg = teeBearRefs.current[card.code];
    if (!bearSvg) return;
    const key = `png_${card.code}`;
    setExportingKey(key);
    setCardsError('');
    try {
      const dataUrl = await generateTransparentBearPrintPng({
        bearSvg,
        sizePx: 2000,
      });
      triggerDownload(dataUrl, `c1629-dtg-${card.code}-2000px.png`);
    } catch {
      setCardsError('สร้างไฟล์สกรีน PNG ไม่สำเร็จ');
    } finally {
      setExportingKey(null);
    }
  };

  const handleSaveInventorySku = async (sku: InventorySku) => {
    setSavingSku(sku);
    setInvMsg('');
    try {
      const target = invDraft[sku];
      const saved = await saveInventoryItem(sku, target.limit, target.sold);
      onInventoryUpdated(sku, saved);
      setInvMsg(`บันทึกสต็อก ${INVENTORY_SKU_LIST.find((m) => m.sku === sku)?.labelTh ?? sku} แล้ว`);
      window.setTimeout(() => setInvMsg(''), 2200);
    } catch (err) {
      setInvMsg(
        err instanceof Error && err.message.includes('permission')
          ? 'กรุณาเข้าสู่ระบบ Google แอดมินก่อนบันทึกสต็อก'
          : 'บันทึกสต็อกไม่สำเร็จ',
      );
    } finally {
      setSavingSku(null);
    }
  };

  const handleDownloadBatchTags = async () => {
    setExportingKey('batch_tags');
    setCardsError('');
    try {
      const receiverOpenUrl = buildReceiverOpenUrl();
      const dataUrl = await generateBatchHandwritableTagsPng(receiverOpenUrl);
      triggerDownload(dataUrl, 'c1629-batch-handwritable-tags-a4.png');
    } catch {
      setCardsError('สร้างไฟล์แม่แบบป้ายแท็กไม่สำเร็จ');
    } finally {
      setExportingKey(null);
    }
  };

  const handleBoxInsert = async (card: MemoryCard, mode: 'print' | 'download') => {
    const bearSvg = teeBearRefs.current[card.code] ?? null;
    const key = `${mode}_${card.code}`;
    setExportingKey(key);
    setCardsError('');
    try {
      const dataUrl = await generateTShirtBoxInsertDataUrl({
        code: card.code,
        recipientName: card.shipping_info?.name || card.recipient_name,
        shirtSize: card.shirt_size,
        teeStyle: card.tee_style,
        teeEditionYear: card.tee_edition_year,
        customText: card.bear_customization?.customText,
        festival: getFestival(card.edition),
        receiverUrl: buildReceiverOpenUrl(),
        bearSvg,
      });
      if (mode === 'print') {
        printImageDataUrl(dataUrl, `c16.29 Box Insert #${card.code}`);
      } else {
        triggerDownload(dataUrl, `c1629-box-insert-${card.code}.png`);
      }
    } catch {
      setCardsError('สร้างการ์ดบาร์โค้ดใส่กล่องไม่สำเร็จ');
    } finally {
      setExportingKey(null);
    }
  };

  const handleDownloadKeychainTag = async (card: MemoryCard) => {
    const key = `ktag_${card.code}`;
    setExportingKey(key);
    setCardsError('');
    try {
      const year = card.keychain_year ?? card.bag_edition_year ?? '2026';
      const dataUrl = await generateKeychainTagPng({
        code: card.code,
        editionYear: year,
        receiverUrl: buildCardShareUrl(card.code),
        recipientName: card.shipping_info?.name || card.recipient_name,
      });
      triggerDownload(dataUrl, `c1629-keychain-tag-${card.code}-${year}.png`);
    } catch {
      setCardsError('สร้างไฟล์แท็กพวงกุญแจไม่สำเร็จ');
    } finally {
      setExportingKey(null);
    }
  };

  const handleDownloadPlushNeckTag = async (card: MemoryCard) => {
    const key = `plush_${card.code}`;
    setExportingKey(key);
    setCardsError('');
    try {
      const year = card.bear_edition_year ?? '2026';
      const dataUrl = await generatePlushNeckTagPng({
        code: card.code,
        editionYear: year,
        editionSerial: card.edition_serial,
        receiverUrl: buildCardShareUrl(card.code),
        recipientName: card.shipping_info?.name || card.recipient_name,
      });
      triggerDownload(dataUrl, `c1629-plush-necktag-${card.code}-${year}.png`);
    } catch {
      setCardsError('สร้างไฟล์ป้ายคล้องคอตุ๊กตาหมีไม่สำเร็จ');
    } finally {
      setExportingKey(null);
    }
  };

  const handleDownloadStickerSheetPng = async (card: MemoryCard) => {
    const key = `sticker_${card.code}`;
    setExportingKey(key);
    setCardsError('');
    try {
      const style =
        card.sticker_style ?? (card.bear_customization ? 'custom' : 'annual');
      const year = card.sticker_year ?? card.bag_edition_year ?? '2026';
      const bearSvg =
        stickerBearRefs.current[card.code] ?? teeBearRefs.current[card.code] ?? null;
      const dataUrl = await generateStickerSheetPng({
        code: card.code,
        stickerStyle: style,
        editionYear: year,
        receiverUrl: buildCardShareUrl(card.code),
        bearSvg,
      });
      triggerDownload(dataUrl, `c1629-sticker-a6-${card.code}.png`);
    } catch {
      setCardsError('สร้างไฟล์พิมพ์สติ๊กเกอร์ไม่สำเร็จ');
    } finally {
      setExportingKey(null);
    }
  };

  const handleDownloadFrameBlueprint = async (card: MemoryCard) => {
    const key = `blueprint_${card.code}`;
    setExportingKey(key);
    setCardsError('');
    try {
      const layout =
        card.frame_charm_layout && card.frame_charm_layout.length > 0
          ? card.frame_charm_layout
          : buildDefaultLayoutFromCharmsMap(card.frame_charms);
      const frameSvg = teeBearRefs.current[card.code] ?? null;
      const dataUrl = await generateHandmadeFrameBlueprintPng({
        code: card.code,
        editionSerial: card.edition_serial,
        frameStyle: card.frame_style ?? 'clear_minimal',
        frameInitial: card.frame_initial,
        layout,
        frameSvg,
      });
      triggerDownload(dataUrl, `c1629-frame-blueprint-${card.code}.png`);
    } catch {
      setCardsError('สร้างไฟล์แบบวางชาร์มเฟรมแฮนด์เมดไม่สำเร็จ');
    } finally {
      setExportingKey(null);
    }
  };

  const tshirtOrders = cards.filter(
    (c) =>
      c.is_tshirt_order ||
      c.is_couple_tee ||
      c.has_keychain_addon ||
      c.has_sticker_addon ||
      c.product_type === 'annual_plush_bear' ||
      Boolean(c.frame_style) ||
      c.edition === 'limited_tee' ||
      c.edition === 'couple_tee' ||
      c.edition === 'keyboard_bag' ||
      c.edition === 'limited_keychain' ||
      c.edition === 'plush_bear' ||
      c.edition === 'sticker_pack' ||
      c.edition === 'handmade_frame',
  );

  // Group paired Couple Twin Tee orders so admin sees both shirts, sizes & PINs together
  type TeeOrderGroup =
    | { kind: 'couple'; id: string; first: MemoryCard; second: MemoryCard }
    | { kind: 'single'; id: string; card: MemoryCard };

  const teeOrderGroups: TeeOrderGroup[] = [];
  const seenTeeCodes = new Set<string>();
  const teeByCode = new Map(tshirtOrders.map((c) => [c.code, c]));

  for (const c of tshirtOrders) {
    if (seenTeeCodes.has(c.code)) continue;
    const sibling =
      (c.is_couple_tee || c.edition === 'couple_tee') && c.pair_code
        ? teeByCode.get(c.pair_code)
        : undefined;
    if (sibling && sibling.code !== c.code && !seenTeeCodes.has(sibling.code)) {
      seenTeeCodes.add(c.code);
      seenTeeCodes.add(sibling.code);
      teeOrderGroups.push({
        kind: 'couple',
        id: `${c.code}_${sibling.code}`,
        first: c,
        second: sibling,
      });
    } else {
      seenTeeCodes.add(c.code);
      teeOrderGroups.push({ kind: 'single', id: c.code, card: c });
    }
  }

  const handleGoogleSignIn = async () => {
    try {
      await signInAdminWithGoogle();
    } catch {
      setConfigMsg('เข้าสู่ระบบ Google ไม่สำเร็จ');
    }
  };

  const handleToggleDemo = (enabled: boolean) => {
    setDemoModeEnabled(enabled);
    setDemoMode(enabled);
    window.location.reload();
  };

  const handleSaveCustomFirebase = () => {
    setFirebaseMsg('');
    try {
      const parsed = JSON.parse(customJson) as CustomFirebaseConfig;
      if (!parsed.apiKey || !parsed.projectId || !parsed.appId) {
        setFirebaseMsg('ต้องมี apiKey, projectId และ appId');
        return;
      }
      saveCustomFirebaseConfig(parsed);
      setDemoModeEnabled(false);
      window.location.reload();
    } catch {
      setFirebaseMsg('รูปแบบ JSON ไม่ถูกต้อง');
    }
  };

  const handleResetFirebase = () => {
    saveCustomFirebaseConfig(null);
    window.location.reload();
  };

  // PIN Lock Gate
  if (!pinUnlocked) {
    return (
      <div
        className="min-h-screen flex items-center justify-center px-6 paper-grain"
        style={{ backgroundColor: pal.canvas, color: pal.ink }}
      >
        <div
          className="w-full max-w-sm rounded-3xl bg-white p-8 shadow-sm text-center space-y-5"
          style={{ border: `1px solid ${pal.border}` }}
        >
          <div
            className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl"
            style={{ backgroundColor: pal.surface, color: pal.cardBg }}
          >
            <Lock className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-semibold">Admin</h1>
            <p className="text-xs mt-1" style={{ color: pal.muted }}>
              รหัสเริ่มต้น: 1629
            </p>
          </div>
          <form onSubmit={handlePinSubmit} className="space-y-3">
            <input
              type="password"
              inputMode="numeric"
              autoFocus
              maxLength={4}
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="••••"
              className="w-full rounded-xl px-4 py-3 text-center font-mono text-2xl tracking-[0.5em] outline-none"
              style={{ backgroundColor: pal.surface }}
            />
            {pinError && <p className="text-xs text-red-600">{pinError}</p>}
            <button
              type="submit"
              className="w-full rounded-xl py-3 text-sm font-medium text-white transition-opacity hover:opacity-90"
              style={{ backgroundColor: pal.cardBg }}
            >
              เข้าสู่ระบบ
            </button>
          </form>
          <button
            type="button"
            onClick={onBackHome}
            className="text-xs font-medium hover:underline"
            style={{ color: pal.muted }}
          >
            กลับหน้าหลัก
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen paper-grain" style={{ backgroundColor: pal.canvas, color: pal.ink }}>
      {/* Top Bar */}
      <header
        className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-4"
        style={{ borderBottom: `1px solid ${pal.border}` }}
      >
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 text-sm font-medium hover:opacity-75 whitespace-nowrap"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>หน้าร้าน</span>
          </button>
          <span className="text-xs opacity-30">/</span>
          <h1 className="font-display text-lg font-semibold whitespace-nowrap">Admin</h1>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!demoMode && !user && (
            <button
              type="button"
              onClick={handleGoogleSignIn}
              className="rounded-xl px-4 py-2 text-xs font-medium text-white transition-opacity hover:opacity-90 whitespace-nowrap"
              style={{ backgroundColor: pal.cardBg }}
            >
              Google Sign-In
            </button>
          )}
          {!demoMode && user && (
            <button
              type="button"
              onClick={() => signOutAdmin()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-medium hover:bg-neutral-50 whitespace-nowrap"
              style={{ border: `1px solid ${pal.border}` }}
            >
              <span className="max-w-[140px] truncate">{user.email}</span>
              <LogOut className="h-3.5 w-3.5 opacity-60" />
            </button>
          )}
          {demoMode && (
            <span className="text-xs font-medium" style={{ color: pal.muted }}>
              Demo Mode
            </span>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-8 space-y-8">
        {/* Segmented Tabs */}
        <div
          className="inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-xl p-1"
          style={{ backgroundColor: pal.surface }}
        >
          {(
            [
              { id: 'store', label: 'ธีมและร้านค้า' },
              { id: 'cards', label: 'รายการการ์ด' },
              { id: 'tshirt', label: 'ออเดอร์จัดส่ง' },
              { id: 'preview', label: 'ทดลองเล่นการ์ด' },
              { id: 'firebase', label: 'Firebase Config' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-lg px-4 py-2 text-xs font-medium transition-all whitespace-nowrap ${
                tab === t.id ? 'bg-white shadow-sm' : 'opacity-70 hover:opacity-100'
              }`}
            >
              {t.label}
              {t.id === 'tshirt' && teeOrderGroups.length > 0 ? ` (${teeOrderGroups.length})` : ''}
            </button>
          ))}
        </div>

        {/* Auth nudge when live Firestore without Google Sign-In */}
        {!demoMode && !user && tab !== 'firebase' && (
          <div
            className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-5"
            style={{ border: `1px solid ${pal.border}` }}
          >
            <p className="text-sm" style={{ color: pal.muted }}>
              เข้าสู่ระบบด้วยบัญชี Google แอดมินเพื่อบันทึกข้อมูลลง Cloud Firestore (หรือเปิด Demo Mode ในแท็บ Firebase Config)
            </p>
            <button
              type="button"
              onClick={handleGoogleSignIn}
              className="rounded-xl px-4 py-2 text-xs font-medium text-white whitespace-nowrap"
              style={{ backgroundColor: pal.cardBg }}
            >
              เข้าสู่ระบบ Google
            </button>
          </div>
        )}

        {/* TAB 1: STORE & FESTIVAL THEME */}
        {tab === 'store' && (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Festival Selector Grid */}
            <div className="lg:col-span-7 space-y-4">
              <div
                className="rounded-3xl bg-white p-5 space-y-4"
                style={{ border: `1px solid ${pal.border}` }}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 shrink-0" style={{ color: pal.accent }} />
                      <h2 className="font-display text-xl font-semibold">ธีมหน้าแรก &amp; ปฏิทินเทศกาล</h2>
                    </div>
                    <p className="text-xs mt-0.5" style={{ color: pal.muted }}>
                      {autoThemeEnabled
                        ? `กำลังใช้โหมดอัตโนมัติ (ตามเวลาประเทศไทย) · วันนี้: ${
                            activeSeasonWin
                              ? `${activeSeasonWin.labelTh} (${activeSeasonWin.rangeLabelTh})`
                              : `นอกช่วงเทศกาล → ใช้ธีมสำรอง (${getFestival(draft.active_home_festival).nameTh})`
                          }`
                        : `กำลังล็อกใช้ธีมที่เลือกเอง: ${getFestival(draft.active_home_festival).nameTh}`}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={savingConfig || !canWriteFirestore}
                    onClick={handleSaveConfig}
                    className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-45 shrink-0"
                    style={{ backgroundColor: pal.cardBg }}
                  >
                    {savingConfig ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Save className="h-3.5 w-3.5" />
                    )}
                    <span>บันทึกธีม</span>
                  </button>
                </div>

                {configMsg && (
                  <p className="text-xs font-medium text-emerald-700">{configMsg}</p>
                )}

                <div
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl p-3.5"
                  style={{ backgroundColor: `${pal.surface}88`, border: `1px solid ${pal.border}` }}
                >
                  <div>
                    <p className="text-xs font-semibold">
                      โหมดเปลี่ยนธีม: {autoThemeEnabled ? 'อัตโนมัติตามช่วงเทศกาล' : 'เลือกธีมเอง'}
                    </p>
                    <p className="text-[11px] mt-0.5" style={{ color: pal.muted }}>
                      {autoThemeEnabled
                        ? `เทศกาลถัดไปที่จะเปลี่ยนอัตโนมัติ: ${nextSeasonWin.labelTh} (${nextSeasonWin.rangeLabelTh})`
                        : 'เลือกธีมที่ต้องการแสดงค้างไว้ได้จากรายการด้านล่างค่ะ'}
                    </p>
                  </div>

                  <div
                    className="inline-flex items-center gap-1 rounded-xl bg-white p-1 shrink-0"
                    style={{ border: `1px solid ${pal.border}` }}
                  >
                    <button
                      type="button"
                      onClick={() => setDraft((prev) => ({ ...prev, auto_season_theme: true }))}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all whitespace-nowrap ${
                        autoThemeEnabled
                          ? 'bg-emerald-700 text-white shadow-2xs'
                          : 'opacity-65 hover:opacity-100'
                      }`}
                    >
                      อัตโนมัติ
                    </button>
                    <button
                      type="button"
                      onClick={() => setDraft((prev) => ({ ...prev, auto_season_theme: false }))}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all whitespace-nowrap ${
                        !autoThemeEnabled
                          ? 'bg-[#24211F] text-white shadow-2xs'
                          : 'opacity-65 hover:opacity-100'
                      }`}
                    >
                      เลือกเอง
                    </button>
                  </div>
                </div>

                {autoThemeEnabled && (
                  <div className="space-y-2">
                    <p className="text-[11px] font-medium" style={{ color: pal.muted }}>
                      ปฏิทินเปลี่ยนธีมอัตโนมัติประจำปี {bangkokYear} (อ้างอิงวันจริงในประเทศไทย)
                    </p>
                    <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-5">
                      {seasonalCalendar.map((win) => {
                        const isNow = activeSeasonWin?.id === win.id;
                        const isNext = !isNow && nextSeasonWin.id === win.id;
                        return (
                          <div
                            key={win.id}
                            className={`rounded-xl px-2.5 py-2 text-[10px] leading-snug ${
                              isNow
                                ? 'bg-[#24211F] text-white'
                                : isNext
                                  ? 'bg-[#FAF2E2] text-[#6E4811]'
                                  : 'bg-white text-[#5A524C]'
                            }`}
                            style={{
                              border: isNow
                                ? '1px solid #24211F'
                                : isNext
                                  ? '1px solid rgba(180, 128, 48, 0.35)'
                                  : `1px solid ${pal.border}`,
                            }}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-semibold truncate">{win.labelTh}</span>
                              {isNow && <span className="text-[9px] opacity-85 shrink-0">ตอนนี้</span>}
                              {isNext && <span className="text-[9px] font-semibold shrink-0">ถัดไป</span>}
                            </div>
                            <p className={`mt-0.5 tabular-nums ${isNow ? 'opacity-80' : 'opacity-70'}`}>
                              {win.rangeLabelTh}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between px-1">
                <p className="text-xs font-semibold">
                  {autoThemeEnabled
                    ? 'ธีมสำรอง (ใช้นอกช่วงเทศกาล หรือเมื่อสลับเป็นเลือกเอง)'
                    : 'เลือกธีมที่ต้องการแสดงบนหน้าแรก'}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {HOME_FESTIVALS.map((f) => {
                  const selected = draft.active_home_festival === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setDraft((prev) => ({ ...prev, active_home_festival: f.id }))}
                      className={`flex items-center gap-3 rounded-2xl p-3 text-left transition-all ${
                        selected ? 'bg-white shadow-md ring-2' : 'bg-white/70 hover:bg-white'
                      }`}
                      style={{
                        border: `1px solid ${pal.border}`,
                        outlineColor: f.palette.cardBg,
                      }}
                    >
                      <div
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
                        style={{ backgroundColor: f.palette.cardBg }}
                      >
                        <BearMascot festival={f} size={38} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold truncate">{f.nameTh}</p>
                        <p className="text-[10px] truncate" style={{ color: pal.muted }}>
                          {f.nameEn}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Store & Product Open / Close Sale Controls */}
              <div
                className="rounded-3xl bg-white p-6 space-y-5"
                style={{ border: `1px solid ${pal.border}` }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-xl font-semibold">
                      เปิด–ปิดการขายสินค้า (Open / Close Sales)
                    </h2>
                    <p className="text-xs mt-0.5" style={{ color: pal.muted }}>
                      สลับเปิด-ปิดทั้งร้าน หรือเลือกรายสินค้าที่ต้องการหยุดรับออเดอร์ชั่วคราวได้ทันที
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={savingSales || !canWriteFirestore}
                    onClick={handleSaveSalesControl}
                    className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-45 shrink-0"
                    style={{ backgroundColor: pal.cardBg }}
                  >
                    {savingSales ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Save className="h-3.5 w-3.5" />
                    )}
                    <span>บันทึกการเปิด-ปิดขาย</span>
                  </button>
                </div>

                {salesMsg && (
                  <p className="text-xs font-medium text-emerald-700">{salesMsg}</p>
                )}

                {/* Sales Mode Toggle: Online Cards Only vs All Products */}
                <div
                  className="rounded-2xl p-4 space-y-3"
                  style={{
                    backgroundColor:
                      draft.physical_sales_open === true ? `${pal.surface}88` : '#FAF2E2',
                    border:
                      draft.physical_sales_open === true
                        ? `1px solid ${pal.border}`
                        : '1px solid rgba(180, 128, 48, 0.28)',
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold">
                        โหมดการขายของร้าน:{' '}
                        {draft.physical_sales_open === true
                          ? 'เปิดขายทั้งหมด (การ์ด + สินค้าจริง)'
                          : 'ขายเฉพาะการ์ดออนไลน์'}
                      </p>
                      <p className="text-[11px] mt-0.5" style={{ color: pal.muted }}>
                        {draft.physical_sales_open === true
                          ? 'เปิดรับออเดอร์ทั้งการ์ดออนไลน์และสินค้าจับต้องได้ทั้ง 7 รายการ'
                          : 'ปิดการสั่งซื้อสินค้าจับต้องได้ทั้ง 7 รายการชั่วคราว (และซ่อน Add-on ในตะกร้า) เปิดขายเฉพาะการ์ดความทรงจำออนไลน์ค่ะ'}
                      </p>
                    </div>

                    <div
                      className="inline-flex items-center gap-1 rounded-xl bg-white p-1 shrink-0"
                      style={{ border: `1px solid ${pal.border}` }}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({ ...prev, physical_sales_open: false }))
                        }
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all whitespace-nowrap ${
                          draft.physical_sales_open !== true
                            ? 'bg-[#24211F] text-white shadow-2xs'
                            : 'opacity-65 hover:opacity-100'
                        }`}
                      >
                        ขายเฉพาะการ์ดออนไลน์
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            physical_sales_open: true,
                            show_physical_tab: true,
                          }))
                        }
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all whitespace-nowrap ${
                          draft.physical_sales_open === true
                            ? 'bg-emerald-700 text-white shadow-2xs'
                            : 'opacity-65 hover:opacity-100'
                        }`}
                      >
                        เปิดขายทั้งหมด
                      </button>
                    </div>
                  </div>

                  {/* Show / Hide Physical Tab on Storefront */}
                  <div
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white/80 px-3.5 py-2.5"
                    style={{ border: `1px solid ${pal.border}` }}
                  >
                    <div>
                      <p className="text-xs font-semibold">
                        การแสดงแท็บสินค้าจับต้องได้หน้าร้าน:{' '}
                        {draft.show_physical_tab === true ? 'แสดงแท็บ' : 'งดโชว์ (ซ่อนแท็บ)'}
                      </p>
                      <p className="text-[11px] mt-0.5" style={{ color: pal.muted }}>
                        {draft.show_physical_tab === true
                          ? 'ลูกค้าจะเห็นแท็บสินค้าจริงในหน้าเลือกการ์ด (หากยังไม่เปิดขายจะขึ้นป้าย "เร็วๆ นี้")'
                          : 'ซ่อนแท็บ "สินค้าจริง (เร็วๆ นี้)" ออกจากหน้าร้านทั้งหมด เหลือเฉพาะการ์ดออนไลน์ 3 แท็บค่ะ'}
                      </p>
                    </div>

                    <div
                      className="inline-flex items-center gap-1 rounded-xl bg-white p-1 shrink-0"
                      style={{ border: `1px solid ${pal.border}` }}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({ ...prev, show_physical_tab: false }))
                        }
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all whitespace-nowrap ${
                          draft.show_physical_tab !== true
                            ? 'bg-[#24211F] text-white shadow-2xs'
                            : 'opacity-65 hover:opacity-100'
                        }`}
                      >
                        งดโชว์ (ซ่อน)
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({ ...prev, show_physical_tab: true }))
                        }
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all whitespace-nowrap ${
                          draft.show_physical_tab === true
                            ? 'bg-emerald-700 text-white shadow-2xs'
                            : 'opacity-65 hover:opacity-100'
                        }`}
                      >
                        เปิดโชว์แท็บ
                      </button>
                    </div>
                  </div>

                  {draft.physical_sales_open !== true && (
                    <div>
                      <label className="block text-[10px] font-medium mb-1" style={{ color: pal.muted }}>
                        ข้อความแจ้งลูกค้าสำหรับหมวดสินค้าจับต้องได้
                      </label>
                      <input
                        type="text"
                        maxLength={240}
                        value={draft.physical_closed_message ?? ''}
                        onChange={(e) =>
                          setDraft((prev) => ({
                            ...prev,
                            physical_closed_message: e.target.value,
                          }))
                        }
                        placeholder="ขณะนี้พร้อมจำหน่ายเฉพาะการ์ดความทรงจำออนไลน์ค่ะ สินค้าจับต้องได้จะเปิดจำหน่ายเร็วๆ นี้"
                        className="w-full rounded-xl bg-white px-3 py-2 text-xs outline-none"
                        style={{ border: `1px solid ${pal.border}` }}
                      />
                    </div>
                  )}
                </div>

                {/* Master Store Open / Close Toggle */}
                <div
                  className="rounded-2xl p-4 space-y-3"
                  style={{
                    backgroundColor:
                      draft.store_open === false ? '#FEF2F2' : `${pal.surface}88`,
                    border:
                      draft.store_open === false
                        ? '1px solid rgba(220, 38, 38, 0.25)'
                        : `1px solid ${pal.border}`,
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold">
                        สถานะหน้าร้านทั้งหมด: {draft.store_open === false ? 'ปิดรับออเดอร์ชั่วคราว' : 'เปิดขายปกติ'}
                      </p>
                      <p className="text-[11px] mt-0.5" style={{ color: pal.muted }}>
                        {draft.store_open === false
                          ? 'ลูกค้ายังสแกนเปิดการ์ดที่ได้รับแล้วได้ปกติ แต่จะไม่สามารถกดสั่งซื้อหรือชำระเงินได้'
                          : 'ลูกค้าสามารถเลือกการ์ดและสินค้าลงตะกร้าและชำระเงินได้ตามปกติ'}
                      </p>
                    </div>

                    <div
                      className="inline-flex items-center gap-1 rounded-xl bg-white p-1 shrink-0"
                      style={{ border: `1px solid ${pal.border}` }}
                    >
                      <button
                        type="button"
                        onClick={() => setDraft((prev) => ({ ...prev, store_open: true }))}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all whitespace-nowrap ${
                          draft.store_open !== false
                            ? 'bg-emerald-700 text-white shadow-2xs'
                            : 'opacity-65 hover:opacity-100'
                        }`}
                      >
                        เปิดร้าน
                      </button>
                      <button
                        type="button"
                        onClick={() => setDraft((prev) => ({ ...prev, store_open: false }))}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all whitespace-nowrap ${
                          draft.store_open === false
                            ? 'bg-red-600 text-white shadow-2xs'
                            : 'opacity-65 hover:opacity-100'
                        }`}
                      >
                        ปิดร้านชั่วคราว
                      </button>
                    </div>
                  </div>

                  {draft.store_open === false && (
                    <div>
                      <label className="block text-[10px] font-medium mb-1" style={{ color: pal.muted }}>
                        ข้อความแจ้งเตือนลูกค้าเมื่อปิดร้าน
                      </label>
                      <input
                        type="text"
                        maxLength={240}
                        value={draft.store_closed_message ?? ''}
                        onChange={(e) =>
                          setDraft((prev) => ({ ...prev, store_closed_message: e.target.value }))
                        }
                        placeholder="เช่น ขณะนี้ร้านปิดรับออเดอร์ชั่วคราว จะกลับมาเปิดเร็วๆ นี้ค่ะ"
                        className="w-full rounded-xl bg-white px-3 py-2 text-xs outline-none"
                        style={{ border: `1px solid ${pal.border}` }}
                      />
                    </div>
                  )}
                </div>

                {/* Per-Category / Per-Product Open-Close Controls */}
                <div className="space-y-4">
                  {(
                    [
                      {
                        key: 'physical',
                        title: 'สินค้าจับต้องได้ (Physical)',
                        items: FESTIVALS.filter((f) =>
                          [
                            'limited_tee',
                            'couple_tee',
                            'keyboard_bag',
                            'limited_keychain',
                            'plush_bear',
                            'sticker_pack',
                            'handmade_frame',
                          ].includes(f.id),
                        ),
                      },
                      {
                        key: 'special',
                        title: 'การ์ดรุ่นพิเศษ & แพ็กเกจ',
                        items: FESTIVALS.filter(
                          (f) =>
                            f.category === 'special' &&
                            ![
                              'limited_tee',
                              'couple_tee',
                              'keyboard_bag',
                              'limited_keychain',
                              'plush_bear',
                              'sticker_pack',
                              'handmade_frame',
                            ].includes(f.id),
                        ),
                      },
                      {
                        key: 'seasonal',
                        title: 'การ์ดเทศกาล (10 แบบ)',
                        items: FESTIVALS.filter((f) => f.category === 'seasonal'),
                      },
                      {
                        key: 'occasion',
                        title: 'การ์ดวันสำคัญ (7 แบบ)',
                        items: FESTIVALS.filter((f) => f.category === 'occasion'),
                      },
                    ] as const
                  ).map((group) => {
                    const closedSet = new Set(draft.closed_products ?? []);
                    const ids = group.items.map((i) => i.id);
                    const closedCount = ids.filter((id) => closedSet.has(id)).length;
                    const dimmedByOnlineOnly =
                      group.key === 'physical' && draft.physical_sales_open !== true;
                    return (
                      <div
                        key={group.key}
                        className="rounded-2xl p-3.5 space-y-2.5"
                        style={{
                          backgroundColor: `${pal.surface}66`,
                          border: `1px solid ${pal.border}`,
                        }}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-semibold">{group.title}</span>
                            <span className="font-mono text-[10px] tabular-nums" style={{ color: pal.muted }}>
                              เปิด {ids.length - closedCount}/{ids.length}
                            </span>
                            {dimmedByOnlineOnly && (
                              <span className="rounded-md bg-[#FAF2E2] px-2 py-0.5 text-[10px] font-medium text-[#6E4811]">
                                ปิดชั่วคราวตามโหมด &quot;ขายเฉพาะการ์ดออนไลน์&quot;
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setGroupProductsSaleOpen(ids, true)}
                              className="rounded-lg bg-white px-2.5 py-1 text-[10px] font-semibold text-emerald-700 hover:bg-emerald-50 transition-colors"
                              style={{ border: `1px solid ${pal.border}` }}
                            >
                              เปิดทั้งหมด
                            </button>
                            <button
                              type="button"
                              onClick={() => setGroupProductsSaleOpen(ids, false)}
                              className="rounded-lg bg-white px-2.5 py-1 text-[10px] font-semibold text-red-600 hover:bg-red-50 transition-colors"
                              style={{ border: `1px solid ${pal.border}` }}
                            >
                              ปิดทั้งหมวด
                            </button>
                          </div>
                        </div>

                        <div className={`flex flex-wrap gap-1.5 ${dimmedByOnlineOnly ? 'opacity-60' : ''}`}>
                          {group.items.map((item) => {
                            const isClosed = closedSet.has(item.id);
                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => toggleProductSaleOpen(item.id)}
                                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition-all whitespace-nowrap ${
                                  isClosed
                                    ? 'bg-red-50 text-red-700 border border-red-200'
                                    : 'bg-white text-[#255C40] border border-black/10 hover:bg-emerald-50/50'
                                }`}
                              >
                                {isClosed ? (
                                  <Lock className="h-3 w-3 shrink-0" />
                                ) : (
                                  <Check className="h-3 w-3 shrink-0" />
                                )}
                                <span>{item.nameTh}</span>
                                <span className="text-[10px] opacity-75">
                                  {isClosed ? 'ปิดขาย' : 'เปิด'}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Physical Product Badge & Pre-order Note Settings */}
              <div
                className="rounded-3xl bg-white p-6 space-y-4"
                style={{ border: `1px solid ${pal.border}` }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-xl font-semibold">
                      ป้ายสถานะสินค้า Physical (พร้อมส่ง / Pre-order / Sold Out)
                    </h2>
                    <p className="text-xs mt-0.5" style={{ color: pal.muted }}>
                      ตั้งค่าสถานะและรอบจัดส่งพรีออเดอร์แยกตามรายการสินค้า · หากเลือก Sold Out จะปิดปุ่มสั่งซื้อทันที
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={savingStatuses || !canWriteFirestore}
                    onClick={handleSaveProductStatuses}
                    className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-45 shrink-0"
                    style={{ backgroundColor: pal.cardBg }}
                  >
                    {savingStatuses ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Save className="h-3.5 w-3.5" />
                    )}
                    <span>บันทึกสถานะ</span>
                  </button>
                </div>

                {statusMsg && (
                  <p className="text-xs font-medium text-emerald-700">{statusMsg}</p>
                )}

                <div className="space-y-2.5">
                  {PHYSICAL_PRODUCT_META.map((item) => {
                    const entry = draft.product_statuses?.[item.id];
                    const activeStatus: ProductBadgeStatus = entry?.status ?? 'in_stock';
                    const noteValue = entry?.preorder_note ?? '';
                    return (
                      <div
                        key={item.id}
                        className="rounded-2xl p-3.5 space-y-2.5"
                        style={{ backgroundColor: `${pal.surface}77`, border: `1px solid ${pal.border}` }}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-xs font-semibold">{item.labelTh}</p>
                              <span
                                className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                                  activeStatus === 'sold_out'
                                    ? 'bg-red-600 text-white'
                                    : activeStatus === 'pre_order'
                                      ? 'bg-[#2C2520] text-[#F7E5B7]'
                                      : 'bg-white text-[#255C40]'
                                }`}
                              >
                                {activeStatus === 'sold_out'
                                  ? 'Sold Out'
                                  : activeStatus === 'pre_order'
                                    ? 'Pre-order'
                                    : 'พร้อมส่ง'}
                              </span>
                            </div>
                            <p className="text-[10px] mt-0.5" style={{ color: pal.muted }}>
                              {item.subLabel}
                            </p>
                          </div>

                          <div
                            className="inline-flex items-center gap-1 rounded-xl p-1 shrink-0"
                            style={{ backgroundColor: '#FFFFFF', border: `1px solid ${pal.border}` }}
                          >
                            {(
                              [
                                { id: 'in_stock' as const, label: 'พร้อมส่ง' },
                                { id: 'pre_order' as const, label: 'Pre-order' },
                                { id: 'sold_out' as const, label: 'Sold Out' },
                              ] as const
                            ).map((opt) => {
                              const selected = activeStatus === opt.id;
                              return (
                                <button
                                  key={opt.id}
                                  type="button"
                                  onClick={() => updateProductBadgeStatus(item.id, opt.id)}
                                  className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-all whitespace-nowrap ${
                                    selected
                                      ? opt.id === 'sold_out'
                                        ? 'bg-red-600 text-white shadow-2xs'
                                        : opt.id === 'pre_order'
                                          ? 'bg-[#2C2520] text-[#F7E5B7] shadow-2xs'
                                          : 'bg-emerald-700 text-white shadow-2xs'
                                      : 'opacity-65 hover:opacity-100'
                                  }`}
                                >
                                  {opt.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {activeStatus === 'pre_order' && (
                          <div className="pt-1">
                            <label
                              className="block text-[10px] font-medium mb-1"
                              style={{ color: pal.muted }}
                            >
                              ข้อความแจ้งรอบจัดส่งพรีออเดอร์ (ไม่บังคับ)
                            </label>
                            <input
                              type="text"
                              maxLength={120}
                              value={noteValue}
                              onChange={(e) =>
                                updateProductPreorderNote(item.id, e.target.value)
                              }
                              placeholder="เช่น จัดส่งภายใน 5–7 วัน"
                              className="w-full rounded-xl bg-white px-3 py-2 text-xs outline-none"
                              style={{ border: `1px solid ${pal.border}` }}
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Physical Limited-Edition Inventory Controls (100-Unit Cap) */}
              <div
                className="rounded-3xl bg-white p-6 space-y-4"
                style={{ border: `1px solid ${pal.border}` }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-xl font-semibold">สต็อกสินค้า Physical (Limited Edition)</h2>
                    <p className="text-xs mt-0.5" style={{ color: pal.muted }}>
                      การ์ดดิจิทัลไม่จำกัดจำนวน · เฟรมการ์ดจำกัด 50 ชิ้น · รุ่นอื่นจำกัด 100 ชิ้น
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onRefreshInventory}
                    aria-label="รีเฟรชสต็อก"
                    className="flex h-9 w-9 items-center justify-center rounded-xl hover:bg-black/5"
                    style={{ border: `1px solid ${pal.border}` }}
                  >
                    <RefreshCw className="h-4 w-4" />
                  </button>
                </div>

                {invMsg && (
                  <p className="text-xs font-medium text-emerald-700">{invMsg}</p>
                )}

                <div className="space-y-2.5">
                  {INVENTORY_SKU_LIST.map((meta) => {
                    const current = invDraft[meta.sku] ?? {
                      sku: meta.sku,
                      limit: meta.defaultLimit,
                      sold: 0,
                    };
                    const { remaining } = getRemainingStock(invDraft, meta.sku);
                    const isSaving = savingSku === meta.sku;
                    return (
                      <div
                        key={meta.sku}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl p-3.5"
                        style={{ backgroundColor: `${pal.surface}77`, border: `1px solid ${pal.border}` }}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-xs font-semibold">{meta.labelTh}</p>
                            <span
                              className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${
                                remaining === 0
                                  ? 'bg-red-100 text-red-700'
                                  : 'bg-white text-[#4A433D]'
                              }`}
                            >
                              เหลือ {remaining} / {current.limit}
                            </span>
                          </div>
                          <p className="text-[10px] mt-0.5" style={{ color: pal.muted }}>
                            {meta.subLabel}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <label className="text-[10px]" style={{ color: pal.muted }}>
                            ขายแล้ว
                            <input
                              type="number"
                              min={0}
                              max={current.limit}
                              value={current.sold}
                              onChange={(e) => {
                                const val = Math.max(0, Math.floor(Number(e.target.value) || 0));
                                setInvDraft((prev) => ({
                                  ...prev,
                                  [meta.sku]: {
                                    ...prev[meta.sku],
                                    sold: Math.min(prev[meta.sku].limit, val),
                                  },
                                }));
                              }}
                              className="ml-1.5 w-16 rounded-lg bg-white px-2 py-1 font-mono text-xs tabular-nums outline-none"
                              style={{ border: `1px solid ${pal.border}` }}
                            />
                          </label>
                          <label className="text-[10px]" style={{ color: pal.muted }}>
                            โควตา
                            <input
                              type="number"
                              min={0}
                              max={10000}
                              value={current.limit}
                              onChange={(e) => {
                                const lim = Math.max(0, Math.floor(Number(e.target.value) || 0));
                                setInvDraft((prev) => ({
                                  ...prev,
                                  [meta.sku]: {
                                    ...prev[meta.sku],
                                    limit: lim,
                                    sold: Math.min(prev[meta.sku].sold, lim),
                                  },
                                }));
                              }}
                              className="ml-1.5 w-16 rounded-lg bg-white px-2 py-1 font-mono text-xs tabular-nums outline-none"
                              style={{ border: `1px solid ${pal.border}` }}
                            />
                          </label>
                          <button
                            type="button"
                            disabled={isSaving || !canWriteFirestore}
                            onClick={() => handleSaveInventorySku(meta.sku)}
                            className="inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-medium text-white disabled:opacity-45"
                            style={{ backgroundColor: pal.cardBg }}
                          >
                            {isSaving ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <Save className="h-3 w-3" />
                            )}
                            <span>บันทึก</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Pricing & PromptPay Form */}
            <div className="lg:col-span-5 space-y-5">
              <div
                className="rounded-3xl bg-white p-6 space-y-4"
                style={{ border: `1px solid ${pal.border}` }}
              >
                <h2 className="font-display text-xl font-semibold">การชำระเงิน</h2>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium mb-1" style={{ color: pal.muted }}>
                      การ์ดทั่วไป (บาท)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100000}
                      value={draft.card_price}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, card_price: Number(e.target.value) || 0 }))
                      }
                      className="w-full rounded-xl px-3.5 py-2 font-mono text-sm tabular-nums outline-none"
                      style={{ backgroundColor: pal.surface }}
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium mb-1" style={{ color: pal.muted }}>
                      รุ่นพิเศษ (บาท)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100000}
                      value={draft.price_special}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, price_special: Number(e.target.value) || 0 }))
                      }
                      className="w-full rounded-xl px-3.5 py-2 font-mono text-sm tabular-nums outline-none"
                      style={{ backgroundColor: pal.surface }}
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium mb-1" style={{ color: pal.muted }}>
                      วอลเปเปอร์หมี (บาท)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100000}
                      value={draft.price_wallpaper}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, price_wallpaper: Number(e.target.value) || 0 }))
                      }
                      className="w-full rounded-xl px-3.5 py-2 font-mono text-sm tabular-nums outline-none"
                      style={{ backgroundColor: pal.surface }}
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium mb-1" style={{ color: pal.muted }}>
                      เซตคู่รัก 2 ใบ (บาท)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100000}
                      value={draft.price_couple_set}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, price_couple_set: Number(e.target.value) || 0 }))
                      }
                      className="w-full rounded-xl px-3.5 py-2 font-mono text-sm tabular-nums outline-none"
                      style={{ backgroundColor: pal.surface }}
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium mb-1" style={{ color: pal.muted }}>
                      เหมาทั้งปี 5 ใบ (บาท)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100000}
                      value={draft.price_year_pass}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, price_year_pass: Number(e.target.value) || 0 }))
                      }
                      className="w-full rounded-xl px-3.5 py-2 font-mono text-sm tabular-nums outline-none"
                      style={{ backgroundColor: pal.surface }}
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium mb-1" style={{ color: pal.muted }}>
                      เสื้อยืดลิมิเต็ด (บาท)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100000}
                      value={draft.price_tshirt}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, price_tshirt: Number(e.target.value) || 0 }))
                      }
                      className="w-full rounded-xl px-3.5 py-2 font-mono text-sm tabular-nums outline-none"
                      style={{ backgroundColor: pal.surface }}
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium mb-1" style={{ color: pal.muted }}>
                      แพ็คเสื้อคู่ 2 ตัว (บาท)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100000}
                      value={draft.couple_tee_price}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          couple_tee_price: Number(e.target.value) || 0,
                        }))
                      }
                      className="w-full rounded-xl px-3.5 py-2 font-mono text-sm tabular-nums outline-none"
                      style={{ backgroundColor: pal.surface }}
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium mb-1" style={{ color: pal.muted }}>
                      กระเป๋าผ้ากันน้ำลิมิเต็ด (บาท)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100000}
                      value={draft.price_keyboard_bag}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          price_keyboard_bag: Number(e.target.value) || 0,
                        }))
                      }
                      className="w-full rounded-xl px-3.5 py-2 font-mono text-sm tabular-nums outline-none"
                      style={{ backgroundColor: pal.surface }}
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium mb-1" style={{ color: pal.muted }}>
                      พวงกุญแจหมีลิมิเต็ด (บาท)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100000}
                      value={draft.keychain_price}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          keychain_price: Number(e.target.value) || 0,
                        }))
                      }
                      className="w-full rounded-xl px-3.5 py-2 font-mono text-sm tabular-nums outline-none"
                      style={{ backgroundColor: pal.surface }}
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium mb-1" style={{ color: pal.muted }}>
                      ตุ๊กตาหมีลิมิเต็ด (บาท)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100000}
                      value={draft.plush_bear_price}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          plush_bear_price: Number(e.target.value) || 0,
                        }))
                      }
                      className="w-full rounded-xl px-3.5 py-2 font-mono text-sm tabular-nums outline-none"
                      style={{ backgroundColor: pal.surface }}
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium mb-1" style={{ color: pal.muted }}>
                      สติ๊กเกอร์กันน้ำ (บาท)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100000}
                      value={draft.sticker_price}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          sticker_price: Number(e.target.value) || 0,
                        }))
                      }
                      className="w-full rounded-xl px-3.5 py-2 font-mono text-sm tabular-nums outline-none"
                      style={{ backgroundColor: pal.surface }}
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium mb-1" style={{ color: pal.muted }}>
                      เฟรมการ์ดแฮนด์เมด (บาท)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100000}
                      value={draft.handmade_frame_price}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          handmade_frame_price: Number(e.target.value) || 0,
                        }))
                      }
                      className="w-full rounded-xl px-3.5 py-2 font-mono text-sm tabular-nums outline-none"
                      style={{ backgroundColor: pal.surface }}
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium mb-1" style={{ color: pal.muted }}>
                      ของตกแต่ง DIY/ชิ้น (บาท)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100000}
                      value={draft.charm_addon_price}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          charm_addon_price: Number(e.target.value) || 0,
                        }))
                      }
                      className="w-full rounded-xl px-3.5 py-2 font-mono text-sm tabular-nums outline-none"
                      style={{ backgroundColor: pal.surface }}
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium mb-1" style={{ color: pal.muted }}>
                      ค่าจัดส่งเหมาจ่าย (บาท)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100000}
                      value={draft.shipping_fee}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          shipping_fee: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="w-full rounded-xl px-3.5 py-2 font-mono text-sm tabular-nums outline-none"
                      style={{ backgroundColor: pal.surface }}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1.5" style={{ color: pal.muted }}>
                    เบอร์ / เลข PromptPay
                  </label>
                  <input
                    type="text"
                    maxLength={40}
                    value={draft.promptpay_id}
                    onChange={(e) => setDraft((prev) => ({ ...prev, promptpay_id: e.target.value }))}
                    placeholder="0918372195"
                    className="w-full rounded-xl px-4 py-2.5 font-mono text-sm outline-none"
                    style={{ backgroundColor: pal.surface }}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1.5" style={{ color: pal.muted }}>
                    ชื่อบัญชีผู้รับ (สำหรับตรวจสลิป AI)
                  </label>
                  <input
                    type="text"
                    maxLength={120}
                    value={draft.receiver_name}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, receiver_name: e.target.value }))
                    }
                    placeholder="ชื่อ-นามสกุล บนสลิป"
                    className="w-full rounded-xl px-4 py-2.5 text-sm outline-none"
                    style={{ backgroundColor: pal.surface }}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1.5" style={{ color: pal.muted }}>
                    รูป QR กำหนดเอง (ไม่บังคับ)
                  </label>
                  <input
                    ref={qrInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleQrUpload(f);
                      e.target.value = '';
                    }}
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => qrInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium"
                      style={{ backgroundColor: pal.surface }}
                    >
                      <Upload className="h-3.5 w-3.5" />
                      <span>{draft.custom_qr_url ? 'เปลี่ยนรูป QR' : 'อัปโหลด QR'}</span>
                    </button>
                    {draft.custom_qr_url && (
                      <button
                        type="button"
                        onClick={() => setDraft((prev) => ({ ...prev, custom_qr_url: '' }))}
                        className="text-xs text-red-600 hover:underline"
                      >
                        ใช้ QR อัตโนมัติ
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1.5" style={{ color: pal.muted }}>
                    ลิงก์ติดต่อร้าน / Artist Collab (LINE หรือ IG URL)
                  </label>
                  <input
                    type="url"
                    maxLength={240}
                    value={draft.contact_url ?? ''}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, contact_url: e.target.value }))
                    }
                    placeholder="https://line.me/R/ti/p/@c1629 หรือ https://instagram.com/..."
                    className="w-full rounded-xl px-4 py-2.5 text-sm outline-none"
                    style={{ backgroundColor: pal.surface }}
                  />
                  <p className="mt-1 text-[11px]" style={{ color: pal.muted }}>
                    ผู้ช่วยถามไวตอบไวจะแชร์ลิงก์นี้เมื่อมีลูกค้าหรือศิลปินต้องการติดต่อเจ้าของร้านโดยตรง
                  </p>
                </div>

                <div className="pt-3 space-y-3" style={{ borderTop: `1px solid ${pal.border}` }}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold">
                        เรื่องราวแบรนด์ &amp; โน้ตจากเจ้าของร้าน (Our Story &amp; Founder Note)
                      </p>
                      <p className="mt-0.5 text-[11px]" style={{ color: pal.muted }}>
                        แสดงในหน้า ✨ About c16.29, ใบเสร็จหลังชำระเงิน และน้ำเสียงของผู้ช่วยถามไวตอบไว
                      </p>
                    </div>

                    <div
                      className="inline-flex items-center gap-1 rounded-xl bg-white p-1 shrink-0"
                      style={{ border: `1px solid ${pal.border}` }}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({ ...prev, show_about_button: false }))
                        }
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all whitespace-nowrap ${
                          draft.show_about_button !== true
                            ? 'bg-[#24211F] text-white shadow-2xs'
                            : 'opacity-65 hover:opacity-100'
                        }`}
                      >
                        ซ่อนปุ่ม About
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({ ...prev, show_about_button: true }))
                        }
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all whitespace-nowrap ${
                          draft.show_about_button === true
                            ? 'bg-emerald-700 text-white shadow-2xs'
                            : 'opacity-65 hover:opacity-100'
                        }`}
                      >
                        โชว์ปุ่ม About
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium mb-1.5" style={{ color: pal.muted }}>
                      ชื่อและลายเซ็นเจ้าของร้าน (Founder Signature Name)
                    </label>
                    <input
                      type="text"
                      maxLength={100}
                      value={draft.founder_name ?? ''}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, founder_name: e.target.value }))
                      }
                      placeholder="Chali | Founder of c16.29"
                      className="w-full rounded-xl px-4 py-2.5 text-sm outline-none"
                      style={{ backgroundColor: pal.surface }}
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-medium" style={{ color: pal.muted }}>
                        เรื่องราวของแบรนด์ (Brand Story · About c16.29)
                      </label>
                      <span className="font-mono text-[10px] tabular-nums" style={{ color: pal.muted }}>
                        {(draft.brand_story ?? '').length}/1000
                      </span>
                    </div>
                    <textarea
                      rows={4}
                      maxLength={1000}
                      value={draft.brand_story ?? ''}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, brand_story: e.target.value }))
                      }
                      placeholder="เล่าความหมายของ c16.29 และความตั้งใจในทุกชิ้นงาน..."
                      className="w-full rounded-xl px-4 py-2.5 text-sm leading-relaxed outline-none resize-y"
                      style={{ backgroundColor: pal.surface }}
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-medium" style={{ color: pal.muted }}>
                        โน้ตขอบคุณหลังชำระเงิน (Checkout Thank-You Note)
                      </label>
                      <span className="font-mono text-[10px] tabular-nums" style={{ color: pal.muted }}>
                        {(draft.thank_you_note ?? '').length}/500
                      </span>
                    </div>
                    <textarea
                      rows={3}
                      maxLength={500}
                      value={draft.thank_you_note ?? ''}
                      onChange={(e) =>
                        setDraft((prev) => ({ ...prev, thank_you_note: e.target.value }))
                      }
                      placeholder="ข้อความขอบคุณลูกค้าหลังโอนเงินและตรวจสลิปสำเร็จ..."
                      className="w-full rounded-xl px-4 py-2.5 text-sm leading-relaxed outline-none resize-y"
                      style={{ backgroundColor: pal.surface }}
                    />
                  </div>
                </div>

                <div className="pt-2 space-y-2">
                  <button
                    type="button"
                    disabled={savingConfig || !canWriteFirestore}
                    onClick={handleSaveConfig}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-45"
                    style={{ backgroundColor: pal.cardBg }}
                  >
                    {savingConfig ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4" />
                    )}
                    <span>บันทึกการตั้งค่า</span>
                  </button>
                  {configMsg && (
                    <p className="text-center text-xs font-medium" style={{ color: pal.muted }}>
                      {configMsg}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: CREATED CARDS */}
        {tab === 'cards' && (
          <div className="space-y-5">
            {/* Quick Create Card Row */}
            <div
              className="flex flex-wrap items-center gap-3 rounded-2xl bg-white p-4"
              style={{ border: `1px solid ${pal.border}` }}
            >
              <input
                type="text"
                autoCapitalize="characters"
                spellCheck={false}
                maxLength={4}
                value={newCode}
                onChange={(e) => setNewCode(sanitizeStrictNewPin(e.target.value))}
                placeholder="รหัสเช่น K7A4 (ว่าง=สุ่ม)"
                className="w-48 rounded-xl px-3.5 py-2 font-mono text-sm uppercase tabular-nums outline-none"
                style={{ backgroundColor: pal.surface }}
              />
              <select
                value={newEdition}
                onChange={(e) => setNewEdition(e.target.value as FestivalId)}
                className="rounded-xl px-3.5 py-2 text-sm outline-none"
                style={{ backgroundColor: pal.surface }}
              >
                {SINGLE_CARD_EDITIONS.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.nameTh}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={creatingCard || !canWriteFirestore}
                onClick={handleCreateCard}
                className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-medium text-white disabled:opacity-45"
                style={{ backgroundColor: pal.cardBg }}
              >
                {creatingCard ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
                <span>สร้างการ์ด</span>
              </button>
              <button
                type="button"
                disabled={exportingKey === 'batch_tags'}
                onClick={handleDownloadBatchTags}
                className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium transition-opacity hover:opacity-85 disabled:opacity-45"
                style={{ backgroundColor: pal.surface, color: pal.ink, border: `1px solid ${pal.border}` }}
              >
                {exportingKey === 'batch_tags' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Printer className="h-3.5 w-3.5" />
                )}
                <span>โหลดไฟล์แม่แบบป้ายแท็กแบบเขียนรหัส (Batch Print PNG)</span>
              </button>
              <button
                type="button"
                disabled={loadingCards || !canWriteFirestore}
                onClick={loadCards}
                aria-label="รีเฟรช"
                className="ml-auto flex h-9 w-9 items-center justify-center rounded-xl hover:bg-black/5"
              >
                <RefreshCw className={`h-4 w-4 ${loadingCards ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {cardsError && <p className="text-xs font-medium text-red-600">{cardsError}</p>}

            {/* Table */}
            <div
              className="overflow-x-auto rounded-2xl bg-white"
              style={{ border: `1px solid ${pal.border}` }}
            >
              <table className="w-full text-left text-sm">
                <thead style={{ borderBottom: `1px solid ${pal.border}`, color: pal.muted }}>
                  <tr className="text-xs">
                    <th className="px-5 py-3.5 font-medium">รหัส</th>
                    <th className="px-5 py-3.5 font-medium">เทศกาล</th>
                    <th className="px-5 py-3.5 font-medium">สถานะ</th>
                    <th className="px-5 py-3.5 font-medium">ผู้รับ</th>
                    <th className="px-5 py-3.5 font-medium text-right">จัดการ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/5">
                  {cards.length === 0 && !loadingCards && (
                    <tr>
                      <td colSpan={5} className="px-5 py-10 text-center text-xs" style={{ color: pal.muted }}>
                        ยังไม่มีการ์ดที่สร้างไว้
                      </td>
                    </tr>
                  )}
                  {cards.map((c) => {
                    const fest = getFestival(c.edition);
                    const copied = copiedCode === c.code;
                    return (
                      <tr key={c.code} className="hover:bg-black/[0.015]">
                        <td className="px-5 py-3.5 font-mono font-semibold tabular-nums">
                          <span>#{c.code}</span>
                          {c.edition_serial && (
                            <span
                              className="ml-2 inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-semibold"
                              style={{ backgroundColor: pal.surface, color: pal.ink }}
                            >
                              {c.edition_serial}
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-3.5">{fest.nameTh}</td>
                        <td className="px-5 py-3.5 text-xs font-medium">
                          {c.is_completed ? (
                            <span className="text-emerald-700">เสร็จสมบูรณ์</span>
                          ) : (
                            <span className="text-amber-700">รอตกแต่ง</span>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-xs" style={{ color: pal.muted }}>
                          {c.recipient_name || '—'}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard
                                  .writeText(buildCardShareUrl(c.code))
                                  .catch(() => {});
                                setCopiedCode(c.code);
                                window.setTimeout(() => setCopiedCode(null), 1500);
                              }}
                              aria-label="คัดลอกลิงก์"
                              className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-black/5"
                            >
                              {copied ? (
                                <Check className="h-3.5 w-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenCard(c.code)}
                              aria-label="เปิดการ์ด"
                              className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-black/5"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteCard(c.code)}
                              aria-label="ลบการ์ด"
                              className="flex h-8 w-8 items-center justify-center rounded-lg text-neutral-400 hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: PHYSICAL & GIFT FULFILLMENT ORDERS */}
        {tab === 'tshirt' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Package className="h-5 w-5" style={{ color: pal.cardBg }} />
                <h2 className="font-display text-xl font-semibold">
                  ออเดอร์จัดส่งสินค้า ({teeOrderGroups.length})
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={exportingKey === 'batch_tags'}
                  onClick={handleDownloadBatchTags}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-medium transition-opacity hover:opacity-85 disabled:opacity-45"
                  style={{ border: `1px solid ${pal.border}`, color: pal.ink }}
                >
                  {exportingKey === 'batch_tags' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Printer className="h-3.5 w-3.5" />
                  )}
                  <span>โหลดไฟล์แม่แบบป้ายแท็กแบบเขียนรหัส (Batch Print PNG)</span>
                </button>
                <button
                  type="button"
                  disabled={loadingCards || !canWriteFirestore}
                  onClick={loadCards}
                  aria-label="รีเฟรช"
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-white hover:bg-black/5"
                  style={{ border: `1px solid ${pal.border}` }}
                >
                  <RefreshCw className={`h-4 w-4 ${loadingCards ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>

            {cardsError && <p className="text-xs font-medium text-red-600">{cardsError}</p>}

            {teeOrderGroups.length === 0 && !loadingCards ? (
              <div
                className="rounded-3xl bg-white px-6 py-14 text-center text-sm"
                style={{ border: `1px solid ${pal.border}`, color: pal.muted }}
              >
                ยังไม่มีออเดอร์จัดส่งสินค้า
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {teeOrderGroups.map((group) => {
                  if (group.kind === 'couple') {
                    const pair = [group.first, group.second] as const;
                    const shipping = group.first.shipping_info || group.second.shipping_info;
                    return (
                      <div
                        key={group.id}
                        className="flex flex-col gap-4 rounded-3xl bg-white p-5 lg:col-span-2"
                        style={{ border: `1px solid ${pal.border}` }}
                      >
                        {/* Top Header with Couple Badge, Both PINs & Both Sizes */}
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className="rounded-lg px-2.5 py-1 text-[11px] font-semibold text-white"
                              style={{ backgroundColor: pal.accent }}
                            >
                              แพ็คคู่ 2 ตัว
                            </span>
                            <span className="font-mono text-sm font-semibold tabular-nums">
                              #{group.first.code} &amp; #{group.second.code}
                            </span>
                            <span
                              className="rounded-lg px-2 py-0.5 text-[11px] font-medium"
                              style={{ backgroundColor: pal.surface }}
                            >
                              ตัวที่ 1: {group.first.shirt_size || 'M'} · ตัวที่ 2:{' '}
                              {group.second.shirt_size || 'L'}
                            </span>
                          </div>
                          <span className="text-[11px] font-medium" style={{ color: pal.muted }}>
                            เสร็จ {pair.filter((p) => p.is_completed).length}/2 ใบ
                          </span>
                        </div>

                        {/* Shared Shipping Details */}
                        <div
                          className="rounded-xl p-3 text-xs space-y-1"
                          style={{ backgroundColor: pal.surface }}
                        >
                          <p className="font-semibold">
                            {shipping?.name || 'ยังไม่ระบุชื่อผู้รับพัสดุ'}
                            {shipping?.phone ? ` · ${shipping.phone}` : ''}
                          </p>
                          <p className="leading-relaxed whitespace-pre-line" style={{ color: pal.muted }}>
                            {shipping?.address || 'ไม่มีข้อมูลที่อยู่จัดส่ง'}
                          </p>
                          {typeof pair[0]?.total_paid === 'number' && (
                            <p className="font-mono text-[11px] tabular-nums" style={{ color: pal.muted }}>
                              ยอดชำระ ฿{pair[0].total_paid}
                              {typeof pair[0].shipping_fee === 'number'
                                ? ` (ค่าจัดส่ง ฿${pair[0].shipping_fee})`
                                : ''}
                            </p>
                          )}
                        </div>

                        {/* Dual Shirts Fulfillment Grid */}
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                          {pair.map((c, idx) => {
                            const fest = getFestival(c.edition);
                            const pngBusy = exportingKey === `png_${c.code}`;
                            const printBusy = exportingKey === `print_${c.code}`;
                            const dlBusy = exportingKey === `download_${c.code}`;
                            return (
                              <div
                                key={c.code}
                                className="flex items-start gap-3.5 rounded-2xl p-3.5"
                                style={{
                                  backgroundColor: `${pal.surface}77`,
                                  border: `1px solid ${pal.border}`,
                                }}
                              >
                                <div className="shrink-0 rounded-xl bg-white p-1.5">
                                  <WhiteTeeMockup
                                    ref={(el) => {
                                      teeBearRefs.current[c.code] = el;
                                    }}
                                    festival={fest}
                                    teeStyle={c.tee_style}
                                    editionYear={c.tee_edition_year}
                                    customization={c.bear_customization}
                                    pinCode={c.code}
                                    size={112}
                                  />
                                </div>
                                <div className="min-w-0 flex-1 space-y-2.5">
                                  <div className="flex flex-wrap items-center justify-between gap-1">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <span className="font-mono text-xs font-bold">
                                        ตัวที่ {idx + 1} · PIN {c.code}
                                      </span>
                                      {c.edition_serial && (
                                        <span
                                          className="rounded-md bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums"
                                          style={{ border: `1px solid ${pal.border}`, color: pal.ink }}
                                        >
                                          EDITION {c.edition_serial}
                                        </span>
                                      )}
                                    </div>
                                    <span
                                      className={`text-[10px] font-medium ${
                                        c.is_completed ? 'text-emerald-700' : 'text-amber-700'
                                      }`}
                                    >
                                      {c.is_completed ? 'เสร็จสมบูรณ์' : 'รอตกแต่ง'}
                                    </span>
                                  </div>
                                  <p className="text-[11px]" style={{ color: pal.muted }}>
                                    {c.tee_style === 'annual'
                                      ? `ลายรุ่นปี ${c.tee_edition_year ?? '2026'}`
                                      : 'ลายหมีแต่งเอง'}{' '}
                                    · ไซส์ {c.shirt_size || 'M'}
                                  </p>
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <button
                                      type="button"
                                      disabled={Boolean(exportingKey)}
                                      onClick={() => handleDownloadTransparentPng(c)}
                                      className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                                      style={{ backgroundColor: pal.cardBg }}
                                    >
                                      {pngBusy ? (
                                        <Loader2 className="h-3 w-3 animate-spin" />
                                      ) : (
                                        <Download className="h-3 w-3" />
                                      )}
                                      <span>โหลดลายตัวที่ {idx + 1} (PNG)</span>
                                    </button>
                                    {c.has_keychain_addon && (
                                      <button
                                        type="button"
                                        disabled={Boolean(exportingKey)}
                                        onClick={() => handleDownloadKeychainTag(c)}
                                        className="inline-flex items-center gap-1 rounded-xl bg-[#263447] px-2.5 py-1.5 text-[11px] font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                                      >
                                        {exportingKey === `ktag_${c.code}` ? (
                                          <Loader2 className="h-3 w-3 animate-spin" />
                                        ) : (
                                          <Download className="h-3 w-3" />
                                        )}
                                        <span>แท็กพวงกุญแจ</span>
                                      </button>
                                    )}
                                    {c.has_sticker_addon && (
                                      <button
                                        type="button"
                                        disabled={Boolean(exportingKey)}
                                        onClick={() => handleDownloadStickerSheetPng(c)}
                                        className="inline-flex items-center gap-1 rounded-xl bg-[#43383F] px-2.5 py-1.5 text-[11px] font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                                      >
                                        {exportingKey === `sticker_${c.code}` ? (
                                          <Loader2 className="h-3 w-3 animate-spin" />
                                        ) : (
                                          <Download className="h-3 w-3" />
                                        )}
                                        <span>โหลดไฟล์พิมพ์สติ๊กเกอร์ (High-Res PNG)</span>
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      disabled={Boolean(exportingKey)}
                                      onClick={() => handleBoxInsert(c, 'print')}
                                      className="inline-flex items-center gap-1 rounded-xl bg-white px-2.5 py-1.5 text-[11px] font-medium hover:bg-black/5 disabled:opacity-50"
                                      style={{ border: `1px solid ${pal.border}` }}
                                    >
                                      {printBusy ? (
                                        <Loader2 className="h-3 w-3 animate-spin" />
                                      ) : (
                                        <Printer className="h-3 w-3" />
                                      )}
                                      <span>พิมพ์การ์ด</span>
                                    </button>
                                    <button
                                      type="button"
                                      disabled={Boolean(exportingKey)}
                                      onClick={() => handleBoxInsert(c, 'download')}
                                      title={`บันทึกการ์ดบาร์โค้ดตัวที่ ${idx + 1}`}
                                      aria-label={`บันทึกการ์ดบาร์โค้ดตัวที่ ${idx + 1}`}
                                      className="flex h-7 w-7 items-center justify-center rounded-lg bg-white hover:bg-black/5 disabled:opacity-50"
                                      style={{ border: `1px solid ${pal.border}` }}
                                    >
                                      {dlBusy ? (
                                        <Loader2 className="h-3 w-3 animate-spin" />
                                      ) : (
                                        <Download className="h-3 w-3" />
                                      )}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => onOpenCard(c.code)}
                                      title="เปิดการ์ด"
                                      aria-label="เปิดการ์ด"
                                      className="flex h-7 w-7 items-center justify-center rounded-lg hover:bg-black/5"
                                    >
                                      <ExternalLink className="h-3 w-3" />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  }

                  const c = group.card;
                  const fest = getFestival(c.edition);
                  const pngBusy = exportingKey === `png_${c.code}`;
                  const ktagBusy = exportingKey === `ktag_${c.code}`;
                  const plushBusy = exportingKey === `plush_${c.code}`;
                  const stickerBusy = exportingKey === `sticker_${c.code}`;
                  const blueprintBusy = exportingKey === `blueprint_${c.code}`;
                  const printBusy = exportingKey === `print_${c.code}`;
                  const dlBusy = exportingKey === `download_${c.code}`;
                  const isStickerPack = c.edition === 'sticker_pack';
                  const isKeychainOnly = c.edition === 'limited_keychain';
                  const isPlushBear =
                    c.edition === 'plush_bear' || c.product_type === 'annual_plush_bear';
                  const isHandmadeFrame =
                    c.edition === 'handmade_frame' || Boolean(c.frame_style);
                  const frameLayout = isHandmadeFrame
                    ? c.frame_charm_layout && c.frame_charm_layout.length > 0
                      ? c.frame_charm_layout
                      : buildDefaultLayoutFromCharmsMap(c.frame_charms)
                    : [];
                  const isPhysicalPrimary =
                    c.edition === 'limited_tee' ||
                    c.edition === 'couple_tee' ||
                    c.edition === 'keyboard_bag' ||
                    isKeychainOnly ||
                    isPlushBear ||
                    isStickerPack ||
                    isHandmadeFrame;
                  const isDigitalWithKeychain = Boolean(c.has_keychain_addon) && !isPhysicalPrimary;
                  const isDigitalWithSticker =
                    Boolean(c.has_sticker_addon) && !isPhysicalPrimary && !c.has_keychain_addon;
                  const showKeychainTagBtn =
                    isKeychainOnly ||
                    c.edition === 'keyboard_bag' ||
                    isHandmadeFrame ||
                    Boolean(c.has_keychain_addon);
                  const showStickerPngBtn = isStickerPack || Boolean(c.has_sticker_addon);
                  const showScreenTeePngBtn =
                    c.edition === 'limited_tee' ||
                    c.edition === 'couple_tee' ||
                    c.edition === 'keyboard_bag' ||
                    (!isPhysicalPrimary &&
                      !isDigitalWithKeychain &&
                      !isDigitalWithSticker &&
                      Boolean(c.is_tshirt_order));

                  return (
                    <div
                      key={c.code}
                      className="flex flex-col gap-4 rounded-3xl bg-white p-5 sm:flex-row sm:items-start"
                      style={{ border: `1px solid ${pal.border}` }}
                    >
                      {/* Offscreen clean sticker bear SVG when sticker add-on is paired with bag/keychain/plush/tee */}
                      {c.has_sticker_addon && !isDigitalWithSticker && (
                        <div
                          className="pointer-events-none fixed -left-[9999px] top-0 opacity-0"
                          aria-hidden="true"
                        >
                          {(c.sticker_style ?? (c.bear_customization ? 'custom' : 'annual')) ===
                          'custom' ? (
                            <BearMascot
                              ref={(el) => {
                                stickerBearRefs.current[c.code] = el;
                              }}
                              festival={getFestival('sticker_pack')}
                              outfit={c.bear_customization}
                              chestPin={c.code}
                              size={320}
                            />
                          ) : (
                            <AnnualStickerBearSvg
                              ref={(el) => {
                                stickerBearRefs.current[c.code] = el;
                              }}
                              year={c.sticker_year ?? '2026'}
                              pinCode={c.code}
                              width={260}
                              height={280}
                            />
                          )}
                        </div>
                      )}

                      {/* Live White Tee, Canvas Bag, Plush Bear, Keychain, Sticker Sheet, or Handmade Frame Mockup */}
                      <div
                        className="flex shrink-0 items-center justify-center self-center rounded-2xl p-2 sm:self-start"
                        style={{ backgroundColor: pal.surface }}
                      >
                        {c.edition === 'keyboard_bag' ? (
                          <CanvasBagMockup
                            ref={(el) => {
                              teeBearRefs.current[c.code] = el;
                            }}
                            editionYear={c.bag_edition_year ?? '2026'}
                            size={152}
                          />
                        ) : isPlushBear ? (
                          <PlushBearMockup
                            ref={(el) => {
                              teeBearRefs.current[c.code] = el;
                            }}
                            editionYear={c.bear_edition_year ?? '2026'}
                            pinCode={c.code}
                            size={132}
                          />
                        ) : isHandmadeFrame ? (
                          <div className="flex flex-col items-center gap-1.5">
                            <div className="relative">
                              <HandmadeFrameMockup
                                ref={(el) => {
                                  teeBearRefs.current[c.code] = el;
                                }}
                                frameStyle={c.frame_style ?? 'clear_minimal'}
                                frameCharms={c.frame_charms}
                                frameCharmLayout={frameLayout}
                                frameInitial={c.frame_initial}
                                pinCode={c.code}
                                showSafeZoneGuide
                                showPlacementNumbers
                                size={134}
                              />
                              <button
                                type="button"
                                onClick={() => setBlueprintCard(c)}
                                aria-label="ขยายดูตำแหน่งวางชาร์ม"
                                title="ขยายดูตำแหน่งวางชาร์ม"
                                className="absolute right-0.5 top-0.5 flex h-7 w-7 items-center justify-center rounded-full bg-white/95 shadow-xs transition-transform hover:scale-105"
                                style={{ border: `1px solid ${pal.border}`, color: pal.ink }}
                              >
                                <ZoomIn className="h-3.5 w-3.5" />
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() => setBlueprintCard(c)}
                              className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-1 text-[10px] font-medium hover:bg-black/5"
                              style={{ border: `1px solid ${pal.border}`, color: pal.ink }}
                            >
                              <ZoomIn className="h-3 w-3" />
                              <span>ดูแบบวางขนาดใหญ่</span>
                            </button>
                          </div>
                        ) : isStickerPack || isDigitalWithSticker ? (
                          <StickerSheetMockup
                            ref={(el) => {
                              stickerBearRefs.current[c.code] = el;
                              teeBearRefs.current[c.code] = el;
                            }}
                            stickerStyle={
                              c.sticker_style ?? (c.bear_customization ? 'custom' : 'annual')
                            }
                            editionYear={c.sticker_year ?? c.bag_edition_year ?? '2026'}
                            customization={c.bear_customization}
                            pinCode={c.code}
                            size={104}
                          />
                        ) : isKeychainOnly || isDigitalWithKeychain ? (
                          <KeychainMockup
                            ref={(el) => {
                              teeBearRefs.current[c.code] = el;
                            }}
                            editionYear={c.keychain_year ?? '2026'}
                            pinCode={c.code}
                            size={128}
                          />
                        ) : (
                          <WhiteTeeMockup
                            ref={(el) => {
                              teeBearRefs.current[c.code] = el;
                            }}
                            festival={fest}
                            teeStyle={c.tee_style}
                            editionYear={c.tee_edition_year}
                            customization={c.bear_customization}
                            pinCode={c.code}
                            size={136}
                          />
                        )}
                      </div>

                      {/* Order Info + Fulfillment Actions */}
                      <div className="min-w-0 flex-1 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className="rounded-lg px-2.5 py-1 font-mono text-sm font-bold tracking-wider tabular-nums text-white"
                              style={{ backgroundColor: pal.cardBg }}
                            >
                              PIN: {c.code}
                            </span>
                            {c.edition_serial && (
                              <span
                                className="rounded-lg px-2.5 py-1 font-mono text-xs font-bold tabular-nums"
                                style={{
                                  backgroundColor: '#FFFDF8',
                                  border: `1.5px solid ${pal.ink}`,
                                  color: pal.ink,
                                }}
                              >
                                EDITION {c.edition_serial}
                              </span>
                            )}
                            {c.addon_serial && (
                              <span
                                className="rounded-lg px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums"
                                style={{ backgroundColor: pal.surface, color: pal.ink }}
                              >
                                Add-On: {c.addon_serial}
                              </span>
                            )}
                            {(c.is_couple_tee || c.edition === 'couple_tee') && (
                              <span
                                className="rounded-lg px-2 py-0.5 text-[10px] font-semibold text-white"
                                style={{ backgroundColor: pal.accent }}
                              >
                                แพ็คคู่{c.pair_code ? ` · คู่ #${c.pair_code}` : ''}
                              </span>
                            )}
                            <span
                              className="rounded-lg px-2 py-0.5 text-[11px] font-semibold"
                              style={{ backgroundColor: pal.surface }}
                            >
                              {c.edition === 'keyboard_bag'
                                ? `กระเป๋าขาว · รุ่นปี ${c.bag_edition_year ?? '2026'}`
                                : isPlushBear
                                  ? `ตุ๊กตาหมี · รุ่นปี ${c.bear_edition_year ?? '2026'}`
                                  : isHandmadeFrame
                                    ? `เฟรมการ์ด DIY · ${getFrameStyleLabel(c.frame_style)}`
                                    : isStickerPack
                                      ? c.sticker_style === 'custom'
                                        ? 'สติ๊กเกอร์ PVC · Custom Bear'
                                        : `สติ๊กเกอร์ PVC · รุ่นปี ${c.sticker_year ?? '2026'}`
                                      : isKeychainOnly
                                        ? `พวงกุญแจหมี · รุ่นปี ${c.keychain_year ?? '2026'}`
                                        : isDigitalWithKeychain || isDigitalWithSticker
                                          ? `การ์ด ${fest.nameTh}`
                                          : `${
                                              c.tee_style === 'annual'
                                                ? `เสื้อรุ่นปี ${c.tee_edition_year ?? '2026'}`
                                                : 'เสื้อแต่งลายเอง'
                                            } · ไซส์ ${c.shirt_size || 'M'}`}
                            </span>
                            {c.has_keychain_addon && (
                              <span className="rounded-lg bg-[#263447] px-2 py-0.5 text-[10px] font-semibold text-[#E8C984]">
                                + พวงกุญแจรุ่น {c.keychain_year ?? '2026'}
                              </span>
                            )}
                            {c.has_sticker_addon && (
                              <span className="rounded-lg bg-[#43383F] px-2 py-0.5 text-[10px] font-semibold text-[#F3C7D5]">
                                + สติ๊กเกอร์กันน้ำ
                              </span>
                            )}
                          </div>
                          <span
                            className={`text-[11px] font-medium ${
                              c.is_completed ? 'text-emerald-700' : 'text-amber-700'
                            }`}
                          >
                            {c.is_completed ? 'เสร็จสมบูรณ์' : 'รอตกแต่ง'}
                          </span>
                        </div>

                        {/* Itemized Handmade DIY Charms Spec Sheet + Numbered Placement Coordinates */}
                        {isHandmadeFrame && (
                          <div
                            className="rounded-xl p-3 text-xs space-y-2.5"
                            style={{
                              backgroundColor: '#FAF5EE',
                              border: `1px solid ${pal.border}`,
                            }}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="font-semibold text-[11px]" style={{ color: pal.ink }}>
                                รายละเอียดประกอบเฟรมแฮนด์เมด ({getFrameStyleLabel(c.frame_style)})
                              </p>
                              {frameLayout.length > 0 && (
                                <span
                                  className="rounded-md bg-white px-2 py-0.5 font-mono text-[10px] font-semibold"
                                  style={{ border: `1px solid ${pal.border}`, color: pal.ink }}
                                >
                                  {c.frame_charm_layout && c.frame_charm_layout.length > 0
                                    ? `ลูกค้าวางเอง ${frameLayout.length} ตำแหน่ง`
                                    : `ตำแหน่งมาตรฐาน ${frameLayout.length} ชิ้น`}
                                </span>
                              )}
                            </div>

                            {c.frame_charms &&
                            Object.values(c.frame_charms).some((v) => (v ?? 0) > 0) ? (
                              <ul className="space-y-0.5 text-[11px]" style={{ color: pal.muted }}>
                                {FRAME_CHARM_OPTIONS.map((opt) => {
                                  const qty = c.frame_charms?.[opt.id] ?? 0;
                                  if (qty <= 0) return null;
                                  return (
                                    <li key={opt.id} className="flex items-center justify-between gap-2">
                                      <span>
                                        • {opt.labelTh}
                                        {opt.id === 'letter_initial' && c.frame_initial
                                          ? ` (ตัวอักษร "${c.frame_initial}")`
                                          : ''}
                                      </span>
                                      <span className="font-mono font-semibold tabular-nums" style={{ color: pal.ink }}>
                                        ×{qty}
                                      </span>
                                    </li>
                                  );
                                })}
                              </ul>
                            ) : (
                              <p className="text-[11px]" style={{ color: pal.muted }}>
                                {formatFrameCharmsSummary(c.frame_charms, c.frame_initial)}
                              </p>
                            )}

                            {frameLayout.length > 0 && (
                              <div
                                className="pt-2 space-y-1.5"
                                style={{ borderTop: `1px dashed ${pal.border}` }}
                              >
                                <p className="text-[10px] font-semibold" style={{ color: pal.ink }}>
                                  จุดติดชาร์มตามแบบลูกค้า (อ้างอิงหมายเลข #1–#{frameLayout.length} ในภาพ):
                                </p>
                                <div className="grid gap-1 sm:grid-cols-2">
                                  {frameLayout.map((charm, idx) => (
                                    <div
                                      key={charm.id || `${charm.type}_${idx}`}
                                      className="flex items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-1.5 text-[11px]"
                                      style={{ border: `1px solid ${pal.border}` }}
                                    >
                                      <div className="flex min-w-0 items-center gap-1.5">
                                        <span
                                          className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full font-mono text-[9px] font-bold text-white"
                                          style={{ backgroundColor: pal.ink }}
                                        >
                                          {idx + 1}
                                        </span>
                                        <span className="truncate font-medium" style={{ color: pal.ink }}>
                                          {getCharmLabelTh(charm.type)}
                                          {charm.type === 'letter_initial' && c.frame_initial
                                            ? ` "${c.frame_initial}"`
                                            : ''}
                                        </span>
                                      </div>
                                      <span
                                        className="shrink-0 font-mono text-[10px]"
                                        style={{ color: pal.muted }}
                                      >
                                        {describeFrameZone(charm.x, charm.y)} ({Math.round(charm.x)},{Math.round(charm.y)})
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Shipping Address Block */}
                        <div
                          className="rounded-xl p-3 text-xs space-y-1"
                          style={{ backgroundColor: pal.surface }}
                        >
                          <p className="font-semibold">
                            {c.shipping_info?.name || 'ยังไม่ระบุชื่อผู้รับพัสดุ'}
                            {c.shipping_info?.phone ? ` · ${c.shipping_info.phone}` : ''}
                          </p>
                          <p className="leading-relaxed whitespace-pre-line" style={{ color: pal.muted }}>
                            {c.shipping_info?.address || 'ไม่มีข้อมูลที่อยู่จัดส่ง'}
                          </p>
                          {typeof c.total_paid === 'number' && (
                            <p className="font-mono text-[11px] tabular-nums" style={{ color: pal.muted }}>
                              ยอดชำระ ฿{c.total_paid}
                              {typeof c.shipping_fee === 'number'
                                ? ` (ค่าจัดส่ง ฿${c.shipping_fee})`
                                : ''}
                            </p>
                          )}
                        </div>

                        {/* 1-Click Fulfillment Exports */}
                        <div className="flex flex-wrap items-center gap-2 pt-0.5">
                          {isPlushBear && (
                            <button
                              type="button"
                              disabled={Boolean(exportingKey)}
                              onClick={() => handleDownloadPlushNeckTag(c)}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-[#263447] px-3 py-2 text-[11px] font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                            >
                              {plushBusy ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Download className="h-3.5 w-3.5" />
                              )}
                              <span>โหลดไฟล์ป้ายคล้องคอ (QR + รหัส 4 หลัก)</span>
                            </button>
                          )}

                          {isHandmadeFrame && (
                            <button
                              type="button"
                              disabled={Boolean(exportingKey)}
                              onClick={() => handleDownloadFrameBlueprint(c)}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-[#43383F] px-3 py-2 text-[11px] font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                            >
                              {blueprintBusy ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Download className="h-3.5 w-3.5" />
                              )}
                              <span>โหลดแบบวางชาร์ม (Blueprint PNG)</span>
                            </button>
                          )}

                          {showKeychainTagBtn && (
                            <button
                              type="button"
                              disabled={Boolean(exportingKey)}
                              onClick={() => handleDownloadKeychainTag(c)}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-[#263447] px-3 py-2 text-[11px] font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                            >
                              {ktagBusy ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Download className="h-3.5 w-3.5" />
                              )}
                              <span>โหลดไฟล์แท็กพวงกุญแจ (QR + รหัส 4 หลัก)</span>
                            </button>
                          )}

                          {showStickerPngBtn && (
                            <button
                              type="button"
                              disabled={Boolean(exportingKey)}
                              onClick={() => handleDownloadStickerSheetPng(c)}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-[#43383F] px-3 py-2 text-[11px] font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                            >
                              {stickerBusy ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Download className="h-3.5 w-3.5" />
                              )}
                              <span>โหลดไฟล์พิมพ์สติ๊กเกอร์ (High-Res PNG)</span>
                            </button>
                          )}

                          {showScreenTeePngBtn && (
                            <button
                              type="button"
                              disabled={Boolean(exportingKey)}
                              onClick={() => handleDownloadTransparentPng(c)}
                              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-[11px] font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                              style={{ backgroundColor: pal.cardBg }}
                            >
                              {pngBusy ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Download className="h-3.5 w-3.5" />
                              )}
                              <span>โหลดไฟล์สกรีน (Transparent PNG)</span>
                            </button>
                          )}

                          <button
                            type="button"
                            disabled={Boolean(exportingKey)}
                            onClick={() => handleBoxInsert(c, 'print')}
                            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-[11px] font-medium transition-colors hover:bg-black/5 disabled:opacity-50"
                            style={{ border: `1px solid ${pal.border}` }}
                          >
                            {printBusy ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Printer className="h-3.5 w-3.5" />
                            )}
                            <span>พิมพ์การ์ดบาร์โค้ดใส่กล่อง</span>
                          </button>

                          <button
                            type="button"
                            disabled={Boolean(exportingKey)}
                            onClick={() => handleBoxInsert(c, 'download')}
                            title="บันทึกการ์ดบาร์โค้ด PNG"
                            aria-label="บันทึกการ์ดบาร์โค้ด PNG"
                            className="flex h-8 w-8 items-center justify-center rounded-xl hover:bg-black/5 disabled:opacity-50"
                            style={{ border: `1px solid ${pal.border}` }}
                          >
                            {dlBusy ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Download className="h-3.5 w-3.5" />
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => onOpenCard(c.code)}
                            title="เปิดการ์ด"
                            aria-label="เปิดการ์ด"
                            className="ml-auto flex h-8 w-8 items-center justify-center rounded-xl hover:bg-black/5"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: INTERACTIVE CARD PLAYGROUND (PREVIEW ALL EDITIONS) */}
        {tab === 'preview' && (
          <div className="space-y-6">
            <div
              className="rounded-3xl bg-white p-6 space-y-4"
              style={{ border: `1px solid ${pal.border}` }}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-semibold">
                    ทดลองเล่นการ์ดทุกแบบ (Admin Playground)
                  </h2>
                  <p className="text-xs mt-0.5" style={{ color: pal.muted }}>
                    สลับดูได้ทั้งมุมมองผู้รับเปิดการ์ด และมุมมองผู้ส่งหลังชำระเงินเสร็จ (กรอกข้อมูล &amp; สร้างลิงก์ส่งเพื่อน) · ไม่บันทึกข้อมูลลงฐานข้อมูลค่ะ
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Role Switcher: Receiver vs Post-Purchase Sender */}
                  <div
                    className="inline-flex items-center gap-1 rounded-xl p-1 shrink-0"
                    style={{ backgroundColor: pal.surface, border: `1px solid ${pal.border}` }}
                  >
                    <button
                      type="button"
                      onClick={() => setPreviewRole('receiver')}
                      className={`rounded-lg px-3 py-1.5 text-[11px] font-semibold transition-all whitespace-nowrap ${
                        previewRole === 'receiver' ? 'bg-white shadow-2xs' : 'opacity-65 hover:opacity-100'
                      }`}
                    >
                      มุมมองผู้รับ (เปิดการ์ด)
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewRole('sender')}
                      className={`rounded-lg px-3 py-1.5 text-[11px] font-semibold transition-all whitespace-nowrap ${
                        previewRole === 'sender' ? 'bg-white shadow-2xs' : 'opacity-65 hover:opacity-100'
                      }`}
                    >
                      มุมมองผู้ส่ง (หลังซื้อ / ส่งลิงก์)
                    </button>
                  </div>

                  {previewRole === 'receiver' && (
                    <div
                      className="inline-flex items-center gap-1 rounded-xl p-1 shrink-0"
                      style={{ backgroundColor: pal.surface, border: `1px solid ${pal.border}` }}
                    >
                      <button
                        type="button"
                        onClick={() => setTimeCapsuleLockedPreview(false)}
                        className={`rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition-all whitespace-nowrap ${
                          !timeCapsuleLockedPreview ? 'bg-white shadow-2xs' : 'opacity-65 hover:opacity-100'
                        }`}
                      >
                        ไทม์แคปซูล: เปิดเล่นเลย
                      </button>
                      <button
                        type="button"
                        onClick={() => setTimeCapsuleLockedPreview(true)}
                        className={`rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition-all whitespace-nowrap ${
                          timeCapsuleLockedPreview ? 'bg-white shadow-2xs' : 'opacity-65 hover:opacity-100'
                        }`}
                      >
                        ไทม์แคปซูล: ทดสอบจอล็อก
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {previewRole === 'sender' && (
                <div
                  className="rounded-2xl p-4 text-xs space-y-2"
                  style={{ backgroundColor: pal.surface, border: `1px solid ${pal.border}` }}
                >
                  <p className="font-semibold" style={{ color: pal.ink }}>
                    สรุปช่องข้อมูลที่ลูกค้าต้องกรอกหลังซื้อเสร็จ (ก่อนสร้างลิงก์ส่งเพื่อน):
                  </p>
                  <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2" style={{ color: pal.muted }}>
                    <li>• <strong>การ์ดทุกแบบ:</strong> รูปโพลารอยด์ (1–5 รูป · ลาก/ซูมได้), ชื่อผู้รับ, ชื่อผู้ส่ง, ข้อความอวยพร (สูงสุด 800 ตัวอักษร)</li>
                    <li>• <strong>กาชาปอง:</strong> เพิ่มช่องกรอกคูปองพิเศษ (1–5 ใบ)</li>
                    <li>• <strong>ไทม์แคปซูล / นับถอยหลัง:</strong> เพิ่มช่องตั้งวัน-เวลาปลดล็อก หรือชื่อวันสำคัญ &amp; เวลานับถอยหลัง</li>
                    <li>• <strong>การ์ดกลุ่มเพื่อน / วอลเปเปอร์:</strong> การ์ดกลุ่มเพิ่มข้อความเพื่อนได้สูงสุด 20 คน &amp; กดชวนเพื่อน · ส่วนวอลเปเปอร์ใส่แค่ชื่อ (ไม่ต้องอัปโหลดรูป)</li>
                  </ul>
                </div>
              )}
            </div>

            {(
              [
                {
                  key: 'seasonal',
                  title: 'การ์ดเทศกาล (10 แบบ)',
                  items: FESTIVALS.filter((f) => f.category === 'seasonal'),
                },
                {
                  key: 'occasion',
                  title: 'การ์ดวันสำคัญ (7 แบบ)',
                  items: FESTIVALS.filter((f) => f.category === 'occasion'),
                },
                {
                  key: 'special',
                  title: 'การ์ดรุ่นพิเศษ & แพ็กเกจ',
                  items: FESTIVALS.filter(
                    (f) =>
                      f.category === 'special' &&
                      ![
                        'limited_tee',
                        'couple_tee',
                        'keyboard_bag',
                        'limited_keychain',
                        'plush_bear',
                        'sticker_pack',
                        'handmade_frame',
                      ].includes(f.id),
                  ),
                },
                {
                  key: 'physical',
                  title: 'การ์ดที่มาพร้อมสินค้าจับต้องได้ (Phygital)',
                  items: FESTIVALS.filter((f) =>
                    [
                      'limited_tee',
                      'couple_tee',
                      'keyboard_bag',
                      'limited_keychain',
                      'plush_bear',
                      'sticker_pack',
                      'handmade_frame',
                    ].includes(f.id),
                  ),
                },
              ] as const
            ).map((group) => (
              <section key={group.key} className="space-y-3">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold">{group.title}</h3>
                  <span className="font-mono text-[11px] tabular-nums" style={{ color: pal.muted }}>
                    {group.items.length} แบบ
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                  {group.items.map((fest) => {
                    const isClosed = Boolean(draft.closed_products?.includes(fest.id));
                    return (
                      <button
                        key={fest.id}
                        type="button"
                        onClick={() => {
                          if (previewRole === 'sender') {
                            setSenderPreviewCard(buildAdminSenderPreviewCard(fest.id));
                          } else {
                            setPreviewCard(
                              buildAdminPreviewCard(fest.id, {
                                timeCapsuleLocked: timeCapsuleLockedPreview,
                              }),
                            );
                          }
                        }}
                        className="group flex flex-col overflow-hidden rounded-2xl bg-white text-left transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2"
                        style={{ border: `1px solid ${pal.border}` }}
                      >
                        <div
                          className="relative flex aspect-[4/3] items-center justify-center p-3"
                          style={{ backgroundColor: fest.palette.cardBg }}
                        >
                          <BearMascot
                            festival={fest}
                            size={104}
                            className="transition-transform duration-300 group-hover:scale-105"
                          />
                          {isClosed && (
                            <span className="absolute top-2 right-2 rounded-md bg-black/55 px-2 py-0.5 text-[10px] font-medium text-white">
                              ปิดขายอยู่
                            </span>
                          )}
                        </div>
                        <div className="flex flex-1 flex-col justify-between gap-2.5 p-3">
                          <div className="min-w-0">
                            <p className="text-[10px] truncate" style={{ color: pal.muted }}>
                              {fest.nameEn}
                            </p>
                            <p className="text-xs font-semibold mt-0.5 truncate">{fest.nameTh}</p>
                            <p className="mt-0.5 text-[11px] leading-snug line-clamp-1" style={{ color: pal.muted }}>
                              {getFestivalDescription(fest.id)}
                            </p>
                          </div>
                          <span
                            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-medium text-white transition-opacity group-hover:opacity-90"
                            style={{ backgroundColor: fest.palette.cardBg }}
                          >
                            <Play className="h-3 w-3 fill-current" />
                            <span>
                              {previewRole === 'sender' ? 'ดูหน้าหลังซื้อ / ส่งลิงก์' : 'ทดลองเล่น'}
                            </span>
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}

        {/* TAB 5: FIREBASE CONFIG & DEMO MODE */}
        {tab === 'firebase' && (
          <div className="max-w-2xl space-y-6">
            <div
              className="rounded-3xl bg-white p-6 space-y-4"
              style={{ border: `1px solid ${pal.border}` }}
            >
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Database className="h-5 w-5" style={{ color: pal.cardBg }} />
                  <div>
                    <h2 className="font-display text-lg font-semibold">Cloud Firestore</h2>
                    <p className="font-mono text-xs" style={{ color: pal.muted }}>
                      {demoMode
                        ? 'Demo Mode (localStorage)'
                        : `${activeFirebaseProjectId}${isUsingCustomFirebaseConfig ? ' (custom)' : ''}`}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleDemo(!demoMode)}
                  className="rounded-xl px-4 py-2 text-xs font-medium whitespace-nowrap"
                  style={{
                    backgroundColor: demoMode ? pal.cardBg : pal.surface,
                    color: demoMode ? '#FFFFFF' : pal.ink,
                  }}
                >
                  {demoMode ? 'สลับใช้ Firestore' : 'เปิด Demo Mode'}
                </button>
              </div>

              <p className="text-xs leading-relaxed" style={{ color: pal.muted }}>
                การตรวจสลิปด้วย Gemini 2.5 Flash ทำงานบนเซิร์ฟเวอร์อัตโนมัติผ่านตัวแปรสภาพแวดล้อม GEMINI_API_KEY
              </p>
            </div>

            <div
              className="rounded-3xl bg-white p-6 space-y-4"
              style={{ border: `1px solid ${pal.border}` }}
            >
              <h3 className="text-sm font-semibold">เชื่อมต่อ firebaseConfig เอง (ไม่บังคับ)</h3>
              <textarea
                rows={7}
                value={customJson}
                onChange={(e) => setCustomJson(e.target.value)}
                placeholder={'{\n  "apiKey": "...",\n  "authDomain": "...",\n  "projectId": "...",\n  "storageBucket": "...",\n  "appId": "..."\n}'}
                className="w-full rounded-xl p-4 font-mono text-xs outline-none"
                style={{ backgroundColor: pal.surface }}
              />
              {firebaseMsg && <p className="text-xs text-red-600">{firebaseMsg}</p>}
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleSaveCustomFirebase}
                  className="rounded-xl px-4 py-2.5 text-xs font-medium text-white"
                  style={{ backgroundColor: pal.cardBg }}
                >
                  บันทึกและรีโหลด
                </button>
                {isUsingCustomFirebaseConfig && (
                  <button
                    type="button"
                    onClick={handleResetFirebase}
                    className="rounded-xl px-4 py-2.5 text-xs font-medium hover:bg-black/5"
                  >
                    ใช้ค่าเริ่มต้น
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      <ProductZoomLightbox
        open={Boolean(blueprintCard)}
        onClose={() => setBlueprintCard(null)}
        title={
          blueprintCard
            ? `แบบวางชาร์มแฮนด์เมด · PIN ${blueprintCard.code}`
            : undefined
        }
        subtitle={
          blueprintCard
            ? `${getFrameStyleLabel(blueprintCard.frame_style)}${
                blueprintCard.edition_serial ? ` · EDITION ${blueprintCard.edition_serial}` : ''
              }`
            : undefined
        }
        surfaceColor={pal.surface}
        headerAction={
          blueprintCard ? (
            <button
              type="button"
              disabled={Boolean(exportingKey)}
              onClick={() => handleDownloadFrameBlueprint(blueprintCard)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#24211F] px-3 py-1.5 text-[11px] font-medium text-white shadow-xs hover:opacity-90 disabled:opacity-50"
            >
              {exportingKey === `blueprint_${blueprintCard.code}` ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="h-3.5 w-3.5" />
              )}
              <span>โหลด Blueprint PNG</span>
            </button>
          ) : undefined
        }
      >
        {blueprintCard && (
          <HandmadeFrameMockup
            frameStyle={blueprintCard.frame_style ?? 'clear_minimal'}
            frameCharms={blueprintCard.frame_charms}
            frameCharmLayout={
              blueprintCard.frame_charm_layout && blueprintCard.frame_charm_layout.length > 0
                ? blueprintCard.frame_charm_layout
                : buildDefaultLayoutFromCharmsMap(blueprintCard.frame_charms)
            }
            frameInitial={blueprintCard.frame_initial}
            pinCode={blueprintCard.code}
            showSafeZoneGuide
            showPlacementNumbers
            showSpecLabel
            size={340}
          />
        )}
      </ProductZoomLightbox>

      {/* Full-Screen Interactive Receiver Card Preview Overlay for Admin */}
      {previewCard && (
        <div className="fixed inset-0 z-[100] overflow-y-auto bg-[#FAF6F0]">
          <ReceiverExperience
            key={`${previewCard.edition}_${previewCard.extra_data?.unlock_date ?? 'open'}`}
            card={previewCard}
            onBackHome={() => setPreviewCard(null)}
          />

          <div
            className="fixed bottom-4 left-1/2 z-[110] flex max-w-[94vw] -translate-x-1/2 items-center gap-2 rounded-full bg-[#24211F]/92 px-3.5 py-2 text-xs text-white shadow-xl backdrop-blur-md"
          >
            <span className="truncate font-medium">
              มุมมองผู้รับ · {getFestival(previewCard.edition).nameTh}
            </span>
            {previewCard.edition === 'time_capsule' && (
              <button
                type="button"
                onClick={() => {
                  const nextLocked = !timeCapsuleLockedPreview;
                  setTimeCapsuleLockedPreview(nextLocked);
                  setPreviewCard(
                    buildAdminPreviewCard('time_capsule', { timeCapsuleLocked: nextLocked }),
                  );
                }}
                className="rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-medium hover:bg-white/25 transition-colors whitespace-nowrap shrink-0"
              >
                {timeCapsuleLockedPreview ? 'ปลดล็อกเปิดเล่น' : 'ดูจอล็อกเวลา'}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                const ed = previewCard.edition;
                setPreviewCard(null);
                setSenderPreviewCard(buildAdminSenderPreviewCard(ed));
              }}
              className="rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-medium hover:bg-white/25 transition-colors whitespace-nowrap shrink-0"
            >
              สลับดูมุมมองผู้ส่ง
            </button>
            <button
              type="button"
              onClick={() => setPreviewCard(null)}
              aria-label="ปิดตัวอย่างกลับหน้าตั้งค่า"
              className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-[#24211F] hover:bg-white/90 transition-colors whitespace-nowrap shrink-0"
            >
              <X className="h-3.5 w-3.5" />
              <span>กลับหน้าตั้งค่า</span>
            </button>
          </div>
        </div>
      )}

      {/* Full-Screen Interactive Post-Purchase Sender Preview Overlay for Admin */}
      {senderPreviewCard && (
        <div className="fixed inset-0 z-[100] overflow-y-auto bg-[#FAF6F0]">
          <SenderCreator
            key={senderPreviewCard.edition}
            card={senderPreviewCard}
            previewMode
            onCompleted={(completed) => {
              setSenderPreviewCard(null);
              setPreviewCard(completed);
            }}
            onBackHome={() => setSenderPreviewCard(null)}
          />

          <div
            className="fixed bottom-4 left-1/2 z-[110] flex max-w-[94vw] -translate-x-1/2 items-center gap-2 rounded-full bg-[#24211F]/92 px-3.5 py-2 text-xs text-white shadow-xl backdrop-blur-md"
          >
            <span className="truncate font-medium">
              มุมมองผู้ส่งหลังซื้อ · {getFestival(senderPreviewCard.edition).nameTh}
            </span>
            <button
              type="button"
              onClick={() => {
                const ed = senderPreviewCard.edition;
                setSenderPreviewCard(null);
                setPreviewCard(
                  buildAdminPreviewCard(ed, { timeCapsuleLocked: timeCapsuleLockedPreview }),
                );
              }}
              className="rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-medium hover:bg-white/25 transition-colors whitespace-nowrap shrink-0"
            >
              สลับดูมุมมองผู้รับ
            </button>
            <button
              type="button"
              onClick={() => setSenderPreviewCard(null)}
              aria-label="ปิดตัวอย่างกลับหน้าตั้งค่า"
              className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-[#24211F] hover:bg-white/90 transition-colors whitespace-nowrap shrink-0"
            >
              <X className="h-3.5 w-3.5" />
              <span>กลับหน้าตั้งค่า</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
