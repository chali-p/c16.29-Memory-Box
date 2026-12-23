import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  BookOpen,
  ChevronDown,
  ExternalLink,
  Eye,
  KeyRound,
  Loader2,
  MessageCircle,
  RotateCcw,
  Send,
  ShoppingBag,
  X,
} from 'lucide-react';
import {
  buildLiveStoreContext,
  buildStaticFaqSections,
  QUICK_QA_PROMPTS,
  type QuickQaPrompt,
} from '../data/shopKnowledge';
import type { FestivalConfig, InventoryItem, InventorySku, StoreConfig } from '../types';

interface ShopAssistantDrawerProps {
  open: boolean;
  onClose: () => void;
  storeConfig: StoreConfig;
  activeFestival: FestivalConfig;
  inventory: Record<InventorySku, InventoryItem>;
  onOpenCatalog: () => void;
  onOpenPinEntry: () => void;
  onOpenSampleCard: () => void;
}

interface QaMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  error?: boolean;
}

type AssistantTab = 'chat' | 'guide';

const INITIAL_WELCOME_MESSAGE: QaMessage = {
  id: 'welcome',
  role: 'model',
  text: [
    'สวัสดีค่ะ ยินดีต้อนรับสู่ **c16.29 | Memory Box** ค่ะ',
    'กดปุ่มคำถามด่วนด้านบนเพื่อรับคำตอบทันที หรือพิมพ์ถามเรื่องสินค้า ราคา สต็อก รหัส 4 หลัก ค่าจัดส่ง และ Artist Collab ได้เลยนะคะ',
  ].join('\n'),
};

function renderInlineSegments(text: string, linkColor: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|https?:\/\/[^\s)<>]+)/g);
  return parts.map((seg, idx) => {
    if (seg.startsWith('**') && seg.endsWith('**') && seg.length > 4) {
      return (
        <strong key={idx} className="font-semibold">
          {seg.slice(2, -2)}
        </strong>
      );
    }
    if (/^https?:\/\/[^\s)<>]+$/i.test(seg)) {
      const cleanUrl = seg.replace(/[.,;!?]+$/, '');
      const trailing = seg.slice(cleanUrl.length);
      return (
        <Fragment key={idx}>
          <a
            href={cleanUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-0.5 font-medium underline underline-offset-2 break-all hover:opacity-80"
            style={{ color: linkColor }}
          >
            <span>{cleanUrl}</span>
            <ExternalLink className="h-3 w-3 shrink-0" />
          </a>
          {trailing}
        </Fragment>
      );
    }
    return <span key={idx}>{seg}</span>;
  });
}

function renderFormattedText(text: string, linkColor: string) {
  const lines = text.split('\n');
  return lines.map((line, lineIdx) => {
    const trimmed = line.trim();
    if (!trimmed) {
      return <div key={lineIdx} className="h-2" />;
    }
    const isBullet = /^[-•*]\s+/.test(trimmed);
    const content = isBullet ? trimmed.replace(/^[-•*]\s+/, '') : line;
    const rendered = renderInlineSegments(content, linkColor);

    if (isBullet) {
      return (
        <div key={lineIdx} className="flex items-start gap-2 pl-1">
          <span aria-hidden="true" className="mt-0.5 text-xs opacity-60">
            •
          </span>
          <span className="flex-1 leading-relaxed">{rendered}</span>
        </div>
      );
    }

    return (
      <p key={lineIdx} className="leading-relaxed">
        {rendered}
      </p>
    );
  });
}

export function ShopAssistantDrawer({
  open,
  onClose,
  storeConfig,
  activeFestival,
  inventory,
  onOpenCatalog,
  onOpenPinEntry,
  onOpenSampleCard,
}: ShopAssistantDrawerProps) {
  const pal = activeFestival.palette;
  const [tab, setTab] = useState<AssistantTab>('chat');
  const [messages, setMessages] = useState<QaMessage[]>([INITIAL_WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [openFaqSection, setOpenFaqSection] = useState<string>('overview');
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const safeContactUrl = useMemo(() => {
    const raw = storeConfig.contact_url?.trim() ?? '';
    return /^https?:\/\//i.test(raw) ? raw : '';
  }, [storeConfig.contact_url]);

  const liveContext = useMemo(
    () => buildLiveStoreContext(storeConfig, inventory),
    [storeConfig, inventory],
  );

  const faqSections = useMemo(
    () => buildStaticFaqSections(storeConfig, inventory),
    [storeConfig, inventory],
  );

  useEffect(() => {
    if (!open || tab !== 'chat') return;
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, sending, open, tab]);

  const handleInstantFaq = (item: QuickQaPrompt) => {
    if (sending) return;
    const stamp = Date.now();
    const userMsg: QaMessage = {
      id: `u_${stamp}_${item.id}`,
      role: 'user',
      text: item.question,
    };
    const presetAnswer: QaMessage = {
      id: `m_${stamp}_${item.id}`,
      role: 'model',
      text: item.buildInstantAnswer(storeConfig, inventory),
    };
    setTab('chat');
    setMessages((prev) => [...prev, userMsg, presetAnswer]);
  };

  const handleSend = async (rawQuestion?: string) => {
    const question = (rawQuestion ?? input).trim();
    if (!question || sending) return;

    const userMsg: QaMessage = {
      id: `u_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      role: 'user',
      text: question,
    };

    const historyPayload = messages
      .filter((m) => m.id !== 'welcome' && !m.error)
      .slice(-10)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    if (!rawQuestion) setInput('');
    setTab('chat');
    setSending(true);

    try {
      const response = await fetch('/api/shop-qa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: question,
          history: historyPayload,
          liveContext,
        }),
      });

      const data = (await response.json()) as { answer?: string; error?: string };

      if (!response.ok || !data.answer) {
        setMessages((prev) => [
          ...prev,
          {
            id: `e_${Date.now()}`,
            role: 'model',
            error: true,
            text:
              data.error ||
              'ไม่สามารถเชื่อมต่อระบบถามตอบอัตโนมัติได้ในขณะนี้ สามารถกดปุ่มคำถามด่วนหรือดูที่แท็บ "คู่มือร้าน & FAQ" ด้านบนได้เลยค่ะ',
          },
        ]);
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          role: 'model',
          text: data.answer!,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e_${Date.now()}`,
          role: 'model',
          error: true,
          text: 'เกิดข้อผิดพลาดในการเชื่อมต่อ กรุณาลองใหม่อีกครั้ง หรือดูที่แท็บ "คู่มือร้าน & FAQ" ด้านบนค่ะ',
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleResetChat = () => {
    setMessages([INITIAL_WELCOME_MESSAGE]);
    setInput('');
    inputRef.current?.focus();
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
            className="relative flex h-full w-full max-w-xl flex-col overflow-hidden shadow-2xl"
            style={{ backgroundColor: pal.canvas, color: pal.ink }}
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div
              className="flex items-center justify-between gap-4 px-6 py-5 sm:px-7"
              style={{ borderBottom: `1px solid ${pal.border}` }}
            >
              <div className="min-w-0">
                <h2 className="font-display text-xl sm:text-2xl font-semibold tracking-tight">
                  ถามไวตอบไว
                </h2>
                <p className="mt-0.5 text-xs truncate" style={{ color: pal.muted }}>
                  สินค้า ราคา สต็อก 100 ชิ้น การสแกน QR / PIN และ Artist Collab
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {tab === 'chat' && messages.length > 1 && (
                  <button
                    type="button"
                    onClick={handleResetChat}
                    title="เริ่มการสนทนาใหม่"
                    className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium transition-colors hover:bg-black/5 whitespace-nowrap"
                    style={{ color: pal.muted }}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>เริ่มใหม่</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="ปิดหน้าต่างถามตอบ"
                  className="flex h-10 w-10 items-center justify-center rounded-xl transition-colors hover:bg-black/5"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Segmented Tab Switch */}
            <div className="px-6 pt-4 pb-2 sm:px-7">
              <div
                className="grid grid-cols-2 gap-1 rounded-xl p-1"
                style={{ backgroundColor: pal.surface }}
              >
                <button
                  type="button"
                  onClick={() => setTab('chat')}
                  className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-all whitespace-nowrap ${
                    tab === 'chat' ? 'bg-white shadow-sm' : 'opacity-70 hover:opacity-100'
                  }`}
                  style={{ color: pal.ink }}
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>ถาม-ตอบอัตโนมัติ</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('guide')}
                  className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-all whitespace-nowrap ${
                    tab === 'guide' ? 'bg-white shadow-sm' : 'opacity-70 hover:opacity-100'
                  }`}
                  style={{ color: pal.ink }}
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>คู่มือร้าน &amp; FAQ</span>
                </button>
              </div>
            </div>

            {tab === 'chat' ? (
              <>
                {/* 1-Click Instant FAQ Buttons (Zero Latency) */}
                <div className="px-6 pt-2 pb-3 sm:px-7">
                  <p className="text-[11px] font-medium mb-2" style={{ color: pal.muted }}>
                    คำถามด่วน (กดเพื่อดูคำตอบทันที)
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_QA_PROMPTS.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        disabled={sending}
                        onClick={() => handleInstantFaq(item)}
                        className="rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-medium transition-all hover:-translate-y-0.5 disabled:opacity-50"
                        style={{
                          border: `1px solid ${pal.border}`,
                          color: pal.ink,
                        }}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Conversation Thread */}
                <div
                  className="flex-1 overflow-y-auto px-6 py-4 space-y-3.5 sm:px-7"
                  style={{ borderTop: `1px solid ${pal.border}` }}
                >
                  {messages.map((msg) => {
                    const isUser = msg.role === 'user';
                    return (
                      <div
                        key={msg.id}
                        className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[88%] rounded-2xl px-4 py-3 text-[13px] ${
                            isUser ? 'rounded-br-md text-white' : 'rounded-bl-md bg-white'
                          }`}
                          style={
                            isUser
                              ? { backgroundColor: pal.cardBg }
                              : msg.error
                                ? {
                                    backgroundColor: '#FEF2F2',
                                    color: '#991B1B',
                                    border: '1px solid rgba(185, 28, 28, 0.2)',
                                  }
                                : {
                                    color: pal.ink,
                                    border: `1px solid ${pal.border}`,
                                  }
                          }
                        >
                          {msg.error && (
                            <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold">
                              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                              <span>แจ้งเตือนระบบ</span>
                            </div>
                          )}
                          <div className="space-y-1">
                            {renderFormattedText(
                              msg.text,
                              isUser ? '#FFFFFF' : pal.accent,
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {sending && (
                    <div className="flex justify-start">
                      <div
                        className="inline-flex items-center gap-2 rounded-2xl rounded-bl-md bg-white px-4 py-3 text-xs"
                        style={{ border: `1px solid ${pal.border}`, color: pal.muted }}
                      >
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        <span>กำลังค้นหาคำตอบจากข้อมูลร้าน...</span>
                      </div>
                    </div>
                  )}

                  <div ref={scrollEndRef} />
                </div>

                {/* Chat Input */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSend();
                  }}
                  className="px-6 py-4 bg-white/75 backdrop-blur-xs sm:px-7 space-y-3"
                  style={{ borderTop: `1px solid ${pal.border}` }}
                >
                  <div className="flex items-center gap-2">
                    <input
                      ref={inputRef}
                      type="text"
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      placeholder="พิมพ์คำถามเพิ่มเติมได้เลย เช่น อยากสั่งเสื้อคู่ต้องทำยังไง?"
                      maxLength={400}
                      className="min-w-0 flex-1 rounded-xl bg-white px-4 py-2.5 text-sm outline-none transition-shadow focus:ring-2 focus:ring-black/10"
                      style={{ border: `1px solid ${pal.border}`, color: pal.ink }}
                    />
                    <button
                      type="submit"
                      disabled={!input.trim() || sending}
                      aria-label="ส่งคำถาม"
                      className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
                      style={{ backgroundColor: pal.cardBg }}
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>ส่ง</span>
                    </button>
                  </div>

                  {/* Quick Navigation Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[11px]">
                    <span style={{ color: pal.muted }}>ทางลัดใช้งาน:</span>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenCatalog();
                        }}
                        className="inline-flex items-center gap-1 font-medium underline-offset-4 hover:underline whitespace-nowrap"
                        style={{ color: pal.ink }}
                      >
                        <ShoppingBag className="h-3 w-3" />
                        <span>เลือกสินค้า</span>
                      </button>
                      <span aria-hidden="true" style={{ color: pal.muted }}>
                        ·
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenPinEntry();
                        }}
                        className="inline-flex items-center gap-1 font-medium underline-offset-4 hover:underline whitespace-nowrap"
                        style={{ color: pal.ink }}
                      >
                        <KeyRound className="h-3 w-3" />
                        <span>กรอกรหัส 4 หลัก</span>
                      </button>
                      <span aria-hidden="true" style={{ color: pal.muted }}>
                        ·
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenSampleCard();
                        }}
                        className="inline-flex items-center gap-1 font-medium underline-offset-4 hover:underline whitespace-nowrap"
                        style={{ color: pal.ink }}
                      >
                        <Eye className="h-3 w-3" />
                        <span>ดูตัวอย่าง #2512</span>
                      </button>
                      {safeContactUrl && (
                        <>
                          <span aria-hidden="true" style={{ color: pal.muted }}>
                            ·
                          </span>
                          <a
                            href={safeContactUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-medium underline-offset-4 hover:underline whitespace-nowrap"
                            style={{ color: pal.accent }}
                          >
                            <ExternalLink className="h-3 w-3" />
                            <span>ติดต่อร้าน (LINE/IG)</span>
                          </a>
                        </>
                      )}
                    </div>
                  </div>
                </form>
              </>
            ) : (
              /* Structured Static + Live Guide & FAQ Tab */
              <div
                className="flex-1 overflow-y-auto px-6 py-4 space-y-3 sm:px-7"
                style={{ borderTop: `1px solid ${pal.border}` }}
              >
                {faqSections.map((sec) => {
                  const isOpen = openFaqSection === sec.id;
                  return (
                    <div
                      key={sec.id}
                      className="overflow-hidden rounded-2xl bg-white"
                      style={{ border: `1px solid ${pal.border}` }}
                    >
                      <button
                        type="button"
                        onClick={() => setOpenFaqSection(isOpen ? '' : sec.id)}
                        className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-black/[0.02]"
                      >
                        <div className="min-w-0">
                          <h3 className="text-sm font-semibold">{sec.title}</h3>
                          <p className="mt-0.5 text-xs truncate" style={{ color: pal.muted }}>
                            {sec.summary}
                          </p>
                        </div>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                          style={{ color: pal.muted }}
                        />
                      </button>

                      {isOpen && (
                        <div
                          className="divide-y divide-black/5 px-4 pb-4"
                          style={{ borderTop: `1px solid ${pal.border}` }}
                        >
                          {sec.items.map((entry, idx) => (
                            <div key={idx} className="pt-3 pb-3 last:pb-0 space-y-1.5">
                              <p className="text-xs font-semibold" style={{ color: pal.ink }}>
                                {entry.q}
                              </p>
                              <div
                                className="space-y-1 text-xs leading-relaxed whitespace-pre-line tabular-nums"
                                style={{ color: pal.muted }}
                              >
                                {renderInlineSegments(entry.a, pal.accent)}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}

                <div
                  className="rounded-2xl p-4 text-xs flex flex-wrap items-center justify-between gap-3"
                  style={{ backgroundColor: pal.surface, color: pal.ink }}
                >
                  <span className="font-medium">ยังมีคำถามเพิ่มเติมใช่ไหมคะ?</span>
                  <button
                    type="button"
                    onClick={() => setTab('chat')}
                    className="rounded-xl px-4 py-2 text-xs font-semibold text-white whitespace-nowrap"
                    style={{ backgroundColor: pal.cardBg }}
                  >
                    ถามผู้ช่วยอัตโนมัติเลย
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
