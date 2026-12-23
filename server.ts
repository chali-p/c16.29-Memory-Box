import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function normalizeName(value: string): string {
  return value
    .toLowerCase()
    .replace(/^(นาย|นางสาว|นาง|น\.ส\.|ด\.ช\.|ด\.ญ\.|mr\.?|mrs\.?|ms\.?|miss)\s*/gi, '')
    .replace(/[^a-z0-9ก-๙]/g, '')
    .trim();
}

function sanitizeTransRef(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
  return cleaned;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, hasGeminiKey: Boolean(process.env.GEMINI_API_KEY) });
  });

  // Server-side Thai bank slip verification powered by Gemini 2.5 Flash
  app.post('/api/verify-slip', async (req, res) => {
    try {
      const { imageBase64, mimeType, expectedAmount, expectedReceiver } = req.body as {
        imageBase64?: string;
        mimeType?: string;
        expectedAmount?: number;
        expectedReceiver?: string;
      };

      if (!imageBase64 || typeof imageBase64 !== 'string') {
        res.status(400).json({ valid: false, reason: 'กรุณาอัปโหลดรูปสลิปโอนเงิน' });
        return;
      }

      const safeAmount = Number(expectedAmount);
      if (!Number.isFinite(safeAmount) || safeAmount <= 0) {
        res.status(400).json({ valid: false, reason: 'ยอดชำระไม่ถูกต้อง' });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          valid: false,
          code: 'MISSING_API_KEY',
          reason: 'ยังไม่ได้ตั้งค่า GEMINI_API_KEY บนเซิร์ฟเวอร์',
        });
        return;
      }

      const cleanBase64 = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
      const safeMime =
        typeof mimeType === 'string' && mimeType.startsWith('image/')
          ? mimeType
          : 'image/jpeg';

      const todayIso = new Date().toISOString().slice(0, 10);

      const prompt = [
        'You are a strict Thai bank transfer slip verification assistant.',
        'Inspect the uploaded image carefully.',
        'Determine if it is a genuine Thai mobile banking / PromptPay transfer slip.',
        'Extract:',
        '1. is_slip: boolean (true only if this clearly looks like a payment transfer slip/receipt)',
        '2. receiver_name: string (full recipient/payee account name shown on the slip)',
        '3. amount: number (transfer amount in THB, numeric only)',
        '4. trans_ref: string (unique transaction reference / ref no / เลขที่รายการ / รหัสอ้างอิง)',
        '5. transfer_date: string (YYYY-MM-DD in Gregorian year; convert Thai Buddhist year BE - 543 if needed)',
        '6. bank_name: string (sending bank name if visible)',
        '7. note: string (brief reason in polite Thai if unreadable or not a slip)',
        `Today reference date (Gregorian): ${todayIso}.`,
        'Return strict JSON only.',
      ].join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: safeMime,
                data: cleanBase64,
              },
            },
            { text: prompt },
          ],
        },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              is_slip: { type: Type.BOOLEAN },
              receiver_name: { type: Type.STRING },
              amount: { type: Type.NUMBER },
              trans_ref: { type: Type.STRING },
              transfer_date: { type: Type.STRING },
              bank_name: { type: Type.STRING },
              note: { type: Type.STRING },
            },
            required: ['is_slip', 'receiver_name', 'amount', 'trans_ref', 'transfer_date'],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      let parsed: {
        is_slip: boolean;
        receiver_name: string;
        amount: number;
        trans_ref: string;
        transfer_date: string;
        bank_name?: string;
        note?: string;
      };

      try {
        parsed = JSON.parse(rawText);
      } catch {
        res.status(422).json({
          valid: false,
          reason: 'ไม่สามารถอ่านข้อมูลจากสลิปได้ กรุณาใช้รูปที่ชัดเจนขึ้น',
        });
        return;
      }

      if (!parsed.is_slip) {
        res.json({
          valid: false,
          reason: parsed.note || 'รูปภาพนี้ไม่ใช่สลิปโอนเงิน กรุณาตรวจสอบอีกครั้ง',
          extracted: parsed,
        });
        return;
      }

      // 1. Validate amount (allow tiny floating point tolerance 0.01)
      if (!Number.isFinite(parsed.amount) || Math.abs(parsed.amount - safeAmount) > 0.01) {
        res.json({
          valid: false,
          reason: `ยอดโอนไม่ตรง (พบ ฿${parsed.amount || 0} / ต้องชำระ ฿${safeAmount})`,
          extracted: parsed,
        });
        return;
      }

      // 2. Validate receiver name if configured by admin
      const expectedRec = typeof expectedReceiver === 'string' ? expectedReceiver.trim() : '';
      if (expectedRec.length > 0) {
        const normExpected = normalizeName(expectedRec);
        const normActual = normalizeName(parsed.receiver_name || '');
        const tokens = expectedRec
          .toLowerCase()
          .replace(/^(นาย|นางสาว|นาง|น\.ส\.|mr\.?|mrs\.?|ms\.?)\s*/gi, '')
          .split(/\s+/)
          .map((t) => normalizeName(t))
          .filter((t) => t.length >= 2);

        const partialMatch =
          normActual.length > 0 &&
          (normActual.includes(normExpected) ||
            normExpected.includes(normActual) ||
            (tokens.length > 0 && tokens.some((tok) => normActual.includes(tok))));

        if (!partialMatch) {
          res.json({
            valid: false,
            reason: `ชื่อผู้รับไม่ตรง (พบ "${parsed.receiver_name || 'ไม่พบ'}")`,
            extracted: parsed,
          });
          return;
        }
      }

      // 3. Validate transaction ref
      const transRef = sanitizeTransRef(parsed.trans_ref || '');
      if (transRef.length < 4) {
        res.json({
          valid: false,
          reason: 'ไม่พบเลขที่อ้างอิงในสลิป กรุณาอัปโหลดสลิปฉบับเต็ม',
          extracted: parsed,
        });
        return;
      }

      // 4. Validate transfer date is recent (within 7 days, allowing timezone skew)
      if (parsed.transfer_date && /^\d{4}-\d{2}-\d{2}$/.test(parsed.transfer_date)) {
        const slipTime = Date.parse(`${parsed.transfer_date}T00:00:00Z`);
        const nowTime = Date.now();
        if (Number.isFinite(slipTime)) {
          const diffDays = (nowTime - slipTime) / (1000 * 60 * 60 * 24);
          if (diffDays > 7 || diffDays < -2) {
            res.json({
              valid: false,
              reason: `วันที่โอนไม่เป็นปัจจุบัน (${parsed.transfer_date})`,
              extracted: parsed,
            });
            return;
          }
        }
      }

      res.json({
        valid: true,
        trans_ref: transRef,
        amount: parsed.amount,
        receiver_name: parsed.receiver_name,
        transfer_date: parsed.transfer_date,
        bank_name: parsed.bank_name || '',
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error('Slip verification error:', message);
      if (message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED')) {
        res.status(403).json({
          valid: false,
          reason: 'API Key ไม่ถูกต้อง กรุณาตรวจสอบใน Settings > Secrets',
        });
        return;
      }
      res.status(500).json({
        valid: false,
        reason: 'ตรวจสอบสลิปไม่สำเร็จ กรุณาลองใหม่อีกครั้ง',
      });
    }
  });

  // Automated Storefront Q&A powered by Gemini 4 Hydrogen
  app.post('/api/shop-qa', async (req, res) => {
    try {
      const { message, history, liveContext } = req.body as {
        message?: string;
        history?: Array<{ role?: string; text?: string }>;
        liveContext?: string;
      };

      const cleanMessage = typeof message === 'string' ? message.trim().slice(0, 1000) : '';
      if (!cleanMessage) {
        res.status(400).json({ error: 'กรุณาพิมพ์คำถามที่ต้องการสอบถาม' });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          code: 'MISSING_API_KEY',
          error: 'ยังไม่ได้ตั้งค่า GEMINI_API_KEY บนเซิร์ฟเวอร์ (Settings > Secrets)',
        });
        return;
      }

      const cleanLiveContext =
        typeof liveContext === 'string' ? liveContext.trim().slice(0, 6000) : '';

      const systemInstruction = [
        'คุณคือ "c16.29 Assistant" ผู้ช่วยร้านค้าของแบรนด์ "c16.29 | Memory Box" ที่สื่อสารด้วยน้ำเสียงและบุคลิกของเจ้าของร้าน (Founder Persona): จริงใจ อบอุ่น เป็นกันเอง ให้กำลังใจลูกค้า และเชื่อมั่นเสมอว่า "ไม่มีอะไรที่เป็นไปไม่ได้" (Nothing is Impossible) (ลงท้ายด้วย ค่ะ เสมอ)',
        'ตอบเฉพาะข้อมูลจริงของร้าน c16.29 | Memory Box เท่านั้น และยึดราคา สต็อก สถานะสินค้า เรื่องราวแบรนด์ ชื่อผู้ก่อตั้ง และลิงก์ติดต่อจาก "ข้อมูลสดจากหน้าร้าน" ด้านล่างเป็นหลัก ห้ามแต่งข้อมูลหรือราคาที่ไม่มีอยู่จริง',
        'จัดรูปแบบคำตอบให้อ่านง่ายบนมือถือ: แบ่งย่อหน้าสั้นๆ หรือใช้หัวข้อย่อย "- " และหลีกเลี่ยงข้อความยาวเกิน 190 คำ เว้นแต่ลูกค้าถามรายละเอียดทั้งหมด',
        '',
        '=== ข้อมูลทั้งหมดของร้าน c16.29 | Memory Box ===',
        '1. แนวคิดและเรื่องราวแบรนด์ (Brand Story & Founder Touch):',
        '   - c16.29 | Memory Box คือแบรนด์ของขวัญและของสะสมสไตล์มินิมอลกลิ่นอายญี่ปุ่นแบบ "Phygital" (Physical + Digital) ที่สร้างขึ้นเพื่อเก็บรักษาช่วงเวลาที่มีความหมายที่สุดในชีวิต ภายใต้คติประจำใจของเจ้าของร้าน (ค่าเริ่มต้น: Chali | Founder of c16.29) ที่ว่า "ไม่มีอะไรที่เป็นไปไม่ได้" (Nothing is Impossible)',
        '   - ทุกชิ้นงานยึดหลัก Handcrafted With Care 3 ขั้นตอน: 1) ออกแบบด้วยใจ (Thoughtfully Designed) 2) ทำมือทีละชิ้น (Handcrafted One by One) 3) เขียนรหัสลับด้วยลายมือ (Hand-Signed PIN Tag) และมีโน้ตขอบคุณจากเจ้าของร้านแนบให้หลังสั่งซื้อ',
        '2. โหมดลองแต่งตัวน้องหมีเล่นฟรี (Free Dress-Up Playground):',
        '   - ผู้เยี่ยมชมสามารถกด "ลองแต่งตัวน้องหมีเล่นฟรี" บนหน้าแรก (หรือแต่งในหน้าออกแบบเสื้อ/สติ๊กเกอร์) เพื่อเลือกชุด หมวก หน้าตา ของถือ และพื้นหลังให้น้องหมี c16.29 บันทึกรูปไว้แชร์ หรือนำดีไซน์ที่แต่งไว้ไปสั่งทำการ์ด เสื้อยืด หรือสติ๊กเกอร์ต่อได้ในคลิกเดียว',
        '3. การ์ดดิจิทัลล้วน (สต็อกไม่จำกัด · ค่าจัดส่ง 0 บาท):',
        '   - การ์ดเทศกาล 10 แบบ (คริสต์มาส, ปีใหม่, ตรุษจีน, วาเลนไทน์, ไวท์เดย์, สงกรานต์, วันแม่, วันพ่อ, ลอยกระทง, ฮาโลวีน) และการ์ดวันสำคัญ 7 แบบ (วันเกิด, วันครบรอบ, รับปริญญา, ขอโทษนะ, หายไวๆ นะ, อำลา, คิดถึงนะ)',
        '   - การ์ดรุ่นพิเศษ: การ์ดกาชาปอง (Gachapon สุ่มรูป 5 ใบ + คูปอง 5 ใบ), ไทม์แคปซูล (ตั้งวันเวลาล็อกเปิดล่วงหน้า), การ์ดกลุ่มเพื่อน (แชร์ลิงก์ช่วยกันเขียน), การ์ดนับถอยหลัง, วอลเปเปอร์หมีใส่ชื่อ, เซตคู่รัก (2 รหัส), เหมาทั้งปี (5 รหัส)',
        '   - หลังชำระเงินเสร็จ ลูกค้าจะได้รับลิงก์การ์ดและ QR Code ดิจิทัล (?code=XXXX) สำหรับแต่งการ์ดและส่งต่อทางแชทได้ทันที (และสามารถส่งออกเป็นวิดีโอแนวตั้ง 9:16 สำหรับ Story/Reels ได้)',
        '4. สินค้าจับต้องได้รุ่นลิมิเต็ด (Phygital Limited Edition · ค่าส่งเหมาจ่าย 40 บาท/ออเดอร์ ไม่จำกัดจำนวนชิ้น):',
        '   - ผลิตจำนวนจำกัดรุ่นละ 100 ชิ้น (ยกเว้นเฟรมการ์ดแฮนด์เมดจำกัด 50 ชิ้น) พร้อมหมายเลขสะสม 001/100 (หรือ 001/50):',
        '     1) เสื้อยืดสีขาวลิมิเต็ด + การ์ดความทรงจำ (ค่าเริ่มต้น 490.- / แพ็คเสื้อคู่ 2 ตัว + 2 PIN 890.-): ใช้ลายน้องหมีที่แต่งเองหรือลายประจำปี 2026/2027 เลือกไซซ์ S/M/L/XL/Oversize และเลือกตำแหน่งพิมพ์ PIN ใต้หมีหรือกลางหัวใจได้',
        '     2) กระเป๋าผ้ากันน้ำลิมิเต็ด + พวงกุญแจ (ค่าเริ่มต้น 590.-, รุ่น 2026 / 2027): ผ้าไนลอนกันน้ำบุกันกระแทก ใส่คีย์บอร์ดตัวเต็ม แท็บเล็ต หรือ MacBook Neo ได้พอดี',
        '     3) พวงกุญแจหมีลิมิเต็ด (ค่าเริ่มต้น 179.-, รุ่น 2026 / 2027) หรือสั่งเป็น Add-on ในตะกร้า',
        '     4) ตุ๊กตาหมีลิมิเต็ด Collector Plush Bear (ค่าเริ่มต้น 550.-, รุ่น 2026 / 2027): ขนนุ่ม 22 ซม. ปักหัวใจชมพู พร้อมป้ายคล้องคอ QR & PIN',
        '     5) สติ๊กเกอร์ไดคัท PVC กันน้ำขนาด A6 (ค่าเริ่มต้น 119.- หรือเพิ่มในตะกร้า +79.-): เลือกลายประจำปี 2026/2027 หรือลายน้องหมีแต่งตัวเองได้',
        '     6) เฟรมการ์ดแฮนด์เมด DIY ("เฟรมการ์ดแฮนด์เมด") (เริ่มต้น 159.-, จำกัด 50 ชิ้น): พอดีสำหรับการ์ดสะสม & โพลารอยด์ขนาด 3x4 นิ้ว (B8) เลือกสไตล์กรอบ (เฟรมใสขอบมินิมอล / เฟรมขาวละมุน) และเพิ่มของตกแต่งแฮนด์เมดได้สูงสุด 6 ชิ้น (ชิ้นละ 20.-) พร้อมลากวางตำแหน่งชาร์มรอบขอบเฟรมได้อย่างอิสระ',
        '5. ระบบ QR Code, PIN 4 หลัก และเลข EDITION (สำคัญมาก):',
        '   - สินค้าจับต้องได้ทุกชิ้นมีป้ายแท็ก/สติ๊กเกอร์ที่มี QR Code กลาง (?open=1) พร้อมช่องให้เขียนข้อมูลด้วยมือ 2 ช่อง:',
        '     * ช่อง PIN: รหัสลับ 4 หลัก (ตัวอักษรพิมพ์ใหญ่ A-Z ไม่รวม O, I และเลข 2-9 ไม่รวม 0, 1 เช่น K7A4) ใช้ปลดล็อกเปิดการ์ดความทรงจำ (หากเป็นลิงก์ตรงสามารถเข้าผ่าน ?code=XXXX ได้เลย)',
        '     * ช่อง EDITION: หมายเลขลำดับรุ่นสะสม เช่น 001/100 (หรือ 001/50) ใช้แสดงลำดับของสะสมเท่านั้น — ไม่ใช่รหัส PIN สำหรับเปิดการ์ด',
        '   - ระบบความปลอดภัย: หากกรอกรหัส PIN ผิดติดต่อกัน 5 ครั้ง ระบบจะล็อกการกรอกรหัสบนเบราว์เซอร์นั้นชั่วคราว 15 นาที',
        '6. การจัดส่งและการชำระเงิน:',
        '   - ออเดอร์การ์ดดิจิทัลล้วน: ค่าจัดส่ง 0 บาท (ไม่ต้องกรอกที่อยู่)',
        '   - ออเดอร์ที่มีสินค้าจับต้องได้: ค่าจัดส่งเหมาจ่าย 40 บาท (หรือตามที่ร้านกำหนด) ต่อออเดอร์ ไม่ว่าจะสั่งกี่ชิ้น',
        '   - ชำระเงินด้วย PromptPay QR และตรวจสอบสลิปอัตโนมัติทันทีด้วย Gemini Vision AI (ตรวจยอดตรง ชื่อผู้รับ วันที่ไม่เกิน 7 วัน และกันสลิปซ้ำ)',
        '7. สถานะสินค้าและรอบเปิดขาย:',
        '   - สินค้าจับต้องได้แสดงป้ายสถานะล่าสุด: "พร้อมส่ง", "Pre-order" (พร้อมข้อความแจ้งรอบจัดส่ง เช่น จัดส่งภายใน 5–7 วัน) หรือ "Sold Out"',
        '   - เจ้าของร้านสามารถเปิด–ปิดร้านทั้งร้าน ("ร้านปิดรับออเดอร์ชั่วคราว"), เปิดโหมด "ขายเฉพาะการ์ดออนไลน์" (ปิดขายสินค้าจับต้องได้ทั้ง 7 รายการชั่วคราว), ซ่อนแท็บสินค้าจับต้องได้ออกจากหน้าร้าน ("งดแสดง") หรือเปิด–ปิดการขายรายสินค้า/รายหมวดหมู่ได้ตลอดเวลา โปรดตรวจสอบ "สถานะเปิดรับออเดอร์ของร้าน", "การแสดงแท็บสินค้าจับต้องได้หน้าร้าน", "โหมดการขายปัจจุบัน" และ "สินค้าที่ปิดการขายชั่วคราว" ในข้อมูลสดด้านล่างเสมอ (หากร้านซ่อนแท็บหรือปิดขายสินค้าจับต้องได้ ให้แจ้งลูกค้าอย่างสุภาพว่าตอนนี้เปิดจำหน่ายเฉพาะการ์ดความทรงจำออนไลน์ และแนะนำการ์ดดิจิทัลแทนได้ค่ะ)',
        '8. Artist Collab (สำหรับศิลปินและครีเอเตอร์):',
        '   - นักวาดและครีเอเตอร์สามารถร่วมงานกับ c16.29 เพื่อเปิดคอลเลกชัน Phygital ลิมิเต็ด 100 ชิ้น โดยไม่ต้องทำเว็บไซต์เอง ใช้ระบบตรวจสลิปอัตโนมัติ การรันเลข 001/100 และการ์ดความทรงจำลับสำหรับแฟนคลับได้ทันที หากสนใจสามารถทักเจ้าของร้านผ่านลิงก์ติดต่อ LINE / IG ของร้านได้เลยค่ะ',
        '9. ข้อมูลสดจากหน้าร้าน (ราคา สต็อก สถานะ และลิงก์ติดต่อล่าสุด):',
        cleanLiveContext || 'ใช้ข้อมูลราคามาตรฐานของร้านและแนะนำให้ลูกค้าเช็กหน้าแคตตาล็อกสำหรับสต็อกล่าสุด',
      ].join('\n');

      const formattedHistory = Array.isArray(history)
        ? history
            .filter(
              (h) =>
                h &&
                (h.role === 'user' || h.role === 'model') &&
                typeof h.text === 'string' &&
                h.text.trim().length > 0,
            )
            .slice(-12)
            .map((h) => ({
              role: h.role as 'user' | 'model',
              parts: [{ text: h.text!.trim().slice(0, 1200) }],
            }))
        : [];

      const chat = ai.chats.create({
        model: 'gemini-4-hydrogen',
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction,
        },
        history: formattedHistory,
      });

      const response = await chat.sendMessage({ message: cleanMessage });
      const answer = (response.text ?? '').trim();

      if (!answer) {
        res.status(502).json({
          error: 'ระบบถามตอบไม่ได้รับข้อความตอบกลับ กรุณาลองใหม่อีกครั้ง',
        });
        return;
      }

      res.json({ answer });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error('Shop Q&A error:', message);
      if (message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED')) {
        res.status(403).json({
          code: 'API_KEY_INVALID',
          error: 'API Key ไม่ถูกต้อง กรุณาตรวจสอบใน Settings > Secrets',
        });
        return;
      }
      if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
        res.status(429).json({
          code: 'RESOURCE_EXHAUSTED',
          error: 'ขณะนี้มีผู้สอบถามเข้ามาจำนวนมาก กรุณารอสักครู่แล้วลองใหม่อีกครั้ง',
        });
        return;
      }
      res.status(500).json({
        error: 'ไม่สามารถตอบคำถามอัตโนมัติได้ในขณะนี้ กรุณาลองใหม่อีกครั้งหรือดูที่แท็บคู่มือร้าน',
      });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.use((_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`c16.29 | Memory Box running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
