import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Gift,
  Loader2,
  Sparkles,
  X,
} from 'lucide-react';
import { getFestival } from '../data/festivals';
import { buildCardShareUrl, buildFreeCardShareUrl } from '../lib/cardLinks';
import { createFreeChristmasCard } from '../lib/firebase';
import { playTapChime } from '../lib/musicBox';
import type {
  BearCustomization,
  FreeChristmasThemePreset,
  MemoryCard,
} from '../types';
import { BearMascot } from './BearMascot';

interface FreeChristmasCreatorModalProps {
  open: boolean;
  onClose: () => void;
  onOpenCardLink: (shareType: 'free' | 'code', cardId: string) => void;
}

interface ThemePresetOption {
  id: FreeChristmasThemePreset;
  labelTh: string;
  descTh: string;
  swatch: string;
  bgTint: string;
  outfit: BearCustomization;
}

const CHRISTMAS_THEME_PRESETS: ThemePresetOption[] = [
  {
    id: 'santa_cozy',
    labelTh: 'ซานต้าอบอุ่น',
    descTh: 'หมวกซานต้า · ผ้าพันคอแดง · ไม้เท้าลูกกวาด',
    swatch: '#B84A4A',
    bgTint: '#F9ECEA',
    outfit: {
      hat: 'santa',
      face: 'none',
      top: 'none',
      neck: 'red_scarf',
      prop: 'candy_cane',
    },
  },
  {
    id: 'reindeer_cocoa',
    labelTh: 'กวางน้อยโกโก้อุ่น',
    descTh: 'เขากวาง · โบว์ทอง · โกโก้ร้อน',
    swatch: '#C9A45C',
    bgTint: '#FBF4E6',
    outfit: {
      hat: 'antlers',
      face: 'none',
      top: 'none',
      neck: 'gold_bow',
      prop: 'cocoa',
    },
  },
  {
    id: 'winter_star',
    labelTh: 'หมีน้อยฤดูหนาว',
    descTh: 'หมวกไหมพรม · ผ้าพันคอเขียว · คทาดาว',
    swatch: '#1C3D2E',
    bgTint: '#EAF2EE',
    outfit: {
      hat: 'beanie',
      face: 'none',
      top: 'none',
      neck: 'green_scarf',
      prop: 'star_wand',
    },
  },
];

const QUICK_WISHES = [
  'Merry Christmas! ขอให้คริสต์มาสปีนี้อบอุ่นหัวใจ เต็มไปด้วยรอยยิ้มและความสุขนะ 🎄✨',
  'ขอให้หิมะแห่งความสุขโปรยปรายลงมาในทุกๆ วันของเธอ สุขสันต์วันคริสต์มาสนะ 🤍❄️',
  'ขอบคุณที่อยู่ข้างกันเสมอ ขอให้เทศกาลนี้ใจดีกับเธอที่สุดเลย Merry Christmas! 🧸🎁',
];

export function FreeChristmasCreatorModal({
  open,
  onClose,
  onOpenCardLink,
}: FreeChristmasCreatorModalProps) {
  const christmas = getFestival('christmas');
  const pal = christmas.palette;

  const [senderName, setSenderName] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [message, setMessage] = useState('');
  const [presetId, setPresetId] = useState<FreeChristmasThemePreset>('santa_cozy');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [createdResult, setCreatedResult] = useState<{
    card: MemoryCard;
    shareType: 'free' | 'code';
    shareUrl: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const selectedPreset =
    CHRISTMAS_THEME_PRESETS.find((p) => p.id === presetId) ?? CHRISTMAS_THEME_PRESETS[0];

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const handleReset = () => {
    setSenderName('');
    setRecipientName('');
    setMessage('');
    setPresetId('santa_cozy');
    setError('');
    setCreatedResult(null);
    setCopied(false);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!senderName.trim() || !recipientName.trim() || !message.trim()) {
      setError('กรุณากรอกชื่อผู้ส่ง ชื่อผู้รับ และข้อความอวยพรให้ครบนะคะ');
      return;
    }

    setSaving(true);
    try {
      const { card, shareType } = await createFreeChristmasCard({
        sender_name: senderName,
        recipient_name: recipientName,
        message,
        theme_preset: selectedPreset.id,
        bear_customization: selectedPreset.outfit,
      });

      const shareUrl =
        shareType === 'free'
          ? buildFreeCardShareUrl(card.code)
          : buildCardShareUrl(card.code);

      playTapChime(3);
      setCreatedResult({ card, shareType, shareUrl });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'สร้างการ์ดไม่สำเร็จ กรุณาลองใหม่อีกครั้ง',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleCopy = () => {
    if (!createdResult) return;
    navigator.clipboard.writeText(createdResult.shareUrl).catch(() => {});
    playTapChime(2);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl shadow-2xl"
            style={{
              backgroundColor: pal.canvas,
              color: pal.ink,
              border: `1px solid ${pal.border}`,
            }}
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div
              className="flex items-center justify-between gap-3 px-6 py-4"
              style={{ borderBottom: `1px solid ${pal.border}`, backgroundColor: '#FFFDF9' }}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl"
                  style={{ backgroundColor: '#FCE8EB', color: '#B84A4A' }}
                >
                  <Gift className="h-4.5 w-4.5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="font-display text-lg sm:text-xl font-semibold truncate">
                      ส่งการ์ดคริสต์มาสฟรี
                    </h2>
                    <span
                      className="rounded-full px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap"
                      style={{ backgroundColor: '#E5F2EA', color: '#1C3D2E' }}
                    >
                      Christmas Gift 🎄
                    </span>
                  </div>
                  <p className="text-[11px] truncate" style={{ color: pal.muted }}>
                    สร้างลิงก์ส่งต่อฟรีทันที · ไม่ต้องชำระเงินหรืออัปโหลดสลิป
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="ปิด"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full hover:bg-black/5 transition-colors"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-6">
              {createdResult ? (
                /* --- SUCCESS SHARE LINK VIEW --- */
                <div className="mx-auto flex max-w-md flex-col items-center py-2 text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                    <CheckCircle2 className="h-6 w-6" />
                  </div>
                  <h3 className="font-display text-2xl font-semibold mt-3">
                    สร้างการ์ดคริสต์มาสสำเร็จ!
                  </h3>
                  <p className="mt-1 text-xs" style={{ color: pal.muted }}>
                    ส่งลิงก์ด้านล่างให้ <span className="font-semibold text-[#2A2421]">{createdResult.card.recipient_name}</span> เปิดกล่องของขวัญได้เลย
                  </p>

                  {/* Cute Mini Preview */}
                  <div
                    className="my-5 flex w-full items-center gap-4 rounded-2xl p-4 text-left"
                    style={{
                      backgroundColor: selectedPreset.bgTint,
                      border: `1px solid ${pal.border}`,
                    }}
                  >
                    <div className="shrink-0">
                      <BearMascot
                        festival={christmas}
                        outfit={selectedPreset.outfit}
                        size={86}
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-semibold" style={{ color: pal.cardBg }}>
                          #{createdResult.card.code}
                        </span>
                        <span className="text-[10px] font-medium" style={{ color: pal.muted }}>
                          {selectedPreset.labelTh}
                        </span>
                      </div>
                      <p className="text-xs font-semibold truncate">
                        ถึง {createdResult.card.recipient_name}
                      </p>
                      <p className="text-[11px] line-clamp-2 leading-relaxed" style={{ color: pal.muted }}>
                        {createdResult.card.message}
                      </p>
                      <p className="text-[11px] font-medium" style={{ color: pal.accent }}>
                        จาก {createdResult.card.sender_name}
                      </p>
                    </div>
                  </div>

                  {/* Shareable Link Box + Copy Link CTA */}
                  <div className="w-full space-y-3">
                    <div
                      className="flex items-center gap-2 rounded-2xl bg-white px-3.5 py-2.5 text-left"
                      style={{ border: `1px solid ${pal.border}` }}
                    >
                      <span className="min-w-0 flex-1 truncate font-mono text-xs select-all" style={{ color: pal.ink }}>
                        {createdResult.shareUrl}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={handleCopy}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-semibold text-white shadow-sm transition-all hover:opacity-95 active:scale-[0.99]"
                      style={{ backgroundColor: copied ? '#256D4B' : pal.cardBg }}
                    >
                      {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                      <span>{copied ? 'คัดลอกลิงก์แล้ว! ส่งต่อได้เลย' : 'คัดลอกลิงก์ (Copy Link)'}</span>
                    </button>

                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenCardLink(createdResult.shareType, createdResult.card.code);
                        }}
                        className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-white py-3 text-xs font-semibold transition-colors hover:bg-black/5"
                        style={{ border: `1px solid ${pal.border}`, color: pal.ink }}
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        <span>เปิดดูการ์ด</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleReset}
                        className="inline-flex items-center justify-center gap-1.5 rounded-2xl py-3 text-xs font-semibold transition-opacity hover:opacity-85"
                        style={{ backgroundColor: pal.surface, color: pal.ink }}
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>สร้างการ์ดอีกใบ</span>
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                /* --- FREE CARD FORM + LIVE MERRY CHRISTMAS BEAR PREVIEW --- */
                <form onSubmit={handleCreate} className="grid grid-cols-1 gap-6 md:grid-cols-12 md:items-start">
                  {/* Left: Live Merry Christmas Bear Preview & Basic Theme Picker */}
                  <div className="md:col-span-5 space-y-4">
                    <div
                      className="flex flex-col items-center rounded-3xl p-5 text-center shadow-xs transition-colors"
                      style={{
                        backgroundColor: selectedPreset.bgTint,
                        border: `1px solid ${pal.border}`,
                      }}
                    >
                      <span
                        className="rounded-full bg-white/85 px-3 py-0.5 text-[10px] font-semibold tracking-wide"
                        style={{ color: pal.cardBg }}
                      >
                        Merry Christmas 🎄
                      </span>

                      <div className="my-2">
                        <BearMascot
                          festival={christmas}
                          outfit={selectedPreset.outfit}
                          size={146}
                        />
                      </div>

                      <p className="font-display text-sm font-semibold truncate max-w-full">
                        ถึง {recipientName.trim() || 'คนพิเศษ'}
                      </p>
                      <p className="mt-1 text-[11px] line-clamp-2 min-h-[2rem]" style={{ color: pal.muted }}>
                        {message.trim() || 'คำอวยพรคริสต์มาสของคุณจะแสดงในกล่องของขวัญ...'}
                      </p>
                      <p className="mt-1 text-[11px] font-medium" style={{ color: pal.accent }}>
                        จาก {senderName.trim() || 'คุณ'}
                      </p>
                    </div>

                    {/* Basic Merry Christmas Theme Selector */}
                    <div className="space-y-2">
                      <p className="text-xs font-semibold" style={{ color: pal.ink }}>
                        เลือกธีมน้องหมี Merry Christmas
                      </p>
                      <div className="space-y-2">
                        {CHRISTMAS_THEME_PRESETS.map((preset) => {
                          const active = preset.id === presetId;
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() => {
                                playTapChime(1);
                                setPresetId(preset.id);
                              }}
                              className={`flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left transition-all ${
                                active ? 'bg-white shadow-sm' : 'bg-white/60 hover:bg-white/90'
                              }`}
                              style={{
                                border: `1.5px solid ${active ? pal.cardBg : pal.border}`,
                              }}
                            >
                              <span
                                className="h-4 w-4 shrink-0 rounded-full border border-black/10"
                                style={{ backgroundColor: preset.swatch }}
                              />
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-semibold truncate">{preset.labelTh}</p>
                                <p className="text-[10px] truncate" style={{ color: pal.muted }}>
                                  {preset.descTh}
                                </p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Right: Sender, Recipient, Message */}
                  <div className="md:col-span-7 space-y-4">
                    <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                      <div>
                        <label className="block text-xs font-semibold mb-1.5" style={{ color: pal.ink }}>
                          ชื่อผู้ส่ง *
                        </label>
                        <input
                          type="text"
                          maxLength={100}
                          value={senderName}
                          onChange={(e) => setSenderName(e.target.value)}
                          placeholder="เช่น พีท / เพื่อนซี้"
                          className="w-full rounded-xl bg-white px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#1C3D2E]/20"
                          style={{ border: `1px solid ${pal.border}` }}
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold mb-1.5" style={{ color: pal.ink }}>
                          ชื่อผู้รับ *
                        </label>
                        <input
                          type="text"
                          maxLength={100}
                          value={recipientName}
                          onChange={(e) => setRecipientName(e.target.value)}
                          placeholder="เช่น มินนี่"
                          className="w-full rounded-xl bg-white px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#1C3D2E]/20"
                          style={{ border: `1px solid ${pal.border}` }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="text-xs font-semibold" style={{ color: pal.ink }}>
                          ข้อความอวยพร *
                        </label>
                        <span className="font-mono text-[11px] tabular-nums" style={{ color: pal.muted }}>
                          {message.length}/800
                        </span>
                      </div>
                      <textarea
                        rows={4}
                        maxLength={800}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="เขียนคำอวยพรคริสต์มาสที่อยากส่งต่อให้คนสำคัญ..."
                        className="w-full resize-none rounded-xl bg-white px-3.5 py-2.5 text-sm leading-relaxed outline-none focus:ring-2 focus:ring-[#1C3D2E]/20"
                        style={{ border: `1px solid ${pal.border}` }}
                      />

                      {/* Quick wish inspiration chips */}
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {QUICK_WISHES.map((wish, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => {
                              playTapChime(1);
                              setMessage(wish);
                            }}
                            className="rounded-lg px-2.5 py-1 text-[10px] font-medium transition-colors hover:bg-white"
                            style={{
                              backgroundColor: pal.surface,
                              color: pal.muted,
                              border: `1px solid ${pal.border}`,
                            }}
                          >
                            + คำอวยพรสำเร็จรูป {idx + 1}
                          </button>
                        ))}
                      </div>
                    </div>

                    {error && (
                      <p className="rounded-xl bg-red-50 px-3.5 py-2 text-xs font-medium text-red-700 border border-red-200">
                        {error}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-semibold text-white shadow-sm transition-all hover:opacity-95 disabled:opacity-60"
                      style={{ backgroundColor: pal.cardBg }}
                    >
                      {saving ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>กำลังสร้างลิงก์การ์ด...</span>
                        </>
                      ) : (
                        <>
                          <Gift className="h-4 w-4" />
                          <span>สร้างลิงก์การ์ดคริสต์มาสฟรี</span>
                        </>
                      )}
                    </button>

                  </div>
                </form>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
