import { DEFAULT_STORE_CONFIG, getFestival } from './festivals';
import {
  getInventorySkuForProduct,
  getRemainingStock,
  isPhysicalSalesOpen,
  isPhysicalTabVisible,
  isStoreOpen,
  PHYSICAL_PRODUCT_META,
  resolveProductSaleState,
} from './inventory';
import { resolveActiveHomeFestival } from './seasonSchedule';
import type { InventoryItem, InventorySku, PhysicalProductId, StoreConfig } from '../types';

export interface QuickQaPrompt {
  id: string;
  label: string;
  question: string;
  buildInstantAnswer: (
    storeConfig: StoreConfig,
    inventory: Record<InventorySku, InventoryItem>,
  ) => string;
}

function getSafeContactLine(storeConfig: StoreConfig): string {
  const url = storeConfig.contact_url?.trim();
  if (url && /^https?:\/\//i.test(url)) {
    return `ติดต่อเจ้าของร้านโดยตรง (LINE / IG): ${url}`;
  }
  return 'หากต้องการติดต่อเจ้าของร้านโดยตรง สามารถแจ้งแอดมินให้เพิ่มลิงก์ LINE / IG ในหน้าตั้งค่าร้านได้เลยค่ะ';
}

function buildPhysicalSummaryLines(
  storeConfig: StoreConfig,
  inventory: Record<InventorySku, InventoryItem>,
): string {
  return PHYSICAL_PRODUCT_META.map((meta) => {
    const isYearSplit =
      meta.id === 'keyboard_bag' ||
      meta.id === 'limited_keychain' ||
      meta.id === 'plush_bear';

    const sku26 = getInventorySkuForProduct(meta.id, '2026');
    const sku27 = isYearSplit ? getInventorySkuForProduct(meta.id, '2027') : null;
    const s26 = sku26 ? getRemainingStock(inventory, sku26) : null;
    const s27 = sku27 ? getRemainingStock(inventory, sku27) : null;

    const allOut = isYearSplit
      ? (s26?.remaining ?? 0) <= 0 && (s27?.remaining ?? 0) <= 0
      : (s26?.remaining ?? 0) <= 0;
    const state = resolveProductSaleState(meta.id, storeConfig, allOut);

    const price =
      meta.id === 'limited_tee'
        ? storeConfig.price_tshirt ?? 490
        : meta.id === 'couple_tee'
          ? storeConfig.couple_tee_price ?? 890
          : meta.id === 'keyboard_bag'
            ? storeConfig.price_keyboard_bag ?? 590
            : meta.id === 'limited_keychain'
              ? storeConfig.keychain_price ?? 179
              : meta.id === 'plush_bear'
                ? storeConfig.plush_bear_price ?? 550
                : meta.id === 'sticker_pack'
                  ? storeConfig.sticker_price ?? 119
                  : storeConfig.handmade_frame_price ?? 159;

    const stockText = isYearSplit
      ? `รุ่น 2026 เหลือ ${s26?.remaining ?? 0}/${s26?.limit ?? 100}, รุ่น 2027 เหลือ ${s27?.remaining ?? 0}/${s27?.limit ?? 100}`
      : `เหลือ ${s26?.remaining ?? 0}/${s26?.limit ?? 100} ชิ้น`;

    const statusText = state.isSaleClosed
      ? state.storeClosed
        ? 'ร้านปิดรับออเดอร์ชั่วคราว'
        : state.physicalClosed
          ? 'ยังไม่เปิดขาย (เปิดเฉพาะการ์ดออนไลน์)'
          : 'ปิดการขายชั่วคราว'
      : state.isSoldOut
        ? 'Sold Out (สินค้าหมด)'
        : state.isPreOrder
          ? `Pre-order${state.preorderNote ? ` (${state.preorderNote})` : ''}`
          : 'พร้อมส่ง';

    return `- **${meta.labelTh}**: ฿${price} · สถานะ: ${statusText} · ${stockText}`;
  }).join('\n');
}

export const QUICK_QA_PROMPTS: QuickQaPrompt[] = [
  {
    id: 'open_qr_pin',
    label: '🎁 วิธีเปิดการ์ด & สแกน QR',
    question: 'วิธีเปิดการ์ด สแกน QR และใช้รหัส PIN ต่างจากเลข EDITION ยังไงคะ?',
    buildInstantAnswer: () =>
      [
        'วิธีเปิดดูการ์ดความทรงจำของ **c16.29 | Memory Box** ทำได้ง่ายๆ ตามนี้เลยค่ะ:',
        '- **สแกน QR Code กลาง** บนป้ายแท็กหรือสติ๊กเกอร์ (เปิดเข้าลิงก์ **?open=1** อัตโนมัติ) หรือกดปุ่ม **เปิดการ์ด** แล้วแตะที่หัวใจสีชมพูกลางพุงน้องหมี c16.29',
        '- **ช่อง PIN (รหัสลับ 4 หลัก)**: ใช้ตัวอักษรพิมพ์ใหญ่ A-Z (ยกเว้น O, I) และเลข 2-9 (ยกเว้น 0, 1) เช่น **K7A4** สำหรับกรอกปลดล็อกเปิดการ์ดความทรงจำ (หรือสแกน/เปิดลิงก์ตรง **?code=XXXX** สำหรับการ์ดดิจิทัล)',
        '- **ช่อง EDITION (เช่น 001/100 หรือ 001/50)**: เป็นหมายเลขลำดับของสะสมรุ่นลิมิเต็ด **ไม่ใช่รหัส PIN สำหรับเปิดการ์ด** นะคะ',
        '- **ความปลอดภัย**: หากกรอกรหัสผิดติดต่อกัน 5 ครั้ง ระบบจะล็อกการกรอกรหัสบนเบราว์เซอร์นั้นชั่วคราว 15 นาทีค่ะ',
      ].join('\n'),
  },
  {
    id: 'free_dressup',
    label: '🧸 ลองเล่นแต่งตัวน้องหมีฟรีทำยังไง?',
    question: 'ลองเล่นแต่งตัวน้องหมีฟรีทำยังไง และเอาไปสั่งของได้ไหมคะ?',
    buildInstantAnswer: () =>
      [
        'คุณสามารถสนุกกับโหมดแต่งตัวน้องหมี **c16.29** ได้ฟรีเลยค่ะ:',
        '- กดปุ่ม **🧸 ลองแต่งตัวน้องหมีเล่นฟรี** บนหน้าแรก (หรือเลือกปรับแต่งในหน้าออกแบบเสื้อยืด / สติ๊กเกอร์ และตู้เสื้อผ้าตอนเปิดการ์ด)',
        '- สามารถเลือกแต่ง **หมวก หน้าตา ชุด/ผ้าพันคอ ของถือ และพื้นหลัง** ได้ตามใจชอบ พร้อมบันทึกรูปภาพเก็บไว้แชร์กับเพื่อนได้เลย',
        '- และถ้าน้องหมีที่แต่งไว้ถูกใจ สามารถนำดีไซน์เดิมนั้นไปต่อยอดสั่ง **การ์ดความทรงจำ เสื้อยืดลิมิเต็ด หรือสติ๊กเกอร์กันน้ำ** ได้ทันทีในคลิกเดียวค่ะ',
      ].join('\n'),
  },
  {
    id: 'all_products_quota',
    label: '🛍️ สินค้าทั้งหมด & โควต้า 100 ชิ้น',
    question: 'ร้านมีสินค้าอะไรบ้าง ราคาเท่าไหร่ และโควต้าลิมิเต็ด 100 ชิ้นเป็นยังไงคะ?',
    buildInstantAnswer: (storeConfig, inventory) => {
      const physicalOpen = isPhysicalSalesOpen(storeConfig);
      const showPhysicalTab = isPhysicalTabVisible(storeConfig);
      const physicalSummary = buildPhysicalSummaryLines(storeConfig, inventory);
      return [
        ...(!physicalOpen
          ? [
              `**โหมดการขายปัจจุบัน:** ${storeConfig.physical_closed_message?.trim() || 'ขณะนี้เปิดจำหน่ายเฉพาะการ์ดความทรงจำออนไลน์ค่ะ สินค้าจับต้องได้จะเปิดจำหน่ายเร็วๆ นี้'}`,
              '',
            ]
          : []),
        '**หมวดการ์ดดิจิทัลล้วน (สต็อกไม่จำกัด · ค่าส่ง 0 บาท)**',
        `- **การ์ดเทศกาล 10 แบบ & วันสำคัญ 7 แบบ**: ฿${storeConfig.card_price ?? 59}`,
        `- **การ์ดรุ่นพิเศษ (กาชาปอง / ไทม์แคปซูล / การ์ดกลุ่มเพื่อน / นับถอยหลัง)**: ฿${storeConfig.price_special ?? 79}`,
        `- **วอลเปเปอร์หมีใส่ชื่อ**: ฿${storeConfig.price_wallpaper ?? 39} · **เซตคู่รัก (2 รหัส)**: ฿${storeConfig.price_couple_set ?? 99} · **เหมาทั้งปี (5 รหัส)**: ฿${storeConfig.price_year_pass ?? 249}`,
        '*(หลังโอนเงินรับลิงก์ ?code=XXXX และ QR ดิจิทัลส่งให้ผู้รับทางแชทได้ทันที)*',
        ...(showPhysicalTab
          ? [
              '',
              `**หมวดสินค้าจับต้องได้ Phygital (${physicalOpen ? 'จำกัดรุ่นละ 100 ชิ้น · เฟรมแฮนด์เมดจำกัด 50 ชิ้น' : 'ยังไม่เปิดจำหน่าย — เปิดเฉพาะการ์ดออนไลน์'})**`,
              physicalSummary,
              ...(physicalOpen
                ? [`- **Add-on ในตะกร้า**: เพิ่มสติ๊กเกอร์ (+฿79) หรือพวงกุญแจ (+฿${storeConfig.keychain_price ?? 179}) คู่กับออเดอร์ได้ค่ะ`]
                : []),
            ]
          : [
              '',
              '*(สำหรับสินค้าจับต้องได้ Phygital ทางร้านงดแสดงหน้าร้านชั่วคราว และจะเปิดให้เลือกชมเร็วๆ นี้ค่ะ)*',
            ]),
      ].join('\n');
    },
  },
  {
    id: 'diy_handmade_frame',
    label: '🖼️ เฟรมการ์ดแฮนด์เมด & ของตกแต่ง 20.-',
    question: 'เฟรมการ์ดแฮนด์เมด DIY ใส่การ์ดขนาดไหน แต่งของตกแต่ง 20.- ยังไงคะ?',
    buildInstantAnswer: (storeConfig, inventory) => {
      const basePrice = storeConfig.handmade_frame_price ?? 159;
      const charmPrice = storeConfig.charm_addon_price ?? 20;
      const stock = getRemainingStock(inventory, 'handmade_frame');
      const status = resolveProductSaleState(
        'handmade_frame',
        storeConfig,
        stock.remaining <= 0,
      );
      const statusText = status.isSaleClosed
        ? status.fullBadgeLabel
        : status.isSoldOut
          ? 'Sold Out (สินค้าหมดชั่วคราว)'
          : status.isPreOrder
            ? `Pre-order${status.preorderNote ? ` (${status.preorderNote})` : ''}`
            : 'พร้อมส่ง';

      return [
        '**เฟรมการ์ดแฮนด์เมด (Handmade DIY) + การ์ดความทรงจำ** เป็นงานทำมือทุกชิ้นค่ะ:',
        `- **ขนาดที่ใส่ได้**: พอดีสำหรับการ์ดสะสม (Photocard) และโพลารอยด์มาตรฐานขนาด **3x4 นิ้ว (B8)**`,
        `- **ราคา & โควต้า**: เริ่มต้น **฿${basePrice}** (จำกัด **${stock.limit} ชิ้น** · รันเลข 001/${stock.limit} · คงเหลือ **${stock.remaining}** ชิ้น · สถานะ: **${statusText}**)`,
        `- **เลือกสไตล์และของตกแต่ง**: เลือกกรอบได้ 2 แบบ (เฟรมใสขอบมินิมอล / เฟรมขาวละมุน) และเพิ่มชาร์มตกแต่งชิ้นละ **฿${charmPrice}** ได้สูงสุด 6 ชิ้น (เช่น โบว์ริบบิ้นจิ๋ว, ชาร์มหมี c16.29, หัวใจมุก, ดอกไม้แห้ง, ดาววิ้ง, ตัวอักษรย่อชื่อ)`,
        '- **ลากวางได้อิสระ**: ลูกค้าสามารถลากขยับตำแหน่งชาร์มแต่ละชิ้นรอบขอบเฟรมได้เอง โดยมีเส้นบอกพื้นที่โชว์การ์ด 3x4 นิ้วตรงกลาง เพื่อส่งแบบให้แอดมินติดกาวงานแฮนด์เมดตามตำแหน่งจริงค่ะ',
      ].join('\n');
    },
  },
  {
    id: 'shipping_preorder_drops',
    label: '🚚 ค่าส่ง 40.- / สถานะพรีออเดอร์ & รอบเปิดขาย',
    question: 'ค่าจัดส่งคิดยังไง และสถานะพร้อมส่ง / พรีออเดอร์ / รอบเปิดขายดูตรงไหนคะ?',
    buildInstantAnswer: (storeConfig, inventory) => {
      const shippingFee = storeConfig.shipping_fee ?? 40;
      const storeOpen = isStoreOpen(storeConfig);
      const physicalOpen = isPhysicalSalesOpen(storeConfig);
      const preOrderOrPaused = PHYSICAL_PRODUCT_META.map((meta) => {
        const isYearSplit =
          meta.id === 'keyboard_bag' ||
          meta.id === 'limited_keychain' ||
          meta.id === 'plush_bear';
        const s26 = getRemainingStock(inventory, getInventorySkuForProduct(meta.id, '2026')!);
        const s27 = isYearSplit
          ? getRemainingStock(inventory, getInventorySkuForProduct(meta.id, '2027')!)
          : null;
        const allOut = isYearSplit
          ? s26.remaining <= 0 && (s27?.remaining ?? 0) <= 0
          : s26.remaining <= 0;
        const st = resolveProductSaleState(meta.id, storeConfig, allOut);
        if (st.physicalClosed) {
          return `- **${meta.labelTh}**: ยังไม่เปิดขาย (เปิดเฉพาะการ์ดออนไลน์)`;
        }
        if (st.productClosed) {
          return `- **${meta.labelTh}**: ปิดการขายชั่วคราว`;
        }
        if (st.isPreOrder) {
          return `- **${meta.labelTh}**: Pre-order${st.preorderNote ? ` (${st.preorderNote})` : ''}`;
        }
        if (st.isSoldOut) {
          return `- **${meta.labelTh}**: Sold Out`;
        }
        return null;
      }).filter(Boolean);

      return [
        ...(!storeOpen
          ? [
              `**สถานะร้านตอนนี้:** ${storeConfig.store_closed_message?.trim() || 'ร้านปิดรับออเดอร์ชั่วคราว'}`,
              '',
            ]
          : !physicalOpen
            ? [
                `**โหมดการขายปัจจุบัน:** ${storeConfig.physical_closed_message?.trim() || 'ขณะนี้เปิดจำหน่ายเฉพาะการ์ดความทรงจำออนไลน์ค่ะ สินค้าจับต้องได้จะเปิดจำหน่ายเร็วๆ นี้'}`,
                '',
              ]
            : []),
        '**การจัดส่งและการชำระเงิน:**',
        '- **ออเดอร์การ์ดดิจิทัลล้วน**: ค่าจัดส่ง **0 บาท** (ไม่ต้องกรอกที่อยู่)',
        `- **ออเดอร์ที่มีสินค้าจับต้องได้**: ค่าจัดส่งเหมาจ่าย **฿${shippingFee} ต่อออเดอร์** ไม่จำกัดจำนวนชิ้นในตะกร้า และตรวจสลิป PromptPay อัตโนมัติด้วย AI`,
        '',
        '**สถานะสินค้า & รอบเปิดขาย:**',
        '- บนการ์ดสินค้าทุกชิ้นจะแสดงป้ายสถานะสด ได้แก่ **พร้อมส่ง**, **Pre-order** (พร้อมแจ้งระยะเวลาจัดส่ง), **Sold Out**, **เร็วๆ นี้** หรือ **ปิดการขายชั่วคราว** ตามที่ร้านตั้งค่าไว้ค่ะ',
        ...(preOrderOrPaused.length > 0
          ? ['', '**รายการที่ยังไม่เปิดขาย / Pre-order / Sold Out / ปิดขายชั่วคราว ตอนนี้:**', ...preOrderOrPaused]
          : ['', 'ตอนนี้สินค้าเปิดรับออเดอร์ตามสต็อกคงเหลือปกติค่ะ']),
      ].join('\n');
    },
  },
  {
    id: 'artist_collab',
    label: '🎨 Artist Collab (สำหรับศิลปิน)',
    question: 'ศิลปินหรือครีเอเตอร์อยากร่วมคอลแลปออกคอลเลกชันกับ c16.29 ทำยังไงคะ?',
    buildInstantAnswer: (storeConfig) =>
      [
        '**Artist Collab · ร่วมสร้างคอลเลกชัน Phygital กับ c16.29 | Memory Box**',
        '- เหมาะสำหรับนักวาด ภาพประกอบ และครีเอเตอร์ที่อยากออกของสะสม **Limited Edition 100 ชิ้น** คู่กับการ์ดความทรงจำดิจิทัลให้แฟนคลับ',
        '- **จุดเด่น**: ไม่ต้องลงทุนทำเว็บไซต์หรือระบบจัดการเอง มีระบบตรวจสลิป PromptPay อัตโนมัติ, รันเลขสะสม **001/100** อัตโนมัติ, และใส่คอนเทนต์ลับใน Memory Box (ภาพเบื้องหลัง คูปอง หรือข้อความพิเศษจากศิลปิน) ให้แฟนคลับสแกนเปิดได้',
        `- **${getSafeContactLine(storeConfig)}**`,
      ].join('\n'),
  },
];

export interface FaqEntry {
  q: string;
  a: string;
}

export interface FaqSection {
  id: string;
  title: string;
  summary: string;
  items: FaqEntry[];
}

export function buildStaticFaqSections(
  storeConfig: StoreConfig,
  inventory: Record<InventorySku, InventoryItem>,
): FaqSection[] {
  const shippingFee = storeConfig.shipping_fee ?? 40;
  const charmPrice = storeConfig.charm_addon_price ?? 20;
  const physicalLines = buildPhysicalSummaryLines(storeConfig, inventory).replace(/\*\*/g, '');

  return [
    {
      id: 'overview',
      title: '01. ภาพรวมสินค้า ราคา และโควต้าลิมิเต็ด',
      summary: 'การ์ดดิจิทัล วอลเปเปอร์ และของขวัญ Phygital รุ่นลิมิเต็ด 100 ชิ้น',
      items: [
        {
          q: 'การ์ดดิจิทัลมีแบบไหนบ้าง และราคาเท่าไหร่? (ค่าส่ง 0.-)',
          a: [
            `• การ์ดเทศกาล 10 แบบ & วันสำคัญ 7 แบบ: ฿${storeConfig.card_price ?? 59}`,
            `• การ์ดรุ่นพิเศษ (กาชาปอง, ไทม์แคปซูล, การ์ดกลุ่มเพื่อน, นับถอยหลัง): ฿${storeConfig.price_special ?? 79}`,
            `• วอลเปเปอร์หมี c16.29 ใส่ชื่อ: ฿${storeConfig.price_wallpaper ?? 39}`,
            `• เซตคู่รัก (2 รหัส): ฿${storeConfig.price_couple_set ?? 99} · เหมาทั้งปี (5 รหัส): ฿${storeConfig.price_year_pass ?? 249}`,
            '• สต็อกไม่จำกัด หลังโอนเงินรับลิงก์ (?code=XXXX) และ QR Code ดิจิทัลส่งทางแชทได้ทันที',
          ].join('\n'),
        },
        ...(isPhysicalTabVisible(storeConfig)
          ? [
              {
                q: 'สินค้าจับต้องได้ Phygital มีอะไรบ้าง และสถานะตอนนี้เป็นอย่างไร?',
                a: `${
                  isPhysicalSalesOpen(storeConfig)
                    ? ''
                    : `• ${storeConfig.physical_closed_message?.trim() || 'ขณะนี้เปิดจำหน่ายเฉพาะการ์ดความทรงจำออนไลน์ค่ะ สินค้าจับต้องได้จะเปิดจำหน่ายเร็วๆ นี้'}\n`
                }${physicalLines}\n• กระเป๋าผ้ากันน้ำใส่คีย์บอร์ดตัวเต็ม แท็บเล็ต หรือ MacBook Neo ได้พอดี\n• เฟรมการ์ดแฮนด์เมดใส่การ์ดขนาด 3x4 นิ้ว (B8) เพิ่มชาร์มลากวางได้สูงสุด 6 ชิ้น (ชิ้นละ ฿${charmPrice})${
                  isPhysicalSalesOpen(storeConfig)
                    ? `\n• ในหน้าตะกร้าสามารถเพิ่มพวงกุญแจ (฿${storeConfig.keychain_price ?? 179}) หรือสติ๊กเกอร์ Add-on (฿79) ได้`
                    : ''
                }`,
              },
            ]
          : []),
      ],
    },
    {
      id: 'qr_pin_security',
      title: '02. ระบบ QR Code, PIN 4 หลัก และเลข EDITION',
      summary: 'ข้อแตกต่างระหว่าง PIN ปลดล็อก กับเลขสะสม 001/100 และระบบความปลอดภัย',
      items: [
        {
          q: 'PIN 4 หลัก กับ เลข EDITION (001/100) ต่างกันอย่างไร?',
          a: '• บนป้ายแท็กหรือสติ๊กเกอร์ของสินค้าจับต้องได้จะมี QR Code กลาง (?open=1) พร้อมช่องเขียนด้วยมือ 2 ช่อง:\n  1) PIN: รหัส 4 หลัก (ตัวอักษร A-Z ไม่รวม O, I และเลข 2-9 ไม่รวม 0, 1 เช่น K7A4) ใช้ปลดล็อกเข้าดูการ์ดความทรงจำ\n  2) EDITION: หมายเลขลำดับสะสม เช่น 001/100 หรือ 001/50 ใช้บอกลำดับรุ่นลิมิเต็ดเท่านั้น ไม่ใช่รหัส PIN เปิดการ์ด',
        },
        {
          q: 'หากใส่รหัส PIN ผิดหลายครั้งจะเกิดอะไรขึ้น?',
          a: 'เพื่อความปลอดภัยของการ์ดความทรงจำ หากกรอกรหัสผิดติดต่อกัน 5 ครั้ง ระบบจะระงับการกรอกรหัสบนเบราว์เซอร์นั้นชั่วคราวเป็นเวลา 15 นาทีค่ะ',
        },
      ],
    },
    {
      id: 'ordering',
      title: '03. วิธีสั่งซื้อ ค่าจัดส่ง 40.- & ตรวจสลิป AI',
      summary: 'ค่าส่งเหมาจ่าย 40 บาท พร้อมระบบ Gemini Vision AI ตรวจสลิปอัตโนมัติ',
      items: [
        {
          q: 'ค่าจัดส่งและสถานะ พร้อมส่ง / Pre-order / รอบเปิดขาย ทำงานอย่างไร?',
          a: `• สั่งเฉพาะการ์ดดิจิทัล: ค่าส่ง ฿0 (ไม่ต้องกรอกที่อยู่)\n• สั่งสินค้าที่มีของจับต้องได้: ค่าจัดส่งเหมาจ่าย ฿${shippingFee} ต่อออเดอร์ ไม่ว่าจะสั่งกี่ชิ้น\n• ป้ายสถานะสดบนสินค้า: "พร้อมส่ง", "Pre-order" (แสดงข้อความแจ้งรอบจัดส่ง), หรือ "Sold Out" และบางรุ่นอาจมีการตั้งเวลารอบเปิดขายหรือพักรอบการขายชั่วคราว`,
        },
        {
          q: 'ขั้นตอนชำระเงินและตรวจสลิปทำอย่างไร?',
          a: 'สแกน PromptPay QR ตามยอดสุทธิ แล้วอัปโหลดรูปสลิปโอนเงิน ระบบ Gemini Vision AI จะตรวจยอด ชื่อผู้รับ วันที่ (ภายใน 7 วัน) และกันสลิปซ้ำให้ทันที เมื่อผ่านแล้วระบบจะสร้างรหัส 4 หลักพร้อมส่งเข้าหน้าแต่งการ์ดได้เลย',
        },
      ],
    },
    {
      id: 'playground_receiver',
      title: '04. แต่งตัวน้องหมี แต่งการ์ดผู้ส่ง & เปิดการ์ดผู้รับ',
      summary: 'แต่งตัวน้องหมีฟรี ตกแต่งรูป 5 ใบ และบันทึกวิดีโอ 9:16',
      items: [
        {
          q: 'โหมดลองแต่งตัวน้องหมีเล่นฟรี และวิธีแต่งการ์ดสำหรับผู้ส่งทำอย่างไร?',
          a: '• ผู้เยี่ยมชมสามารถลองแต่งตัวน้องหมี (หมวก หน้าตา ของถือ พื้นหลัง) บันทึกภาพ หรือนำไปใช้สั่งทำการ์ด/เสื้อ/สติ๊กเกอร์ได้ในคลิกเดียว\n• สำหรับผู้ส่ง: เข้าลิงก์ /?code=XXXX เพื่อใส่ชื่อ ข้อความ และอัปโหลดรูปความทรงจำได้สูงสุด 5 รูป จากนั้นดาวน์โหลด/พิมพ์การ์ด QR หรือเขียนรหัสลงแท็กส่งมอบให้ผู้รับ',
        },
        {
          q: 'ผู้รับเปิดดูการ์ดและส่งออกวิดีโอ 9:16 ได้อย่างไร?',
          a: 'สแกน QR Code (?open=1) หรือกด "เปิดการ์ด" แตะที่หัวใจน้องหมีแล้วกรอกรหัส 4 หลัก ผู้รับจะได้เล่นมินิเกมแต่งตัวน้องหมี เปิดกล่องความทรงจำฟังเพลงกล่องดนตรี และกด "บันทึกวิดีโอ 9:16" เพื่อเก็บเป็นวิดีโอแนวตั้งลง Story/Reels ได้ทันทีค่ะ',
        },
      ],
    },
    {
      id: 'collab',
      title: '05. เรื่องราวของ c16.29, Artist Collab & ช่องทางติดต่อร้าน',
      summary: 'ความหมายของ c16.29, "ไม่มีอะไรที่เป็นไปไม่ได้" และคอลเลกชันร่วมกับศิลปิน',
      items: [
        {
          q: 'เรื่องราวของแบรนด์ c16.29 และคติประจำใจคืออะไร?',
          a: `${storeConfig.brand_story?.trim() || DEFAULT_STORE_CONFIG.brand_story}\n• คติประจำใจ: "ไม่มีอะไรที่เป็นไปไม่ได้" (Nothing is Impossible) · ออกแบบด้วยใจ ทำมือทีละชิ้น เขียนรหัสลับด้วยลายมือ\n— ${storeConfig.founder_name?.trim() || DEFAULT_STORE_CONFIG.founder_name}`,
        },
        {
          q: 'Artist Collab คืออะไร และติดต่อเจ้าของร้านได้ช่องทางไหน?',
          a: `นักวาดและครีเอเตอร์สามารถร่วมงานกับ c16.29 เพื่อเปิดคอลเลกชัน Phygital จำนวนจำกัด 100 ชิ้นได้โดยไม่ต้องสร้างเว็บไซต์เอง พร้อมระบบตรวจสลิป AI รันเลข 001/100 และ Memory Box ลับสำหรับแฟนคลับ\n• ${getSafeContactLine(storeConfig)}`,
        },
      ],
    },
  ];
}

export function buildLiveStoreContext(
  storeConfig: StoreConfig,
  inventory: Record<InventorySku, InventoryItem>,
): string {
  const activeFest = getFestival(resolveActiveHomeFestival(storeConfig));
  const storeOpen = isStoreOpen(storeConfig);
  const physicalSalesOpen = isPhysicalSalesOpen(storeConfig);
  const showPhysicalTab = isPhysicalTabVisible(storeConfig);
  const closedNames = (storeConfig.closed_products ?? []).map((id) => getFestival(id).nameTh);
  const priceLines = [
    `- สถานะเปิดรับออเดอร์ของร้าน: ${
      storeOpen
        ? 'เปิดรับออเดอร์ปกติ'
        : `ปิดรับออเดอร์ชั่วคราว (${storeConfig.store_closed_message?.trim() || 'ขออภัยในความไม่สะดวกนะคะ'})`
    }`,
    `- การแสดงแท็บสินค้าจับต้องได้หน้าร้าน: ${
      showPhysicalTab ? 'เปิดแสดงแท็บสินค้าจริง' : 'งดแสดง (ซ่อนแท็บสินค้าจริงออกจากหน้าร้านชั่วคราว)'
    }`,
    `- โหมดการขายปัจจุบัน: ${
      physicalSalesOpen
        ? 'เปิดขายทั้งหมด (การ์ดออนไลน์ + สินค้าจับต้องได้)'
        : `เปิดจำหน่ายเฉพาะการ์ดความทรงจำออนไลน์ (สินค้าจับต้องได้ยังไม่เปิดขาย: ${
            storeConfig.physical_closed_message?.trim() ||
            'ขณะนี้พร้อมจำหน่ายเฉพาะการ์ดความทรงจำออนไลน์ค่ะ สินค้าจับต้องได้จะเปิดจำหน่ายเร็วๆ นี้'
          })`
    }`,
    `- สินค้าที่ปิดการขายชั่วคราว: ${
      closedNames.length > 0 ? closedNames.join(', ') : 'ไม่มี (เปิดขายทุกรายการ)'
    }`,
    `- ธีมหน้าแรกปัจจุบัน: ${activeFest.nameTh} (${activeFest.nameEn})`,
    `- การ์ดเทศกาล & วันสำคัญ: ฿${storeConfig.card_price ?? 59}`,
    `- การ์ดรุ่นพิเศษ (กาชาปอง / ไทม์แคปซูล / การ์ดกลุ่มเพื่อน / นับถอยหลัง): ฿${storeConfig.price_special ?? 79}`,
    `- วอลเปเปอร์หมี c16.29: ฿${storeConfig.price_wallpaper ?? 39}`,
    `- เซตคู่รัก (2 รหัส): ฿${storeConfig.price_couple_set ?? 99}`,
    `- เหมาทั้งปี (5 รหัส): ฿${storeConfig.price_year_pass ?? 249}`,
    `- เสื้อยืดลิมิเต็ด (1 ตัว + 1 รหัส): ฿${storeConfig.price_tshirt ?? 490}`,
    `- แพ็คเสื้อคู่ลิมิเต็ด (2 ตัว + 2 รหัส): ฿${storeConfig.couple_tee_price ?? 890}`,
    `- กระเป๋าผ้ากันน้ำ (2026 / 2027): ฿${storeConfig.price_keyboard_bag ?? 590}`,
    `- พวงกุญแจหมีลิมิเต็ด (2026 / 2027): ฿${storeConfig.keychain_price ?? 179}`,
    `- ตุ๊กตาหมีลิมิเต็ด (2026 / 2027): ฿${storeConfig.plush_bear_price ?? 550}`,
    `- สติ๊กเกอร์กันน้ำ PVC A6: ฿${storeConfig.sticker_price ?? 119} (Add-on ในตะกร้า +฿79)`,
    `- เฟรมการ์ดแฮนด์เมด DIY (จำกัด 50 ชิ้น, การ์ด 3x4 นิ้ว B8): เริ่มต้น ฿${storeConfig.handmade_frame_price ?? 159} + ชาร์มชิ้นละ ฿${storeConfig.charm_addon_price ?? 20} (สูงสุด 6 ชิ้น)`,
    `- ค่าจัดส่งเหมาจ่ายสินค้าจับต้องได้: ฿${storeConfig.shipping_fee ?? 40} ต่อออเดอร์ (ดิจิทัลล้วน ฿0)`,
    `- ชื่อบัญชีรับโอน PromptPay: ${storeConfig.receiver_name || 'c16.29 Memory Box'}`,
    `- ${getSafeContactLine(storeConfig)}`,
    `- ผู้ก่อตั้ง / ลายเซ็นร้าน: ${storeConfig.founder_name?.trim() || DEFAULT_STORE_CONFIG.founder_name}`,
    `- คติประจำใจเจ้าของร้าน: "ไม่มีอะไรที่เป็นไปไม่ได้" (Nothing is Impossible)`,
    `- เรื่องราวของแบรนด์ (Brand Story): ${storeConfig.brand_story?.trim() || DEFAULT_STORE_CONFIG.brand_story}`,
    `- โน้ตขอบคุณหลังชำระเงิน: ${storeConfig.thank_you_note?.trim() || DEFAULT_STORE_CONFIG.thank_you_note}`,
  ];

  const statusLines = PHYSICAL_PRODUCT_META.map((meta) => {
    const id: PhysicalProductId = meta.id;
    const isYearSplit =
      id === 'keyboard_bag' || id === 'limited_keychain' || id === 'plush_bear';
    const sku26 = getInventorySkuForProduct(id, '2026');
    const sku27 = isYearSplit ? getInventorySkuForProduct(id, '2027') : null;
    const s26 = sku26 ? getRemainingStock(inventory, sku26) : null;
    const s27 = sku27 ? getRemainingStock(inventory, sku27) : null;

    const allOut = isYearSplit
      ? (s26?.remaining ?? 0) <= 0 && (s27?.remaining ?? 0) <= 0
      : (s26?.remaining ?? 0) <= 0;

    const state = resolveProductSaleState(id, storeConfig, allOut);
    const stockSummary = isYearSplit
      ? `2026 เหลือ ${s26?.remaining ?? 0}/${s26?.limit ?? 100}, 2027 เหลือ ${s27?.remaining ?? 0}/${s27?.limit ?? 100}`
      : `เหลือ ${s26?.remaining ?? 0}/${s26?.limit ?? 100}`;

    const badgeText = state.isSaleClosed
      ? state.fullBadgeLabel
      : state.isSoldOut
        ? 'Sold Out (ปิดรับชั่วคราว)'
        : state.isPreOrder
          ? `Pre-order${state.preorderNote ? ` (${state.preorderNote})` : ''}`
          : 'พร้อมส่ง';

    return `- ${meta.labelTh}: สถานะ [${badgeText}] · สต็อก [${stockSummary}]`;
  });

  return [...priceLines, '', 'สถานะและสต็อกสินค้าจับต้องได้ล่าสุด:', ...statusLines].join('\n');
}
