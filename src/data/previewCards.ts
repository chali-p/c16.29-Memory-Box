import { DEMO_SAMPLE_CARD, getFestival } from './festivals';
import type { FestivalId, MemoryCard } from '../types';

export interface PreviewCardOptions {
  timeCapsuleLocked?: boolean;
}

const EDITION_MESSAGES: Partial<Record<FestivalId, string>> = {
  gachapon_coupon:
    'ลองหมุนกาชาปองความทรงจำให้ครบทุกลูกเลยนะ มีคูปองพิเศษเล็กๆ ที่ตั้งใจเตรียมไว้ให้เธอโดยเฉพาะค่ะ',
  time_capsule:
    'ข้อความเล็กๆ จากวันนี้ถูกเก็บรักษาไว้ในกล่องกาลเวลา เพื่อส่งมอบรอยยิ้มให้เธอในวันที่เหมาะสมที่สุดค่ะ',
  countdown:
    'นับถอยหลังไปด้วยกันนะ อีกไม่นานก็จะได้พบกับช่วงเวลาที่พิเศษที่สุดที่เราตั้งตารอแล้วค่ะ',
  group_card:
    'พวกเราทุกคนช่วยกันฝากข้อความดีๆ ไว้ในการ์ดใบนี้ ขอให้เธอมีวันที่อบอุ่นและเต็มไปด้วยรอยยิ้มเสมอเลยนะ',
  wallpaper:
    'ออกแบบวอลเปเปอร์น้องหมีสุดพิเศษในโทนสีที่เธอชอบ ลองเลือกสีพื้นหลังแล้วบันทึกลงมือถือได้เลยค่ะ',
  couple_set:
    'การ์ดคู่ใบแรกสำหรับสองเรา ขอบคุณที่อยู่ข้างๆ และสร้างความทรงจำดีๆ ไปด้วยกันเสมอนะ',
  year_pass:
    'ของขวัญความทรงจำตลอดทั้งปี ไม่ว่าจะฤดูไหนก็อยากเก็บทุกช่วงเวลาสำคัญไว้ให้เธอเปิดดูเสมอค่ะ',
};

/**
 * Builds an in-memory mock MemoryCard so the Admin / Seller can interactively
 * play through every card edition inside ReceiverExperience without paying,
 * consuming stock, or touching Firestore.
 */
export function buildAdminPreviewCard(
  edition: FestivalId,
  options: PreviewCardOptions = {},
): MemoryCard {
  const fest = getFestival(edition);
  const now = Date.now();
  const message =
    EDITION_MESSAGES[edition] ??
    `${fest.shortGreeting} ขอให้ช่วงเวลานี้อบอุ่นหัวใจ เต็มไปด้วยรอยยิ้ม และความทรงจำดีๆ ตลอดไปนะคะ`;

  const baseCard: MemoryCard = {
    code: 'DEMO',
    edition,
    category: fest.category,
    status: 'completed',
    is_completed: true,
    recipient_name: 'คนพิเศษ',
    sender_name: 'c16.29 (ตัวอย่าง)',
    message,
    images: DEMO_SAMPLE_CARD.images,
    trans_ref: 'ADMIN_PREVIEW',
    created_at: now - 86_400_000,
    completed_at: now - 3_600_000,
  };

  if (edition === 'gachapon_coupon') {
    baseCard.extra_data = {
      coupons: [
        'คูปองเลี้ยงชาเขียวมัทฉะ 1 แก้ว',
        'คูปองดูหนังด้วยกัน 1 รอบ',
        'คูปองกอดแน่นๆ ไม่จำกัดเวลา',
        'คูปองพาไปกินของอร่อยร้านโปรด',
        'คูปองตามใจเธอ 1 วันเต็มๆ',
      ],
    };
  } else if (edition === 'time_capsule') {
    const offsetMs = options.timeCapsuleLocked ? 7 * 86_400_000 : -86_400_000;
    baseCard.extra_data = {
      unlock_date: new Date(now + offsetMs).toISOString(),
    };
  } else if (edition === 'countdown') {
    baseCard.extra_data = {
      target_label: 'วันสำคัญของเรา',
      target_date: new Date(now + 14 * 86_400_000).toISOString(),
    };
  } else if (edition === 'group_card') {
    baseCard.extra_data = {
      allow_group_edit: false,
      group_entries: [
        { sender: 'มิ้นท์', message: 'ขอให้มีความสุขมากๆ และสมหวังในทุกอย่างที่ตั้งใจนะ!' },
        { sender: 'ต้น', message: 'ยินดีด้วยมากๆ เลย ไว้ว่างๆ ไปฉลองกันนะ' },
        { sender: 'ฝ้าย', message: 'ดีใจที่ได้รู้จักและเป็นเพื่อนกัน สุขสันต์ทุกวันเลยนะ' },
      ],
    };
  }

  return baseCard;
}

/**
 * Builds an in-memory post-purchase (uncompleted) MemoryCard so the Admin / Seller
 * can inspect every input field the customer sees right after paying, fill or
 * auto-fill sample values, and preview the final Share Link + QR Gift Card screen
 * without touching Firestore or stock.
 */
export function buildAdminSenderPreviewCard(edition: FestivalId): MemoryCard {
  const fest = getFestival(edition);
  const now = Date.now();
  const isTShirtOrder =
    edition === 'limited_tee' ||
    edition === 'couple_tee' ||
    edition === 'keyboard_bag' ||
    edition === 'plush_bear' ||
    edition === 'sticker_pack' ||
    edition === 'handmade_frame';

  const card: MemoryCard = {
    code: 'DEMO',
    edition,
    category: fest.category,
    status: 'paid',
    is_completed: false,
    recipient_name: '',
    sender_name: '',
    message: '',
    images: [],
    trans_ref: 'ADMIN_PREVIEW',
    created_at: now,
    ...(isTShirtOrder ? { is_tshirt_order: true } : {}),
    ...(edition === 'couple_tee'
      ? { is_couple_tee: true, pair_code: 'DEM2', shirt_size: 'M', tee_style: 'annual', tee_edition_year: '2026' }
      : {}),
    ...(edition === 'limited_tee'
      ? { shirt_size: 'L', tee_style: 'annual', tee_edition_year: '2026' }
      : {}),
  };

  if (edition === 'gachapon_coupon') {
    card.extra_data = { coupons: ['', '', ''] };
  } else if (edition === 'group_card') {
    card.extra_data = { allow_group_edit: true, group_entries: [] };
  }

  return card;
}

