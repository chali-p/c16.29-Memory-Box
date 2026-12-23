import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Gift, Loader2, Lock, MessageCircleQuestion, ShoppingBag, Volume2, VolumeX, X } from 'lucide-react';
import { AboutStoryModal } from './components/AboutStoryModal';
import { AdminPanel } from './components/AdminPanel';
import { AmbientParticles } from './components/AmbientParticles';
import { BearMascot } from './components/BearMascot';
import { CartCheckoutDrawer } from './components/CartCheckoutDrawer';
import { CatalogDrawer } from './components/CatalogDrawer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FreeChristmasCreatorModal } from './components/FreeChristmasCreatorModal';
import {
  HandmadeFrameDesignerModal,
  type ConfiguredHandmadeFrameItem,
} from './components/HandmadeFrameDesignerModal';
import { MagicSnowTrail } from './components/MagicSnowTrail';
import { PinLookupModal } from './components/PinLookupModal';
import { ReceiverExperience } from './components/ReceiverExperience';
import { SenderCreator } from './components/SenderCreator';
import { ShopAssistantDrawer } from './components/ShopAssistantDrawer';
import { StickerDesignerModal, type ConfiguredStickerItem } from './components/StickerDesignerModal';
import { TShirtDesignerModal, type ConfiguredTeeItem } from './components/TShirtDesignerModal';
import { DEFAULT_STORE_CONFIG, getFestival, getPinSlotCount } from './data/festivals';
import { resolveActiveHomeFestival } from './data/seasonSchedule';
import {
  createDefaultInventoryMap,
  getInventorySkuForProduct,
  getInventoryUnitsNeeded,
  getRemainingStock,
  isProductSaleClosed,
  isStoreOpen,
  isValidLookupPin,
  sanitizeAlphanumericPin,
} from './data/inventory';
import {
  buildCardPath,
  buildFreeCardPath,
  buildReceiverOpenPath,
  extractRouteIdFromPath,
} from './lib/cardLinks';
import {
  fetchCardByCode,
  fetchFreeCardById,
  fetchInventory,
  fetchStoreConfig,
  isValidFreeCardId,
  sanitizeFreeCardId,
  testFirestoreConnection,
} from './lib/firebase';
import { AmbientBgMusicPlayer, playTapChime } from './lib/musicBox';
import type {
  AppView,
  BagEditionYear,
  BearCustomization,
  CartItem,
  FestivalId,
  InventoryItem,
  InventorySku,
  MemoryCard,
  PinSlot,
  ShirtSize,
  StoreConfig,
} from './types';

function resolveViewFromLocation(): AppView {
  const pathMatch = extractRouteIdFromPath(window.location.pathname);
  if (pathMatch.kind === 'admin') {
    return { type: 'admin' };
  }
  if (pathMatch.kind === 'free_card' && pathMatch.id) {
    return { type: 'free_card', freeId: pathMatch.id };
  }
  if (pathMatch.kind === 'card' && pathMatch.id) {
    return { type: 'card', code: pathMatch.id };
  }
  if (pathMatch.kind === 'open') {
    return { type: 'receiver_entry' };
  }

  const params = new URLSearchParams(window.location.search);
  const freeRaw = params.get('free');
  const freeId = freeRaw ? sanitizeFreeCardId(freeRaw) : '';
  if (freeId && isValidFreeCardId(freeId)) {
    return { type: 'free_card', freeId };
  }
  const codeRaw = params.get('code');
  const code = codeRaw ? sanitizeAlphanumericPin(codeRaw) : '';
  if (code && isValidLookupPin(code)) {
    return { type: 'card', code };
  }
  if (params.get('open') === '1' || params.get('mode') === 'open') {
    return { type: 'receiver_entry' };
  }
  return { type: 'home' };
}

function shouldAutoOpenPinModal(): boolean {
  const pathMatch = extractRouteIdFromPath(window.location.pathname);
  if (pathMatch.kind === 'open') return true;
  const params = new URLSearchParams(window.location.search);
  return params.get('open') === '1';
}

function shouldAutoOpenFreeCreator(): boolean {
  const pathMatch = extractRouteIdFromPath(window.location.pathname);
  if (pathMatch.kind === 'create_free') return true;
  const params = new URLSearchParams(window.location.search);
  return params.get('create_free') === '1';
}

function MemoryBoxApp() {
  const [view, setView] = useState<AppView>(resolveViewFromLocation);
  const [storeConfig, setStoreConfig] = useState<StoreConfig>(DEFAULT_STORE_CONFIG);
  const [inventory, setInventory] = useState<Record<InventorySku, InventoryItem>>(
    createDefaultInventoryMap,
  );
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [catalogSeasonalKey, setCatalogSeasonalKey] = useState(0);
  const [teeDesignerOpen, setTeeDesignerOpen] = useState(false);
  const [teeDesignerMode, setTeeDesignerMode] = useState<'single' | 'couple'>('single');
  const [stickerDesignerOpen, setStickerDesignerOpen] = useState(false);
  const [frameDesignerOpen, setFrameDesignerOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [freeCreatorOpen, setFreeCreatorOpen] = useState<boolean>(shouldAutoOpenFreeCreator);
  const [pinModalOpen, setPinModalOpen] = useState<boolean>(shouldAutoOpenPinModal);
  const [cart, setCart] = useState<CartItem[]>([]);

  // Active card view state
  const [activeCard, setActiveCard] = useState<MemoryCard | null>(null);
  const [cardLoading, setCardLoading] = useState(false);
  const [cardNotFound, setCardNotFound] = useState(false);

  // Re-evaluate Bangkok date periodically so open tabs switch themes seamlessly at midnight
  const [dateTick, setDateTick] = useState<number>(() => Date.now());
  useEffect(() => {
    const refreshDate = () => setDateTick(Date.now());
    const id = window.setInterval(refreshDate, 10 * 60 * 1000);
    document.addEventListener('visibilitychange', refreshDate);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', refreshDate);
    };
  }, []);

  const activeFestival = getFestival(
    resolveActiveHomeFestival(storeConfig, new Date(dateTick)),
  );
  const pal = activeFestival.palette;

  const [bgmMuted, setBgmMuted] = useState<boolean>(() => {
    try {
      return localStorage.getItem('c1629_bgm_muted') === 'true';
    } catch {
      return false;
    }
  });
  const [bgmPlaying, setBgmPlaying] = useState(false);
  const bgmRef = useRef<AmbientBgMusicPlayer | null>(null);
  const festivalIdRef = useRef<FestivalId>(activeFestival.id);
  festivalIdRef.current = activeFestival.id;

  const refreshInventory = () => {
    fetchInventory().then(setInventory).catch(() => {});
  };

  // Startup Firestore connection check, store config & physical stock load
  useEffect(() => {
    testFirestoreConnection();
    fetchStoreConfig().then(setStoreConfig).catch(() => {});
    refreshInventory();
  }, []);

  // Dispose ambient audio player on unmount
  useEffect(() => {
    return () => {
      bgmRef.current?.dispose();
      bgmRef.current = null;
    };
  }, []);

  // Browser-safe background music box / kalimba auto-start on first user interaction (Home & Storefront)
  useEffect(() => {
    if (view.type !== 'home' || bgmMuted) {
      bgmRef.current?.pause(0.35);
      setBgmPlaying(false);
      return;
    }

    const startAmbient = () => {
      if (!bgmRef.current) {
        bgmRef.current = new AmbientBgMusicPlayer();
      }
      const started = bgmRef.current.start(festivalIdRef.current, 1.5);
      if (started) setBgmPlaying(true);
    };

    // If audio was already unlocked earlier in this session, resume softly right away
    if (bgmRef.current) {
      startAmbient();
      return;
    }

    const onFirstGesture = (e: Event) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-bgm-toggle="true"]')) return;
      startAmbient();
      window.removeEventListener('pointerdown', onFirstGesture, true);
      window.removeEventListener('keydown', onFirstGesture, true);
    };

    window.addEventListener('pointerdown', onFirstGesture, true);
    window.addEventListener('keydown', onFirstGesture, true);
    return () => {
      window.removeEventListener('pointerdown', onFirstGesture, true);
      window.removeEventListener('keydown', onFirstGesture, true);
    };
  }, [view.type, bgmMuted]);

  // Adapt happy melody automatically whenever Admin's active_home_festival changes
  useEffect(() => {
    if (view.type === 'home' && !bgmMuted) {
      bgmRef.current?.switchFestivalIfPlaying(activeFestival.id);
    }
  }, [activeFestival.id, view.type, bgmMuted]);

  // Pause gently when browser tab is hidden and resume softly when visible
  useEffect(() => {
    const onVis = () => {
      if (document.hidden) {
        bgmRef.current?.pause(0.25);
        setBgmPlaying(false);
      } else if (view.type === 'home' && !bgmMuted && bgmRef.current) {
        const started = bgmRef.current.start(festivalIdRef.current, 1.0);
        if (started) setBgmPlaying(true);
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [view.type, bgmMuted]);

  const handleToggleBgm = () => {
    setBgmMuted((prev) => {
      const nextMuted = !prev;
      try {
        localStorage.setItem('c1629_bgm_muted', String(nextMuted));
      } catch {
        // Ignore storage errors
      }
      if (nextMuted) {
        bgmRef.current?.pause(0.3);
        setBgmPlaying(false);
      } else {
        if (!bgmRef.current) {
          bgmRef.current = new AmbientBgMusicPlayer();
        }
        const started = bgmRef.current.start(festivalIdRef.current, 1.5);
        setBgmPlaying(started);
      }
      return nextMuted;
    });
  };

  // Browser back/forward navigation
  useEffect(() => {
    const onPop = () => {
      setView(resolveViewFromLocation());
      setPinModalOpen(shouldAutoOpenPinModal());
      setFreeCreatorOpen(shouldAutoOpenFreeCreator());
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Load card whenever entering card or free_card view
  useEffect(() => {
    if (view.type !== 'card' && view.type !== 'free_card') {
      setActiveCard(null);
      setCardNotFound(false);
      return;
    }
    let cancelled = false;
    setCardLoading(true);
    setCardNotFound(false);
    const loader =
      view.type === 'free_card'
        ? fetchFreeCardById(view.freeId)
        : fetchCardByCode(view.code);
    loader
      .then((card) => {
        if (cancelled) return;
        if (card) {
          setActiveCard(card);
        } else {
          setActiveCard(null);
          setCardNotFound(true);
        }
      })
      .catch(() => {
        if (!cancelled) setCardNotFound(true);
      })
      .finally(() => {
        if (!cancelled) setCardLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [view]);

  const navigateHome = () => {
    window.history.pushState({}, '', '/');
    setView({ type: 'home' });
  };

  const navigateCard = (code: string) => {
    const clean = sanitizeAlphanumericPin(code);
    if (!isValidLookupPin(clean)) return;
    window.history.pushState({}, '', buildCardPath(clean));
    setView({ type: 'card', code: clean });
  };

  const navigateFreeCard = (freeId: string) => {
    const clean = sanitizeFreeCardId(freeId);
    if (!isValidFreeCardId(clean)) return;
    window.history.pushState({}, '', buildFreeCardPath(clean));
    setView({ type: 'free_card', freeId: clean });
  };

  const navigateAdmin = () => {
    window.history.pushState({}, '', '/admin');
    setView({ type: 'admin' });
  };

  const navigateReceiverEntry = () => {
    window.history.pushState({}, '', buildReceiverOpenPath());
    setPinModalOpen(true);
    setView({ type: 'receiver_entry' });
  };

  const handleAddToCart = (productId: FestivalId) => {
    if (isProductSaleClosed(productId, storeConfig)) return;
    const id = `${productId}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const slotCount = getPinSlotCount(productId);
    const defaultEditions: FestivalId[] =
      productId === 'couple_set'
        ? ['valentine', 'anniversary']
        : productId === 'year_pass'
          ? ['christmas', 'new_year', 'valentine', 'songkran', 'birthday']
          : [productId];

    const slots: PinSlot[] = Array.from({ length: slotCount }, (_, i) => ({
      slotId: `${id}_s${i}`,
      pin: '',
      pinStatus: 'idle',
      edition: defaultEditions[i % defaultEditions.length],
    }));

    setCart((prev) => [...prev, { id, productId, slots }]);
  };

  const handleAddTShirtToCart = (payload: ConfiguredTeeItem) => {
    if (isProductSaleClosed('limited_tee', storeConfig)) return;
    const id = `limited_tee_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const slots: PinSlot[] = [
      {
        slotId: `${id}_s0`,
        pin: '',
        pinStatus: 'idle',
        edition: 'limited_tee',
      },
    ];
    setCart((prev) => [
      ...prev,
      {
        id,
        productId: 'limited_tee',
        shirtSize: payload.shirtSize,
        teeStyle: payload.teeStyle,
        teeEditionYear: payload.editionYear,
        ...(payload.bearCustomization ? { bearCustomization: payload.bearCustomization } : {}),
        slots,
      },
    ]);
    setCatalogOpen(false);
    setCartOpen(true);
  };

  const handleAddCoupleTeesToCart = (pair: [ConfiguredTeeItem, ConfiguredTeeItem]) => {
    if (isProductSaleClosed('couple_tee', storeConfig)) return;
    const id = `couple_tee_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const slots: PinSlot[] = pair.map((tee, idx) => ({
      slotId: `${id}_s${idx}`,
      pin: '',
      pinStatus: 'idle',
      edition: 'couple_tee',
      shirtSize: tee.shirtSize,
      teeStyle: tee.teeStyle,
      teeEditionYear: tee.editionYear,
      ...(tee.bearCustomization ? { bearCustomization: tee.bearCustomization } : {}),
    }));
    setCart((prev) => [
      ...prev,
      {
        id,
        productId: 'couple_tee',
        slots,
      },
    ]);
    setCatalogOpen(false);
    setCartOpen(true);
  };

  const handleAddKeyboardBagToCart = (editionYear: BagEditionYear) => {
    if (isProductSaleClosed('keyboard_bag', storeConfig)) return;
    const id = `keyboard_bag_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const slots: PinSlot[] = [
      {
        slotId: `${id}_s0`,
        pin: '',
        pinStatus: 'idle',
        edition: 'keyboard_bag',
      },
    ];
    setCart((prev) => [
      ...prev,
      {
        id,
        productId: 'keyboard_bag',
        bagEditionYear: editionYear,
        slots,
      },
    ]);
    setCatalogOpen(false);
    setCartOpen(true);
  };

  const handleAddKeychainToCart = (editionYear: BagEditionYear) => {
    if (isProductSaleClosed('limited_keychain', storeConfig)) return;
    const id = `limited_keychain_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const slots: PinSlot[] = [
      {
        slotId: `${id}_s0`,
        pin: '',
        pinStatus: 'idle',
        edition: 'limited_keychain',
      },
    ];
    setCart((prev) => [
      ...prev,
      {
        id,
        productId: 'limited_keychain',
        bagEditionYear: editionYear,
        slots,
      },
    ]);
    setCatalogOpen(false);
    setCartOpen(true);
  };

  const handleAddPlushBearToCart = (editionYear: BagEditionYear) => {
    if (isProductSaleClosed('plush_bear', storeConfig)) return;
    const id = `plush_bear_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const slots: PinSlot[] = [
      {
        slotId: `${id}_s0`,
        pin: '',
        pinStatus: 'idle',
        edition: 'plush_bear',
      },
    ];
    setCart((prev) => [
      ...prev,
      {
        id,
        productId: 'plush_bear',
        bagEditionYear: editionYear,
        slots,
      },
    ]);
    setCatalogOpen(false);
    setCartOpen(true);
  };

  const handleAddStickerToCart = (payload: ConfiguredStickerItem) => {
    if (isProductSaleClosed('sticker_pack', storeConfig)) return;
    const id = `sticker_pack_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const slots: PinSlot[] = [
      {
        slotId: `${id}_s0`,
        pin: '',
        pinStatus: 'idle',
        edition: 'sticker_pack',
      },
    ];
    setCart((prev) => [
      ...prev,
      {
        id,
        productId: 'sticker_pack',
        stickerStyle: payload.stickerStyle,
        bagEditionYear: payload.editionYear,
        bearCustomization: payload.bearCustomization,
        slots,
      },
    ]);
    setCatalogOpen(false);
    setCartOpen(true);
  };

  const handleAddHandmadeFrameToCart = (payload: ConfiguredHandmadeFrameItem) => {
    if (isProductSaleClosed('handmade_frame', storeConfig)) return;
    const id = `handmade_frame_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const slots: PinSlot[] = [
      {
        slotId: `${id}_s0`,
        pin: '',
        pinStatus: 'idle',
        edition: 'handmade_frame',
      },
    ];
    setCart((prev) => [
      ...prev,
      {
        id,
        productId: 'handmade_frame',
        frameStyle: payload.frameStyle,
        frameCharms: payload.frameCharms,
        frameCharmLayout: payload.frameCharmLayout,
        frameInitial: payload.frameInitial,
        slots,
      },
    ]);
    setCatalogOpen(false);
    setCartOpen(true);
  };

  const handleUpdateCartSlot = (itemId: string, slotId: string, patch: Partial<PinSlot>) => {
    setCart((prev) =>
      prev.map((item) =>
        item.id === itemId
          ? {
              ...item,
              slots: item.slots.map((s) => (s.slotId === slotId ? { ...s, ...patch } : s)),
            }
          : item,
      ),
    );
  };

  const handleRemoveCartItem = (id: string) => {
    setCart((prev) => prev.filter((item) => item.id !== id));
  };

  const totalCartPins = cart.reduce((sum, item) => sum + item.slots.length, 0);

  const cartReservedBySku = cart.reduce((acc, item) => {
    const sku = getInventorySkuForProduct(item.productId, item.bagEditionYear ?? '2026');
    if (sku) {
      acc[sku] = (acc[sku] ?? 0) + getInventoryUnitsNeeded(item.productId);
    }
    return acc;
  }, {} as Partial<Record<InventorySku, number>>);

  const teeStock = getRemainingStock(inventory, 'custom_tshirt');
  const teeRemaining = Math.max(0, teeStock.remaining - (cartReservedBySku.custom_tshirt ?? 0));
  const stickerStock = getRemainingStock(inventory, 'sticker_pack');
  const stickerRemaining = Math.max(0, stickerStock.remaining - (cartReservedBySku.sticker_pack ?? 0));
  const frameStock = getRemainingStock(inventory, 'handmade_frame');
  const frameRemaining = Math.max(0, frameStock.remaining - (cartReservedBySku.handmade_frame ?? 0));

  // --- ADMIN ROUTE ---
  if (view.type === 'admin') {
    return (
      <AdminPanel
        storeConfig={storeConfig}
        inventory={inventory}
        onConfigUpdated={setStoreConfig}
        onInventoryUpdated={(sku, nextItem) =>
          setInventory((prev) => ({ ...prev, [sku]: nextItem }))
        }
        onRefreshInventory={refreshInventory}
        onOpenCard={navigateCard}
        onBackHome={navigateHome}
      />
    );
  }

  // --- RECEIVER MODE STEP 1: PURE VISUAL ENTRY (ZERO TEXT, PULSING BELLY HEART) ---
  if (view.type === 'receiver_entry') {
    return (
      <div
        className="relative flex min-h-screen w-full items-center justify-center overflow-hidden paper-grain"
        style={{ backgroundColor: pal.canvas }}
      >
        <AmbientParticles edition={activeFestival.id} surface="light" count={16} />
        <MagicSnowTrail active />

        <button
          type="button"
          onClick={() => {
            setPinModalOpen(false);
            navigateHome();
          }}
          aria-label="ปิดและกลับหน้าหลัก"
          title="กลับหน้าหลัก"
          className="fixed top-5 right-5 z-30 flex h-10 w-10 items-center justify-center rounded-full bg-white/85 backdrop-blur-xs shadow-2xs transition-all hover:scale-105 hover:bg-white focus-visible:outline-2"
          style={{ color: pal.ink, border: `1px solid ${pal.border}` }}
        >
          <X className="h-5 w-5" />
        </button>

        <div
          className="pointer-events-none absolute h-80 w-80 sm:h-[420px] sm:w-[420px] rounded-full blur-3xl opacity-55"
          style={{ backgroundColor: pal.surface }}
          aria-hidden="true"
        />

        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 flex items-center justify-center"
        >
          <BearMascot
            festival={activeFestival}
            size={320}
            interactiveHeart
            onHeartClick={() => {
              playTapChime(2);
              setPinModalOpen(true);
            }}
          />

          {/* Soft blinking/pulsing glow directly over the bear's pink belly heart */}
          <button
            type="button"
            onClick={() => {
              playTapChime(2);
              setPinModalOpen(true);
            }}
            aria-label="Open PIN keypad"
            className="animate-pulse absolute left-1/2 top-[72.5%] h-14 w-14 -translate-x-1/2 -translate-y-1/2 rounded-full blur-md opacity-70 focus-visible:outline-2"
            style={{ backgroundColor: pal.heart }}
          />
          <span
            aria-hidden="true"
            className="animate-heart-ripple pointer-events-none absolute left-1/2 top-[72.5%] h-12 w-12 -translate-x-1/2 -translate-y-1/2 rounded-full border-2"
            style={{ borderColor: pal.heart }}
          />
        </motion.div>

        <PinLookupModal
          open={pinModalOpen}
          onClose={() => setPinModalOpen(false)}
          festival={activeFestival}
          onSubmitPin={navigateCard}
          showSampleHint={false}
        />
      </div>
    );
  }

  // --- CARD ROUTE (?code=XXXX or ?free=XXXXXXXX) ---
  if (view.type === 'card' || view.type === 'free_card') {
    const activeDisplayCode = view.type === 'free_card' ? view.freeId : view.code;
    if (cardLoading) {
      return (
        <div
          className="min-h-screen flex flex-col items-center justify-center gap-3"
          style={{ backgroundColor: pal.canvas, color: pal.ink }}
        >
          <Loader2 className="h-6 w-6 animate-spin" style={{ color: pal.cardBg }} />
          <span className="font-mono text-xs tabular-nums" style={{ color: pal.muted }}>
            #{activeDisplayCode}
          </span>
        </div>
      );
    }

    if (cardNotFound || !activeCard) {
      return (
        <div
          className="relative min-h-screen flex flex-col items-center justify-center px-6 text-center gap-5 paper-grain"
          style={{ backgroundColor: pal.canvas, color: pal.ink }}
        >
          <button
            type="button"
            onClick={() => {
              setPinModalOpen(false);
              navigateHome();
            }}
            aria-label="ปิดและกลับหน้าหลัก"
            title="กลับหน้าหลัก"
            className="fixed top-5 right-5 z-30 flex h-10 w-10 items-center justify-center rounded-full bg-white/85 backdrop-blur-xs shadow-2xs transition-all hover:scale-105 hover:bg-white focus-visible:outline-2"
            style={{ color: pal.ink, border: `1px solid ${pal.border}` }}
          >
            <X className="h-5 w-5" />
          </button>
          <BearMascot festival={activeFestival} size={150} />
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-semibold">ไม่พบการ์ด #{activeDisplayCode}</h1>
            <p className="text-sm" style={{ color: pal.muted }}>
              {view.type === 'free_card'
                ? 'ตรวจสอบลิงก์การ์ดคริสต์มาสอีกครั้ง'
                : 'ตรวจสอบรหัส 4 หลักอีกครั้ง'}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setPinModalOpen(true)}
              className="rounded-xl px-5 py-2.5 text-sm font-medium text-white"
              style={{ backgroundColor: pal.cardBg }}
            >
              กรอกรหัสใหม่
            </button>
            <button
              type="button"
              onClick={navigateHome}
              className="rounded-xl px-5 py-2.5 text-sm font-medium hover:bg-black/5"
            >
              หน้าหลัก
            </button>
          </div>
          <PinLookupModal
            open={pinModalOpen}
            onClose={() => setPinModalOpen(false)}
            festival={activeFestival}
            onSubmitPin={navigateCard}
          />
        </div>
      );
    }

    if (!activeCard.is_completed) {
      return (
        <SenderCreator
          card={activeCard}
          onCompleted={(updated) => setActiveCard(updated)}
          onOpenCard={navigateCard}
          onBackHome={navigateHome}
        />
      );
    }

    return (
      <ReceiverExperience
        card={activeCard}
        onBackHome={navigateHome}
        onCreateFreeCard={() => {
          navigateHome();
          setFreeCreatorOpen(true);
        }}
      />
    );
  }

  // --- CLEAN MASCOT HOME & STOREFRONT ---
  return (
    <div
      className="relative flex min-h-screen flex-col paper-grain transition-colors duration-500"
      style={{ backgroundColor: pal.canvas, color: pal.ink }}
    >
      {/* Dynamic festival falling particle overlay */}
      <AmbientParticles edition={activeFestival.id} surface="light" count={16} />
      <MagicSnowTrail active />

      {/* 3-Zone Top Bar */}
      <header className="relative z-20 mx-auto flex w-full max-w-6xl items-center justify-between gap-8 px-6 py-5 sm:px-10">
        <button
          type="button"
          onClick={navigateHome}
          className="font-display text-lg font-semibold tracking-tight whitespace-nowrap shrink-0"
        >
          c16.29 | Memory Box
        </button>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium" style={{ color: pal.muted }}>
          <button
            type="button"
            onClick={() => setCatalogOpen(true)}
            className="hover:opacity-100 opacity-85 transition-opacity whitespace-nowrap shrink-0 underline-offset-4 hover:underline"
          >
            เลือกการ์ด
          </button>
          <button
            type="button"
            onClick={navigateReceiverEntry}
            className="hover:opacity-100 opacity-85 transition-opacity whitespace-nowrap shrink-0 underline-offset-4 hover:underline"
          >
            เปิดการ์ด
          </button>
          <button
            type="button"
            onClick={() => navigateCard('2512')}
            className="hover:opacity-100 opacity-85 transition-opacity whitespace-nowrap shrink-0 underline-offset-4 hover:underline"
          >
            ตัวอย่าง
          </button>
          <button
            type="button"
            onClick={() => setAssistantOpen(true)}
            className="hover:opacity-100 opacity-85 transition-opacity whitespace-nowrap shrink-0 underline-offset-4 hover:underline"
          >
            ถามไวตอบไว
          </button>
          <button
            type="button"
            onClick={() => {
              playTapChime(2);
              setCatalogSeasonalKey((k) => k + 1);
              setCatalogOpen(true);
            }}
            title="การ์ดคริสต์มาสส่งฟรี"
            className="group inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-all hover:scale-105 whitespace-nowrap shrink-0"
            style={{
              backgroundColor: '#FCE8EB',
              color: '#B84A4A',
              border: '1px solid rgba(217, 123, 134, 0.38)',
            }}
          >
            <Gift className="h-3.5 w-3.5 shrink-0 transition-transform group-hover:-rotate-12" />
            <span>Free</span>
          </button>
          {storeConfig.show_about_button === true && (
            <button
              type="button"
              onClick={() => setAboutOpen(true)}
              className="hover:opacity-100 opacity-85 transition-opacity whitespace-nowrap shrink-0 underline-offset-4 hover:underline"
            >
              ✨ About c16.29
            </button>
          )}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              playTapChime(2);
              setCatalogSeasonalKey((k) => k + 1);
              setCatalogOpen(true);
            }}
            title="การ์ดคริสต์มาสส่งฟรี"
            className="md:hidden group inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-semibold transition-all hover:scale-105 whitespace-nowrap shrink-0"
            style={{
              backgroundColor: '#FCE8EB',
              color: '#B84A4A',
              border: '1px solid rgba(217, 123, 134, 0.38)',
            }}
          >
            <Gift className="h-3.5 w-3.5 shrink-0" />
            <span>Free</span>
          </button>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-medium text-white transition-opacity hover:opacity-90 whitespace-nowrap shrink-0"
            style={{ backgroundColor: pal.cardBg }}
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span className="tabular-nums">
              ตะกร้า{totalCartPins > 0 ? ` (${totalCartPins})` : ''}
            </span>
          </button>

          {/* Minimalist icon-only circular Sound Toggle */}
          <button
            type="button"
            data-bgm-toggle="true"
            onClick={handleToggleBgm}
            aria-label={bgmMuted || !bgmPlaying ? 'เปิดเสียงเพลง' : 'ปิดเสียงเพลง'}
            title={bgmMuted ? 'เปิดเสียงเพลง' : 'ปิดเสียงเพลง'}
            className="flex h-8.5 w-8.5 items-center justify-center rounded-full transition-all hover:scale-105"
            style={{
              backgroundColor: pal.surface,
              color: bgmMuted ? pal.muted : pal.ink,
              border: `1px solid ${pal.border}`,
            }}
          >
            {bgmMuted ? (
              <VolumeX className="h-3.5 w-3.5" />
            ) : (
              <Volume2 className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </header>

      {/* Spacious Centered Mascot Stage ("Press the Bear's Heart") */}
      <main className="relative flex flex-1 flex-col items-center justify-center px-6 py-8 text-center overflow-hidden">
        {/* Cozy draped fairy-light garland across top of stage */}
        <svg
          viewBox="0 0 900 74"
          className="pointer-events-none absolute top-0 left-1/2 w-full max-w-4xl -translate-x-1/2 opacity-80"
          aria-hidden="true"
        >
          <path
            d="M0 8C220 66 680 66 900 8"
            stroke={pal.gold}
            strokeOpacity="0.45"
            strokeWidth="1.6"
            fill="none"
          />
          {[80, 175, 275, 385, 515, 625, 725, 820].map((x, idx) => {
            const y = 20 + Math.sin((idx / 7) * Math.PI) * 32;
            return (
              <g key={x}>
                <circle
                  cx={x}
                  cy={y + 4}
                  r="12"
                  fill={idx % 2 === 0 ? pal.gold : pal.heart}
                  fillOpacity="0.18"
                />
                <circle
                  cx={x}
                  cy={y + 4}
                  r="3.8"
                  fill={idx % 2 === 0 ? '#F6D983' : pal.heart}
                />
              </g>
            );
          })}
        </svg>

        {/* Soft ambient festival tint halo & floating stars */}
        <div
          className="pointer-events-none absolute h-80 w-80 sm:h-[440px] sm:w-[440px] rounded-full blur-3xl opacity-55"
          style={{ backgroundColor: pal.surface }}
          aria-hidden="true"
        />
        <div className="pointer-events-none absolute inset-0 mx-auto max-w-3xl" aria-hidden="true">
          {[
            { left: '12%', top: '28%', size: 12, delay: '0s' },
            { left: '86%', top: '26%', size: 14, delay: '0.8s' },
            { left: '16%', top: '68%', size: 10, delay: '1.6s' },
            { left: '82%', top: '70%', size: 11, delay: '2.2s' },
          ].map((st, i) => (
            <svg
              key={i}
              viewBox="0 0 24 24"
              width={st.size}
              height={st.size}
              className="animate-gentle-drift absolute opacity-60"
              style={{ left: st.left, top: st.top, animationDelay: st.delay }}
            >
              <path
                d="M12 2L14.2 9.2L21.5 11.5L14.2 13.8L12 21L9.8 13.8L2.5 11.5L9.8 9.2Z"
                fill={i % 2 === 0 ? pal.gold : pal.heart}
              />
            </svg>
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 flex flex-col items-center"
        >
          <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-balance">
            {activeFestival.shortGreeting}
          </h1>
          {!isStoreOpen(storeConfig) && (
            <p
              className="mt-3 max-w-md rounded-xl px-4 py-2 text-xs font-medium"
              style={{
                backgroundColor: '#FAF2E2',
                color: '#6E4811',
                border: '1px solid rgba(180, 128, 48, 0.28)',
              }}
            >
              {storeConfig.store_closed_message?.trim() ||
                'ขณะนี้ร้านปิดรับออเดอร์ชั่วคราว ขออภัยในความไม่สะดวกนะคะ'}
            </p>
          )}

          {/* Interactive Bear Mascot + Magic Wand Tap Hint + Festival Symbol */}
          <div className="mt-6 sm:mt-8 relative flex flex-col items-center">
            <div className="relative flex items-end justify-center">
              <motion.div
                whileHover={{ y: -4 }}
                transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                className="relative z-10"
              >
                <BearMascot
                  festival={activeFestival}
                  size={308}
                  interactiveHeart
                  onHeartClick={() => {
                    playTapChime(2);
                    setCatalogOpen(true);
                  }}
                />

                {/* Soft pearly-white magic aura ring centered on the bear's belly heart */}
                <span
                  aria-hidden="true"
                  className="animate-heart-ripple pointer-events-none absolute left-1/2 top-[72.5%] h-14 w-14 -translate-x-1/2 -translate-y-1/2 rounded-full border-2"
                  style={{
                    borderColor: 'rgba(255, 255, 255, 0.92)',
                    boxShadow: '0 0 14px rgba(255, 255, 255, 0.85), 0 0 22px rgba(208, 224, 242, 0.48)',
                  }}
                />

                {/* Dreamy White Magic Snow & Twinkling Stars around the bear's heart */}
                <button
                  type="button"
                  onClick={() => {
                    playTapChime(2);
                    setCatalogOpen(true);
                  }}
                  aria-label="แตะที่หัวใจเพื่อเลือกการ์ด"
                  className="animate-magic-float absolute left-1/2 top-[72.5%] z-20 h-28 w-28 -translate-x-1/2 -translate-y-1/2 rounded-full focus-visible:outline-2"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0) 68%)',
                  }}
                >
                  <svg
                    viewBox="0 0 120 120"
                    className="h-full w-full overflow-visible"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    aria-hidden="true"
                  >
                    <defs>
                      <filter id="whiteMagicGlow" x="-60%" y="-60%" width="220%" height="220%">
                        <feGaussianBlur stdDeviation="2.4" result="blur" />
                        <feColorMatrix
                          in="blur"
                          type="matrix"
                          values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.95 0"
                          result="whiteBlur"
                        />
                        <feMerge>
                          <feMergeNode in="whiteBlur" />
                          <feMergeNode in="SourceGraphic" />
                        </feMerge>
                      </filter>
                    </defs>

                    <g filter="url(#whiteMagicGlow)">
                      {/* Large 4-point twinkling star top-right of heart */}
                      <path
                        d="M84 26L86.4 33.6L94 36L86.4 38.4L84 46L81.6 38.4L74 36L81.6 33.6Z"
                        fill="#FFFFFF"
                        stroke="rgba(200, 218, 236, 0.55)"
                        strokeWidth="0.7"
                        className="animate-magic-twinkle"
                        style={{ animationDelay: '0s', animationDuration: '2.2s' }}
                      />
                      {/* Delicate 4-point star bottom-left of heart */}
                      <path
                        d="M31 74L33 80.5L39.5 82.5L33 84.5L31 91L29 84.5L22.5 82.5L29 80.5Z"
                        fill="#FFFFFF"
                        stroke="rgba(200, 218, 236, 0.5)"
                        strokeWidth="0.65"
                        className="animate-magic-twinkle"
                        style={{ animationDelay: '0.65s', animationDuration: '2.5s' }}
                      />
                      {/* Mini white magic star top-left of heart */}
                      <path
                        d="M36 33L37.5 37.5L42 39L37.5 40.5L36 45L34.5 40.5L30 39L34.5 37.5Z"
                        fill="#FFFFFF"
                        className="animate-magic-twinkle"
                        style={{ animationDelay: '1.1s', animationDuration: '2.1s' }}
                      />
                      {/* Mini twinkling star bottom-right */}
                      <path
                        d="M88 73L89.4 77.4L93.8 78.8L89.4 80.2L88 84.6L86.6 80.2L82.2 78.8L86.6 77.4Z"
                        fill="#FFFFFF"
                        className="animate-magic-twinkle"
                        style={{ animationDelay: '0.35s', animationDuration: '2.6s' }}
                      />
                      {/* Tiny 6-branch snow crystal floating right */}
                      <g
                        transform="translate(96 56)"
                        stroke="#FFFFFF"
                        strokeWidth="1.35"
                        strokeLinecap="round"
                        className="animate-magic-twinkle"
                        style={{ animationDelay: '0.9s', animationDuration: '2.8s' }}
                      >
                        <line x1="0" y1="-5.5" x2="0" y2="5.5" />
                        <line x1="-4.8" y1="-2.8" x2="4.8" y2="2.8" />
                        <line x1="-4.8" y1="2.8" x2="4.8" y2="-2.8" />
                      </g>
                      {/* Soft snow crystal floating upper-left */}
                      <g
                        transform="translate(24 54)"
                        stroke="#FFFFFF"
                        strokeWidth="1.2"
                        strokeLinecap="round"
                        className="animate-magic-twinkle"
                        style={{ animationDelay: '1.5s', animationDuration: '2.7s' }}
                      >
                        <line x1="0" y1="-4.5" x2="0" y2="4.5" />
                        <line x1="-3.9" y1="-2.3" x2="3.9" y2="2.3" />
                        <line x1="-3.9" y1="2.3" x2="3.9" y2="-2.3" />
                      </g>
                      {/* Tiny pearly snow dust orbs */}
                      <circle
                        cx="72"
                        cy="25"
                        r="2"
                        fill="#FFFFFF"
                        className="animate-magic-twinkle"
                        style={{ animationDelay: '0.45s', animationDuration: '1.9s' }}
                      />
                      <circle
                        cx="48"
                        cy="92"
                        r="1.9"
                        fill="#FFFFFF"
                        className="animate-magic-twinkle"
                        style={{ animationDelay: '1.3s', animationDuration: '2.3s' }}
                      />
                      <circle
                        cx="60"
                        cy="22"
                        r="1.5"
                        fill="#FFFFFF"
                        className="animate-magic-twinkle"
                        style={{ animationDelay: '1.75s', animationDuration: '2.0s' }}
                      />
                      <circle
                        cx="75"
                        cy="89"
                        r="1.6"
                        fill="#FFFFFF"
                        className="animate-magic-twinkle"
                        style={{ animationDelay: '0.8s', animationDuration: '2.4s' }}
                      />
                    </g>
                  </svg>
                </button>
              </motion.div>
            </div>
          </div>
        </motion.div>
      </main>

      {/* Quiet Footer with Q&A Guide Button and Secret Admin Lock Icon */}
      <footer className="relative z-20 mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-6 py-5 sm:px-10 text-xs" style={{ color: pal.muted }}>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setAssistantOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/85 px-3.5 py-2 text-xs font-medium shadow-2xs transition-all hover:bg-white whitespace-nowrap shrink-0"
            style={{ color: pal.ink, border: `1px solid ${pal.border}` }}
          >
            <MessageCircleQuestion className="h-3.5 w-3.5" />
            <span>ถามไวตอบไว</span>
          </button>
          {storeConfig.show_about_button === true && (
            <button
              type="button"
              onClick={() => setAboutOpen(true)}
              className="inline-flex items-center gap-1 rounded-full bg-white/70 px-3.5 py-2 text-xs font-medium transition-all hover:bg-white whitespace-nowrap shrink-0"
              style={{ color: pal.muted, border: `1px solid ${pal.border}` }}
            >
              <span>✨ About c16.29</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={navigateReceiverEntry}
            className="hover:underline underline-offset-4 md:hidden"
          >
            เปิดการ์ด
          </button>
          <button
            type="button"
            onClick={() => navigateCard('2512')}
            className="hover:underline underline-offset-4 md:hidden"
          >
            ตัวอย่าง #2512
          </button>
          <button
            type="button"
            onClick={navigateAdmin}
            aria-label="Admin"
            title="Admin"
            className="flex h-8 w-8 items-center justify-center rounded-lg opacity-40 hover:opacity-100 transition-opacity"
          >
            <Lock className="h-3.5 w-3.5" />
          </button>
        </div>
      </footer>

      {/* Drawers & Modals */}
      <CatalogDrawer
        open={catalogOpen}
        onClose={() => setCatalogOpen(false)}
        openSeasonalKey={catalogSeasonalKey}
        onOpenFreeChristmas={() => setFreeCreatorOpen(true)}
        storeConfig={storeConfig}
        activeFestival={activeFestival}
        cartCount={totalCartPins}
        cart={cart}
        inventory={inventory}
        onAddToCart={handleAddToCart}
        onOpenCart={() => setCartOpen(true)}
        onOpenAssistant={() => setAssistantOpen(true)}
        onOpenTShirtDesigner={() => {
          setTeeDesignerMode('single');
          setTeeDesignerOpen(true);
        }}
        onOpenCoupleTeeDesigner={() => {
          setTeeDesignerMode('couple');
          setTeeDesignerOpen(true);
        }}
        onOpenStickerDesigner={() => setStickerDesignerOpen(true)}
        onOpenHandmadeFrameDesigner={() => setFrameDesignerOpen(true)}
        onAddKeyboardBagToCart={handleAddKeyboardBagToCart}
        onAddKeychainToCart={handleAddKeychainToCart}
        onAddPlushBearToCart={handleAddPlushBearToCart}
      />

      <TShirtDesignerModal
        open={teeDesignerOpen}
        mode={teeDesignerMode}
        onClose={() => setTeeDesignerOpen(false)}
        storeConfig={storeConfig}
        price={
          teeDesignerMode === 'couple'
            ? storeConfig.couple_tee_price
            : storeConfig.price_tshirt
        }
        remainingStock={teeRemaining}
        stockLimit={teeStock.limit}
        onAddTShirtToCart={handleAddTShirtToCart}
        onAddCoupleTeesToCart={handleAddCoupleTeesToCart}
      />

      <StickerDesignerModal
        open={stickerDesignerOpen}
        onClose={() => setStickerDesignerOpen(false)}
        storeConfig={storeConfig}
        price={storeConfig.sticker_price}
        remainingStock={stickerRemaining}
        stockLimit={stickerStock.limit}
        onAddStickerToCart={handleAddStickerToCart}
      />

      <HandmadeFrameDesignerModal
        open={frameDesignerOpen}
        onClose={() => setFrameDesignerOpen(false)}
        storeConfig={storeConfig}
        basePrice={storeConfig.handmade_frame_price}
        charmUnitPrice={storeConfig.charm_addon_price}
        remainingStock={frameRemaining}
        stockLimit={frameStock.limit}
        onAddFrameToCart={handleAddHandmadeFrameToCart}
      />

      <CartCheckoutDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        storeConfig={storeConfig}
        activeFestival={activeFestival}
        inventory={inventory}
        onInventoryRefresh={refreshInventory}
        onUpdateCartSlot={handleUpdateCartSlot}
        onRemoveCartItem={handleRemoveCartItem}
        onClearCart={() => setCart([])}
        onOpenCard={navigateCard}
        onOpenCatalog={() => setCatalogOpen(true)}
      />

      <PinLookupModal
        open={pinModalOpen}
        onClose={() => setPinModalOpen(false)}
        festival={activeFestival}
        onSubmitPin={navigateCard}
      />

      <ShopAssistantDrawer
        open={assistantOpen}
        onClose={() => setAssistantOpen(false)}
        storeConfig={storeConfig}
        activeFestival={activeFestival}
        inventory={inventory}
        onOpenCatalog={() => setCatalogOpen(true)}
        onOpenPinEntry={() => setPinModalOpen(true)}
        onOpenSampleCard={() => navigateCard('2512')}
      />

      <AboutStoryModal
        open={aboutOpen}
        onClose={() => setAboutOpen(false)}
        storeConfig={storeConfig}
        activeFestival={activeFestival}
        onOpenCatalog={() => setCatalogOpen(true)}
      />

      <FreeChristmasCreatorModal
        open={freeCreatorOpen}
        onClose={() => setFreeCreatorOpen(false)}
        onOpenCardLink={(shareType, cardId) => {
          if (shareType === 'free') {
            navigateFreeCard(cardId);
          } else {
            navigateCard(cardId);
          }
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MemoryBoxApp />
    </ErrorBoundary>
  );
}
