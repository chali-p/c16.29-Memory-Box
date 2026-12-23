import type { FestivalConfig, MemoryCard } from '../types';
import { createFestivalParticles, drawFestivalParticlesFrame } from './festivalParticles';
import { scheduleMusicBoxForDuration } from './musicBox';

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    if (!src.startsWith('data:') && !src.startsWith('/')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function svgElementToImage(svgEl: SVGSVGElement | null, width: number, height: number): Promise<HTMLImageElement | null> {
  if (!svgEl) return null;
  const clone = svgEl.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', String(width));
  clone.setAttribute('height', String(height));
  const serialized = new XMLSerializer().serializeToString(clone);
  const blob = new Blob([serialized], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const img = await loadImage(url);
  URL.revokeObjectURL(url);
  return img;
}

function wrapThaiText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const paragraphs = text.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) continue;
    let current = '';
    // Segment by space first, falling back to character wrap for Thai continuous scripts
    const units = trimmed.includes(' ') ? trimmed.split(/(\s+)/) : Array.from(trimmed);
    for (const unit of units) {
      const test = current + unit;
      if (ctx.measureText(test).width <= maxWidth) {
        current = test;
      } else if (unit.length > 6 && ctx.measureText(unit).width > maxWidth) {
        for (const ch of Array.from(unit)) {
          if (ctx.measureText(current + ch).width <= maxWidth) {
            current += ch;
          } else {
            if (current.trim()) lines.push(current.trim());
            current = ch;
            if (lines.length >= maxLines) return lines;
          }
        }
      } else {
        if (current.trim()) lines.push(current.trim());
        current = unit.trimStart();
        if (lines.length >= maxLines) return lines;
      }
    }
    if (current.trim() && lines.length < maxLines) {
      lines.push(current.trim());
    }
    if (lines.length >= maxLines) break;
  }
  return lines.slice(0, maxLines);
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

export async function exportMemoryCardVideo(params: {
  card: MemoryCard;
  festival: FestivalConfig;
  bearSvg: SVGSVGElement | null;
  symbolSvg: SVGSVGElement | null;
  onProgress?: (pct: number) => void;
}): Promise<{ blob: Blob; ext: string }> {
  const { card, festival, bearSvg, symbolSvg, onProgress } = params;
  const W = 1080;
  const H = 1920;
  const FPS = 30;
  const photoCount = Math.max(1, card.images.length);
  const secPerPhoto = photoCount === 1 ? 5 : 2.6;
  const durationSec = Math.min(14, Math.max(5.5, photoCount * secPerPhoto));

  onProgress?.(5);

  const [loadedPhotos, bearImg, symbolImg] = await Promise.all([
    Promise.all(card.images.map((item) => loadImage(item.url))),
    svgElementToImage(bearSvg, 420, 420),
    svgElementToImage(symbolSvg, 380, 380),
  ]);

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('ไม่สามารถสร้าง Canvas สำหรับบันทึกวิดีโอได้');

  // Set up Web Audio music box stream
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const audioCtx = new AudioCtx();
  const audioDest = audioCtx.createMediaStreamDestination();
  if (audioCtx.state === 'suspended') {
    await audioCtx.resume().catch(() => {});
  }

  const videoStream = canvas.captureStream(FPS);
  const combinedStream = new MediaStream([
    ...videoStream.getVideoTracks(),
    ...audioDest.stream.getAudioTracks(),
  ]);

  const mimeCandidates = [
    { mime: 'video/mp4;codecs=avc1,mp4a.40.2', ext: 'mp4' },
    { mime: 'video/mp4', ext: 'mp4' },
    { mime: 'video/webm;codecs=vp9,opus', ext: 'webm' },
    { mime: 'video/webm;codecs=vp8,opus', ext: 'webm' },
    { mime: 'video/webm', ext: 'webm' },
  ];

  const chosen =
    mimeCandidates.find((c) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(c.mime)) ??
    { mime: 'video/webm', ext: 'webm' };

  const recorder = new MediaRecorder(combinedStream, {
    mimeType: chosen.mime,
    videoBitsPerSecond: 5_000_000,
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  // Pre-seeded festival-specific ambient falling particles (max 17 for clean minimalism)
  const particles = createFestivalParticles(festival.id, 'dark', 17);

  const pal = festival.palette;

  const drawFrame = (elapsedSec: number) => {
    // 1. Cozy background gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, pal.cardBg);
    bgGrad.addColorStop(1, pal.cardBg);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle soft radial warm glow behind Polaroid
    const glow = ctx.createRadialGradient(W / 2, 760, 80, W / 2, 760, 620);
    glow.addColorStop(0, `${pal.gold}28`);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // Outer thin gold frame line
    ctx.strokeStyle = `${pal.gold}55`;
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, 48, 48, W - 96, H - 96, 36);
    ctx.stroke();

    // 2. Festival-specific ambient falling particles (scaled cleanly for 1080x1920)
    drawFestivalParticlesFrame(ctx, particles, W, H, elapsedSec, 1.9);

    // 3. Top Header
    ctx.textAlign = 'center';
    ctx.fillStyle = pal.gold;
    ctx.font = '500 26px "DM Sans", "Noto Sans Thai", sans-serif';
    ctx.fillText(`c16.29  ·  #${card.code}`, W / 2, 160);

    ctx.fillStyle = pal.cardText;
    ctx.font = '600 64px "Fraunces", "Noto Sans Thai", serif';
    ctx.fillText(festival.shortGreeting, W / 2, 248);

    // 4. Polaroid Frame
    const polW = 810;
    const polH = 920;
    const polX = (W - polW) / 2;
    const polY = 320;
    const innerPad = 42;
    const imgSize = polW - innerPad * 2; // 726x726 square photo window

    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.34)';
    ctx.shadowBlur = 48;
    ctx.shadowOffsetY = 24;
    ctx.fillStyle = '#FCF9F4';
    drawRoundedRect(ctx, polX, polY, polW, polH, 16);
    ctx.fill();
    ctx.restore();

    // Photo window clip
    const photoX = polX + innerPad;
    const photoY = polY + innerPad;
    ctx.save();
    drawRoundedRect(ctx, photoX, photoY, imgSize, imgSize, 6);
    ctx.clip();

    ctx.fillStyle = '#EAE3D8';
    ctx.fillRect(photoX, photoY, imgSize, imgSize);

    const drawPhotoItem = (index: number, alpha: number) => {
      const img = loadedPhotos[index];
      const meta = card.images[index];
      if (!img || !meta) return;
      ctx.save();
      ctx.globalAlpha = alpha;
      const baseScale = Math.max(imgSize / img.naturalWidth, imgSize / img.naturalHeight);
      const userScale = meta.scale || 1;
      const kenBurns = 1 + 0.035 * Math.sin(elapsedSec * 0.9 + index);
      const drawW = img.naturalWidth * baseScale * userScale * kenBurns;
      const drawH = img.naturalHeight * baseScale * userScale * kenBurns;
      const offsetX = (meta.x / 100) * imgSize;
      const offsetY = (meta.y / 100) * imgSize;
      const cx = photoX + imgSize / 2 + offsetX;
      const cy = photoY + imgSize / 2 + offsetY;
      ctx.drawImage(img, cx - drawW / 2, cy - drawH / 2, drawW, drawH);
      ctx.restore();
    };

    if (loadedPhotos.length > 0) {
      const rawIdx = elapsedSec / secPerPhoto;
      const currIdx = Math.floor(rawIdx) % loadedPhotos.length;
      const nextIdx = (currIdx + 1) % loadedPhotos.length;
      const frac = rawIdx - Math.floor(rawIdx);
      const fadeWindow = 0.22;
      drawPhotoItem(currIdx, 1);
      if (loadedPhotos.length > 1 && frac > 1 - fadeWindow) {
        const nextAlpha = (frac - (1 - fadeWindow)) / fadeWindow;
        drawPhotoItem(nextIdx, nextAlpha);
      }
    } else {
      const winGrad = ctx.createRadialGradient(
        photoX + imgSize / 2,
        photoY + imgSize * 0.42,
        40,
        photoX + imgSize / 2,
        photoY + imgSize / 2,
        imgSize * 0.72,
      );
      winGrad.addColorStop(0, '#FFFDF9');
      winGrad.addColorStop(1, '#EFE5D8');
      ctx.fillStyle = winGrad;
      ctx.fillRect(photoX, photoY, imgSize, imgSize);
      if (bearImg) {
        const bSize = 420;
        const floatY = Math.sin(elapsedSec * 2.2) * 10;
        ctx.drawImage(
          bearImg,
          photoX + (imgSize - bSize) / 2,
          photoY + (imgSize - bSize) / 2 - 20 + floatY,
          bSize,
          bSize,
        );
      }
      ctx.textAlign = 'center';
      ctx.fillStyle = pal.cardBg;
      ctx.font = '600 34px "Fraunces", "Noto Sans Thai", serif';
      ctx.fillText(festival.shortGreeting, photoX + imgSize / 2, photoY + imgSize - 56);
    }
    ctx.restore();

    // Polaroid bottom caption ("To ...")
    ctx.textAlign = 'center';
    ctx.fillStyle = '#3A312C';
    ctx.font = '600 34px "Fraunces", "Noto Sans Thai", serif';
    ctx.fillText(`ถึง ${card.recipient_name || 'คนพิเศษ'}`, W / 2, polY + innerPad + imgSize + 92);

    // 5. Overlapping Custom Co-Created Mascots (Bear bottom-left, Symbol bottom-right with safe margin)
    const bob = Math.sin(elapsedSec * 3.1) * 8;
    if (bearImg) {
      const bw = 270;
      const bh = 270;
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.22)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 8;
      ctx.drawImage(bearImg, polX - 58, polY + polH - bh + 54 + bob, bw, bh);
      ctx.restore();
    }

    if (symbolImg) {
      const sw = 235;
      const sh = 235;
      // Safe right-side margin so symbol never clips outside the 1080px canvas or gold frame
      const sx = Math.min(W - 76 - sw, polX + polW - sw + 46);
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.22)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 8;
      ctx.drawImage(symbolImg, sx, polY + polH - sh + 48 - bob * 0.7, sw, sh);
      ctx.restore();
    }

    // 6. Greeting Message Block
    const msgTop = polY + polH + 140;
    ctx.textAlign = 'center';
    ctx.fillStyle = pal.cardText;
    ctx.font = '400 36px "Noto Sans Thai", "DM Sans", sans-serif';
    const msgLines = wrapThaiText(ctx, card.message || festival.shortGreeting, 820, 6);
    msgLines.forEach((line, idx) => {
      ctx.fillText(line, W / 2, msgTop + idx * 54);
    });

    // Divider hairline
    const sigY = Math.min(H - 205, msgTop + Math.max(1, msgLines.length) * 54 + 54);
    ctx.strokeStyle = `${pal.gold}70`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 48, sigY - 40);
    ctx.lineTo(W / 2 + 48, sigY - 40);
    ctx.stroke();

    // Sender signature
    ctx.fillStyle = pal.gold;
    ctx.font = '500 32px "Fraunces", "Noto Sans Thai", serif';
    ctx.fillText(`จาก ${card.sender_name || 'c16.29'}`, W / 2, sigY + 12);

    // Subtle footer brand
    ctx.fillStyle = `${pal.cardText}80`;
    ctx.font = '400 22px "DM Sans", sans-serif';
    ctx.fillText(
      card.is_free_card ? 'Created with c16.29 | Memory Christmas Box' : 'c16.29 | Memory Box',
      W / 2,
      H - 102,
    );
  };

  return new Promise((resolve, reject) => {
    recorder.onerror = () => {
      audioCtx.close().catch(() => {});
      reject(new Error('บันทึกวิดีโอไม่สำเร็จ'));
    };

    recorder.onstop = () => {
      audioCtx.close().catch(() => {});
      onProgress?.(100);
      const blob = new Blob(chunks, { type: chosen.mime });
      resolve({ blob, ext: chosen.ext });
    };

    recorder.start(250);
    scheduleMusicBoxForDuration(audioCtx, audioDest, festival.melody, durationSec);

    const startTime = performance.now();
    const tick = () => {
      const elapsedSec = (performance.now() - startTime) / 1000;
      if (elapsedSec >= durationSec) {
        drawFrame(durationSec);
        recorder.stop();
        return;
      }
      drawFrame(elapsedSec);
      onProgress?.(Math.min(96, Math.round(8 + (elapsedSec / durationSec) * 88)));
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}
