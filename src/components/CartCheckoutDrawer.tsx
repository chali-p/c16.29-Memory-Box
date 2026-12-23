import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Dices,
  Loader2,
  Package,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  getCartItemPrice,
  getFestival,
  SINGLE_CARD_EDITIONS,
} from '../data/festivals';
import {
  formatFrameCharmsSummary,
  getFrameCharmCount,
  getFrameStyleLabel,
} from '../data/handmadeFrame';
import {
  getInventorySkuForProduct,
  getInventoryUnitsNeeded,
  getRemainingStock,
  INVENTORY_SKU_LIST,
  isPhysicalSalesOpen,
  isProductSaleClosed,
  isStoreOpen,
  resolveProductSaleState,
  sanitizeStrictNewPin,
} from '../data/inventory';
import { buildCardShareUrl } from '../lib/cardLinks';
import {
  checkPinAvailable,
  checkSlipUsed,
  findRandomAvailablePin,
  isDemoModeEnabled,
  reserveCardsWithSlip,
} from '../lib/firebase';
import { compressImageFile } from '../lib/imageCompression';
import { generatePromptPayQrDataUrl } from '../lib/promptpay';
import type {
  CardExtraData,
  CartItem,
  FestivalConfig,
  FestivalId,
  InventoryItem,
  InventorySku,
  MemoryCard,
  PinSlot,
  SlipVerificationResult,
  StoreConfig,
} from '../types';
import { BearMascot } from './BearMascot';
import { CanvasBagMockup } from './CanvasBagMockup';
import { HandmadeFrameMockup } from './HandmadeFrameMockup';
import { KeychainMockup } from './KeychainMockup';
import { PlushBearMockup } from './PlushBearMockup';
import { StickerSheetMockup } from './StickerSheetMockup';
import { WhiteTeeMockup } from './WhiteTeeMockup';

const STICKER_ADDON_PRICE = 79;

interface CartCheckoutDrawerProps {
  open: boolean;
  onClose: () => void;
  cart: CartItem[];
  storeConfig: StoreConfig;
  activeFestival: FestivalConfig;
  inventory: Record<InventorySku, InventoryItem>;
  onInventoryRefresh?: () => void;
  onUpdateCartSlot: (itemId: string, slotId: string, patch: Partial<PinSlot>) => void;
  onRemoveCartItem: (id: string) => void;
  onClearCart: () => void;
  onOpenCard: (code: string) => void;
  onOpenCatalog: () => void;
}

export function CartCheckoutDrawer({
  open,
  onClose,
  cart,
  storeConfig,
  activeFestival,
  inventory,
  onInventoryRefresh,
  onUpdateCartSlot,
  onRemoveCartItem,
  onClearCart,
  onOpenCard,
  onOpenCatalog,
}: CartCheckoutDrawerProps) {
  const [step, setStep] = useState<'pins' | 'pay' | 'success'>('pins');
  const [qrUrl, setQrUrl] = useState<string>('');
  const [slipPreview, setSlipPreview] = useState<string>('');
  const [verifying, setVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState<string>('');
  const [createdCards, setCreatedCards] = useState<MemoryCard[]>([]);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [randomizingSlotId, setRandomizingSlotId] = useState<string | null>(null);
  const [shippingName, setShippingName] = useState('');
  const [shippingPhone, setShippingPhone] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [keychainAddon, setKeychainAddon] = useState(false);
  const [stickerAddon, setStickerAddon] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const autoFilledSlotsRef = useRef<Set<string>>(new Set());

  const cartDemandBySku = cart.reduce((acc, item) => {
    const sku = getInventorySkuForProduct(item.productId, item.bagEditionYear ?? '2026');
    if (sku) {
      acc[sku] = (acc[sku] ?? 0) + getInventoryUnitsNeeded(item.productId);
    }
    return acc;
  }, {} as Partial<Record<InventorySku, number>>);

  const storeOpen = isStoreOpen(storeConfig);
  const physicalSalesOpen = isPhysicalSalesOpen(storeConfig);
  const storeClosedMsg =
    storeConfig.store_closed_message?.trim() ||
    'ขณะนี้ร้านปิดรับออเดอร์ชั่วคราว ขออภัยในความไม่สะดวกนะคะ';

  const keychain2026Stock = getRemainingStock(inventory, 'annual_keychain_2026');
  const keychain2026Available = Math.max(
    0,
    keychain2026Stock.remaining - (cartDemandBySku.annual_keychain_2026 ?? 0),
  );
  const keychainAddonStatus = resolveProductSaleState(
    'limited_keychain',
    storeConfig,
    keychain2026Available <= 0,
  );
  const keychainAddonSoldOut = !keychainAddonStatus.canOrder;

  const stickerStock = getRemainingStock(inventory, 'sticker_pack');
  const stickerAvailable = Math.max(
    0,
    stickerStock.remaining - (cartDemandBySku.sticker_pack ?? 0),
  );
  const stickerAddonStatus = resolveProductSaleState(
    'sticker_pack',
    storeConfig,
    stickerAvailable <= 0,
  );
  const stickerAddonSoldOut = !stickerAddonStatus.canOrder;

  const keychainPrice = storeConfig.keychain_price ?? 179;
  const hasOnlyKeychain =
    cart.length > 0 && cart.every((item) => item.productId === 'limited_keychain');
  const showKeychainUpsell = physicalSalesOpen && cart.length > 0 && !hasOnlyKeychain;
  const activeKeychainAddon = showKeychainUpsell && keychainAddon && !keychainAddonSoldOut;

  const hasOnlyStickerPack =
    cart.length > 0 && cart.every((item) => item.productId === 'sticker_pack');
  const showStickerUpsell = physicalSalesOpen && cart.length > 0 && !hasOnlyStickerPack;
  const activeStickerAddon = showStickerUpsell && stickerAddon && !stickerAddonSoldOut;

  // Validate total demand (cart + add-ons) against live inventory, closed status, and manual Sold Out status
  const totalDemandBySku: Partial<Record<InventorySku, number>> = { ...cartDemandBySku };
  if (activeKeychainAddon) {
    totalDemandBySku.annual_keychain_2026 = (totalDemandBySku.annual_keychain_2026 ?? 0) + 1;
  }
  if (activeStickerAddon) {
    totalDemandBySku.sticker_pack = (totalDemandBySku.sticker_pack ?? 0) + 1;
  }
  const closedCartItem = storeOpen
    ? cart.find((item) => isProductSaleClosed(item.productId, storeConfig))
    : undefined;
  const closedCartItemState = closedCartItem
    ? resolveProductSaleState(closedCartItem.productId, storeConfig, false)
    : null;
  const forcedSoldOutCartItem = cart.find(
    (item) => resolveProductSaleState(item.productId, storeConfig, false).forcedSoldOut,
  );
  const stockShortageSku = (Object.keys(totalDemandBySku) as InventorySku[]).find((sku) => {
    const needed = totalDemandBySku[sku] ?? 0;
    return getRemainingStock(inventory, sku).remaining < needed;
  });
  const stockErrorMsg = !storeOpen
    ? storeClosedMsg
    : closedCartItem && closedCartItemState
      ? closedCartItemState.physicalClosed
        ? `ขออภัย ${getFestival(closedCartItem.productId).nameTh} ${closedCartItemState.fullBadgeLabel} กรุณาลบออกจากตะกร้า`
        : `ขออภัย ${getFestival(closedCartItem.productId).nameTh} ปิดการขายชั่วคราว กรุณาลบออกจากตะกร้า`
      : forcedSoldOutCartItem
        ? `ขออภัย ${getFestival(forcedSoldOutCartItem.productId).nameTh} สินค้าหมด (Sold Out) กรุณาลบออกจากตะกร้า`
        : stockShortageSku
          ? `ขออภัย ${
              INVENTORY_SKU_LIST.find((m) => m.sku === stockShortageSku)?.labelTh ?? stockShortageSku
            } คงเหลือไม่พอ (เหลือ ${getRemainingStock(inventory, stockShortageSku).remaining} ชิ้น)`
          : '';

  const subtotalAmount =
    cart.reduce((sum, item) => sum + getCartItemPrice(item, storeConfig), 0) +
    (activeKeychainAddon ? keychainPrice : 0) +
    (activeStickerAddon ? STICKER_ADDON_PRICE : 0);
  const totalPins = cart.reduce((sum, item) => sum + item.slots.length, 0);
  const allSlots = cart.flatMap((item) => item.slots);
  const hasPhysicalItem = cart.some(
    (item) =>
      item.productId === 'limited_tee' ||
      item.productId === 'couple_tee' ||
      item.productId === 'keyboard_bag' ||
      item.productId === 'limited_keychain' ||
      item.productId === 'plush_bear' ||
      item.productId === 'sticker_pack' ||
      item.productId === 'handmade_frame',
  );
  const hasTShirtOrder = hasPhysicalItem || activeKeychainAddon || activeStickerAddon;
  const configuredShippingFee = storeConfig.shipping_fee ?? 40;
  const shippingFee = hasTShirtOrder ? configuredShippingFee : 0;
  const totalAmount = subtotalAmount + shippingFee;
  const shippingReady =
    !hasTShirtOrder ||
    (shippingName.trim().length > 0 &&
      shippingPhone.trim().length >= 8 &&
      shippingAddress.trim().length >= 5);
  const demoMode = isDemoModeEnabled();

  useEffect(() => {
    if (!open) return;
    if (cart.length === 0 && step !== 'success') {
      setStep('pins');
      setKeychainAddon(false);
      setStickerAddon(false);
    }
  }, [open, cart.length, step]);

  // Auto-generate unique 4-char alphanumeric PINs (e.g. K7A4) for newly added slots
  useEffect(() => {
    if (!open || step !== 'pins' || cart.length === 0) return;
    const missing: { itemId: string; slotId: string }[] = [];
    for (const item of cart) {
      for (const slot of item.slots) {
        if (!slot.pin && slot.pinStatus === 'idle' && !autoFilledSlotsRef.current.has(slot.slotId)) {
          missing.push({ itemId: item.id, slotId: slot.slotId });
        }
      }
    }
    if (missing.length === 0) return;

    let cancelled = false;
    (async () => {
      const taken = new Set(
        cart.flatMap((c) => c.slots).map((s) => s.pin).filter(Boolean),
      );
      for (const target of missing) {
        if (cancelled) return;
        autoFilledSlotsRef.current.add(target.slotId);
        try {
          const pin = await findRandomAvailablePin(Array.from(taken));
          if (cancelled) return;
          taken.add(pin);
          onUpdateCartSlot(target.itemId, target.slotId, {
            pin,
            pinStatus: 'available',
          });
        } catch {
          // Leave editable if generation temporarily fails
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [open, step, cart, onUpdateCartSlot]);

  // Generate dynamic PromptPay QR when entering payment step
  useEffect(() => {
    if (step !== 'pay') return;
    if (storeConfig.custom_qr_url) {
      setQrUrl(storeConfig.custom_qr_url);
      return;
    }
    let cancelled = false;
    generatePromptPayQrDataUrl(storeConfig.promptpay_id, totalAmount)
      .then((url) => {
        if (!cancelled) setQrUrl(url);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [step, storeConfig.promptpay_id, storeConfig.custom_qr_url, totalAmount]);

  // Live check single PIN across all slots in all cart items (4 uppercase alphanumeric chars, excluding O/I and 0/1)
  const verifyPin = async (itemId: string, slotId: string, rawPin: string, allItems: CartItem[]) => {
    const clean = sanitizeStrictNewPin(rawPin);
    if (clean.length < 4) {
      onUpdateCartSlot(itemId, slotId, {
        pin: clean,
        pinStatus: clean.length === 0 ? 'idle' : 'invalid',
      });
      return;
    }

    const dup = allItems.some((item) =>
      item.slots.some((other) => other.slotId !== slotId && other.pin === clean),
    );
    if (dup) {
      onUpdateCartSlot(itemId, slotId, { pin: clean, pinStatus: 'duplicate' });
      return;
    }

    onUpdateCartSlot(itemId, slotId, { pin: clean, pinStatus: 'checking' });
    try {
      const available = await checkPinAvailable(clean);
      onUpdateCartSlot(itemId, slotId, {
        pin: clean,
        pinStatus: available ? 'available' : 'taken',
      });
    } catch {
      onUpdateCartSlot(itemId, slotId, { pin: clean, pinStatus: 'taken' });
    }
  };

  const handleRandomPin = async (itemId: string, slotId: string) => {
    setRandomizingSlotId(slotId);
    try {
      const existingPins = cart
        .flatMap((c) => c.slots)
        .filter((s) => s.slotId !== slotId && s.pin.length > 0)
        .map((s) => s.pin);
      const pin = await findRandomAvailablePin(existingPins);
      onUpdateCartSlot(itemId, slotId, { pin, pinStatus: 'available' });
    } catch (err) {
      setVerifyError(err instanceof Error ? err.message : 'สุ่มรหัสไม่สำเร็จ');
    } finally {
      setRandomizingSlotId(null);
    }
  };

  const allPinsReady =
    cart.length > 0 &&
    cart.every((item) =>
      item.slots.every((s) => s.pin.length === 4 && s.pinStatus === 'available'),
    );

  const canProceedToPay = allPinsReady && shippingReady && !stockErrorMsg;

  const finalizeReservation = async (transRef: string, amount: number) => {
    if (!isStoreOpen(storeConfig)) {
      throw new Error(storeClosedMsg);
    }
    const closedItem = cart.find((item) => isProductSaleClosed(item.productId, storeConfig));
    if (closedItem) {
      throw new Error(`${getFestival(closedItem.productId).nameTh} ปิดการขายชั่วคราว กรุณาลบออกจากตะกร้า`);
    }
    // Re-check all PINs right before atomic commit
    const seen = new Set<string>();
    for (const item of cart) {
      for (const slot of item.slots) {
        if (seen.has(slot.pin)) {
          onUpdateCartSlot(item.id, slot.slotId, { pinStatus: 'duplicate' });
          setStep('pins');
          throw new Error(`รหัส ${slot.pin} ซ้ำกันในตะกร้า`);
        }
        seen.add(slot.pin);

        const free = await checkPinAvailable(slot.pin);
        if (!free) {
          onUpdateCartSlot(item.id, slot.slotId, { pinStatus: 'taken' });
          setStep('pins');
          throw new Error(`รหัส ${slot.pin} ถูกจองไปแล้ว กรุณาเลือกเลขใหม่`);
        }
      }
    }

    const used = await checkSlipUsed(transRef);
    if (used) {
      throw new Error('สลิปนี้ถูกใช้งานไปแล้ว ไม่สามารถใช้ซ้ำได้');
    }

    const cleanShipping = hasTShirtOrder
      ? {
          name: shippingName.trim().slice(0, 120),
          phone: shippingPhone.trim().slice(0, 30),
          address: shippingAddress.trim().slice(0, 500),
        }
      : undefined;

    let addonAttached = false;
    let stickerAddonAttached = false;
    const flattenedItems = cart.flatMap((item) => {
      const bundleType =
        item.productId === 'couple_set' || item.productId === 'year_pass'
          ? item.productId
          : undefined;
      const isSingleTee = item.productId === 'limited_tee';
      const isCoupleTee = item.productId === 'couple_tee';
      const isBag = item.productId === 'keyboard_bag';
      const isKeychain = item.productId === 'limited_keychain';
      const isPlushBear = item.productId === 'plush_bear';
      const isStickerPack = item.productId === 'sticker_pack';
      const isHandmadeFrame = item.productId === 'handmade_frame';
      return item.slots.map((slot, sIdx) => {
        const extra: CardExtraData = {};
        if (bundleType) extra.bundle_type = bundleType;
        if (slot.edition === 'group_card') {
          extra.allow_group_edit = true;
          extra.group_entries = [];
        }
        const siblingSlot = isCoupleTee ? item.slots[sIdx === 0 ? 1 : 0] : undefined;
        const attachAddonHere = activeKeychainAddon && !addonAttached && !isKeychain;
        if (attachAddonHere) addonAttached = true;
        const attachStickerAddonHere =
          activeStickerAddon && !stickerAddonAttached && !isStickerPack;
        if (attachStickerAddonHere) stickerAddonAttached = true;
        const customBearForSlot = item.bearCustomization || slot.bearCustomization;
        return {
          code: slot.pin,
          edition: slot.edition,
          category: getFestival(slot.edition).category,
          extra_data: Object.keys(extra).length > 0 ? extra : undefined,
          ...(isSingleTee
            ? {
                is_tshirt_order: true,
                shirt_size: item.shirtSize ?? 'M',
                tee_style: item.teeStyle ?? 'custom',
                ...((item.teeStyle ?? 'custom') === 'annual'
                  ? { tee_edition_year: item.teeEditionYear ?? '2026' }
                  : {}),
                shipping_info: cleanShipping,
                ...(item.bearCustomization ? { bear_customization: item.bearCustomization } : {}),
              }
            : {}),
          ...(isBag
            ? {
                is_tshirt_order: true,
                bag_edition_year: item.bagEditionYear ?? '2026',
                shipping_info: cleanShipping,
              }
            : {}),
          ...(isKeychain
            ? {
                is_tshirt_order: true,
                keychain_year: item.bagEditionYear ?? '2026',
                shipping_info: cleanShipping,
              }
            : {}),
          ...(isPlushBear
            ? {
                is_tshirt_order: true,
                product_type: 'annual_plush_bear' as const,
                bear_edition_year: item.bagEditionYear ?? '2026',
                shipping_info: cleanShipping,
              }
            : {}),
          ...(isStickerPack
            ? {
                is_tshirt_order: true,
                sticker_style: item.stickerStyle ?? 'annual',
                sticker_year: item.bagEditionYear ?? '2026',
                ...(item.bearCustomization
                  ? { bear_customization: item.bearCustomization }
                  : {}),
                shipping_info: cleanShipping,
              }
            : {}),
          ...(isHandmadeFrame
            ? {
                is_tshirt_order: true,
                frame_style: item.frameStyle ?? 'clear_minimal',
                ...(item.frameCharms ? { frame_charms: item.frameCharms } : {}),
                ...(item.frameCharmLayout ? { frame_charm_layout: item.frameCharmLayout } : {}),
                ...(item.frameInitial ? { frame_initial: item.frameInitial } : {}),
                shipping_info: cleanShipping,
              }
            : {}),
          ...(isCoupleTee
            ? {
                is_tshirt_order: true,
                is_couple_tee: true,
                ...(siblingSlot?.pin ? { pair_code: siblingSlot.pin } : {}),
                shirt_size: slot.shirtSize ?? 'M',
                tee_style: slot.teeStyle ?? 'custom',
                ...((slot.teeStyle ?? 'custom') === 'annual'
                  ? { tee_edition_year: slot.teeEditionYear ?? '2026' }
                  : {}),
                shipping_info: cleanShipping,
                ...(slot.bearCustomization ? { bear_customization: slot.bearCustomization } : {}),
              }
            : {}),
          ...(attachAddonHere
            ? {
                is_tshirt_order: true,
                has_keychain_addon: true,
                keychain_year:
                  slot.teeEditionYear ?? item.teeEditionYear ?? item.bagEditionYear ?? ('2026' as const),
                shipping_info: cleanShipping,
              }
            : {}),
          ...(attachStickerAddonHere
            ? {
                is_tshirt_order: true,
                has_sticker_addon: true,
                sticker_style: customBearForSlot ? ('custom' as const) : ('annual' as const),
                sticker_year:
                  slot.teeEditionYear ?? item.teeEditionYear ?? item.bagEditionYear ?? ('2026' as const),
                shipping_info: cleanShipping,
              }
            : {}),
        };
      });
    });

    const cards = await reserveCardsWithSlip({
      items: flattenedItems,
      transRef,
      amount,
      shippingFee,
    });
    onInventoryRefresh?.();
    setCreatedCards(cards);
    setShippingName('');
    setShippingPhone('');
    setShippingAddress('');
    setKeychainAddon(false);
    setStickerAddon(false);
    onClearCart();
    setStep('success');
  };

  const handleSlipUpload = async (file: File) => {
    setVerifyError('');
    setVerifying(true);
    try {
      const compressed = await compressImageFile(file, { maxDimension: 1200, maxKB: 420 });
      setSlipPreview(compressed.dataUrl);

      const response = await fetch('/api/verify-slip', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: compressed.dataUrl,
          mimeType: compressed.mimeType,
          expectedAmount: totalAmount,
          expectedReceiver: storeConfig.receiver_name,
        }),
      });

      const result = (await response.json()) as SlipVerificationResult;
      if (!result.valid || !result.trans_ref) {
        setVerifyError(result.reason || 'สลิปไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง');
        return;
      }

      await finalizeReservation(result.trans_ref, result.amount ?? totalAmount);
    } catch (err) {
      setVerifyError(err instanceof Error ? err.message : 'ตรวจสอบสลิปไม่สำเร็จ');
    } finally {
      setVerifying(false);
    }
  };

  const handleDemoSlipPass = async () => {
    setVerifyError('');
    setVerifying(true);
    try {
      const demoRef = `DEMO_${Date.now()}_${Math.floor(Math.random() * 900 + 100)}`;
      await finalizeReservation(demoRef, totalAmount);
    } catch (err) {
      setVerifyError(err instanceof Error ? err.message : 'จองรหัสไม่สำเร็จ');
    } finally {
      setVerifying(false);
    }
  };

  const copyCardLink = (code: string) => {
    const url = buildCardShareUrl(code);
    navigator.clipboard.writeText(url).catch(() => {});
    setCopiedCode(code);
    window.setTimeout(() => setCopiedCode(null), 1600);
  };

  const handleClose = () => {
    if (step === 'success') {
      setStep('pins');
      setCreatedCards([]);
      setSlipPreview('');
      setVerifyError('');
    }
    onClose();
  };

  const pal = activeFestival.palette;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex justify-end bg-black/35 backdrop-blur-[2px]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handleClose}
        >
          <motion.div
            className="relative flex h-full w-full max-w-lg flex-col overflow-hidden shadow-2xl"
            style={{ backgroundColor: pal.canvas, color: pal.ink }}
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div
              className="flex items-center justify-between px-6 py-5"
              style={{ borderBottom: `1px solid ${pal.border}` }}
            >
              <div>
                <h2 className="font-display text-xl font-semibold">
                  {step === 'pins' && 'ตะกร้าและรหัส 4 หลัก'}
                  {step === 'pay' && 'ชำระเงิน'}
                  {step === 'success' && 'ชำระเงินสำเร็จ!'}
                </h2>
                {step !== 'success' && cart.length > 0 && (
                  <p className="text-xs mt-0.5 tabular-nums" style={{ color: pal.muted }}>
                    {totalPins} รหัส · รวม ฿{totalAmount}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="ปิด"
                className="flex h-10 w-10 items-center justify-center rounded-xl hover:bg-black/5 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5">
              {/* Empty state */}
              {step === 'pins' && cart.length === 0 && (
                <div className="flex h-full flex-col items-center justify-center text-center gap-4 py-12">
                  <BearMascot festival={activeFestival} size={130} />
                  <p className="text-sm" style={{ color: pal.muted }}>
                    ยังไม่มีการ์ดในตะกร้า
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenCatalog();
                    }}
                    className="rounded-xl px-5 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90"
                    style={{ backgroundColor: pal.cardBg }}
                  >
                    เลือกการ์ด
                  </button>
                </div>
              )}

              {/* Step 1: Cinema-seat style PIN selector (supports multi-slot bundles) */}
              {step === 'pins' && cart.length > 0 && (
                <div className="space-y-4">
                  {!storeOpen && (
                    <div
                      className="rounded-2xl px-4 py-3 text-xs font-medium"
                      style={{
                        backgroundColor: '#FAF2E2',
                        color: '#6E4811',
                        border: '1px solid rgba(180, 128, 48, 0.28)',
                      }}
                    >
                      {storeClosedMsg}
                    </div>
                  )}
                  {cart.map((item, idx) => {
                    const product = getFestival(item.productId);
                    const itemPrice = getCartItemPrice(item, storeConfig);
                    const isBundle = item.slots.length > 1;
                    const frameCharmsCount =
                      item.productId === 'handmade_frame'
                        ? getFrameCharmCount(item.frameCharms)
                        : 0;
                    const itemSku = getInventorySkuForProduct(
                      item.productId,
                      item.bagEditionYear ?? '2026',
                    );
                    const itemStockSoldOut = itemSku
                      ? getRemainingStock(inventory, itemSku).remaining <
                        getInventoryUnitsNeeded(item.productId)
                      : false;
                    const itemStatus = resolveProductSaleState(
                      item.productId,
                      storeConfig,
                      itemStockSoldOut,
                    );
                    return (
                      <div
                        key={item.id}
                        className="rounded-2xl bg-white p-4 space-y-3"
                        style={{ border: `1px solid ${pal.border}` }}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl overflow-hidden"
                              style={{
                                backgroundColor:
                                  item.productId === 'limited_tee' ||
                                  item.productId === 'couple_tee' ||
                                  item.productId === 'keyboard_bag' ||
                                  item.productId === 'limited_keychain' ||
                                  item.productId === 'plush_bear' ||
                                  item.productId === 'sticker_pack' ||
                                  item.productId === 'handmade_frame'
                                    ? '#ECE7DE'
                                    : product.palette.cardBg,
                              }}
                            >
                              {item.productId === 'keyboard_bag' ? (
                                <CanvasBagMockup
                                  editionYear={item.bagEditionYear ?? '2026'}
                                  size={44}
                                />
                              ) : item.productId === 'limited_keychain' ? (
                                <KeychainMockup
                                  editionYear={item.bagEditionYear ?? '2026'}
                                  pinCode={item.slots[0]?.pin}
                                  size={40}
                                />
                              ) : item.productId === 'plush_bear' ? (
                                <PlushBearMockup
                                  editionYear={item.bagEditionYear ?? '2026'}
                                  pinCode={item.slots[0]?.pin}
                                  size={42}
                                />
                              ) : item.productId === 'sticker_pack' ? (
                                <StickerSheetMockup
                                  stickerStyle={item.stickerStyle ?? 'annual'}
                                  editionYear={item.bagEditionYear ?? '2026'}
                                  customization={item.bearCustomization}
                                  pinCode={item.slots[0]?.pin}
                                  size={31}
                                />
                              ) : item.productId === 'handmade_frame' ? (
                                <HandmadeFrameMockup
                                  frameStyle={item.frameStyle ?? 'clear_minimal'}
                                  frameCharms={item.frameCharms}
                                  frameCharmLayout={item.frameCharmLayout}
                                  frameInitial={item.frameInitial}
                                  pinCode={item.slots[0]?.pin}
                                  size={38}
                                />
                              ) : item.productId === 'couple_tee' ? (
                                <div className="flex items-center -space-x-3">
                                  <WhiteTeeMockup
                                    festival={product}
                                    teeStyle={item.slots[0]?.teeStyle}
                                    editionYear={item.slots[0]?.teeEditionYear}
                                    customization={item.slots[0]?.bearCustomization}
                                    pinCode={item.slots[0]?.pin}
                                    size={30}
                                  />
                                  <WhiteTeeMockup
                                    festival={product}
                                    teeStyle={item.slots[1]?.teeStyle}
                                    editionYear={item.slots[1]?.teeEditionYear}
                                    customization={item.slots[1]?.bearCustomization}
                                    pinCode={item.slots[1]?.pin}
                                    size={30}
                                  />
                                </div>
                              ) : item.productId === 'limited_tee' ? (
                                <WhiteTeeMockup
                                  festival={product}
                                  teeStyle={item.teeStyle}
                                  editionYear={item.teeEditionYear}
                                  customization={item.bearCustomization}
                                  pinCode={item.slots[0]?.pin}
                                  size={44}
                                />
                              ) : (
                                <BearMascot festival={product} size={42} />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold truncate">
                                {idx + 1}. {product.nameTh}
                              </p>
                              <p className="font-mono text-xs tabular-nums truncate" style={{ color: pal.muted }}>
                                ฿{itemPrice}
                                {isBundle ? ` · ${item.slots.length} รหัส` : ''}
                                {item.productId === 'limited_tee'
                                  ? `${
                                      item.teeStyle === 'annual'
                                        ? ` · รุ่นปี ${item.teeEditionYear ?? '2026'}`
                                        : ' · แต่งลายเอง'
                                    }${item.shirtSize ? ` · ไซส์ ${item.shirtSize}` : ''}`
                                  : ''}
                                {item.productId === 'keyboard_bag' ||
                                item.productId === 'limited_keychain' ||
                                item.productId === 'plush_bear'
                                  ? ` · รุ่นปี ${item.bagEditionYear ?? '2026'}`
                                  : ''}
                                {item.productId === 'sticker_pack'
                                  ? item.stickerStyle === 'custom'
                                    ? ' · หมีแต่งตัวเอง'
                                    : ` · รุ่นปี ${item.bagEditionYear ?? '2026'}`
                                  : ''}
                                {item.productId === 'handmade_frame'
                                  ? ` · ${getFrameStyleLabel(item.frameStyle)}${
                                      frameCharmsCount > 0
                                        ? ` · ตกแต่ง ${frameCharmsCount} ชิ้น`
                                        : ''
                                    }`
                                  : ''}
                                {item.productId === 'couple_tee'
                                  ? ` · ${item.slots[0]?.shirtSize ?? 'M'} / ${item.slots[1]?.shirtSize ?? 'L'}`
                                  : ''}
                              </p>
                              {item.productId === 'handmade_frame' && frameCharmsCount > 0 && (
                                <p className="text-[11px] truncate" style={{ color: pal.muted }}>
                                  {formatFrameCharmsSummary(item.frameCharms, item.frameInitial)}
                                </p>
                              )}
                              {(itemStatus.productClosed || itemStatus.physicalClosed) && !itemStatus.storeClosed && (
                                <p className="mt-1 text-[11px] font-semibold text-red-600">
                                  {itemStatus.fullBadgeLabel} — กรุณาลบรายการนี้ก่อนชำระเงิน
                                </p>
                              )}
                              {!itemStatus.isSaleClosed && itemStatus.isPhysical && itemStatus.isSoldOut && (
                                <p className="mt-1 text-[11px] font-semibold text-red-600">
                                  {itemStatus.fullBadgeLabel} — กรุณาลบรายการนี้ก่อนชำระเงิน
                                </p>
                              )}
                              {!itemStatus.isSaleClosed && itemStatus.isPhysical && itemStatus.isPreOrder && (
                                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                  <span className="rounded-md bg-[#2C2520] px-2 py-0.5 text-[10px] font-semibold text-[#F7E5B7] whitespace-nowrap">
                                    {itemStatus.fullBadgeLabel}
                                  </span>
                                  {itemStatus.preorderNote && (
                                    <span className="text-[11px] font-medium text-[#8A5A12]">
                                      {itemStatus.preorderNote}
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onRemoveCartItem(item.id)}
                            aria-label="ลบ"
                            className="flex h-9 w-9 items-center justify-center rounded-lg text-neutral-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        <div className={isBundle ? 'space-y-3 pt-1' : 'space-y-2'}>
                          {item.slots.map((slot, sIdx) => {
                            const slotFest = getFestival(slot.edition);
                            const isCoupleTeeSlot = item.productId === 'couple_tee';
                            return (
                              <div
                                key={slot.slotId}
                                className={
                                  isBundle
                                    ? 'rounded-xl p-3 space-y-2'
                                    : 'space-y-2'
                                }
                                style={
                                  isBundle
                                    ? { backgroundColor: `${pal.surface}99`, border: `1px solid ${pal.border}` }
                                    : undefined
                                }
                              >
                                {isBundle && (
                                  <div className="flex items-center justify-between gap-2">
                                    {isCoupleTeeSlot ? (
                                      <div className="flex items-center gap-2">
                                        <WhiteTeeMockup
                                          festival={product}
                                          teeStyle={slot.teeStyle}
                                          editionYear={slot.teeEditionYear}
                                          customization={slot.bearCustomization}
                                          pinCode={slot.pin}
                                          size={28}
                                        />
                                        <span className="text-[11px] font-semibold" style={{ color: pal.ink }}>
                                          เสื้อตัวที่ {sIdx + 1} ·{' '}
                                          {slot.teeStyle === 'annual'
                                            ? `รุ่นปี ${slot.teeEditionYear ?? '2026'}`
                                            : 'แต่งลายเอง'}{' '}
                                          · ไซส์ {slot.shirtSize ?? 'M'}
                                        </span>
                                      </div>
                                    ) : (
                                      <>
                                        <span className="text-[11px] font-semibold" style={{ color: pal.muted }}>
                                          ใบที่ {sIdx + 1}
                                        </span>
                                        <select
                                          value={slot.edition}
                                          onChange={(e) =>
                                            onUpdateCartSlot(item.id, slot.slotId, {
                                              edition: e.target.value as FestivalId,
                                            })
                                          }
                                          aria-label={`เลือกธีมใบที่ ${sIdx + 1}`}
                                          className="rounded-lg bg-white px-2.5 py-1 text-xs font-medium outline-none"
                                          style={{
                                            color: pal.ink,
                                            border: `1px solid ${pal.border}`,
                                          }}
                                        >
                                          {SINGLE_CARD_EDITIONS.map((ed) => (
                                            <option key={ed.id} value={ed.id}>
                                              {ed.nameTh}
                                            </option>
                                          ))}
                                        </select>
                                      </>
                                    )}
                                  </div>
                                )}

                                {/* 4-Char Alphanumeric PIN Input + Random Button */}
                                <div className="flex items-center gap-2">
                                  <input
                                    type="text"
                                    autoCapitalize="characters"
                                    autoComplete="off"
                                    spellCheck={false}
                                    maxLength={4}
                                    value={slot.pin}
                                    onChange={(e) =>
                                      verifyPin(item.id, slot.slotId, e.target.value, cart)
                                    }
                                    placeholder="K7A4"
                                    aria-label={`รหัส 4 หลักสำหรับ ${slotFest.nameTh}`}
                                    className="w-full rounded-xl px-4 py-2.5 font-mono text-lg font-semibold uppercase tracking-[0.45em] text-center tabular-nums outline-none transition-colors focus:ring-2"
                                    style={{
                                      backgroundColor: isBundle ? '#FFFFFF' : pal.surface,
                                      color: pal.ink,
                                    }}
                                  />
                                  <button
                                    type="button"
                                    disabled={randomizingSlotId === slot.slotId}
                                    onClick={() => handleRandomPin(item.id, slot.slotId)}
                                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-medium transition-colors hover:opacity-85 whitespace-nowrap"
                                    style={{
                                      backgroundColor: isBundle ? '#FFFFFF' : pal.surface,
                                      color: pal.ink,
                                      border: `1px solid ${pal.border}`,
                                    }}
                                  >
                                    {randomizingSlotId === slot.slotId ? (
                                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    ) : (
                                      <Dices className="h-3.5 w-3.5" />
                                    )}
                                    <span>สุ่มรหัสใหม่</span>
                                  </button>
                                </div>

                                {/* Live Availability Status */}
                                <div className="min-h-[18px] text-xs font-medium flex items-center gap-1.5">
                                  {slot.pinStatus === 'checking' && (
                                    <span className="flex items-center gap-1.5 text-neutral-500">
                                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                      กำลังตรวจสอบ...
                                    </span>
                                  )}
                                  {slot.pinStatus === 'available' && (
                                    <span className="flex items-center gap-1.5 text-emerald-700">
                                      <CheckCircle2 className="h-3.5 w-3.5" />
                                      รหัส {slot.pin} พร้อมใช้งาน
                                    </span>
                                  )}
                                  {slot.pinStatus === 'taken' && (
                                    <span className="flex items-center gap-1.5 text-red-600">
                                      <AlertCircle className="h-3.5 w-3.5" />
                                      รหัส {slot.pin} ถูกใช้ไปแล้ว
                                    </span>
                                  )}
                                  {slot.pinStatus === 'duplicate' && (
                                    <span className="flex items-center gap-1.5 text-red-600">
                                      <AlertCircle className="h-3.5 w-3.5" />
                                      รหัสซ้ำในตะกร้า
                                    </span>
                                  )}
                                  {slot.pinStatus === 'invalid' && (
                                    <span style={{ color: pal.muted }}>
                                      กรอก 4 ตัวอักษร/เลข (A-Z เว้น O/I, เลข 2-9)
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}

                  {/* 1-Click Keychain Add-On Upsell (Zero Extra Shipping Cost) */}
                  {showKeychainUpsell && (
                    <label
                      className={`flex items-center gap-3 rounded-2xl bg-white p-3.5 transition-all select-none ${
                        keychainAddonSoldOut ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'
                      }`}
                      style={{
                        border: activeKeychainAddon
                          ? '1.5px solid #263447'
                          : `1px dashed ${pal.border}`,
                        backgroundColor: activeKeychainAddon ? '#F8F5EE' : '#FFFFFF',
                      }}
                    >
                      <input
                        type="checkbox"
                        disabled={keychainAddonSoldOut}
                        checked={activeKeychainAddon}
                        onChange={(e) => setKeychainAddon(e.target.checked)}
                        className="h-4 w-4 shrink-0 rounded accent-[#263447]"
                      />
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#ECE7DE]">
                        <KeychainMockup
                          editionYear="2026"
                          pinCode={allSlots[0]?.pin}
                          size={40}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold leading-snug" style={{ color: pal.ink }}>
                          + เพิ่มพวงกุญแจหมีรุ่น 2026 พร้อมแท็กรหัส 4 หลัก (+{keychainPrice}.-)
                        </p>
                        <p
                          className={`mt-0.5 text-[11px] ${
                            keychainAddonSoldOut
                              ? 'text-red-600 font-medium'
                              : keychainAddonStatus.isPreOrder
                                ? 'text-[#8A5A12] font-medium'
                                : ''
                          }`}
                          style={
                            keychainAddonSoldOut || keychainAddonStatus.isPreOrder
                              ? undefined
                              : { color: pal.muted }
                          }
                        >
                          {keychainAddonSoldOut
                            ? keychainAddonStatus.fullBadgeLabel
                            : `${
                                keychainAddonStatus.isPreOrder
                                  ? `Pre-order${
                                      keychainAddonStatus.preorderNote
                                        ? ` (${keychainAddonStatus.preorderNote})`
                                        : ''
                                    } · `
                                  : ''
                              }${
                                hasPhysicalItem
                                  ? `ส่งพร้อมพัสดุเดิม · ไม่เสียค่าส่งเพิ่ม (เหลือ ${keychain2026Available} ชิ้น)`
                                  : `ผูกแท็ก QR & รหัส 4 หลักกับการ์ด (เหลือ ${keychain2026Available} ชิ้น)`
                              }`}
                        </p>
                      </div>
                    </label>
                  )}

                  {/* 1-Click Waterproof Sticker Pack Add-On Upsell (Zero Extra Shipping Cost) */}
                  {showStickerUpsell && (
                    <label
                      className={`flex items-center gap-3 rounded-2xl bg-white p-3.5 transition-all select-none ${
                        stickerAddonSoldOut ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'
                      }`}
                      style={{
                        border: activeStickerAddon
                          ? '1.5px solid #263447'
                          : `1px dashed ${pal.border}`,
                        backgroundColor: activeStickerAddon ? '#F8F5EE' : '#FFFFFF',
                      }}
                    >
                      <input
                        type="checkbox"
                        disabled={stickerAddonSoldOut}
                        checked={activeStickerAddon}
                        onChange={(e) => setStickerAddon(e.target.checked)}
                        className="h-4 w-4 shrink-0 rounded accent-[#263447]"
                      />
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#ECE7DE]">
                        <StickerSheetMockup
                          stickerStyle={
                            cart[0]?.bearCustomization || cart[0]?.slots[0]?.bearCustomization
                              ? 'custom'
                              : 'annual'
                          }
                          editionYear="2026"
                          customization={
                            cart[0]?.bearCustomization || cart[0]?.slots[0]?.bearCustomization
                          }
                          pinCode={allSlots[0]?.pin}
                          size={30}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold leading-snug" style={{ color: pal.ink }}>
                          + เพิ่มสติ๊กเกอร์กันน้ำน้องหมี (+{STICKER_ADDON_PRICE}.-)
                        </p>
                        <p
                          className={`mt-0.5 text-[11px] ${
                            stickerAddonSoldOut
                              ? 'text-red-600 font-medium'
                              : stickerAddonStatus.isPreOrder
                                ? 'text-[#8A5A12] font-medium'
                                : ''
                          }`}
                          style={
                            stickerAddonSoldOut || stickerAddonStatus.isPreOrder
                              ? undefined
                              : { color: pal.muted }
                          }
                        >
                          {stickerAddonSoldOut
                            ? stickerAddonStatus.fullBadgeLabel
                            : `${
                                stickerAddonStatus.isPreOrder
                                  ? `Pre-order${
                                      stickerAddonStatus.preorderNote
                                        ? ` (${stickerAddonStatus.preorderNote})`
                                        : ''
                                    } · `
                                  : ''
                              }${
                                hasPhysicalItem || activeKeychainAddon
                                  ? `ส่งพร้อมพัสดุเดิม · ไม่เสียค่าส่งเพิ่ม (เหลือ ${stickerAvailable} ชิ้น)`
                                  : `ไดคัท PVC A6 + สติ๊กเกอร์ QR (เหลือ ${stickerAvailable} ชิ้น)`
                              }`}
                        </p>
                      </div>
                    </label>
                  )}

                  {/* Minimal Shipping Address Form for Physical & Keychain Add-On Orders */}
                  {hasTShirtOrder && (
                    <div
                      className="rounded-2xl bg-white p-4 space-y-3"
                      style={{ border: `1px solid ${pal.border}` }}
                    >
                      <div className="flex items-center gap-2 text-xs font-semibold">
                        <Package className="h-4 w-4" style={{ color: pal.cardBg }} />
                        <span>ข้อมูลจัดส่งพัสดุ</span>
                      </div>
                      <input
                        type="text"
                        maxLength={120}
                        value={shippingName}
                        onChange={(e) => setShippingName(e.target.value)}
                        placeholder="ชื่อผู้รับพัสดุ"
                        className="w-full rounded-xl px-3.5 py-2.5 text-sm outline-none"
                        style={{ backgroundColor: pal.surface }}
                      />
                      <input
                        type="tel"
                        maxLength={30}
                        value={shippingPhone}
                        onChange={(e) => setShippingPhone(e.target.value)}
                        placeholder="เบอร์โทร"
                        className="w-full rounded-xl px-3.5 py-2.5 font-mono text-sm outline-none"
                        style={{ backgroundColor: pal.surface }}
                      />
                      <textarea
                        rows={3}
                        maxLength={500}
                        value={shippingAddress}
                        onChange={(e) => setShippingAddress(e.target.value)}
                        placeholder="ที่อยู่จัดส่ง (บ้านเลขที่ ถนน ตำบล อำเภอ จังหวัด รหัสไปรษณีย์)"
                        className="w-full resize-none rounded-xl px-3.5 py-2.5 text-sm outline-none"
                        style={{ backgroundColor: pal.surface }}
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Step 2: PromptPay QR & Gemini Vision AI Slip Check */}
              {step === 'pay' && (
                <div className="space-y-5">
                  {(!storeOpen || Boolean(closedCartItem)) && (
                    <div
                      className="rounded-2xl px-4 py-3 text-xs font-medium text-red-700 bg-red-50"
                      style={{ border: '1px solid rgba(220,38,38,0.2)' }}
                    >
                      {!storeOpen ? storeClosedMsg : stockErrorMsg}
                    </div>
                  )}
                  <div
                    className="rounded-2xl bg-white p-6 text-center space-y-3"
                    style={{ border: `1px solid ${pal.border}` }}
                  >
                    <p className="text-xs font-medium" style={{ color: pal.muted }}>
                      สแกน PromptPay QR
                    </p>
                    {qrUrl ? (
                      <img
                        src={qrUrl}
                        alt="PromptPay QR Code"
                        referrerPolicy="no-referrer"
                        className="mx-auto h-52 w-52 rounded-xl object-contain bg-white p-1"
                      />
                    ) : (
                      <div className="mx-auto flex h-52 w-52 items-center justify-center rounded-xl bg-neutral-100">
                        <Loader2 className="h-6 w-6 animate-spin text-neutral-400" />
                      </div>
                    )}
                    <div className="space-y-0.5 pt-1">
                      <p className="font-mono text-2xl font-semibold tabular-nums" style={{ color: pal.cardBg }}>
                        ฿{totalAmount.toFixed(2)}
                      </p>
                      {shippingFee > 0 && (
                        <p className="text-[11px] tabular-nums" style={{ color: pal.muted }}>
                          ยอดรวมสินค้า ฿{subtotalAmount} + ค่าจัดส่งเหมาจ่าย ฿{shippingFee}
                        </p>
                      )}
                      <p className="text-xs" style={{ color: pal.muted }}>
                        {storeConfig.receiver_name} · {storeConfig.promptpay_id}
                      </p>
                      <p className="font-mono text-xs tabular-nums break-words" style={{ color: pal.muted }}>
                        รหัสที่จอง: {allSlots.map((s) => `#${s.pin}`).join(', ')}
                      </p>
                    </div>
                  </div>

                  {/* Slip Upload Dropzone */}
                  <div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleSlipUpload(file);
                        e.target.value = '';
                      }}
                    />
                    <button
                      type="button"
                      disabled={verifying || !storeOpen || Boolean(closedCartItem)}
                      onClick={() => fileInputRef.current?.click()}
                      className="flex w-full flex-col items-center justify-center gap-2.5 rounded-2xl border-2 border-dashed bg-white/80 px-6 py-7 text-center transition-colors hover:bg-white disabled:opacity-60"
                      style={{ borderColor: `${pal.cardBg}40` }}
                    >
                      {verifying ? (
                        <>
                          <Loader2 className="h-7 w-7 animate-spin" style={{ color: pal.cardBg }} />
                          <span className="text-sm font-medium">กำลังตรวจสลิปด้วย AI...</span>
                        </>
                      ) : (
                        <>
                          <Upload className="h-6 w-6" style={{ color: pal.cardBg }} />
                          <span className="text-sm font-medium">อัปโหลดสลิปโอนเงิน</span>
                          <span className="text-xs" style={{ color: pal.muted }}>
                            ตรวจสอบยอดและรหัสอ้างอิงอัตโนมัติ
                          </span>
                        </>
                      )}
                    </button>

                    {slipPreview && !verifying && verifyError && (
                      <div className="mt-3 flex items-center gap-3 rounded-xl bg-white p-2.5" style={{ border: `1px solid ${pal.border}` }}>
                        <img
                          src={slipPreview}
                          alt="Uploaded slip preview"
                          referrerPolicy="no-referrer"
                          className="h-12 w-12 rounded-lg object-cover"
                        />
                        <span className="text-xs text-red-600 font-medium">{verifyError}</span>
                      </div>
                    )}

                    {!slipPreview && verifyError && (
                      <p className="mt-3 flex items-center gap-1.5 text-xs font-medium text-red-600">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span>{verifyError}</span>
                      </p>
                    )}

                    {demoMode && (
                      <button
                        type="button"
                        disabled={verifying || !storeOpen || Boolean(closedCartItem)}
                        onClick={handleDemoSlipPass}
                        className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-medium transition-opacity hover:opacity-85 disabled:opacity-45"
                        style={{
                          backgroundColor: pal.surface,
                          color: pal.ink,
                          border: `1px solid ${pal.border}`,
                        }}
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>จำลองชำระเงิน (Demo)</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Step 3: Success */}
              {step === 'success' && (
                <div className="space-y-6 py-4 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                    <CheckCircle2 className="h-8 w-8" />
                  </div>
                  <div>
                    <h3 className="font-display text-2xl font-semibold">ชำระเงินสำเร็จ!</h3>
                    <p className="mt-1 text-sm" style={{ color: pal.muted }}>
                      พร้อมตกแต่งการ์ดของคุณแล้ว ({createdCards.length} รหัส)
                    </p>
                  </div>

                  <div className="space-y-3 text-left">
                    {createdCards.map((card) => {
                      const fest = getFestival(card.edition);
                      const copied = copiedCode === card.code;
                      return (
                        <div
                          key={card.code}
                          className="rounded-2xl bg-white p-4 space-y-3"
                          style={{ border: `1px solid ${pal.border}` }}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <span className="text-sm font-semibold">{fest.nameTh}</span>
                              {card.edition_serial && (
                                <span
                                  className="ml-2 inline-flex items-center rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums"
                                  style={{ backgroundColor: pal.surface, color: pal.ink }}
                                >
                                  รุ่นที่ {card.edition_serial}
                                </span>
                              )}
                              {card.addon_serial && (
                                <span
                                  className="ml-1 inline-flex items-center rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums"
                                  style={{ backgroundColor: pal.surface, color: pal.muted }}
                                >
                                  Add-On {card.addon_serial}
                                </span>
                              )}
                            </div>
                            <span className="font-mono text-base font-bold tracking-widest tabular-nums shrink-0" style={{ color: fest.palette.cardBg }}>
                              #{card.code}
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                handleClose();
                                onOpenCard(card.code);
                              }}
                              className="rounded-xl px-3 py-2.5 text-xs font-medium text-white transition-opacity hover:opacity-90"
                              style={{ backgroundColor: fest.palette.cardBg }}
                            >
                              {card.edition === 'wallpaper' ? 'เปิดแต่งหมี' : 'ตกแต่งการ์ดทันที'}
                            </button>
                            <button
                              type="button"
                              onClick={() => copyCardLink(card.code)}
                              className="inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-medium transition-colors"
                              style={{
                                backgroundColor: pal.surface,
                                color: pal.ink,
                              }}
                            >
                              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                              <span>{copied ? 'คัดลอกแล้ว' : 'คัดลอกลิงก์'}</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Personal Founder Thank-You Note Card */}
                  <div
                    className="rounded-2xl px-5 py-5 text-left space-y-3"
                    style={{
                      backgroundColor: pal.surface,
                      border: `1px solid ${pal.border}`,
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="text-[11px] font-medium tracking-[0.14em] uppercase"
                        style={{ color: pal.muted }}
                      >
                        โน้ตขอบคุณจากเจ้าของร้าน · c16.29
                      </span>
                      <span className="text-[11px]" style={{ color: pal.muted }}>
                        Handcrafted With Care
                      </span>
                    </div>

                    <p className="text-sm leading-relaxed" style={{ color: pal.ink }}>
                      {storeConfig.thank_you_note?.trim() ||
                        'ขอบคุณจากใจที่ไว้วางใจให้ c16.29 ได้ร่วมดูแลความทรงจำแฮนด์เมดและเรื่องราวแสนพิเศษของคุณนะคะ ออเดอร์ทุกชิ้นจะได้รับการตรวจเช็กด้วยความใส่ใจ เขียนรหัสด้วยลายมือ และแพ็กอย่างทะนุถนอมก่อนส่งถึงมือคุณค่ะ'}
                    </p>

                    <div
                      className="pt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                      style={{ borderTop: `1px solid ${pal.border}` }}
                    >
                      <span className="font-display font-medium" style={{ color: pal.ink }}>
                        — {storeConfig.founder_name?.trim() || 'Chali | Founder of c16.29'}
                      </span>
                      <span className="text-[11px]" style={{ color: pal.muted }}>
                        “ไม่มีอะไรที่เป็นไปไม่ได้”
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Footer Action */}
            {step === 'pins' && cart.length > 0 && (
              <div
                className="px-6 py-4 space-y-3"
                style={{ borderTop: `1px solid ${pal.border}`, backgroundColor: pal.canvas }}
              >
                <div className="space-y-1.5 text-sm">
                  <div className="flex items-center justify-between text-xs" style={{ color: pal.muted }}>
                    <span>ยอดรวมสินค้า ({totalPins} รหัส)</span>
                    <span className="font-mono tabular-nums">฿{subtotalAmount}</span>
                  </div>
                  {hasTShirtOrder && (
                    <div className="flex items-center justify-between text-xs" style={{ color: pal.muted }}>
                      <span>ค่าจัดส่งเหมาจ่าย</span>
                      <span className="font-mono tabular-nums">
                        {shippingFee === 0 ? 'ฟรี (฿0)' : `฿${shippingFee}`}
                      </span>
                    </div>
                  )}
                  <div
                    className="flex items-center justify-between pt-1.5"
                    style={{ borderTop: `1px solid ${pal.border}` }}
                  >
                    <span className="font-medium">ยอดชำระสุทธิ</span>
                    <span className="font-mono text-lg font-semibold tabular-nums">฿{totalAmount}</span>
                  </div>
                </div>
                {stockErrorMsg && (
                  <p className="flex items-center gap-1.5 text-xs font-medium text-red-600">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    <span>{stockErrorMsg}</span>
                  </p>
                )}
                <button
                  type="button"
                  disabled={!canProceedToPay}
                  onClick={() => {
                    setVerifyError('');
                    setSlipPreview('');
                    setStep('pay');
                  }}
                  className="w-full rounded-xl py-3 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                  style={{ backgroundColor: pal.cardBg }}
                >
                  ดำเนินการชำระเงิน
                </button>
              </div>
            )}

            {step === 'pay' && (
              <div
                className="px-6 py-4"
                style={{ borderTop: `1px solid ${pal.border}`, backgroundColor: pal.canvas }}
              >
                <button
                  type="button"
                  disabled={verifying}
                  onClick={() => setStep('pins')}
                  className="w-full rounded-xl py-2.5 text-sm font-medium transition-colors hover:bg-black/5"
                >
                  ย้อนกลับ
                </button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
