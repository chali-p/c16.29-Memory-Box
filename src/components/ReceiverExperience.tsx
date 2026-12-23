import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Dices,
  Download,
  Gift,
  Loader2,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getFestival } from '../data/festivals';
import {
  getDefaultOutfit,
  getRandomOutfit,
  getWardrobeOptions,
  WARDROBE_TABS,
  type WardrobeCategory,
} from '../data/wardrobe';
import { MusicBoxPlayer, playTapChime } from '../lib/musicBox';
import { exportMemoryCardVideo } from '../lib/videoExporter';
import type { BearOutfitSelection, MemoryCard } from '../types';
import { AmbientParticles } from './AmbientParticles';
import { BearMascot } from './BearMascot';
import { FestivalSymbol } from './FestivalSymbol';
import { OpenWardrobeScene } from './OpenWardrobeScene';

interface ReceiverExperienceProps {
  card: MemoryCard;
  onBackHome: () => void;
  onCreateFreeCard?: () => void;
}

type Stage = 1 | 2 | 3;

interface TimeLeft {
  done: boolean;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function computeTimeLeft(targetMs: number, nowMs: number): TimeLeft {
  const diff = targetMs - nowMs;
  if (diff <= 0) return { done: true, days: 0, hours: 0, minutes: 0, seconds: 0 };
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return { done: false, days, hours, minutes, seconds };
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

const CAPSULE_COLORS = ['#F2A6B8', '#98C9B7', '#F6D186', '#B9AEE6', '#F4B69C'];

export function ReceiverExperience({ card, onBackHome, onCreateFreeCard }: ReceiverExperienceProps) {
  const festival = getFestival(card.edition);
  const pal = festival.palette;

  const isFreeCard = Boolean(card.is_free_card || card.trans_ref?.startsWith('FREE_XMAS_'));
  const isWallpaper = card.edition === 'wallpaper';
  const isGachapon = card.edition === 'gachapon_coupon';
  const isTimeCapsule = card.edition === 'time_capsule';
  const isCountdown = card.edition === 'countdown';
  const isGroupCard = card.edition === 'group_card';

  const unlockMs = useMemo(() => {
    if (!isTimeCapsule || !card.extra_data?.unlock_date) return 0;
    const t = new Date(card.extra_data.unlock_date).getTime();
    return Number.isNaN(t) ? 0 : t;
  }, [isTimeCapsule, card.extra_data?.unlock_date]);

  const targetMs = useMemo(() => {
    if (!isCountdown || !card.extra_data?.target_date) return 0;
    const t = new Date(card.extra_data.target_date).getTime();
    return Number.isNaN(t) ? 0 : t;
  }, [isCountdown, card.extra_data?.target_date]);

  const [nowMs, setNowMs] = useState(() => Date.now());
  const isLockedCapsule = isTimeCapsule && unlockMs > nowMs;

  useEffect(() => {
    if (!isLockedCapsule && !targetMs) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [isLockedCapsule, targetMs]);

  const [stage, setStage] = useState<Stage>(1);
  const [wardrobeTab, setWardrobeTab] = useState<WardrobeCategory>('hat');
  const [outfit, setOutfit] = useState<BearOutfitSelection>(() => {
    if (card.bear_customization) {
      return {
        hat: card.bear_customization.hat,
        face: card.bear_customization.face,
        top: card.bear_customization.top,
        neck: card.bear_customization.neck,
        prop: card.bear_customization.prop,
      };
    }
    return getDefaultOutfit(festival);
  });
  const [symbolStep, setSymbolStep] = useState(0);
  const [burstKey, setBurstKey] = useState(0);
  const [lockedShakeKey, setLockedShakeKey] = useState(0);
  const [photoIdx, setPhotoIdx] = useState(0);
  const [muted, setMuted] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportPct, setExportPct] = useState(0);
  const [exportError, setExportError] = useState('');

  // Wallpaper background tone swatches
  const wallpaperTones = useMemo(
    () => [
      { id: 'cream', bg: '#FAF5EC', ink: '#3B302A', label: 'ครีม' },
      { id: 'theme', bg: pal.cardBg, ink: pal.cardText, label: 'ธีม' },
      { id: 'blush', bg: '#F7E3E8', ink: '#4A2E37', label: 'ชมพู' },
      { id: 'sage', bg: '#E1EDE6', ink: '#253D31', label: 'เขียวอ่อน' },
      { id: 'butter', bg: '#FBF1D5', ink: '#493B22', label: 'เนย' },
      { id: 'night', bg: '#22283A', ink: '#F5EFE6', label: 'มิดไนท์' },
    ],
    [pal.cardBg, pal.cardText],
  );
  const [wallpaperTone, setWallpaperTone] = useState(0);
  const [savingWallpaper, setSavingWallpaper] = useState(false);

  // Gachapon spin state
  const coupons = card.extra_data?.coupons ?? [];
  const gachaCount = Math.max(coupons.length, card.images.length, 1);
  const [revealedCount, setRevealedCount] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [lastSpinIdx, setLastSpinIdx] = useState<number | null>(null);

  const playerRef = useRef<MusicBoxPlayer | null>(null);
  const bearSvgRef = useRef<SVGSVGElement | null>(null);
  const symbolSvgRef = useRef<SVGSVGElement | null>(null);

  const tabOptions = useMemo(
    () => getWardrobeOptions(wardrobeTab, festival),
    [wardrobeTab, festival],
  );

  // Clean up music box on unmount
  useEffect(() => {
    return () => {
      playerRef.current?.stop();
    };
  }, []);

  // Auto-cycle Polaroid slideshow in Finale (Stage 3)
  useEffect(() => {
    if (stage !== 3 || card.images.length <= 1) return;
    const id = window.setInterval(() => {
      setPhotoIdx((prev) => (prev + 1) % card.images.length);
    }, 3400);
    return () => window.clearInterval(id);
  }, [stage, card.images.length]);

  const startMusic = () => {
    if (!playerRef.current) {
      playerRef.current = new MusicBoxPlayer();
    }
    if (!muted) {
      playerRef.current.start(festival.melody);
    }
  };

  const toggleMute = () => {
    if (muted) {
      setMuted(false);
      if (!playerRef.current) playerRef.current = new MusicBoxPlayer();
      playerRef.current.start(festival.melody);
    } else {
      setMuted(true);
      playerRef.current?.stop();
    }
  };

  const handleTapSymbol = () => {
    if (symbolStep >= 3) return;
    const next = symbolStep + 1;
    playTapChime(next - 1);
    setSymbolStep(next);
    setBurstKey((k) => k + 1);
  };

  const handleSpinGachapon = () => {
    if (spinning) return;
    setSpinning(true);
    playTapChime(revealedCount % 4);
    const nextIdx = revealedCount < gachaCount ? revealedCount : (lastSpinIdx ?? 0) + 1;
    const wrappedIdx = nextIdx % gachaCount;
    window.setTimeout(() => {
      setSpinning(false);
      setLastSpinIdx(wrappedIdx);
      setRevealedCount((prev) => Math.min(gachaCount, prev + 1));
      setBurstKey((k) => k + 1);
      playTapChime(3);
    }, 620);
  };

  const isGiftUnlocked = isGachapon ? revealedCount > 0 : symbolStep >= 3;

  const handleGiftBoxTap = () => {
    if (!isGiftUnlocked) {
      setLockedShakeKey((k) => k + 1);
      return;
    }
    playTapChime(3);
    setStage(3);
    startMusic();
  };

  const handleDownloadWallpaper = async () => {
    const svgEl = bearSvgRef.current;
    if (!svgEl) return;
    setSavingWallpaper(true);
    try {
      const tone = wallpaperTones[wallpaperTone] ?? wallpaperTones[0];
      const W = 1080;
      const H = 1920;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');

      // Background fill
      ctx.fillStyle = tone.bg;
      ctx.fillRect(0, 0, W, H);

      // Soft radial spotlight behind bear
      const grad = ctx.createRadialGradient(W / 2, H * 0.52, 40, W / 2, H * 0.52, 520);
      grad.addColorStop(0, 'rgba(255,255,255,0.28)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Minimal decorative sparkles / dots
      const dots = [
        [180, 420, 7],
        [890, 380, 9],
        [240, 1460, 8],
        [840, 1500, 6],
        [150, 940, 5],
        [930, 880, 7],
        [540, 310, 6],
      ];
      ctx.fillStyle = pal.gold;
      ctx.globalAlpha = 0.48;
      for (const [x, y, r] of dots) {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Serialize BearMascot SVG
      const clone = svgEl.cloneNode(true) as SVGSVGElement;
      clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      clone.setAttribute('width', '740');
      clone.setAttribute('height', '797');
      const svgStr = new XMLSerializer().serializeToString(clone);
      const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
      const svgUrl = URL.createObjectURL(svgBlob);

      await new Promise<void>((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
          ctx.drawImage(img, (W - 740) / 2, H * 0.32, 740, 797);
          URL.revokeObjectURL(svgUrl);
          resolve();
        };
        img.onerror = (e) => {
          URL.revokeObjectURL(svgUrl);
          reject(e);
        };
        img.src = svgUrl;
      });

      // Subtle caption & c16.29 wordmark
      const caption = card.recipient_name?.trim();
      ctx.textAlign = 'center';
      ctx.fillStyle = tone.ink;
      if (caption && caption !== 'c16.29') {
        ctx.font = '600 48px "Fraunces", Georgia, serif';
        ctx.fillText(caption, W / 2, H * 0.78);
      }
      ctx.globalAlpha = 0.55;
      ctx.font = '500 28px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('c16.29 · Memory Box', W / 2, H * 0.89);
      ctx.globalAlpha = 1;

      const pngUrl = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = pngUrl;
      a.download = `c1629-wallpaper-${card.code}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch {
      setExportError('ดาวน์โหลดวอลเปเปอร์ไม่สำเร็จ');
    } finally {
      setSavingWallpaper(false);
    }
  };

  const handleExportVideo = async () => {
    setExportError('');
    setExporting(true);
    setExportPct(0);
    const wasPlaying = !muted;
    playerRef.current?.stop();

    try {
      const { blob, ext } = await exportMemoryCardVideo({
        card,
        festival,
        bearSvg: bearSvgRef.current,
        symbolSvg: symbolSvgRef.current,
        onProgress: setExportPct,
      });

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `c1629-${card.code}-${festival.id}.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'บันทึกวิดีโอไม่สำเร็จ');
    } finally {
      setExporting(false);
      setExportPct(0);
      if (wasPlaying) {
        playerRef.current?.start(festival.melody);
      }
    }
  };

  // --- TIME CAPSULE SLEEPING-BEAR LOCK SCREEN ---
  if (isLockedCapsule) {
    const left = computeTimeLeft(unlockMs, nowMs);
    const unlockFormatted = new Date(unlockMs).toLocaleString('th-TH', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
    return (
      <div
        className="relative min-h-screen flex flex-col overflow-hidden paper-grain"
        style={{ backgroundColor: pal.cardBg, color: pal.cardText }}
      >
        <AmbientParticles edition={festival.id} surface="dark" count={14} />

        <header className="relative z-20 mx-auto flex w-full max-w-3xl items-center justify-between px-5 py-4">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 text-xs font-medium opacity-80 hover:opacity-100"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>c16.29</span>
          </button>
          <span className="font-mono text-xs tabular-nums" style={{ color: pal.gold }}>
            #{card.code}
          </span>
        </header>

        <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 pb-12 text-center">
          <p className="text-xs opacity-75">
            ถึง {card.recipient_name || 'คนพิเศษ'} · Time Capsule
          </p>
          <h1 className="font-display text-3xl font-semibold mt-1">
            น้องหมีกำลังรอเวลา...
          </h1>

          {/* Cute Sleeping Bear SVG */}
          <div className="my-7">
            <svg viewBox="0 0 260 210" width="220" height="178" fill="none" aria-hidden="true">
              {/* Glow cloud / pillow */}
              <ellipse cx="130" cy="170" rx="92" ry="22" fill="#FAF6F0" fillOpacity="0.16" />
              <ellipse cx="130" cy="154" rx="74" ry="26" fill="#FAF6F0" />
              {/* Sleeping crescent moon */}
              <path
                d="M204 42C194 45 190 56 196 65C201 73 213 75 221 69C212 70 204 63 203 54C202 49 203 45 204 42Z"
                fill={pal.gold}
              />
              {/* Floating Zzz */}
              <text x="166" y="72" fill={pal.gold} fontSize="15" fontWeight="700" opacity="0.9">
                z
              </text>
              <text x="180" y="56" fill={pal.gold} fontSize="20" fontWeight="700" opacity="0.75">
                Z
              </text>
              {/* Curled bear body */}
              <ellipse cx="136" cy="134" rx="54" ry="34" fill="#B58A67" />
              {/* Blanket */}
              <path
                d="M84 134C102 118 160 116 188 138C186 156 164 164 132 164C104 164 86 154 84 134Z"
                fill={pal.accent}
              />
              {/* Bear head resting on pillow */}
              <circle cx="96" cy="116" r="34" fill="#C49A76" />
              <circle cx="71" cy="92" r="12" fill="#C49A76" />
              <circle cx="71" cy="92" r="6.5" fill="#E8C9B0" />
              <circle cx="118" cy="90" r="12" fill="#C49A76" />
              <circle cx="118" cy="90" r="6.5" fill="#E8C9B0" />
              {/* Muzzle */}
              <ellipse cx="96" cy="124" rx="14" ry="11" fill="#F2E2D2" />
              <ellipse cx="96" cy="120" rx="4.5" ry="3.2" fill="#4A3628" />
              {/* Closed happy sleeping eyes */}
              <path d="M79 114Q84 119 89 114" stroke="#4A3628" strokeWidth="2.4" strokeLinecap="round" />
              <path d="M103 114Q108 119 113 114" stroke="#4A3628" strokeWidth="2.4" strokeLinecap="round" />
              {/* Rosy cheeks */}
              <circle cx="75" cy="123" r="4.5" fill={pal.heart} fillOpacity="0.65" />
              <circle cx="117" cy="123" r="4.5" fill={pal.heart} fillOpacity="0.65" />
              {/* Little paw */}
              <ellipse cx="122" cy="134" rx="11" ry="8" fill="#C49A76" />
            </svg>
          </div>

          {/* Tabular Live Countdown */}
          <div className="grid grid-cols-4 gap-3 w-full max-w-xs">
            {[
              { val: String(left.days), label: 'วัน' },
              { val: pad2(left.hours), label: 'ชม.' },
              { val: pad2(left.minutes), label: 'นาที' },
              { val: pad2(left.seconds), label: 'วิ' },
            ].map((box) => (
              <div
                key={box.label}
                className="rounded-2xl bg-white/10 py-3.5 px-2 backdrop-blur-xs"
              >
                <p className="font-mono text-2xl font-semibold tabular-nums">{box.val}</p>
                <p className="text-[11px] opacity-75 mt-0.5">{box.label}</p>
              </div>
            ))}
          </div>

          <p className="mt-5 text-xs opacity-70 tabular-nums">
            เปิดได้ {unlockFormatted}
          </p>
        </main>
      </div>
    );
  }

  const currentPhoto = card.images[photoIdx] ?? null;
  const activeCoupon = isGachapon && coupons.length > 0 ? coupons[photoIdx % coupons.length] : '';
  const countdownLeft = isCountdown && targetMs ? computeTimeLeft(targetMs, nowMs) : null;
  const groupEntries = isGroupCard ? card.extra_data?.group_entries ?? [] : [];

  return (
    <div
      className="relative min-h-screen flex flex-col overflow-x-hidden transition-colors duration-500 paper-grain"
      style={{
        backgroundColor: stage === 3 ? pal.cardBg : pal.canvas,
        color: stage === 3 ? pal.cardText : pal.ink,
      }}
    >
      {/* Dynamic festival falling particle overlay (non-intrusive, 16 particles) */}
      <AmbientParticles
        edition={festival.id}
        surface={stage === 3 ? 'dark' : 'light'}
        count={16}
      />

      {/* Subtle Top Bar */}
      <header className="relative z-20 mx-auto flex w-full max-w-3xl items-center justify-between px-5 py-4">
        <button
          type="button"
          onClick={() => {
            playerRef.current?.stop();
            onBackHome();
          }}
          className="inline-flex items-center gap-1.5 text-xs font-medium opacity-80 hover:opacity-100 transition-opacity"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>c16.29</span>
        </button>

        {isWallpaper ? (
          <span className="font-mono text-xs tabular-nums opacity-65">
            #{card.code} · Wallpaper
          </span>
        ) : stage < 3 ? (
          <div className="flex items-center gap-2 font-mono text-xs tabular-nums opacity-65">
            <span>#{card.code}</span>
            <span aria-hidden="true">·</span>
            <span>{stage} / 2</span>
          </div>
        ) : (
          <span className="font-mono text-xs tabular-nums" style={{ color: pal.gold }}>
            #{card.code}
          </span>
        )}

        <div className="w-14 flex justify-end">
          {stage === 3 && (
            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? 'เปิดเสียง' : 'ปิดเสียง'}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 transition-colors"
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
          )}
        </div>
      </header>

      {/* Hidden SVG ref for crisp Wallpaper PNG export */}
      {isWallpaper && (
        <div className="pointer-events-none fixed -left-[9999px] top-0 opacity-0" aria-hidden="true">
          <BearMascot ref={bearSvgRef} festival={festival} outfit={outfit} size={320} />
        </div>
      )}

      {/* Main Stage Area */}
      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-4 sm:px-5 pb-10 pt-1">
        <AnimatePresence mode="wait">
          {/* STAGE 1: CONSISTENT OPEN WOODEN WARDROBE (FIRST SCREEN AFTER PIN) */}
          {stage === 1 && (
            <motion.section
              key="stage-1"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-lg flex flex-col items-center text-center"
            >
              <p className="text-xs font-medium" style={{ color: pal.muted }}>
                {isWallpaper
                  ? `${festival.nameTh} · 1080×1920`
                  : `ถึง ${card.recipient_name || 'คนพิเศษ'} · ${festival.nameTh}${
                      card.bear_customization?.customText
                        ? ` · "${card.bear_customization.customText.toUpperCase()}"`
                        : ''
                    }`}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-semibold mt-0.5">
                ตู้เสื้อผ้าน้องหมี
              </h1>

              {/* Open Cozy Wooden Wardrobe — consistent across ALL festivals */}
              <div className="mt-2 mb-3 w-full">
                <OpenWardrobeScene festival={festival} outfit={outfit} />
              </div>

              {/* Wardrobe Accessory Tray */}
              <div
                className="w-full rounded-3xl bg-white/95 p-3.5 sm:p-4 shadow-sm space-y-3"
                style={{ border: `1px solid ${pal.border}` }}
              >
                {/* Category Tabs + Random / Reset */}
                <div className="flex items-center justify-between gap-2">
                  <div
                    className="flex flex-1 items-center gap-1 overflow-x-auto rounded-xl p-1"
                    style={{ backgroundColor: pal.surface }}
                  >
                    {WARDROBE_TABS.map((t) => {
                      const active = wardrobeTab === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setWardrobeTab(t.id)}
                          className={`flex-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-all whitespace-nowrap ${
                            active ? 'bg-white shadow-xs' : 'opacity-65 hover:opacity-100'
                          }`}
                          style={{ color: pal.ink }}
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
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors hover:bg-black/5"
                    style={{ border: `1px solid ${pal.border}` }}
                  >
                    <Dices className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playTapChime(0);
                      setOutfit(getDefaultOutfit(festival));
                    }}
                    title="รีเซ็ตชุด"
                    aria-label="รีเซ็ตชุด"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors hover:bg-black/5"
                    style={{ border: `1px solid ${pal.border}` }}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Scrollable Option Chips */}
                <div className="grid max-h-[152px] grid-cols-3 gap-2 overflow-y-auto pr-0.5 sm:grid-cols-4">
                  {tabOptions.map((opt) => {
                    const selected = outfit[wardrobeTab] === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          playTapChime(1);
                          setOutfit((prev) => ({ ...prev, [wardrobeTab]: opt.id }));
                        }}
                        className={`flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-left text-[11px] font-medium transition-all ${
                          selected ? 'shadow-sm' : 'hover:opacity-90'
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

                {/* Wallpaper background tone picker */}
                {isWallpaper && (
                  <div
                    className="flex items-center justify-between gap-2 pt-2"
                    style={{ borderTop: `1px solid ${pal.border}` }}
                  >
                    <span className="text-[11px] font-medium" style={{ color: pal.muted }}>
                      สีพื้นหลัง
                    </span>
                    <div className="flex items-center gap-2">
                      {wallpaperTones.map((tone, i) => (
                        <button
                          key={tone.id}
                          type="button"
                          onClick={() => setWallpaperTone(i)}
                          aria-label={tone.label}
                          title={tone.label}
                          className={`h-6 w-6 rounded-full border transition-transform ${
                            wallpaperTone === i ? 'scale-115 ring-2 ring-offset-1' : 'opacity-80 hover:opacity-100'
                          }`}
                          style={{
                            backgroundColor: tone.bg,
                            borderColor: 'rgba(0,0,0,0.18)',
                          }}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {exportError && isWallpaper && (
                <p className="mt-2 text-xs text-red-600">{exportError}</p>
              )}

              {isWallpaper ? (
                <button
                  type="button"
                  disabled={savingWallpaper}
                  onClick={handleDownloadWallpaper}
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-medium text-white shadow-sm transition-opacity hover:opacity-90 disabled:opacity-60"
                  style={{ backgroundColor: pal.cardBg }}
                >
                  {savingWallpaper ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>กำลังสร้างภาพ...</span>
                    </>
                  ) : (
                    <>
                      <Download className="h-4 w-4" />
                      <span>ดาวน์โหลดวอลเปเปอร์</span>
                    </>
                  )}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    playTapChime(2);
                    setStage(2);
                  }}
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-medium text-white shadow-sm transition-opacity hover:opacity-90"
                  style={{ backgroundColor: pal.cardBg }}
                >
                  <span>แต่งตัวเสร็จแล้ว</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}
            </motion.section>
          )}

          {/* STAGE 2: PADLOCKED GIFT BOX + FESTIVAL SYMBOL DECORATION (OR GACHAPON) */}
          {stage === 2 && (
            <motion.section
              key="stage-2-unlock"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 1.04 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-xl flex flex-col items-center text-center"
            >
              <p className="text-xs font-medium" style={{ color: pal.muted }}>
                {isGiftUnlocked
                  ? 'ปลดล็อกแล้ว · แตะกล่องของขวัญ'
                  : isGachapon
                    ? `หมุนตู้เพื่อปลดล็อก (${revealedCount}/${gachaCount})`
                    : `แตะตกแต่ง 3 ครั้งเพื่อปลดล็อก (${symbolStep}/3)`}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-semibold mt-1">
                {isGiftUnlocked
                  ? 'เปิดกล่องของขวัญ'
                  : isGachapon
                    ? 'ตู้กาชาปองน้องหมี'
                    : festival.symbolNameTh}
              </h1>

              {/* Side-by-side (sm+) / Stacked Interactive Stage: Symbol + Padlocked Gift Box */}
              <div className="my-6 flex w-full flex-col items-center justify-center gap-6 sm:flex-row sm:gap-8">
                {/* LEFT: Interactive Festival Symbol OR Bear Gachapon Machine */}
                {isGachapon ? (
                  <div className="relative flex flex-col items-center">
                    <motion.button
                      type="button"
                      disabled={spinning}
                      onClick={handleSpinGachapon}
                      animate={spinning ? { rotate: [-2.5, 2.5, -2.5, 2, 0] } : { rotate: 0 }}
                      transition={{ duration: 0.55 }}
                      className="relative rounded-3xl p-2 focus-visible:outline-2"
                      aria-label="หมุนกาชาปอง"
                    >
                      <svg viewBox="0 0 240 260" width="184" height="200" fill="none">
                        <ellipse cx="120" cy="246" rx="70" ry="10" fill="#2A2421" fillOpacity="0.12" />
                        <circle cx="76" cy="40" r="18" fill={pal.cardBg} />
                        <circle cx="76" cy="40" r="9" fill={pal.heart} />
                        <circle cx="164" cy="40" r="18" fill={pal.cardBg} />
                        <circle cx="164" cy="40" r="9" fill={pal.heart} />
                        <circle cx="120" cy="100" r="66" fill="#FFFDF9" stroke={pal.cardBg} strokeWidth="4" />
                        {[
                          { cx: 92, cy: 118, c: CAPSULE_COLORS[0] },
                          { cx: 120, cy: 124, c: CAPSULE_COLORS[1] },
                          { cx: 148, cy: 116, c: CAPSULE_COLORS[2] },
                          { cx: 106, cy: 96, c: CAPSULE_COLORS[3] },
                          { cx: 136, cy: 94, c: CAPSULE_COLORS[4] },
                        ].map((cap, idx) => (
                          <g key={idx}>
                            <circle cx={cap.cx} cy={cap.cy} r="15" fill={cap.c} />
                            <path
                              d={`M${cap.cx - 15} ${cap.cy} A15 15 0 0 0 ${cap.cx + 15} ${cap.cy} Z`}
                              fill="#FFFFFF"
                              fillOpacity="0.82"
                            />
                            <line
                              x1={cap.cx - 14}
                              y1={cap.cy}
                              x2={cap.cx + 14}
                              y2={cap.cy}
                              stroke={pal.cardBg}
                              strokeOpacity="0.22"
                              strokeWidth="1.5"
                            />
                          </g>
                        ))}
                        <path
                          d="M76 74C84 56 102 46 118 46"
                          stroke="#FFFFFF"
                          strokeWidth="6"
                          strokeLinecap="round"
                          opacity="0.75"
                        />
                        <rect x="64" y="34" width="112" height="22" rx="11" fill={pal.cardBg} />
                        <rect x="54" y="152" width="132" height="88" rx="18" fill={pal.cardBg} />
                        <rect x="66" y="160" width="108" height="10" rx="5" fill={pal.gold} fillOpacity="0.55" />
                        <g
                          style={{
                            transformOrigin: '100px 200px',
                            transform: spinning ? 'rotate(240deg)' : 'rotate(0deg)',
                            transition: 'transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)',
                          }}
                        >
                          <circle cx="100" cy="200" r="20" fill="#FAF6F0" stroke={pal.gold} strokeWidth="3" />
                          <rect x="85" y="196" width="30" height="8" rx="4" fill={pal.accent} />
                        </g>
                        <rect x="136" y="184" width="34" height="36" rx="10" fill="#2A2421" fillOpacity="0.35" />
                        {lastSpinIdx !== null && (
                          <circle
                            cx="153"
                            cy="208"
                            r="11"
                            fill={CAPSULE_COLORS[lastSpinIdx % CAPSULE_COLORS.length]}
                            stroke="#FFFFFF"
                            strokeWidth="2"
                          />
                        )}
                      </svg>
                    </motion.button>
                  </div>
                ) : (
                  <div className="relative flex items-center justify-center">
                    <div
                      className="pointer-events-none absolute h-52 w-52 rounded-full border border-dashed opacity-45"
                      style={{ borderColor: pal.gold }}
                      aria-hidden="true"
                    />

                    {/* Tap sparkle burst */}
                    <AnimatePresence>
                      {burstKey > 0 && (
                        <motion.div
                          key={burstKey}
                          initial={{ scale: 0.65, opacity: 0.95 }}
                          animate={{ scale: 1.35, opacity: 0 }}
                          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                          className="pointer-events-none absolute inset-0 flex items-center justify-center"
                          aria-hidden="true"
                        >
                          <svg viewBox="0 0 220 220" className="h-52 w-52">
                            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                              <circle
                                key={deg}
                                cx={110 + Math.cos((deg * Math.PI) / 180) * 90}
                                cy={110 + Math.sin((deg * Math.PI) / 180) * 90}
                                r={deg % 90 === 0 ? 4.5 : 3}
                                fill={deg % 90 === 0 ? pal.gold : pal.heart}
                              />
                            ))}
                          </svg>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <motion.button
                      type="button"
                      onClick={handleTapSymbol}
                      whileTap={{ scale: 0.91 }}
                      animate={{ scale: symbolStep > 0 ? [1, 1.07, 1] : 1 }}
                      transition={{ duration: 0.25 }}
                      className="relative flex h-48 w-48 items-center justify-center rounded-full shadow-inner transition-colors focus-visible:outline-2"
                      style={{ backgroundColor: pal.surface }}
                      aria-label={`แตะตกแต่ง ${festival.symbolNameTh}`}
                    >
                      <FestivalSymbol edition={festival.id} stage={symbolStep} size={166} />
                    </motion.button>
                  </div>
                )}

                {/* RIGHT: Padlocked Gift Box (unlocks automatically when symbol is decorated) */}
                <div className="relative flex flex-col items-center justify-center">
                  {/* Soft golden halo appears when unlocked */}
                  <div
                    className={`pointer-events-none absolute h-44 w-44 rounded-full blur-2xl transition-opacity duration-500 ${
                      isGiftUnlocked ? 'opacity-45' : 'opacity-0'
                    }`}
                    style={{ backgroundColor: pal.gold }}
                    aria-hidden="true"
                  />

                  <motion.button
                    key={lockedShakeKey}
                    type="button"
                    onClick={handleGiftBoxTap}
                    animate={
                      !isGiftUnlocked && lockedShakeKey > 0
                        ? { x: [0, -7, 7, -5, 5, 0] }
                        : { x: 0 }
                    }
                    transition={{ duration: 0.35 }}
                    aria-label={isGiftUnlocked ? 'เปิดกล่องของขวัญ' : 'กล่องของขวัญยังล็อกอยู่'}
                    className={`relative rounded-3xl p-2 transition-transform focus-visible:outline-2 ${
                      isGiftUnlocked
                        ? 'animate-gift-wobble cursor-pointer hover:scale-105 active:scale-95'
                        : 'cursor-not-allowed opacity-85'
                    }`}
                  >
                    <svg viewBox="0 0 220 215" width="176" height="172" fill="none">
                      <ellipse cx="110" cy="194" rx="64" ry="10" fill="#2A2421" fillOpacity="0.12" />
                      {isGiftUnlocked && (
                        <>
                          <path d="M32 50L35 42L38 50L46 53L38 56L35 64L32 56L24 53Z" fill={pal.gold} />
                          <path d="M184 44L186.5 38L189 44L195 46.5L189 49L186.5 55L184 49L178 46.5Z" fill={pal.heart} />
                        </>
                      )}
                      {/* Box base */}
                      <rect x="46" y="96" width="128" height="90" rx="14" fill={pal.cardBg} />
                      <rect x="98" y="96" width="24" height="90" fill={pal.gold} />
                      {/* Lid */}
                      <rect x="36" y="70" width="148" height="32" rx="10" fill={pal.accent} />
                      <rect x="98" y="70" width="24" height="32" fill={pal.gold} />
                      {/* Bow loops */}
                      <path d="M110 70C92 40 60 44 64 62C66 72 91 72 110 70Z" fill={pal.gold} />
                      <path d="M110 70C128 40 160 44 156 62C154 72 129 72 110 70Z" fill={pal.gold} />
                      <circle cx="110" cy="70" r="9.5" fill="#FAF6F0" stroke={pal.gold} strokeWidth="3" />

                      {/* Cute Golden Padlock (locked vs unlocked shackle) */}
                      <g
                        style={{
                          transition: 'opacity 0.45s ease, transform 0.45s ease',
                          transform: isGiftUnlocked ? 'translateY(-10px) scale(0.85)' : 'translateY(0) scale(1)',
                          transformOrigin: '110px 142px',
                          opacity: isGiftUnlocked ? 0 : 1,
                        }}
                      >
                        {/* Padlock shackle */}
                        <path
                          d="M97 132V122C97 114.8 102.8 109 110 109C117.2 109 123 114.8 123 122V132"
                          stroke="#FAF6F0"
                          strokeWidth="6"
                          strokeLinecap="round"
                        />
                        <path
                          d="M97 132V122C97 114.8 102.8 109 110 109C117.2 109 123 114.8 123 122V132"
                          stroke={pal.gold}
                          strokeWidth="3.2"
                          strokeLinecap="round"
                        />
                        {/* Padlock body */}
                        <rect
                          x="88"
                          y="130"
                          width="44"
                          height="34"
                          rx="10"
                          fill="#FAF6F0"
                          stroke={pal.gold}
                          strokeWidth="3"
                        />
                        {/* Keyhole */}
                        <circle cx="110" cy="144" r="3.6" fill={pal.cardBg} />
                        <path d="M108.5 146L107.5 154H112.5L111.5 146Z" fill={pal.cardBg} />
                      </g>
                    </svg>
                  </motion.button>

                  <span className="mt-1 text-[11px] font-medium" style={{ color: pal.muted }}>
                    {isGiftUnlocked ? 'พร้อมเปิดแล้ว' : 'ล็อกอยู่'}
                  </span>
                </div>
              </div>

              {/* Revealed Gachapon Capsule Preview Card */}
              <AnimatePresence mode="wait">
                {isGachapon && lastSpinIdx !== null && (
                  <motion.div
                    key={`${lastSpinIdx}-${burstKey}`}
                    initial={{ opacity: 0, scale: 0.88, y: 10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.92 }}
                    className="mb-4 flex w-full max-w-sm items-center gap-3 rounded-2xl bg-white p-3 text-left shadow-sm"
                    style={{ border: `1px solid ${pal.border}` }}
                  >
                    {card.images[lastSpinIdx % Math.max(card.images.length, 1)] && (
                      <img
                        src={card.images[lastSpinIdx % card.images.length].url}
                        alt="รางวัลกาชาปอง"
                        referrerPolicy="no-referrer"
                        className="h-12 w-12 shrink-0 rounded-xl object-cover"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-medium flex items-center gap-1" style={{ color: pal.muted }}>
                        <Gift className="h-3 w-3" />
                        <span>คูปอง #{lastSpinIdx + 1}</span>
                      </p>
                      <p className="text-sm font-semibold mt-0.5 break-words">
                        {coupons[lastSpinIdx % Math.max(coupons.length, 1)] || 'ความทรงจำพิเศษ'}
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Action Row */}
              <div className="flex items-center gap-3 w-full max-w-md">
                <button
                  type="button"
                  onClick={() => setStage(1)}
                  className="rounded-2xl px-4 py-3 text-sm font-medium hover:bg-black/5 transition-colors whitespace-nowrap"
                >
                  ย้อนกลับ
                </button>
                {isGachapon && (
                  <button
                    type="button"
                    disabled={spinning}
                    onClick={handleSpinGachapon}
                    className="inline-flex items-center justify-center gap-1.5 rounded-2xl px-4 py-3 text-sm font-medium transition-opacity hover:opacity-85 disabled:opacity-60 whitespace-nowrap"
                    style={{
                      backgroundColor: pal.surface,
                      color: pal.ink,
                      border: `1px solid ${pal.border}`,
                    }}
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>{spinning ? 'กำลังหมุน...' : 'หมุนตู้'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={
                    isGiftUnlocked
                      ? handleGiftBoxTap
                      : isGachapon
                        ? handleSpinGachapon
                        : handleTapSymbol
                  }
                  className="flex-1 rounded-2xl py-3.5 text-sm font-medium text-white transition-opacity hover:opacity-90"
                  style={{ backgroundColor: pal.cardBg }}
                >
                  {isGiftUnlocked
                    ? 'เปิดกล่องของขวัญ'
                    : isGachapon
                      ? 'หมุนกาชาปอง'
                      : `แตะตกแต่ง (${symbolStep}/3)`}
                </button>
              </div>
            </motion.section>
          )}

          {/* STAGE 3: FINALE CARD & SINGLE 9:16 VIDEO EXPORT BUTTON */}
          {stage === 3 && (
            <motion.section
              key="stage-4"
              initial={{ opacity: 0, scale: 0.94, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-md flex flex-col items-center"
            >
              {/* Subtle Draped Fairy Lights across Top of Finale */}
              <svg
                viewBox="0 0 420 42"
                className="pointer-events-none -mt-3 mb-1 w-full max-w-md overflow-visible"
                aria-hidden="true"
              >
                <path
                  d="M0 8C110 38 310 38 420 8"
                  stroke={pal.gold}
                  strokeOpacity="0.45"
                  strokeWidth="1.5"
                  fill="none"
                />
                {[42, 102, 168, 252, 318, 378].map((x, idx) => {
                  const y = 14 + Math.sin((idx / 5) * Math.PI) * 16;
                  return (
                    <g key={x}>
                      <circle cx={x} cy={y} r="9" fill="#FFEAA3" fillOpacity="0.22" />
                      <circle cx={x} cy={y} r="3" fill="#FFF8DC" />
                    </g>
                  );
                })}
              </svg>

              {/* Greeting Title */}
              <div className="text-center mb-4">
                <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-balance">
                  {festival.shortGreeting}
                </h1>

                {/* Live Countdown strip (for countdown edition) */}
                {countdownLeft && (
                  <p
                    className="mt-2 font-mono text-xs tabular-nums opacity-90"
                    style={{ color: pal.gold }}
                  >
                    {card.extra_data?.target_label ? `${card.extra_data.target_label} · ` : ''}
                    {countdownLeft.done
                      ? 'ถึงวันสำคัญแล้ว!'
                      : `อีก ${countdownLeft.days} วัน · ${pad2(countdownLeft.hours)}:${pad2(countdownLeft.minutes)}:${pad2(countdownLeft.seconds)}`}
                  </p>
                )}
              </div>

              {/* Polaroid Card with Safe Horizontal Padding so Co-Created Mascots Never Clip */}
              <div className="relative w-full px-5 sm:px-7">
                <div className="relative rounded-2xl bg-[#FCF9F4] p-3.5 pb-14 shadow-2xl">
                  {/* Decorative washi tape at top center of Polaroid */}
                  <div
                    className="pointer-events-none absolute -top-2.5 left-1/2 h-5 w-16 -translate-x-1/2 -rotate-2 rounded-xs opacity-75"
                    style={{ backgroundColor: pal.gold }}
                    aria-hidden="true"
                  />

                  {/* Photo Slideshow */}
                  <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-[#EAE3D8]">
                    <AnimatePresence mode="wait">
                      {currentPhoto ? (
                        <motion.img
                          key={photoIdx}
                          src={currentPhoto.url}
                          alt={`ความทรงจำ ${photoIdx + 1}`}
                          referrerPolicy="no-referrer"
                          initial={{ opacity: 0.15 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0.15 }}
                          transition={{ duration: 0.45 }}
                          className="h-full w-full object-cover"
                          style={{
                            transform: `translate(${currentPhoto.x}%, ${currentPhoto.y}%) scale(${currentPhoto.scale})`,
                            transformOrigin: 'center center',
                          }}
                        />
                      ) : (
                        <div
                          className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden p-4 text-center"
                          style={{
                            background:
                              'radial-gradient(circle at 50% 35%, #FFFDF9 0%, #F5EBE0 55%, #E8DDD0 100%)',
                          }}
                        >
                          <div
                            className="pointer-events-none absolute inset-0 opacity-60"
                            aria-hidden="true"
                          >
                            <span
                              className="absolute left-[16%] top-[18%] h-2 w-2 rounded-full"
                              style={{ backgroundColor: pal.gold }}
                            />
                            <span
                              className="absolute right-[18%] top-[22%] h-1.5 w-1.5 rounded-full"
                              style={{ backgroundColor: pal.heart }}
                            />
                            <span
                              className="absolute left-[22%] bottom-[26%] h-1.5 w-1.5 rounded-full"
                              style={{ backgroundColor: pal.heart }}
                            />
                            <span
                              className="absolute right-[20%] bottom-[24%] h-2 w-2 rounded-full"
                              style={{ backgroundColor: pal.gold }}
                            />
                          </div>
                          <BearMascot festival={festival} outfit={outfit} size={156} />
                          <span
                            className="mt-1 font-display text-xs font-semibold tracking-wide"
                            style={{ color: pal.cardBg }}
                          >
                            {festival.shortGreeting}
                          </span>
                        </div>
                      )}
                    </AnimatePresence>

                    {card.images.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            setPhotoIdx((prev) => (prev - 1 + card.images.length) % card.images.length)
                          }
                          aria-label="รูปก่อนหน้า"
                          className="absolute left-2 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full bg-black/30 text-white backdrop-blur-xs hover:bg-black/50 transition-colors"
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setPhotoIdx((prev) => (prev + 1) % card.images.length)}
                          aria-label="รูปถัดไป"
                          className="absolute right-2 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full bg-black/30 text-white backdrop-blur-xs hover:bg-black/50 transition-colors"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      </>
                    )}
                  </div>

                  {/* Polaroid Caption (+ paired Gachapon coupon if present) */}
                  <p className="mt-4 text-center font-display text-base font-semibold text-[#3A312C] truncate px-12">
                    ถึง {card.recipient_name || 'คนพิเศษ'}
                  </p>
                  {activeCoupon && (
                    <p className="mt-0.5 text-center text-[11px] font-medium text-[#6B5A4E] truncate px-10">
                      {activeCoupon}
                    </p>
                  )}

                  {card.images.length > 1 && (
                    <div className="mt-1.5 flex items-center justify-center gap-1.5">
                      {card.images.map((_, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => setPhotoIdx(i)}
                          aria-label={`รูปที่ ${i + 1}`}
                          className={`h-1.5 rounded-full transition-all ${
                            i === photoIdx ? 'w-4 bg-[#3A312C]' : 'w-1.5 bg-[#3A312C]/25'
                          }`}
                        />
                      ))}
                    </div>
                  )}

                  {/* Receiver's Customized Bear (Bottom-Left Overlapping Polaroid Border) */}
                  <div className="pointer-events-none absolute -bottom-7 -left-4 sm:-left-6 drop-shadow-lg">
                    <BearMascot
                      ref={bearSvgRef}
                      festival={festival}
                      outfit={outfit}
                      size={106}
                    />
                  </div>

                  {/* Receiver's Decorated Festival Symbol (Bottom-Right Overlapping Border with Safe Margin) */}
                  <div className="pointer-events-none absolute -bottom-6 -right-3 sm:-right-4 drop-shadow-lg">
                    <FestivalSymbol
                      ref={symbolSvgRef}
                      edition={festival.id}
                      stage={3}
                      size={96}
                    />
                  </div>
                </div>
              </div>

              {/* Greeting Message */}
              <div className="mt-12 px-4 text-center space-y-4 w-full">
                <p className="text-sm sm:text-base leading-relaxed whitespace-pre-line opacity-95">
                  {card.message}
                </p>

                {/* Gachapon full coupons list */}
                {isGachapon && coupons.length > 0 && (
                  <div className="mx-auto max-w-xs space-y-1.5 pt-2 text-left">
                    {coupons.map((c, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-xs"
                      >
                        <Gift className="h-3.5 w-3.5 shrink-0" style={{ color: pal.gold }} />
                        <span className="break-words">{c}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Group Card friends' appended wishes */}
                {groupEntries.length > 0 && (
                  <div className="mx-auto max-w-sm space-y-2 pt-2 text-left">
                    {groupEntries.map((entry, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl bg-white/10 px-3.5 py-2.5 text-xs space-y-0.5"
                      >
                        <p className="font-semibold" style={{ color: pal.gold }}>
                          {entry.sender}
                        </p>
                        <p className="opacity-90 leading-relaxed break-words">{entry.message}</p>
                      </div>
                    ))}
                  </div>
                )}

                <div
                  className="mx-auto h-px w-10 opacity-45"
                  style={{ backgroundColor: pal.gold }}
                />
                <p className="font-display text-base font-medium" style={{ color: pal.gold }}>
                  จาก {card.sender_name || 'c16.29'}
                </p>
              </div>

              {exportError && (
                <p className="mt-4 text-xs text-red-200">{exportError}</p>
              )}

              {/* SINGLE Bottom Action Button: Save as 9:16 Video */}
              <div className="mt-8 w-full px-5 sm:px-7">
                <button
                  type="button"
                  disabled={exporting}
                  onClick={handleExportVideo}
                  className="inline-flex w-full items-center justify-center gap-2.5 rounded-2xl py-3.5 text-sm font-semibold shadow-lg transition-transform hover:scale-[1.01] active:scale-[0.99] disabled:opacity-70"
                  style={{
                    backgroundColor: '#FAF6F0',
                    color: pal.cardBg,
                  }}
                >
                  {exporting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span className="tabular-nums">กำลังสร้างวิดีโอ {exportPct}%</span>
                    </>
                  ) : (
                    <>
                      <Download className="h-4 w-4" />
                      <span>บันทึกเป็นวิดีโอ (9:16)</span>
                    </>
                  )}
                </button>
              </div>

              {/* Watermark & Share-Forward CTA for Free Christmas Gift Cards */}
              {isFreeCard && (
                <div className="mt-6 flex flex-col items-center gap-1.5 px-5 text-center">
                  <p className="text-[11px] font-medium tracking-wide opacity-70">
                    Created with c16.29 | Memory Christmas Box
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      playerRef.current?.stop();
                      if (onCreateFreeCard) {
                        onCreateFreeCard();
                      } else {
                        onBackHome();
                      }
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-4 py-1.5 text-xs font-medium transition-colors hover:bg-white/20"
                    style={{ color: pal.gold, border: `1px solid ${pal.gold}45` }}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span className="underline underline-offset-4">
                      อยากทำการ์ดแบบนี้ส่งต่อฟรี? กดที่นี่
                    </span>
                  </button>
                </div>
              )}
            </motion.section>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
