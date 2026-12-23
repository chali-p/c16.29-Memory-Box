import { useEffect, useRef, useState, type PointerEvent } from 'react';
import {
  ArrowLeft,
  CalendarClock,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Gift,
  ImagePlus,
  Loader2,
  Lock,
  Move,
  Plus,
  Printer,
  RotateCcw,
  Trash2,
  UserPlus,
  Users,
  ZoomIn,
} from 'lucide-react';
import { DEMO_SAMPLE_CARD, getFestival } from '../data/festivals';
import { buildCardShareUrl, buildReceiverOpenUrl } from '../lib/cardLinks';
import { completeCard, fetchCardByCode, saveGroupCardDraft, uploadCardPhoto } from '../lib/firebase';
import { compressImageFile } from '../lib/imageCompression';
import {
  generatePrintableQrCardDataUrl,
  generateTShirtBoxInsertDataUrl,
  printImageDataUrl,
} from '../lib/qrCardExporter';
import type { CardExtraData, CardImage, GroupMessageEntry, MemoryCard } from '../types';
import { BearMascot } from './BearMascot';

interface SenderCreatorProps {
  card: MemoryCard;
  onCompleted: (updated: MemoryCard) => void;
  onOpenCard?: (code: string) => void;
  onBackHome: () => void;
  previewMode?: boolean;
}

function toDatetimeLocalValue(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function SenderCreator({
  card,
  onCompleted,
  onOpenCard,
  onBackHome,
  previewMode = false,
}: SenderCreatorProps) {
  const festival = getFestival(card.edition);
  const pal = festival.palette;

  const isWallpaper = card.edition === 'wallpaper';
  const isGachapon = card.edition === 'gachapon_coupon';
  const isTimeCapsule = card.edition === 'time_capsule';
  const isCountdown = card.edition === 'countdown';
  const isGroupCard = card.edition === 'group_card';
  const isTShirtOrder = Boolean(
    card.is_tshirt_order ||
      card.edition === 'limited_tee' ||
      card.edition === 'couple_tee' ||
      card.edition === 'keyboard_bag' ||
      card.edition === 'plush_bear' ||
      card.edition === 'sticker_pack' ||
      card.edition === 'handmade_frame' ||
      card.product_type === 'annual_plush_bear',
  );

  const [recipientName, setRecipientName] = useState(card.recipient_name || '');
  const [senderName, setSenderName] = useState(card.sender_name || '');
  const [message, setMessage] = useState(card.message || '');
  const [images, setImages] = useState<CardImage[]>(card.images || []);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [draftNotice, setDraftNotice] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  // Special-edition fields
  const [coupons, setCoupons] = useState<string[]>(() => {
    const existing = card.extra_data?.coupons;
    return existing && existing.length > 0 ? existing : ['', '', ''];
  });
  const [unlockDate, setUnlockDate] = useState<string>(() =>
    toDatetimeLocalValue(card.extra_data?.unlock_date),
  );
  const [targetLabel, setTargetLabel] = useState<string>(
    card.extra_data?.target_label || '',
  );
  const [targetDate, setTargetDate] = useState<string>(() =>
    toDatetimeLocalValue(card.extra_data?.target_date),
  );
  const [groupEntries, setGroupEntries] = useState<GroupMessageEntry[]>(
    card.extra_data?.group_entries || [],
  );
  const [friendName, setFriendName] = useState('');
  const [friendMessage, setFriendMessage] = useState('');

  const [completedCard, setCompletedCard] = useState<MemoryCard | null>(null);
  const [qrCardDataUrl, setQrCardDataUrl] = useState<string>('');
  const [generatingQr, setGeneratingQr] = useState(false);
  const [pairCard, setPairCard] = useState<MemoryCard | null>(null);
  const [pairQrCardDataUrl, setPairQrCardDataUrl] = useState<string>('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const qrBearSvgRef = useRef<SVGSVGElement | null>(null);
  const pairBearSvgRef = useRef<SVGSVGElement | null>(null);
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);

  // Load sibling paired card for Couple Twin Tees completion view
  useEffect(() => {
    if (!completedCard?.is_couple_tee || !completedCard.pair_code) {
      setPairCard(null);
      setPairQrCardDataUrl('');
      return;
    }
    if (previewMode) {
      setPairCard({
        ...completedCard,
        code: completedCard.pair_code,
        recipient_name: `${completedCard.recipient_name || 'คนพิเศษ'} (คู่)`,
      });
      return;
    }
    let cancelled = false;
    fetchCardByCode(completedCard.pair_code)
      .then((sibling) => {
        if (!cancelled && sibling) setPairCard(sibling);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [completedCard, previewMode]);

  // Generate high-res printable QR gift card preview once the sender completes the card
  useEffect(() => {
    if (!completedCard) return;
    let cancelled = false;
    setGeneratingQr(true);
    const receiverUrl = buildReceiverOpenUrl();
    // Wait one animation frame so hidden BearMascot SVG is mounted in DOM
    const raf = window.requestAnimationFrame(() => {
      const promise = isTShirtOrder
        ? generateTShirtBoxInsertDataUrl({
            code: completedCard.code,
            recipientName: completedCard.recipient_name,
            shirtSize: completedCard.shirt_size,
            customText: completedCard.bear_customization?.customText,
            festival,
            receiverUrl,
            bearSvg: qrBearSvgRef.current,
          })
        : generatePrintableQrCardDataUrl({
            code: completedCard.code,
            recipientName: completedCard.recipient_name,
            festival,
            receiverUrl,
            bearSvg: qrBearSvgRef.current,
          });
      promise
        .then((url) => {
          if (!cancelled) setQrCardDataUrl(url);
        })
        .catch(() => {})
        .finally(() => {
          if (!cancelled) setGeneratingQr(false);
        });
    });
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(raf);
    };
  }, [completedCard, festival, isTShirtOrder]);

  // Generate matching second Printable Box Insert Card for Couple Twin Tees
  useEffect(() => {
    if (!pairCard || !isTShirtOrder) return;
    let cancelled = false;
    const receiverUrl = buildReceiverOpenUrl();
    const raf = window.requestAnimationFrame(() => {
      generateTShirtBoxInsertDataUrl({
        code: pairCard.code,
        recipientName: pairCard.recipient_name || pairCard.shipping_info?.name,
        shirtSize: pairCard.shirt_size,
        customText: pairCard.bear_customization?.customText,
        festival: getFestival(pairCard.edition),
        receiverUrl,
        bearSvg: pairBearSvgRef.current,
      })
        .then((url) => {
          if (!cancelled) setPairQrCardDataUrl(url);
        })
        .catch(() => {});
    });
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(raf);
    };
  }, [pairCard, isTShirtOrder]);

  const activeImg = images[selectedIdx] ?? null;

  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setError('');
    const remaining = 5 - images.length;
    if (remaining <= 0) {
      setError('อัปโหลดได้สูงสุด 5 รูป');
      return;
    }

    setUploading(true);
    try {
      const toUpload = Array.from(files).slice(0, remaining);
      const added: CardImage[] = [];
      for (let i = 0; i < toUpload.length; i++) {
        if (previewMode) {
          const compact = await compressImageFile(toUpload[i], { maxDimension: 720, maxKB: 110 });
          added.push({ url: compact.dataUrl, x: 0, y: 0, scale: 1 });
        } else {
          const res = await uploadCardPhoto(card.code, images.length + i, toUpload[i]);
          added.push({ url: res.url, x: 0, y: 0, scale: 1 });
        }
      }
      const next = [...images, ...added];
      setImages(next);
      setSelectedIdx(next.length - added.length);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'อัปโหลดรูปไม่สำเร็จ');
    } finally {
      setUploading(false);
    }
  };

  const updateActiveImage = (patch: Partial<CardImage>) => {
    setImages((prev) =>
      prev.map((img, i) => (i === selectedIdx ? { ...img, ...patch } : img)),
    );
  };

  const removeImage = (idx: number) => {
    const next = images.filter((_, i) => i !== idx);
    setImages(next);
    setSelectedIdx(Math.max(0, Math.min(selectedIdx, next.length - 1)));
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!activeImg) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: activeImg.x,
      origY: activeImg.y,
    };
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current || !frameRef.current) return;
    const rect = frameRef.current.getBoundingClientRect();
    const dxPct = ((e.clientX - dragRef.current.startX) / rect.width) * 100;
    const dyPct = ((e.clientY - dragRef.current.startY) / rect.height) * 100;
    const limit = 85;
    updateActiveImage({
      x: Math.max(-limit, Math.min(limit, Math.round((dragRef.current.origX + dxPct) * 10) / 10)),
      y: Math.max(-limit, Math.min(limit, Math.round((dragRef.current.origY + dyPct) * 10) / 10)),
    });
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const buildExtraData = (sealing: boolean): CardExtraData | undefined => {
    const extra: CardExtraData = {};
    if (card.extra_data?.bundle_type) {
      extra.bundle_type = card.extra_data.bundle_type;
    }
    if (isGachapon) {
      const cleaned = coupons.map((c) => c.trim()).filter(Boolean).slice(0, 5);
      if (cleaned.length > 0) extra.coupons = cleaned;
    }
    if (isTimeCapsule && unlockDate) {
      const d = new Date(unlockDate);
      if (!Number.isNaN(d.getTime())) extra.unlock_date = d.toISOString();
    }
    if (isCountdown) {
      if (targetLabel.trim()) extra.target_label = targetLabel.trim().slice(0, 80);
      if (targetDate) {
        const d = new Date(targetDate);
        if (!Number.isNaN(d.getTime())) extra.target_date = d.toISOString();
      }
    }
    if (isGroupCard) {
      extra.allow_group_edit = !sealing;
      extra.group_entries = groupEntries.slice(0, 20);
    }
    return Object.keys(extra).length > 0 ? extra : undefined;
  };

  const handleAddFriendEntry = async () => {
    setError('');
    setDraftNotice('');
    if (!friendName.trim() && !friendMessage.trim()) {
      setError('กรอกชื่อเพื่อนหรือข้อความก่อนเพิ่ม');
      return;
    }
    if (groupEntries.length >= 20) {
      setError('เพิ่มได้สูงสุด 20 ข้อความ');
      return;
    }
    const nextEntries: GroupMessageEntry[] = [
      ...groupEntries,
      { sender: friendName.trim().slice(0, 80) || 'เพื่อน', message: friendMessage.trim().slice(0, 400) },
    ];
    if (previewMode) {
      setGroupEntries(nextEntries);
      setFriendName('');
      setFriendMessage('');
      setDraftNotice('บันทึกข้อความเพื่อนแล้ว (ตัวอย่าง)');
      window.setTimeout(() => setDraftNotice(''), 2000);
      return;
    }
    setSavingDraft(true);
    try {
      const updated = await saveGroupCardDraft({
        code: card.code,
        recipient_name: recipientName,
        sender_name: senderName,
        message,
        images,
        extra_data: {
          ...(card.extra_data?.bundle_type ? { bundle_type: card.extra_data.bundle_type } : {}),
          allow_group_edit: true,
          group_entries: nextEntries,
        },
      });
      setGroupEntries(updated.extra_data?.group_entries ?? nextEntries);
      setFriendName('');
      setFriendMessage('');
      setDraftNotice('บันทึกข้อความเพื่อนแล้ว');
      window.setTimeout(() => setDraftNotice(''), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'บันทึกข้อความเพื่อนไม่สำเร็จ');
    } finally {
      setSavingDraft(false);
    }
  };

  const handleSaveGroupPhotosDraft = async () => {
    setError('');
    setDraftNotice('');
    if (previewMode) {
      setDraftNotice('บันทึกร่างแล้ว แชร์ลิงก์ให้เพื่อนได้เลย (ตัวอย่าง)');
      window.setTimeout(() => setDraftNotice(''), 2200);
      return;
    }
    setSavingDraft(true);
    try {
      await saveGroupCardDraft({
        code: card.code,
        recipient_name: recipientName,
        sender_name: senderName,
        message,
        images,
        extra_data: {
          ...(card.extra_data?.bundle_type ? { bundle_type: card.extra_data.bundle_type } : {}),
          allow_group_edit: true,
          group_entries: groupEntries,
        },
      });
      setDraftNotice('บันทึกร่างแล้ว แชร์ลิงก์ให้เพื่อนได้เลย');
      window.setTimeout(() => setDraftNotice(''), 2200);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'บันทึกร่างไม่สำเร็จ');
    } finally {
      setSavingDraft(false);
    }
  };

  const handleSaveWallpaper = async () => {
    setError('');
    if (previewMode) {
      setCompletedCard({
        ...card,
        recipient_name: recipientName.trim() || 'c16.29',
        sender_name: senderName.trim() || 'c16.29',
        message: message.trim(),
        images: [],
        extra_data: buildExtraData(true),
        status: 'completed',
        is_completed: true,
        completed_at: Date.now(),
      });
      return;
    }
    setSaving(true);
    try {
      const updated = await completeCard({
        code: card.code,
        recipient_name: recipientName.trim() || 'c16.29',
        sender_name: senderName.trim() || 'c16.29',
        message: message.trim(),
        images: [],
        extra_data: buildExtraData(true),
      });
      setCompletedCard(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'สร้างวอลเปเปอร์ไม่สำเร็จ');
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async () => {
    setError('');
    if (!recipientName.trim() || (!senderName.trim() && !isGroupCard) || (!message.trim() && groupEntries.length === 0)) {
      setError('กรุณากรอกชื่อผู้รับ ชื่อผู้ส่ง และข้อความ');
      return;
    }
    if (images.length === 0) {
      setError('กรุณาเพิ่มรูปภาพอย่างน้อย 1 รูป');
      return;
    }
    if (isGachapon && coupons.every((c) => !c.trim())) {
      setError('กรุณากรอกคูปองอย่างน้อย 1 ใบ');
      return;
    }
    if (isTimeCapsule && !unlockDate) {
      setError('กรุณาเลือกวัน-เวลาปลดล็อก');
      return;
    }
    if (isCountdown && !targetDate) {
      setError('กรุณาเลือกวันเป้าหมาย');
      return;
    }

    if (previewMode) {
      setCompletedCard({
        ...card,
        recipient_name: recipientName.trim(),
        sender_name: senderName.trim() || 'เพื่อนๆ',
        message: message.trim() || 'ความทรงจำจากทุกคน',
        images,
        extra_data: buildExtraData(true),
        status: 'completed',
        is_completed: true,
        completed_at: Date.now(),
      });
      return;
    }

    setSaving(true);
    try {
      const updated = await completeCard({
        code: card.code,
        recipient_name: recipientName,
        sender_name: senderName.trim() || 'เพื่อนๆ',
        message: message.trim() || 'ความทรงจำจากทุกคน',
        images,
        extra_data: buildExtraData(true),
      });
      setCompletedCard(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'บันทึกการ์ดไม่สำเร็จ');
    } finally {
      setSaving(false);
    }
  };

  const handleFillSampleForPreview = () => {
    setError('');
    setRecipientName('มินนี่');
    setSenderName(isGroupCard ? 'แก๊งห้อง 6/2' : 'พีท');
    setMessage(
      `${festival.shortGreeting} ขอบคุณสำหรับทุกช่วงเวลาดีๆ ที่มีด้วยกันเสมอนะ ขอให้ทุกวันเต็มไปด้วยรอยยิ้มค่ะ`,
    );
    if (!isWallpaper && images.length === 0) {
      setImages(DEMO_SAMPLE_CARD.images.slice(0, 2));
      setSelectedIdx(0);
    }
    if (isGachapon) {
      setCoupons([
        'คูปองเลี้ยงชาเขียวมัทฉะ 1 แก้ว',
        'คูปองดูหนังด้วยกัน 1 รอบ',
        'คูปองตามใจ 1 วันเต็มๆ',
      ]);
    }
    if (isTimeCapsule && !unlockDate) {
      setUnlockDate(toDatetimeLocalValue(new Date(Date.now() + 7 * 86_400_000).toISOString()));
    }
    if (isCountdown) {
      if (!targetLabel) setTargetLabel('วันสำคัญของเรา');
      if (!targetDate) {
        setTargetDate(toDatetimeLocalValue(new Date(Date.now() + 14 * 86_400_000).toISOString()));
      }
    }
    if (isGroupCard && groupEntries.length === 0) {
      setGroupEntries([
        { sender: 'มิ้นท์', message: 'ขอให้มีความสุขมากๆ นะ!' },
        { sender: 'ต้น', message: 'ไว้ว่างๆ ไปฉลองกันนะ' },
      ]);
    }
  };

  const handleCopyLink = () => {
    const url = completedCard
      ? buildCardShareUrl(completedCard.code)
      : buildCardShareUrl(card.code);
    navigator.clipboard.writeText(url).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const downloadImage = (dataUrl: string, filename: string) => {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const handleDownloadQrCard = () => {
    if (!qrCardDataUrl || !completedCard) return;
    downloadImage(
      qrCardDataUrl,
      isTShirtOrder
        ? `c1629-box-insert-${completedCard.code}.png`
        : `c1629-qr-${completedCard.code}.png`,
    );
  };

  // --- SENDER COMPLETION SCREEN: SHAREABLE LINK + PRINTABLE QR / BOX INSERT CARD(S) ---
  if (completedCard) {
    const hasPairInsert = Boolean(isTShirtOrder && pairCard);
    return (
      <div className="min-h-screen paper-grain flex flex-col" style={{ backgroundColor: pal.canvas, color: pal.ink }}>
        {/* Hidden BearMascot SVG(s) for crisp Canvas serialization */}
        <div className="pointer-events-none fixed -left-[9999px] top-0 opacity-0" aria-hidden="true">
          <BearMascot
            ref={qrBearSvgRef}
            festival={festival}
            outfit={completedCard.bear_customization}
            size={320}
          />
          {pairCard && (
            <BearMascot
              ref={pairBearSvgRef}
              festival={getFestival(pairCard.edition)}
              outfit={pairCard.bear_customization}
              size={320}
            />
          )}
        </div>

        <header
          className="mx-auto flex w-full max-w-4xl items-center justify-between gap-4 px-6 py-4"
          style={{ borderBottom: `1px solid ${pal.border}` }}
        >
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 text-sm font-medium hover:opacity-75 transition-opacity whitespace-nowrap"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>หน้าหลัก</span>
          </button>
          <span className="font-mono text-sm font-semibold tabular-nums">
            #{completedCard.code}
            {pairCard ? ` · #${pairCard.code}` : ''}
          </span>
          <div className="w-16" />
        </header>

        <main
          className={`mx-auto flex flex-1 w-full flex-col items-center justify-center px-6 py-8 text-center ${
            hasPairInsert ? 'max-w-2xl' : 'max-w-md'
          }`}
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold mt-3">
            สร้างการ์ดเรียบร้อย
          </h1>
          <p className="mt-1 font-mono text-xs tabular-nums" style={{ color: pal.muted }}>
            PIN #{completedCard.code}
            {pairCard ? ` · คู่กับ #${pairCard.code}` : ''} · {festival.nameTh}
          </p>

          {/* Printable Box Insert Card(s) / QR Gift Card Preview */}
          {hasPairInsert && pairCard ? (
            <div className="my-6 grid w-full grid-cols-1 gap-5 sm:grid-cols-2">
              {[
                {
                  label: `การ์ด #${completedCard.code}`,
                  size: completedCard.shirt_size,
                  url: qrCardDataUrl,
                  code: completedCard.code,
                },
                {
                  label: `การ์ดคู่ #${pairCard.code}`,
                  size: pairCard.shirt_size,
                  url: pairQrCardDataUrl,
                  code: pairCard.code,
                },
              ].map((ins) => (
                <div
                  key={ins.code}
                  className="flex flex-col items-center gap-3 rounded-3xl bg-white p-4 shadow-sm"
                  style={{ border: `1px solid ${pal.border}` }}
                >
                  <span className="font-mono text-xs font-semibold tabular-nums" style={{ color: pal.muted }}>
                    {ins.label}
                    {ins.size ? ` · ไซส์ ${ins.size}` : ''}
                  </span>
                  {ins.url ? (
                    <img
                      src={ins.url}
                      alt={`Box Insert #${ins.code}`}
                      className="w-full max-w-[230px] rounded-2xl shadow-md"
                      style={{ border: `1px solid ${pal.border}` }}
                    />
                  ) : (
                    <div
                      className="flex aspect-[1080/1520] w-full max-w-[230px] items-center justify-center rounded-2xl"
                      style={{ backgroundColor: pal.surface }}
                    >
                      <Loader2 className="h-5 w-5 animate-spin opacity-50" />
                    </div>
                  )}
                  <div className="grid w-full grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={!ins.url}
                      onClick={() => ins.url && downloadImage(ins.url, `c1629-box-insert-${ins.code}.png`)}
                      className="inline-flex items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-medium disabled:opacity-45"
                      style={{ backgroundColor: pal.surface, color: pal.ink }}
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>บันทึก</span>
                    </button>
                    <button
                      type="button"
                      disabled={!ins.url}
                      onClick={() => ins.url && printImageDataUrl(ins.url, `c16.29 Box Insert #${ins.code}`)}
                      className="inline-flex items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-medium text-white disabled:opacity-45"
                      style={{ backgroundColor: pal.cardBg }}
                    >
                      <Printer className="h-3.5 w-3.5" />
                      <span>พิมพ์</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="my-6 w-full max-w-[270px]">
              {qrCardDataUrl ? (
                <img
                  src={qrCardDataUrl}
                  alt={`QR Code Card #${completedCard.code}`}
                  className="w-full rounded-2xl shadow-xl"
                  style={{ border: `1px solid ${pal.border}` }}
                />
              ) : (
                <div
                  className="flex aspect-[1080/1520] w-full items-center justify-center rounded-2xl bg-white shadow-sm"
                  style={{ border: `1px solid ${pal.border}` }}
                >
                  <Loader2 className="h-6 w-6 animate-spin opacity-50" />
                </div>
              )}
            </div>
          )}

          {/* Clean Delivery Options */}
          <div className="w-full max-w-md space-y-2.5">
            <div
              className="flex items-center rounded-2xl bg-white px-4 py-2.5 text-left"
              style={{ border: `1px solid ${pal.border}` }}
            >
              <span className="min-w-0 flex-1 truncate font-mono text-xs select-all" style={{ color: pal.ink }}>
                {buildCardShareUrl(completedCard.code)}
              </span>
            </div>

            {pairCard && !pairCard.is_completed && onOpenCard && (
              <button
                type="button"
                onClick={() => onOpenCard(pairCard.code)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-medium text-white transition-opacity hover:opacity-90"
                style={{ backgroundColor: pal.accent }}
              >
                <span>ตกแต่งการ์ดคู่ #{pairCard.code} ต่อ</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-medium text-white transition-opacity hover:opacity-90"
              style={{ backgroundColor: pal.cardBg }}
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              <span>{copied ? 'คัดลอกแล้ว' : `คัดลอกลิงก์ #${completedCard.code}`}</span>
            </button>

            {!hasPairInsert && (
              <button
                type="button"
                disabled={!qrCardDataUrl || generatingQr}
                onClick={handleDownloadQrCard}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-white py-3.5 text-sm font-medium transition-opacity hover:opacity-90 disabled:opacity-50"
                style={{ border: `1px solid ${pal.border}`, color: pal.ink }}
              >
                {generatingQr ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Download className="h-4 w-4" />
                )}
                <span>{isTShirtOrder ? 'บันทึกรูปการ์ดบาร์โค้ด' : 'บันทึกรูป QR Code'}</span>
              </button>
            )}

            {isTShirtOrder && !hasPairInsert && qrCardDataUrl && (
              <button
                type="button"
                onClick={() => printImageDataUrl(qrCardDataUrl, `c16.29 Box Insert #${completedCard.code}`)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-xs font-medium transition-opacity hover:opacity-85"
                style={{ backgroundColor: pal.surface, color: pal.ink }}
              >
                <Printer className="h-3.5 w-3.5" />
                <span>พิมพ์การ์ดใส่กล่อง</span>
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => onCompleted(completedCard)}
            className="mt-5 text-xs font-medium underline-offset-4 hover:underline"
            style={{ color: pal.muted }}
          >
            {isWallpaper ? 'เปิดตู้เสื้อผ้าน้องหมี' : 'ดูตัวอย่างการ์ด'}
          </button>
        </main>
      </div>
    );
  }

  // --- CUSTOM BEAR WALLPAPER QUICK SETUP (NO 5-PHOTO UPLOAD NEEDED) ---
  if (isWallpaper) {
    return (
      <div className="min-h-screen paper-grain flex flex-col" style={{ backgroundColor: pal.canvas, color: pal.ink }}>
        <header
          className="mx-auto flex w-full max-w-4xl items-center justify-between gap-4 px-6 py-4"
          style={{ borderBottom: `1px solid ${pal.border}` }}
        >
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 text-sm font-medium hover:opacity-75 transition-opacity whitespace-nowrap"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>หน้าหลัก</span>
          </button>
          <div className="font-mono text-sm font-semibold tabular-nums">
            #{card.code} · {festival.nameTh}
          </div>
          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium bg-white transition-opacity hover:opacity-85 whitespace-nowrap"
            style={{ border: `1px solid ${pal.border}` }}
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? 'คัดลอกแล้ว' : 'คัดลอกลิงก์'}</span>
          </button>
        </header>

        <main className="mx-auto flex flex-1 w-full max-w-md flex-col items-center justify-center px-6 py-10 text-center space-y-6">
          <div
            className="flex aspect-[9/12] w-56 flex-col items-center justify-center rounded-3xl p-6 shadow-md"
            style={{ backgroundColor: pal.cardBg, color: pal.cardText }}
          >
            <BearMascot festival={festival} size={170} />
            <p className="mt-3 font-display text-sm font-medium truncate max-w-full">
              {recipientName.trim() || 'c16.29'}
            </p>
          </div>

          <div className="w-full space-y-3 text-left">
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: pal.muted }}>
                ชื่อ / ข้อความบนวอลเปเปอร์ (ไม่บังคับ)
              </label>
              <input
                type="text"
                maxLength={60}
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="เช่น Minnie's Bear"
                className="w-full rounded-xl bg-white px-4 py-3 text-sm outline-none focus:ring-2"
                style={{ border: `1px solid ${pal.border}` }}
              />
            </div>

            {error && <p className="text-xs font-medium text-red-600">{error}</p>}

            <button
              type="button"
              disabled={saving}
              onClick={handleSaveWallpaper}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
              style={{ backgroundColor: pal.cardBg }}
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>กำลังเปิด...</span>
                </>
              ) : (
                <span>สร้างวอลเปเปอร์</span>
              )}
            </button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen paper-grain" style={{ backgroundColor: pal.canvas, color: pal.ink }}>
      {/* Clean Top Bar */}
      <header
        className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-4"
        style={{ borderBottom: `1px solid ${pal.border}` }}
      >
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-2 text-sm font-medium hover:opacity-75 transition-opacity whitespace-nowrap"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>หน้าหลัก</span>
        </button>

        <div className="text-center font-mono text-sm font-semibold tabular-nums">
          #{card.code} · {festival.nameTh}
        </div>

        <button
          type="button"
          onClick={handleCopyLink}
          className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium bg-white transition-opacity hover:opacity-85 whitespace-nowrap"
          style={{ border: `1px solid ${pal.border}` }}
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
          <span>{copied ? 'คัดลอกแล้ว' : isGroupCard ? 'ชวนเพื่อน' : 'คัดลอกลิงก์'}</span>
        </button>
      </header>

      <main className="mx-auto grid max-w-5xl grid-cols-1 gap-10 px-6 py-10 lg:grid-cols-12 lg:items-start">
        {/* Left Column: Live Polaroid Interactive Cropper */}
        <div className="lg:col-span-6 flex flex-col items-center">
          <div
            className="w-full max-w-md rounded-3xl p-6 sm:p-8 shadow-sm"
            style={{ backgroundColor: pal.cardBg }}
          >
            <div className="text-center mb-4">
              <p className="font-display text-xl font-semibold" style={{ color: pal.cardText }}>
                {festival.shortGreeting}
              </p>
            </div>

            {/* Polaroid Frame */}
            <div className="relative rounded-xl bg-[#FCF9F4] p-3.5 pb-12 shadow-xl">
              <div
                ref={frameRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className={`relative aspect-square w-full overflow-hidden rounded-md bg-[#EAE3D8] touch-none ${
                  activeImg ? 'cursor-grab active:cursor-grabbing' : ''
                }`}
              >
                {activeImg ? (
                  <img
                    src={activeImg.url}
                    alt={`Polaroid ${selectedIdx + 1}`}
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="h-full w-full object-cover select-none pointer-events-none"
                    style={{
                      transform: `translate(${activeImg.x}%, ${activeImg.y}%) scale(${activeImg.scale})`,
                      transformOrigin: 'center center',
                    }}
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex h-full w-full flex-col items-center justify-center gap-2 text-neutral-500 hover:text-neutral-700 transition-colors"
                  >
                    <ImagePlus className="h-8 w-8" />
                    <span className="text-xs font-medium">เพิ่มรูปภาพ</span>
                  </button>
                )}
              </div>

              <p className="mt-4 text-center font-display text-sm font-semibold text-[#3A312C] truncate">
                ถึง {recipientName || 'คนพิเศษ'}
              </p>

              {/* Corner Mascot Preview */}
              <div className="pointer-events-none absolute -bottom-5 -left-5">
                <BearMascot festival={festival} outfit={card.bear_customization} size={78} />
              </div>
            </div>

            {/* Zoom & Reset Controls */}
            {activeImg && (
              <div className="mt-6 flex items-center gap-3 text-xs" style={{ color: pal.cardText }}>
                <Move className="h-3.5 w-3.5 opacity-75 shrink-0" />
                <ZoomIn className="h-3.5 w-3.5 opacity-75 shrink-0" />
                <input
                  type="range"
                  min={1}
                  max={2.8}
                  step={0.05}
                  value={activeImg.scale}
                  onChange={(e) => updateActiveImage({ scale: Number(e.target.value) })}
                  aria-label="ซูมรูปภาพ"
                  className="w-full accent-[#C9A45C]"
                />
                <span className="font-mono tabular-nums w-10 text-right">
                  {activeImg.scale.toFixed(1)}x
                </span>
                <button
                  type="button"
                  onClick={() => updateActiveImage({ x: 0, y: 0, scale: 1 })}
                  aria-label="รีเซ็ตตำแหน่ง"
                  className="rounded-lg p-1.5 hover:bg-white/10 transition-colors"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Thumbnail Strip (up to 5 photos) */}
          <div className="mt-5 flex w-full max-w-md items-center gap-2.5 overflow-x-auto pb-1">
            {images.map((img, i) => (
              <div key={i} className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => setSelectedIdx(i)}
                  className={`h-16 w-16 overflow-hidden rounded-xl border-2 transition-all ${
                    i === selectedIdx ? 'scale-105 shadow-md' : 'opacity-70 hover:opacity-100'
                  }`}
                  style={{ borderColor: i === selectedIdx ? pal.cardBg : 'transparent' }}
                >
                  <img
                    src={img.url}
                    alt={`รูปที่ ${i + 1}`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </button>
                <button
                  type="button"
                  onClick={() => removeImage(i)}
                  aria-label="ลบรูป"
                  className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-neutral-900 text-white hover:bg-red-600 transition-colors"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}

            {images.length < 5 && (
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="flex h-16 w-16 shrink-0 flex-col items-center justify-center gap-0.5 rounded-xl border border-dashed bg-white text-xs hover:bg-neutral-50 transition-colors disabled:opacity-50"
                style={{ borderColor: `${pal.ink}35`, color: pal.muted }}
              >
                {uploading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <ImagePlus className="h-4 w-4" />
                    <span className="text-[10px] tabular-nums">{images.length}/5</span>
                  </>
                )}
              </button>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => {
              handleFilesSelected(e.target.files);
              e.target.value = '';
            }}
          />
        </div>

        {/* Right Column: Minimal Form + Edition-Specific Fields */}
        <div className="lg:col-span-6 space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="font-display text-3xl font-semibold tracking-tight">ตกแต่งการ์ด</h1>
              <p className="mt-1 text-xs" style={{ color: pal.muted }}>
                ลากและซูมรูปในกรอบโพลารอยด์ได้เลย
              </p>
            </div>
            {previewMode && (
              <button
                type="button"
                onClick={handleFillSampleForPreview}
                className="rounded-xl bg-white px-3 py-1.5 text-xs font-medium shadow-2xs transition-colors hover:bg-black/5 whitespace-nowrap"
                style={{ border: `1px solid ${pal.border}`, color: pal.cardBg }}
              >
                เติมข้อมูลตัวอย่างเพื่อทดลองสร้างลิงก์
              </button>
            )}
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: pal.muted }}>
                ชื่อผู้รับ
              </label>
              <input
                type="text"
                maxLength={100}
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="เช่น มินนี่"
                className="w-full rounded-xl bg-white px-4 py-3 text-sm outline-none focus:ring-2"
                style={{ border: `1px solid ${pal.border}` }}
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: pal.muted }}>
                {isGroupCard ? 'ชื่อกลุ่ม / ผู้ส่งหลัก' : 'ชื่อผู้ส่ง'}
              </label>
              <input
                type="text"
                maxLength={100}
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder={isGroupCard ? 'เช่น แก๊งห้อง 6/2' : 'เช่น พีท'}
                className="w-full rounded-xl bg-white px-4 py-3 text-sm outline-none focus:ring-2"
                style={{ border: `1px solid ${pal.border}` }}
              />
            </div>

            {/* TIME CAPSULE: Unlock Date & Time */}
            {isTimeCapsule && (
              <div
                className="rounded-2xl bg-white p-4 space-y-2"
                style={{ border: `1px solid ${pal.border}` }}
              >
                <label className="flex items-center gap-1.5 text-xs font-semibold">
                  <CalendarClock className="h-3.5 w-3.5" style={{ color: pal.cardBg }} />
                  <span>วัน-เวลาปลดล็อก</span>
                </label>
                <input
                  type="datetime-local"
                  value={unlockDate}
                  onChange={(e) => setUnlockDate(e.target.value)}
                  className="w-full rounded-xl px-3.5 py-2.5 font-mono text-sm outline-none"
                  style={{ backgroundColor: pal.surface }}
                />
              </div>
            )}

            {/* COUNTDOWN: Event Label & Target Date */}
            {isCountdown && (
              <div
                className="rounded-2xl bg-white p-4 space-y-3"
                style={{ border: `1px solid ${pal.border}` }}
              >
                <label className="flex items-center gap-1.5 text-xs font-semibold">
                  <CalendarClock className="h-3.5 w-3.5" style={{ color: pal.cardBg }} />
                  <span>ตั้งเวลานับถอยหลัง</span>
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={targetLabel}
                  onChange={(e) => setTargetLabel(e.target.value)}
                  placeholder="ชื่อวันสำคัญ เช่น ครบรอบ 1 ปี"
                  className="w-full rounded-xl px-3.5 py-2.5 text-sm outline-none"
                  style={{ backgroundColor: pal.surface }}
                />
                <input
                  type="datetime-local"
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                  className="w-full rounded-xl px-3.5 py-2.5 font-mono text-sm outline-none"
                  style={{ backgroundColor: pal.surface }}
                />
              </div>
            )}

            {/* GACHAPON COUPON: Up to 5 custom coupons */}
            {isGachapon && (
              <div
                className="rounded-2xl bg-white p-4 space-y-2.5"
                style={{ border: `1px solid ${pal.border}` }}
              >
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-semibold">
                    <Gift className="h-3.5 w-3.5" style={{ color: pal.cardBg }} />
                    <span>คูปองกาชาปอง ({coupons.length}/5)</span>
                  </span>
                  {coupons.length < 5 && (
                    <button
                      type="button"
                      onClick={() => setCoupons((prev) => [...prev, ''])}
                      className="inline-flex items-center gap-1 text-xs font-medium hover:opacity-75"
                      style={{ color: pal.cardBg }}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>เพิ่มคูปอง</span>
                    </button>
                  )}
                </div>
                {coupons.map((val, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      maxLength={120}
                      value={val}
                      onChange={(e) =>
                        setCoupons((prev) =>
                          prev.map((c, i) => (i === idx ? e.target.value : c)),
                        )
                      }
                      placeholder={`คูปอง ${idx + 1} เช่น เลี้ยงชานม 1 แก้ว`}
                      className="w-full rounded-xl px-3.5 py-2 text-xs outline-none"
                      style={{ backgroundColor: pal.surface }}
                    />
                    {coupons.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setCoupons((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label="ลบคูปอง"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-neutral-400 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium" style={{ color: pal.muted }}>
                  ข้อความอวยพร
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
                placeholder="เขียนความรู้สึกที่อยากส่งต่อ..."
                className="w-full resize-none rounded-xl bg-white px-4 py-3 text-sm leading-relaxed outline-none focus:ring-2"
                style={{ border: `1px solid ${pal.border}` }}
              />
            </div>

            {/* GROUP CARD: Collaborative Friend Wishes before sealing */}
            {isGroupCard && (
              <div
                className="rounded-2xl bg-white p-4 space-y-3"
                style={{ border: `1px solid ${pal.border}` }}
              >
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-semibold">
                    <Users className="h-3.5 w-3.5" style={{ color: pal.cardBg }} />
                    <span>ข้อความจากเพื่อน ({groupEntries.length}/20)</span>
                  </span>
                  <button
                    type="button"
                    disabled={savingDraft}
                    onClick={handleSaveGroupPhotosDraft}
                    className="text-[11px] font-medium underline underline-offset-2 opacity-75 hover:opacity-100"
                  >
                    บันทึกร่าง
                  </button>
                </div>

                {groupEntries.length > 0 && (
                  <div className="max-h-40 space-y-2 overflow-y-auto pr-1">
                    {groupEntries.map((entry, idx) => (
                      <div
                        key={idx}
                        className="flex items-start justify-between gap-2 rounded-xl px-3 py-2 text-xs"
                        style={{ backgroundColor: pal.surface }}
                      >
                        <div className="min-w-0">
                          <p className="font-semibold truncate">{entry.sender}</p>
                          <p className="opacity-80 break-words">{entry.message}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setGroupEntries((prev) => prev.filter((_, i) => i !== idx))
                          }
                          aria-label="ลบข้อความ"
                          className="shrink-0 p-1 text-neutral-400 hover:text-red-600"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="space-y-2 pt-1">
                  <input
                    type="text"
                    maxLength={80}
                    value={friendName}
                    onChange={(e) => setFriendName(e.target.value)}
                    placeholder="ชื่อเพื่อน"
                    className="w-full rounded-xl px-3.5 py-2 text-xs outline-none"
                    style={{ backgroundColor: pal.surface }}
                  />
                  <textarea
                    rows={2}
                    maxLength={400}
                    value={friendMessage}
                    onChange={(e) => setFriendMessage(e.target.value)}
                    placeholder="เขียนอวยพรเพิ่ม..."
                    className="w-full resize-none rounded-xl px-3.5 py-2 text-xs outline-none"
                    style={{ backgroundColor: pal.surface }}
                  />
                  <button
                    type="button"
                    disabled={savingDraft}
                    onClick={handleAddFriendEntry}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-medium transition-opacity hover:opacity-85 disabled:opacity-50"
                    style={{
                      backgroundColor: pal.surface,
                      color: pal.ink,
                      border: `1px solid ${pal.border}`,
                    }}
                  >
                    {savingDraft ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <UserPlus className="h-3.5 w-3.5" />
                    )}
                    <span>เพิ่มข้อความเพื่อน</span>
                  </button>
                </div>

                {draftNotice && (
                  <p className="text-center text-[11px] font-medium text-emerald-700">
                    {draftNotice}
                  </p>
                )}
              </div>
            )}

            {error && <p className="text-xs font-medium text-red-600">{error}</p>}

            <button
              type="button"
              disabled={saving || uploading || savingDraft}
              onClick={handleSave}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
              style={{ backgroundColor: pal.cardBg }}
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>กำลังบันทึก...</span>
                </>
              ) : isGroupCard ? (
                <>
                  <Lock className="h-4 w-4" />
                  <span>ปิดผนึกการ์ด</span>
                </>
              ) : (
                <span>บันทึกและสร้างการ์ด</span>
              )}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
