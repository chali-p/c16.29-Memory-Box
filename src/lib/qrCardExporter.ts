import QRCode from 'qrcode';
import {
  describeFrameZone,
  getCharmLabelTh,
  getFrameStyleLabel,
} from '../data/handmadeFrame';
import type {
  BagEditionYear,
  FestivalConfig,
  FramePlacedCharm,
  FrameStyle,
  ShirtSize,
  StickerStyle,
  TeePrintStyle,
} from '../types';

export interface QrGiftCardOptions {
  code: string;
  recipientName?: string;
  festival: FestivalConfig;
  receiverUrl: string;
  bearSvg: SVGSVGElement | null;
}

export interface TShirtBoxInsertOptions {
  code: string;
  recipientName?: string;
  shirtSize?: ShirtSize;
  teeStyle?: TeePrintStyle;
  teeEditionYear?: BagEditionYear;
  customText?: string;
  festival: FestivalConfig;
  receiverUrl: string;
  bearSvg: SVGSVGElement | null;
}

export interface TransparentBearPrintOptions {
  bearSvg: SVGSVGElement;
  sizePx?: number; // default 2000 for DTG/DTF printing (4-digit PIN is embedded inside the bear heart SVG)
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(e);
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

async function serializeBearSvgToImage(
  bearSvg: SVGSVGElement,
  width: number,
  height: number,
): Promise<HTMLImageElement> {
  const clone = bearSvg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', String(width));
  clone.setAttribute('height', String(height));
  const svgStr = new XMLSerializer().serializeToString(clone);
  const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
  const svgUrl = URL.createObjectURL(svgBlob);
  try {
    return await loadImage(svgUrl);
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}

// --- Pure ISO/IEC 15417 Code 128-B 1D Barcode Patterns ---
const CODE128_PATTERNS: string[] = [
  '212222','222122','222221','121223','121322','131222','122213','122312','132212','221213',
  '221312','231212','112232','122132','122231','113222','123122','123221','223211','221132',
  '221231','213212','223112','312131','311222','321122','321221','312212','322112','322211',
  '212123','212321','232121','111323','131123','131321','112313','132113','132311','211313',
  '231113','231311','112133','112331','132131','113123','113321','133121','313121','211331',
  '231131','213113','213311','213131','311123','311321','331121','312113','312311','332111',
  '314111','221411','431111','111224','111422','121124','121421','141122','141221','112214',
  '112412','122114','122411','142112','142211','241211','221114','413111','241112','134111',
  '111242','121142','121241','114212','124112','124211','411212','421112','421211','212141',
  '214121','412121','111143','111341','131141','114113','114311','411113','411311','113141',
  '114131','311141','411131','211412','211214','211232','2331112',
];

function drawCode128B(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  topY: number,
  maxWidth: number,
  barHeight: number,
  color: string,
) {
  const safe = text.replace(/[^\x20-\x7E]/g, '') || 'C1629';
  const codes: number[] = [104]; // Start Code B
  let checksum = 104;
  for (let i = 0; i < safe.length; i++) {
    const val = safe.charCodeAt(i) - 32;
    codes.push(val);
    checksum += val * (i + 1);
  }
  codes.push(checksum % 103);
  codes.push(106); // Stop pattern

  const widths: number[] = [];
  let totalModules = 0;
  for (const c of codes) {
    const pat = CODE128_PATTERNS[c] ?? CODE128_PATTERNS[0];
    for (let j = 0; j < pat.length; j++) {
      const w = Number(pat[j]);
      widths.push(w);
      totalModules += w;
    }
  }

  const moduleW = Math.min(3.2, maxWidth / Math.max(totalModules, 1));
  const totalW = totalModules * moduleW;
  let x = centerX - totalW / 2;

  ctx.fillStyle = color;
  for (let i = 0; i < widths.length; i++) {
    const w = widths[i] * moduleW;
    if (i % 2 === 0) {
      ctx.fillRect(x, topY, Math.max(0.8, w), barHeight);
    }
    x += w;
  }
}

/**
 * Generates a high-resolution (1080x1520) printable minimalist QR gift card PNG data URL
 * featuring the c16.29 Bear Mascot, a scannable QR code pointing to Receiver Mode, and the 4-digit PIN.
 */
export async function generatePrintableQrCardDataUrl(
  options: QrGiftCardOptions,
): Promise<string> {
  const { code, recipientName, festival, receiverUrl, bearSvg } = options;
  const pal = festival.palette;

  const W = 1080;
  const H = 1520;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  ctx.fillStyle = pal.canvas;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = pal.cardBg;
  drawRoundedRect(ctx, 56, 56, W - 112, 540, 48);
  ctx.fill();

  ctx.strokeStyle = pal.gold;
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, 34, 34, W - 68, H - 68, 58);
  ctx.stroke();
  ctx.globalAlpha = 1;

  const glow = ctx.createRadialGradient(W / 2, 345, 20, W / 2, 345, 260);
  glow.addColorStop(0, 'rgba(255,255,255,0.22)');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(56, 56, W - 112, 540);

  const stars = [
    [175, 165, 6],
    [905, 175, 7],
    [220, 470, 5],
    [860, 460, 6],
    [320, 130, 4],
    [760, 125, 4.5],
  ];
  ctx.fillStyle = pal.gold;
  ctx.globalAlpha = 0.72;
  for (const [sx, sy, sr] of stars) {
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.textAlign = 'center';
  ctx.fillStyle = pal.gold;
  ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('c16.29  ·  Memory Box', W / 2, 130);

  ctx.fillStyle = pal.cardText;
  ctx.font = '600 44px "Fraunces", Georgia, serif';
  ctx.fillText(festival.shortGreeting, W / 2, 190);

  if (bearSvg) {
    const bearImg = await serializeBearSvgToImage(bearSvg, 360, 388);
    ctx.drawImage(bearImg, (W - 360) / 2, 212, 360, 388);
  }

  const cleanRecipient = recipientName?.trim();
  ctx.fillStyle = pal.ink;
  ctx.font = '600 40px "Fraunces", "Noto Sans Thai", Georgia, serif';
  ctx.fillText(
    cleanRecipient ? `ถึง ${cleanRecipient}` : 'For Someone Special',
    W / 2,
    685,
  );

  ctx.fillStyle = pal.muted;
  ctx.font = '500 26px "Noto Sans Thai", "Plus Jakarta Sans", sans-serif';
  ctx.fillText('สแกน QR แล้วแตะหัวใจน้องหมี', W / 2, 738);

  const qrBoxSize = 420;
  const qrBoxX = (W - qrBoxSize) / 2;
  const qrBoxY = 780;

  ctx.save();
  ctx.shadowColor = 'rgba(42, 36, 33, 0.08)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = '#FFFFFF';
  drawRoundedRect(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 36);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = 'rgba(42, 36, 33, 0.08)';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 36);
  ctx.stroke();

  const qrDataUrl = await QRCode.toDataURL(receiverUrl, {
    width: 356,
    margin: 1,
    color: {
      dark: pal.cardBg,
      light: '#FFFFFF',
    },
    errorCorrectionLevel: 'M',
  });
  const qrImg = await loadImage(qrDataUrl);
  ctx.drawImage(qrImg, qrBoxX + 32, qrBoxY + 32, 356, 356);

  const pinLabelY = 1266;
  ctx.fillStyle = pal.muted;
  ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('PIN CODE', W / 2, pinLabelY);

  const pinPillW = 420;
  const pinPillH = 106;
  const pinPillX = (W - pinPillW) / 2;
  const pinPillY = 1288;
  ctx.fillStyle = pal.surface;
  drawRoundedRect(ctx, pinPillX, pinPillY, pinPillW, pinPillH, 28);
  ctx.fill();
  ctx.strokeStyle = pal.gold;
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = 2.5;
  drawRoundedRect(ctx, pinPillX, pinPillY, pinPillW, pinPillH, 28);
  ctx.stroke();
  ctx.globalAlpha = 1;

  ctx.fillStyle = pal.cardBg;
  ctx.font = '700 62px "JetBrains Mono", "Courier New", monospace';
  const spacedPin = code.split('').join('  ');
  ctx.fillText(spacedPin, W / 2, pinPillY + 74);

  ctx.fillStyle = pal.muted;
  ctx.globalAlpha = 0.72;
  ctx.font = '500 22px "Noto Sans Thai", "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`${festival.nameTh}  ·  c16.29`, W / 2, 1456);
  ctx.globalAlpha = 1;

  return canvas.toDataURL('image/png');
}

/**
 * Generates a high-resolution (1080x1520) printable minimalist Box Insert Card for T-Shirt orders:
 * custom White Tee preview + QR Code (/?mode=open) + 1D Code 128-B Barcode + 4-digit PIN.
 */
export async function generateTShirtBoxInsertDataUrl(
  options: TShirtBoxInsertOptions,
): Promise<string> {
  const {
    code,
    recipientName,
    shirtSize,
    teeStyle,
    teeEditionYear,
    customText,
    festival,
    receiverUrl,
    bearSvg,
  } = options;
  const pal = festival.palette;

  const W = 1080;
  const H = 1520;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  // Warm cream card base
  ctx.fillStyle = '#FAF7F2';
  ctx.fillRect(0, 0, W, H);

  // Clean outer double-hairline print border
  ctx.strokeStyle = 'rgba(36, 33, 31, 0.14)';
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, 40, 40, W - 80, H - 80, 44);
  ctx.stroke();

  // Header
  ctx.textAlign = 'center';
  ctx.fillStyle = '#6E6761';
  ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('c16.29  ·  LIMITED EDITION TEE + MEMORY BOX', W / 2, 118);

  ctx.fillStyle = '#24211F';
  ctx.font = '600 44px "Fraunces", "Noto Sans Thai", Georgia, serif';
  ctx.fillText(
    recipientName?.trim() ? `For ${recipientName.trim()}` : 'Your Custom Memory Tee',
    W / 2,
    180,
  );

  // Subtle dark editorial stage behind the White Tee silhouette
  ctx.fillStyle = '#ECE7DE';
  drawRoundedRect(ctx, 110, 222, W - 220, 470, 38);
  ctx.fill();

  // White Crew-Neck T-Shirt silhouette drawn crisp inside the stage
  ctx.save();
  ctx.translate(W / 2 - 205, 246);
  const scale = 410 / 360;
  ctx.scale(scale, scale);
  ctx.shadowColor = 'rgba(36, 33, 31, 0.14)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 12;
  const teePath = new Path2D(
    'M130 28 C146 42 214 42 230 28 L272 44 C284 49 294 58 302 70 L344 134 C347 139 346 145 341 148 L292 178 C287 181 281 179 278 174 L268 152 L272 340 C272 348 266 354 258 354 L102 354 C94 354 88 348 88 340 L92 152 L82 174 C79 179 73 181 68 178 L19 148 C14 145 13 139 16 134 L58 70 C66 58 76 49 88 44 L130 28 Z',
  );
  ctx.fillStyle = '#FFFFFF';
  ctx.fill(teePath);
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = '#DFDAD0';
  ctx.lineWidth = 2;
  ctx.stroke(teePath);

  // Inner collar
  const neckInner = new Path2D('M132 29 C148 56 212 56 228 29 C212 39 148 39 132 29 Z');
  ctx.fillStyle = '#E5E1D8';
  ctx.fill(neckInner);
  const collar = new Path2D(
    'M124 30 C142 66 218 66 236 30 L228 27 C212 55 148 55 132 27 Z',
  );
  ctx.fillStyle = '#F8F7F4';
  ctx.fill(collar);
  ctx.strokeStyle = '#DDD8CE';
  ctx.lineWidth = 1.5;
  ctx.stroke(collar);
  ctx.restore();

  // Draw customer's customized Bear onto the White Tee chest
  if (bearSvg) {
    const bearImg = await serializeBearSvgToImage(bearSvg, 162, 175);
    ctx.drawImage(bearImg, W / 2 - 81, 360, 162, 175);
  }
  const cleanInitials = customText?.trim().slice(0, 6).toUpperCase();
  if (cleanInitials) {
    ctx.fillStyle = '#352E2A';
    ctx.font = '600 22px "Fraunces", Georgia, serif';
    ctx.fillText(cleanInitials, W / 2, 560);
  }

  // Subtle shirt size & edition subtitle below tee
  const teeTitle =
    teeStyle === 'annual'
      ? `White Tee (${teeEditionYear ?? '2026'} Edition)`
      : 'Custom White Tee';
  ctx.fillStyle = '#6E6761';
  ctx.font = '500 24px "Plus Jakarta Sans", "Noto Sans Thai", sans-serif';
  ctx.fillText(
    `${teeTitle}${shirtSize ? `  ·  Size ${shirtSize}` : ''}  ·  สแกนเพื่อเปิดการ์ด`,
    W / 2,
    744,
  );

  // QR Code container
  const qrBox = 300;
  const qrX = (W - qrBox) / 2;
  const qrY = 782;
  ctx.fillStyle = '#FFFFFF';
  drawRoundedRect(ctx, qrX, qrY, qrBox, qrBox, 28);
  ctx.fill();
  ctx.strokeStyle = 'rgba(36, 33, 31, 0.10)';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, qrX, qrY, qrBox, qrBox, 28);
  ctx.stroke();

  const qrDataUrl = await QRCode.toDataURL(receiverUrl, {
    width: 256,
    margin: 1,
    color: { dark: '#24211F', light: '#FFFFFF' },
    errorCorrectionLevel: 'M',
  });
  const qrImg = await loadImage(qrDataUrl);
  ctx.drawImage(qrImg, qrX + 22, qrY + 22, 256, 256);

  // 1D Code 128-B Barcode box linking to receiver mode
  const bcBoxW = 860;
  const bcBoxH = 152;
  const bcBoxX = (W - bcBoxW) / 2;
  const bcBoxY = 1114;
  ctx.fillStyle = '#FFFFFF';
  drawRoundedRect(ctx, bcBoxX, bcBoxY, bcBoxW, bcBoxH, 24);
  ctx.fill();
  ctx.strokeStyle = 'rgba(36, 33, 31, 0.10)';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, bcBoxX, bcBoxY, bcBoxW, bcBoxH, 24);
  ctx.stroke();

  drawCode128B(ctx, receiverUrl, W / 2, bcBoxY + 24, bcBoxW - 68, 86, '#1E1B19');

  ctx.fillStyle = '#6E6761';
  ctx.font = '500 18px "JetBrains Mono", monospace';
  const shortUrlLabel = receiverUrl.replace(/^https?:\/\//, '').slice(0, 56);
  ctx.fillText(shortUrlLabel, W / 2, bcBoxY + 134);

  // 4-Digit PIN printed boldly underneath
  ctx.fillStyle = '#6E6761';
  ctx.font = '600 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('MEMORY BOX PIN', W / 2, 1316);

  ctx.fillStyle = pal.cardBg;
  drawRoundedRect(ctx, (W - 390) / 2, 1334, 390, 96, 24);
  ctx.fill();

  ctx.fillStyle = '#FAF7F2';
  ctx.font = '700 58px "JetBrains Mono", "Courier New", monospace';
  ctx.fillText(code.split('').join('  '), W / 2, 1402);

  // Quiet footer
  ctx.fillStyle = '#8C847C';
  ctx.font = '500 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Tap the blinking heart on screen & enter PIN', W / 2, 1464);

  return canvas.toDataURL('image/png');
}

/**
 * Exports the customer's exact customized BearMascot (with the 4-digit serial PIN
 * embedded inside the bear's heart SVG) as a 2000x2000px TRANSPARENT-background PNG
 * ready for DTG/DTF T-shirt printing.
 */
export async function generateTransparentBearPrintPng(
  options: TransparentBearPrintOptions,
): Promise<string> {
  const { bearSvg, sizePx = 2000 } = options;
  const canvas = document.createElement('canvas');
  canvas.width = sizePx;
  canvas.height = sizePx;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  // Keep canvas completely transparent (no fillRect)
  ctx.clearRect(0, 0, sizePx, sizePx);

  const bearW = Math.round(sizePx * 0.82);
  const bearH = Math.round(bearW * (280 / 260));
  const bearX = Math.round((sizePx - bearW) / 2);
  const bearY = Math.round((sizePx - bearH) / 2);

  const bearImg = await serializeBearSvgToImage(bearSvg, bearW, bearH);
  ctx.drawImage(bearImg, bearX, bearY, bearW, bearH);

  return canvas.toDataURL('image/png');
}

export interface KeychainTagOptions {
  code: string;
  editionYear?: '2026' | '2027';
  editionSerial?: string;
  receiverUrl: string;
  recipientName?: string;
}

/**
 * Generates a print-ready high-res vertical acrylic/cardboard Keychain Tag PNG
 * (900x1650px ≈ 3×5.5 cm at 300+ DPI) featuring a punch-hole eyelet guide,
 * `c16.29` header, scannable QR code, and crisp bold 4-digit PIN.
 */
export async function generateKeychainTagPng(options: KeychainTagOptions): Promise<string> {
  const { code, editionYear = '2026', editionSerial, receiverUrl, recipientName } = options;
  const is2026 = editionYear === '2026';
  const cleanPin = code.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
  const W = 900;
  const H = 1650;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  const bg = is2026 ? '#263447' : '#43383F';
  const accent = is2026 ? '#E8C984' : '#F3C7D5';
  const borderCol = is2026 ? '#CFA65B' : '#B7C0CE';

  // Transparent outer margin for clean die-cut printing
  ctx.clearRect(0, 0, W, H);

  const pad = 40;
  const tagW = W - pad * 2;
  const tagH = H - pad * 2;
  const r = 130;

  // Rounded vertical tag card
  ctx.beginPath();
  ctx.roundRect(pad, pad, tagW, tagH, r);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 14;
  ctx.strokeStyle = borderCol;
  ctx.stroke();

  // Subtle inner hairline frame
  ctx.beginPath();
  ctx.roundRect(pad + 34, pad + 34, tagW - 68, tagH - 68, r - 28);
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.stroke();

  // Top punch-hole eyelet guide (center x, y = 175)
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  ctx.arc(W / 2, 178, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.beginPath();
  ctx.arc(W / 2, 178, 44, 0, Math.PI * 2);
  ctx.lineWidth = 10;
  ctx.strokeStyle = borderCol;
  ctx.stroke();

  // Brand mark + annual edition label
  ctx.textAlign = 'center';
  ctx.fillStyle = accent;
  ctx.font = '700 72px "Fraunces", Georgia, serif';
  ctx.fillText('c16.29', W / 2, 340);

  ctx.fillStyle = 'rgba(255,255,255,0.78)';
  ctx.font = '600 30px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(`MEMORY BOX · ${editionYear} EDITION`, W / 2, 396);

  // White QR container box
  const qrBoxSize = 580;
  const qrBoxX = Math.round((W - qrBoxSize) / 2);
  const qrBoxY = 470;
  ctx.beginPath();
  ctx.roundRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 46);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();

  const qrDataUrl = await QRCode.toDataURL(receiverUrl, {
    width: 500,
    margin: 1,
    color: { dark: bg, light: '#FFFFFF' },
    errorCorrectionLevel: 'M',
  });
  const qrImg = await loadImage(qrDataUrl);
  ctx.drawImage(qrImg, qrBoxX + 40, qrBoxY + 40, qrBoxSize - 80, qrBoxSize - 80);

  // Caption under QR
  ctx.fillStyle = 'rgba(255,255,255,0.68)';
  ctx.font = '500 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('SCAN TO OPEN MEMORY', W / 2, 1130);

  // Horizontal divider with soft accent glow
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(W / 2 - 220, 1180, 440, 3);

  // PIN label & giant crisp 4-character PIN
  ctx.fillStyle = accent;
  ctx.font = '600 32px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('UNLOCK PIN', W / 2, 1260);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 144px "JetBrains Mono", ui-monospace, monospace';
  const spacedPin = cleanPin.split('').join(' ');
  ctx.fillText(spacedPin || '- - - -', W / 2, 1418);

  if (editionSerial) {
    ctx.fillStyle = 'rgba(255,255,255,0.78)';
    ctx.font = '600 26px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(`EDITION  ${editionSerial}`, W / 2, 1515);
  } else if (recipientName?.trim()) {
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.font = '500 28px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`FOR ${recipientName.trim().slice(0, 22).toUpperCase()}`, W / 2, 1515);
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.48)';
    ctx.font = '500 24px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(`NO. ${cleanPin}`, W / 2, 1515);
  }

  return canvas.toDataURL('image/png');
}

export interface PlushNeckTagOptions {
  code: string;
  editionYear?: '2026' | '2027';
  editionSerial?: string;
  receiverUrl: string;
  recipientName?: string;
}

/**
 * Generates a print-ready high-res vertical Plush Bear Neck-Ribbon Hang Tag PNG
 * (900x1650px ≈ 3×5.5 cm at 300+ DPI) featuring a horizontal satin-ribbon slot cutout,
 * `c16.29` header, scannable QR code, and crisp bold 4-digit PIN.
 */
export async function generatePlushNeckTagPng(options: PlushNeckTagOptions): Promise<string> {
  const { code, editionYear = '2026', editionSerial, receiverUrl, recipientName } = options;
  const is2026 = editionYear === '2026';
  const cleanPin = code.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
  const W = 900;
  const H = 1650;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  const bg = is2026 ? '#263447' : '#43383F';
  const accent = is2026 ? '#E8C984' : '#F3C7D5';
  const borderCol = is2026 ? '#CFA65B' : '#B7C0CE';

  // Transparent outer margin for clean die-cut hang-tag printing
  ctx.clearRect(0, 0, W, H);

  const pad = 40;
  const tagW = W - pad * 2;
  const tagH = H - pad * 2;
  const r = 130;

  ctx.beginPath();
  ctx.roundRect(pad, pad, tagW, tagH, r);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 14;
  ctx.strokeStyle = borderCol;
  ctx.stroke();

  // Inner hairline frame
  ctx.beginPath();
  ctx.roundRect(pad + 34, pad + 34, tagW - 68, tagH - 68, r - 28);
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.stroke();

  // Top satin-ribbon slot cutout (wide rounded slot for neck ribbon)
  const slotW = 190;
  const slotH = 44;
  const slotX = Math.round((W - slotW) / 2);
  const slotY = 144;
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  ctx.roundRect(slotX, slotY, slotW, slotH, 22);
  ctx.fill();
  ctx.restore();

  ctx.beginPath();
  ctx.roundRect(slotX, slotY, slotW, slotH, 22);
  ctx.lineWidth = 9;
  ctx.strokeStyle = borderCol;
  ctx.stroke();

  // Brand mark + collector's plush edition label
  ctx.textAlign = 'center';
  ctx.fillStyle = accent;
  ctx.font = '700 72px "Fraunces", Georgia, serif';
  ctx.fillText('c16.29', W / 2, 326);

  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  ctx.font = '600 28px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(`PLUSH BEAR · ${editionYear} EDITION`, W / 2, 384);

  // White QR container box
  const qrBoxSize = 580;
  const qrBoxX = Math.round((W - qrBoxSize) / 2);
  const qrBoxY = 456;
  ctx.beginPath();
  ctx.roundRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 46);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();

  const qrDataUrl = await QRCode.toDataURL(receiverUrl, {
    width: 500,
    margin: 1,
    color: { dark: bg, light: '#FFFFFF' },
    errorCorrectionLevel: 'M',
  });
  const qrImg = await loadImage(qrDataUrl);
  ctx.drawImage(qrImg, qrBoxX + 40, qrBoxY + 40, qrBoxSize - 80, qrBoxSize - 80);

  ctx.fillStyle = 'rgba(255,255,255,0.72)';
  ctx.font = '500 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('SCAN NECK TAG TO OPEN MEMORY', W / 2, 1118);

  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(W / 2 - 220, 1168, 440, 3);

  ctx.fillStyle = accent;
  ctx.font = '600 32px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('UNLOCK PIN', W / 2, 1248);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 144px "JetBrains Mono", ui-monospace, monospace';
  const spacedPin = cleanPin.split('').join(' ');
  ctx.fillText(spacedPin || '- - - -', W / 2, 1408);

  if (editionSerial) {
    ctx.fillStyle = 'rgba(255,255,255,0.78)';
    ctx.font = '600 26px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(`EDITION  ${editionSerial}`, W / 2, 1506);
  } else if (recipientName?.trim()) {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '500 28px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`FOR ${recipientName.trim().slice(0, 22).toUpperCase()}`, W / 2, 1506);
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.font = '500 24px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(`COLLECTOR'S EDITION · NO. ${cleanPin}`, W / 2, 1506);
  }

  return canvas.toDataURL('image/png');
}

export interface StickerSheetExportOptions {
  code: string;
  stickerStyle?: StickerStyle;
  editionYear?: BagEditionYear;
  receiverUrl: string;
  bearSvg: SVGSVGElement | null;
}

/**
 * Stamps a crisp white die-cut outline silhouette around any rasterized SVG image on an offscreen canvas.
 */
function buildDieCutStickerCanvas(
  img: HTMLImageElement,
  w: number,
  h: number,
  borderPx: number,
): HTMLCanvasElement {
  const pad = borderPx + 6;
  const silCanvas = document.createElement('canvas');
  silCanvas.width = w + pad * 2;
  silCanvas.height = h + pad * 2;
  const sCtx = silCanvas.getContext('2d');
  if (!sCtx) return silCanvas;

  // Create pure-white silhouette mask of the bear
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = w;
  maskCanvas.height = h;
  const mCtx = maskCanvas.getContext('2d');
  if (mCtx) {
    mCtx.drawImage(img, 0, 0, w, h);
    mCtx.globalCompositeOperation = 'source-in';
    mCtx.fillStyle = '#FFFFFF';
    mCtx.fillRect(0, 0, w, h);
  }

  // Stamp mask radially around center to create smooth uniform white kiss-cut border
  const steps = 28;
  for (let i = 0; i < steps; i++) {
    const angle = (i * Math.PI * 2) / steps;
    const ox = Math.cos(angle) * borderPx;
    const oy = Math.sin(angle) * borderPx;
    sCtx.drawImage(maskCanvas, pad + ox, pad + oy);
  }
  // Inner fill pass so no concave pinholes appear
  for (let i = 0; i < 12; i++) {
    const angle = (i * Math.PI * 2) / 12;
    const ox = Math.cos(angle) * (borderPx * 0.52);
    const oy = Math.sin(angle) * (borderPx * 0.52);
    sCtx.drawImage(maskCanvas, pad + ox, pad + oy);
  }

  // Paint crisp bear artwork centered on top
  sCtx.drawImage(img, pad, pad, w, h);
  return silCanvas;
}

/**
 * Generates a print-ready high-resolution (1240x1748px · 300 DPI A6) waterproof PVC die-cut sticker sheet PNG
 * featuring crisp white kiss-cut outlines, customized or annual 2026/2027 Bear, c16.29 mini icons,
 * `c16.29 | NO. XXXX` spec tag, and a real scannable QR Code + 4-digit PIN corner sticker.
 */
export async function generateStickerSheetPng(
  options: StickerSheetExportOptions,
): Promise<string> {
  const {
    code,
    stickerStyle = 'annual',
    editionYear = '2026',
    receiverUrl,
    bearSvg,
  } = options;
  const isAnnual = stickerStyle === 'annual';
  const is2026 = editionYear === '2026';
  const cleanPin = code.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) || '----';

  // A6 @ 300 DPI = 1240 x 1748 px
  const W = 1240;
  const H = 1748;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  const accentBg = isAnnual ? (is2026 ? '#263447' : '#43383F') : '#2F3640';
  const accentFg = isAnnual ? (is2026 ? '#E8C984' : '#F3C7D5') : '#CFA968';
  const heartCol = isAnnual ? (is2026 ? '#E89AA6' : '#E9A7BE') : '#E89EA8';

  // Warm matte backing card
  ctx.fillStyle = '#EAE4D9';
  ctx.fillRect(0, 0, W, H);

  // Subtle crop-safe frame margin & A6 spec header
  ctx.strokeStyle = 'rgba(36, 33, 31, 0.08)';
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, 28, 28, W - 56, H - 56, 36);
  ctx.stroke();

  ctx.fillStyle = '#6E6761';
  ctx.font = '700 26px "JetBrains Mono", ui-monospace, monospace';
  ctx.textAlign = 'left';
  ctx.fillText('c16.29 · WATERPROOF PVC · A6', 68, 92);
  ctx.textAlign = 'right';
  ctx.fillText(isAnnual ? `EDITION ${editionYear}` : 'CUSTOM BEAR', W - 68, 92);

  // 1. Hero Bear Sticker (with smooth 26px white die-cut border)
  if (bearSvg) {
    const bearW = 660;
    const bearH = Math.round(bearW * (280 / 260));
    const bearImg = await serializeBearSvgToImage(bearSvg, bearW, bearH);
    const dieCutBear = buildDieCutStickerCanvas(bearImg, bearW, bearH, 26);

    ctx.save();
    ctx.translate(405, 595);
    ctx.rotate(-0.035);
    ctx.shadowColor = 'rgba(36, 33, 31, 0.16)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 10;
    ctx.drawImage(dieCutBear, -dieCutBear.width / 2, -dieCutBear.height / 2);
    ctx.restore();
  }

  // 2. Top-Right Spec Tag Sticker (`c16.29 | NO. XXXX`)
  ctx.save();
  ctx.translate(970, 250);
  ctx.rotate(0.05);
  ctx.shadowColor = 'rgba(36, 33, 31, 0.14)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = '#FFFFFF';
  drawRoundedRect(ctx, -190, -56, 380, 112, 30);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = accentBg;
  drawRoundedRect(ctx, -172, -38, 344, 76, 18);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = accentFg;
  ctx.font = '700 32px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(`c16.29  |  NO. ${cleanPin}`, 0, 11);
  ctx.restore();

  // 3. Mini Die-Cut Heart Sticker (Top-Right below tag)
  ctx.save();
  ctx.translate(1015, 515);
  ctx.rotate(0.14);
  ctx.shadowColor = 'rgba(36, 33, 31, 0.14)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(0, 0, 108, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = heartCol;
  ctx.beginPath();
  ctx.moveTo(0, 56);
  ctx.bezierCurveTo(-84, 4, -74, -68, 0, -24);
  ctx.bezierCurveTo(74, -68, 84, 4, 0, 56);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 4;
  ctx.setLineDash([8, 6]);
  ctx.stroke();
  ctx.restore();

  // 4. Mini Die-Cut Love Letter or Moon Cloud Sticker (Middle-Right)
  ctx.save();
  ctx.translate(1005, 815);
  ctx.rotate(-0.12);
  ctx.shadowColor = 'rgba(36, 33, 31, 0.14)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = '#FFFFFF';
  drawRoundedRect(ctx, -142, -104, 284, 208, 44);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  if (isAnnual && !is2026) {
    // 2027 Pearl Cloud
    ctx.fillStyle = '#F4F7FB';
    ctx.strokeStyle = '#B4C6DA';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(-44, 16, 44, 0, Math.PI * 2);
    ctx.arc(4, -18, 56, 0, Math.PI * 2);
    ctx.arc(52, 16, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#E8A9BD';
    ctx.beginPath();
    ctx.arc(6, 4, 14, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Cream Love Letter with wax seal
    ctx.fillStyle = '#FFFDF8';
    ctx.strokeStyle = '#D5B26B';
    ctx.lineWidth = 8;
    drawRoundedRect(ctx, -104, -68, 208, 136, 22);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-94, -54);
    ctx.lineTo(0, 12);
    ctx.lineTo(94, -54);
    ctx.stroke();
    ctx.fillStyle = '#C9646F';
    ctx.beginPath();
    ctx.arc(0, 6, 18, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 5. Mini Memory Box Postage Stamp Sticker (Lower-Left above bow)
  ctx.save();
  ctx.translate(280, 1110);
  ctx.rotate(0.08);
  ctx.shadowColor = 'rgba(36, 33, 31, 0.14)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = '#FFFFFF';
  drawRoundedRect(ctx, -188, -54, 376, 108, 26);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#FAF7F2';
  ctx.strokeStyle = `${accentBg}66`;
  ctx.lineWidth = 4;
  ctx.setLineDash([10, 7]);
  drawRoundedRect(ctx, -166, -34, 332, 68, 16);
  ctx.fill();
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.textAlign = 'center';
  ctx.fillStyle = accentBg;
  ctx.font = '700 30px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('c16.29 · MEMORY BOX', 0, 11);
  ctx.restore();

  // 6. Mini Satin Ribbon Bow Sticker (Bottom-Left)
  ctx.save();
  ctx.translate(245, 1390);
  ctx.rotate(-0.1);
  ctx.shadowColor = 'rgba(36, 33, 31, 0.14)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = '#FFFFFF';
  drawRoundedRect(ctx, -158, -110, 316, 220, 48);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  const bowFill = isAnnual && !is2026 ? '#E8A9BD' : '#D5B26B';
  const bowTail = isAnnual && !is2026 ? '#D58DA4' : '#B89249';
  ctx.strokeStyle = bowTail;
  ctx.lineWidth = 18;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-14, 4);
  ctx.lineTo(-56, 68);
  ctx.moveTo(14, 4);
  ctx.lineTo(56, 68);
  ctx.stroke();
  ctx.fillStyle = bowFill;
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.lineTo(-106, -64);
  ctx.quadraticCurveTo(-124, -12, -74, 16);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.lineTo(106, -64);
  ctx.quadraticCurveTo(124, -12, 74, 16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#FFFDF8';
  ctx.strokeStyle = bowTail;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(0, -10, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 7. Mini Champagne Star Sparkle Sticker (Bottom-Left-Center)
  ctx.save();
  ctx.translate(515, 1525);
  ctx.rotate(0.18);
  ctx.shadowColor = 'rgba(36, 33, 31, 0.14)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(0, 0, 86, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = accentFg;
  ctx.beginPath();
  ctx.moveTo(0, -56);
  ctx.quadraticCurveTo(12, -12, 56, 0);
  ctx.quadraticCurveTo(12, 12, 0, 56);
  ctx.quadraticCurveTo(-12, 12, -56, 0);
  ctx.quadraticCurveTo(-12, -12, 0, -56);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 8. Bottom-Right Hero Corner Sticker: Scannable QR Code + 4-Digit PIN
  const qrDataUrl = await QRCode.toDataURL(receiverUrl, {
    width: 300,
    margin: 1,
    color: { dark: accentBg, light: '#FFFFFF' },
    errorCorrectionLevel: 'M',
  });
  const qrImg = await loadImage(qrDataUrl);

  ctx.save();
  ctx.translate(925, 1345);
  ctx.rotate(-0.03);
  ctx.shadowColor = 'rgba(36, 33, 31, 0.18)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 12;
  ctx.fillStyle = '#FFFFFF';
  drawRoundedRect(ctx, -238, -286, 476, 572, 54);
  ctx.fill();
  ctx.shadowColor = 'transparent';

  ctx.fillStyle = accentBg;
  drawRoundedRect(ctx, -212, -260, 424, 520, 38);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.fillStyle = accentFg;
  ctx.font = '700 42px "Fraunces", Georgia, serif';
  ctx.fillText('c16.29', 0, -198);

  // White QR tile
  ctx.fillStyle = '#FFFFFF';
  drawRoundedRect(ctx, -162, -168, 324, 324, 24);
  ctx.fill();
  ctx.drawImage(qrImg, -142, -148, 284, 284);

  // PIN Number
  ctx.fillStyle = 'rgba(255,255,255,0.68)';
  ctx.font = '600 22px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('SCAN TO OPEN MEMORY', 0, 194);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 48px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(`NO. ${cleanPin}`, 0, 240);
  ctx.restore();

  return canvas.toDataURL('image/png');
}

/**
 * Generates a high-contrast, print-ready A4 (2480x3508px @ 300 DPI) Batch Print Tag Sheet PNG
 * arranged as 3x3 (9 identical universal tags) featuring the `?open=1` QR code
 * above 2 clean handwritten write-in lines:
 *   - PIN : [  ][  ][  ][  ]
 *   - EDITION : [   ] / 100
 */
export async function generateBatchHandwritableTagsPng(receiverOpenUrl: string): Promise<string> {
  const W = 2480;
  const H = 3508;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  // Crisp pure white print background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, W, H);

  // Generate sharp high-contrast QR for ?open=1
  const qrDataUrl = await QRCode.toDataURL(receiverOpenUrl, {
    width: 440,
    margin: 1,
    color: { dark: '#000000', light: '#FFFFFF' },
    errorCorrectionLevel: 'M',
  });
  const qrImg = await loadImage(qrDataUrl);

  // Subtle sheet header
  ctx.fillStyle = '#141414';
  ctx.font = '700 26px "JetBrains Mono", ui-monospace, monospace';
  ctx.textAlign = 'left';
  ctx.fillText('c16.29 | UNIVERSAL HANDWRITABLE MEMORY TAGS (BATCH 9-UP · A4 300 DPI)', 90, 82);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#555555';
  ctx.font = '500 22px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(receiverOpenUrl.replace(/^https?:\/\//, '').slice(0, 56), W - 90, 82);

  const cols = 3;
  const rows = 3;
  const marginX = 90;
  const marginTop = 122;
  const gapX = 50;
  const gapY = 50;
  const tagW = Math.floor((W - marginX * 2 - gapX * (cols - 1)) / cols); // ~733px
  const tagH = Math.floor((H - marginTop - 90 - gapY * (rows - 1)) / rows); // ~1065px

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const tx = marginX + col * (tagW + gapX);
      const ty = marginTop + row * (tagH + gapY);
      const cx = tx + tagW / 2;

      // Dashed outer cut guide
      ctx.save();
      ctx.strokeStyle = '#BBBBBB';
      ctx.lineWidth = 2;
      ctx.setLineDash([12, 10]);
      drawRoundedRect(ctx, tx - 10, ty - 10, tagW + 20, tagH + 20, 44);
      ctx.stroke();
      ctx.restore();

      // High-contrast crisp tag card outline
      ctx.fillStyle = '#FFFFFF';
      drawRoundedRect(ctx, tx, ty, tagW, tagH, 36);
      ctx.fill();
      ctx.strokeStyle = '#141414';
      ctx.lineWidth = 5;
      drawRoundedRect(ctx, tx, ty, tagW, tagH, 36);
      ctx.stroke();

      // Top punch-hole eyelet guide
      ctx.beginPath();
      ctx.arc(cx, ty + 60, 22, 0, Math.PI * 2);
      ctx.strokeStyle = '#141414';
      ctx.lineWidth = 4;
      ctx.stroke();

      // Brand header
      ctx.textAlign = 'center';
      ctx.fillStyle = '#141414';
      ctx.font = '700 44px "Fraunces", Georgia, serif';
      ctx.fillText('c16.29', cx, ty + 144);

      ctx.fillStyle = '#444444';
      ctx.font = '600 21px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText('MEMORY BOX · LIMITED EDITION', cx, ty + 184);

      // Universal ?open=1 QR container
      const qrBoxSize = 440;
      const qrX = Math.round(cx - qrBoxSize / 2);
      const qrY = ty + 216;
      ctx.fillStyle = '#FFFFFF';
      drawRoundedRect(ctx, qrX, qrY, qrBoxSize, qrBoxSize, 24);
      ctx.fill();
      ctx.strokeStyle = '#141414';
      ctx.lineWidth = 3.5;
      drawRoundedRect(ctx, qrX, qrY, qrBoxSize, qrBoxSize, 24);
      ctx.stroke();

      ctx.drawImage(qrImg, qrX + 20, qrY + 20, qrBoxSize - 40, qrBoxSize - 40);

      ctx.fillStyle = '#141414';
      ctx.font = '600 20px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText('SCAN QR & ENTER 4-CHAR PIN', cx, qrY + qrBoxSize + 40);

      // Clean horizontal divider
      ctx.fillStyle = '#141414';
      ctx.fillRect(tx + 56, qrY + qrBoxSize + 66, tagW - 112, 3);

      // Handwritten Line 1: PIN : [  ][  ][  ][  ]
      const pinRowY = qrY + qrBoxSize + 150;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#141414';
      ctx.font = '700 32px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText('PIN :', tx + 64, pinRowY + 46);

      const boxSize = 74;
      const boxGap = 16;
      const pinStartX = tx + 218;
      for (let b = 0; b < 4; b++) {
        const bx = pinStartX + b * (boxSize + boxGap);
        ctx.fillStyle = '#FFFFFF';
        drawRoundedRect(ctx, bx, pinRowY - 12, boxSize, boxSize, 14);
        ctx.fill();
        ctx.strokeStyle = '#141414';
        ctx.lineWidth = 4;
        drawRoundedRect(ctx, bx, pinRowY - 12, boxSize, boxSize, 14);
        ctx.stroke();
      }

      // Handwritten Line 2: EDITION : [     ] / 100
      const edRowY = pinRowY + 124;
      ctx.textAlign = 'left';
      ctx.fillStyle = '#141414';
      ctx.font = '700 30px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText('EDITION :', tx + 64, edRowY + 42);

      const edBoxX = tx + 276;
      const edBoxW = 156;
      const edBoxH = 66;
      ctx.fillStyle = '#FFFFFF';
      drawRoundedRect(ctx, edBoxX, edRowY - 8, edBoxW, edBoxH, 14);
      ctx.fill();
      ctx.strokeStyle = '#141414';
      ctx.lineWidth = 4;
      drawRoundedRect(ctx, edBoxX, edRowY - 8, edBoxW, edBoxH, 14);
      ctx.stroke();

      ctx.fillStyle = '#141414';
      ctx.font = '700 36px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText('/ 100', edBoxX + edBoxW + 20, edRowY + 38);
    }
  }

  return canvas.toDataURL('image/png');
}

export interface HandmadeFrameBlueprintOptions {
  code: string;
  editionSerial?: string;
  frameStyle?: FrameStyle;
  frameInitial?: string;
  layout: FramePlacedCharm[];
  frameSvg: SVGSVGElement | null;
}

/**
 * Generates a craftsman-friendly high-res (1200x1680) DIY Frame Placement Blueprint PNG
 * containing the visual numbered charm layout preview + exact position checklist per charm.
 */
export async function generateHandmadeFrameBlueprintPng(
  options: HandmadeFrameBlueprintOptions,
): Promise<string> {
  const { code, editionSerial, frameStyle = 'clear_minimal', frameInitial, layout, frameSvg } =
    options;

  const W = 1200;
  const H = 1680;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  ctx.fillStyle = '#FAF7F2';
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = 'rgba(36, 33, 31, 0.14)';
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, 36, 36, W - 72, H - 72, 36);
  ctx.stroke();

  // Header
  ctx.textAlign = 'left';
  ctx.fillStyle = '#6E6761';
  ctx.font = '700 22px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('c16.29 · HANDMADE FRAME DIY PLACEMENT BLUEPRINT', 78, 102);

  ctx.fillStyle = '#24211F';
  ctx.font = '700 40px "Noto Sans Thai", "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`แบบวางชาร์มแฮนด์เมด · PIN ${code}`, 78, 158);

  ctx.fillStyle = '#6E6761';
  ctx.font = '500 24px "Noto Sans Thai", "Plus Jakarta Sans", sans-serif';
  ctx.fillText(
    `${getFrameStyleLabel(frameStyle)}${editionSerial ? `  ·  EDITION ${editionSerial}` : ''}`,
    78,
    200,
  );

  // Visual Preview Stage
  ctx.fillStyle = '#ECE7DE';
  drawRoundedRect(ctx, 78, 238, W - 156, 860, 32);
  ctx.fill();

  if (frameSvg) {
    const svgW = 680;
    const svgH = Math.round(svgW * (306 / 260));
    const img = await serializeBearSvgToImage(frameSvg, svgW, svgH);
    ctx.drawImage(img, Math.round((W - svgW) / 2), 266, svgW, svgH);
  }

  // Placement Checklist Table
  ctx.fillStyle = '#24211F';
  ctx.font = '700 26px "Noto Sans Thai", "Plus Jakarta Sans", sans-serif';
  ctx.fillText(`รายการตำแหน่งติดของตกแต่ง (${layout.length} ชิ้น)`, 78, 1152);

  if (layout.length === 0) {
    ctx.fillStyle = '#6E6761';
    ctx.font = '500 22px "Noto Sans Thai", "Plus Jakarta Sans", sans-serif';
    ctx.fillText('ลูกค้าสั่งแบบเฟรมเปล่า (ไม่เพิ่มของตกแต่ง)', 78, 1205);
  } else {
    layout.slice(0, 6).forEach((charm, idx) => {
      const rowY = 1184 + idx * 68;
      ctx.fillStyle = '#FFFFFF';
      drawRoundedRect(ctx, 78, rowY, W - 156, 56, 16);
      ctx.fill();
      ctx.strokeStyle = 'rgba(36, 33, 31, 0.08)';
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, 78, rowY, W - 156, 56, 16);
      ctx.stroke();

      // Index circle
      ctx.fillStyle = '#24211F';
      ctx.beginPath();
      ctx.arc(112, rowY + 28, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 18px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillText(String(idx + 1), 112, rowY + 34);

      // Charm name + optional initial
      ctx.textAlign = 'left';
      ctx.fillStyle = '#24211F';
      ctx.font = '600 22px "Noto Sans Thai", "Plus Jakarta Sans", sans-serif';
      const label =
        charm.type === 'letter_initial' && frameInitial
          ? `${getCharmLabelTh(charm.type)} "${frameInitial}"`
          : getCharmLabelTh(charm.type);
      ctx.fillText(label, 148, rowY + 36);

      // Zone + exact SVG coordinate
      ctx.textAlign = 'right';
      ctx.fillStyle = '#6E6761';
      ctx.font = '600 20px "Noto Sans Thai", "JetBrains Mono", sans-serif';
      ctx.fillText(
        `${describeFrameZone(charm.x, charm.y)}  (X:${Math.round(charm.x)}, Y:${Math.round(charm.y)})`,
        W - 108,
        rowY + 35,
      );
    });
  }

  return canvas.toDataURL('image/png');
}

/**
 * Iframe-safe print helper (never uses window.open so it works inside AI Studio sandbox).
 */
export function printImageDataUrl(dataUrl: string, title = 'c16.29 Box Insert') {
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.setAttribute('aria-hidden', 'true');
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) {
    iframe.remove();
    return;
  }

  doc.open();
  doc.write(`<!doctype html>
<html>
  <head>
    <title>${title.replace(/[<>&"]/g, '')}</title>
    <style>
      @page { margin: 10mm; }
      body { margin: 0; display: flex; align-items: center; justify-content: center; min-height: 100vh; background: #fff; }
      img { max-width: 100%; max-height: 96vh; object-fit: contain; }
    </style>
  </head>
  <body>
    <img src="${dataUrl}" onload="window.focus(); window.print();" />
  </body>
</html>`);
  doc.close();

  window.setTimeout(() => {
    iframe.remove();
  }, 60000);
}
