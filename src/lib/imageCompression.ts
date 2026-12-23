export interface CompressedImage {
  blob: Blob;
  dataUrl: string;
  mimeType: string;
  sizeKB: number;
}

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('ไม่สามารถอ่านไฟล์รูปภาพได้'));
    reader.onload = () => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('ไฟล์รูปภาพไม่ถูกต้อง'));
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, mimeType: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('แปลงไฟล์ไม่สำเร็จ'));
    reader.readAsDataURL(blob);
  });
}

/**
 * Compresses an uploaded photo on the client side using HTML5 Canvas.
 * Default target: max 1080px dimension, <= 220KB WebP (falls back to JPEG).
 */
export async function compressImageFile(
  file: File,
  options?: { maxDimension?: number; maxKB?: number },
): Promise<CompressedImage> {
  const maxDimension = options?.maxDimension ?? 1080;
  const maxKB = options?.maxKB ?? 220;

  const img = await loadImageFromFile(file);
  const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('เบราว์เซอร์ไม่รองรับการย่อรูป');
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, width, height);

  // Prefer WebP for best Spark-plan size savings; fall back to JPEG if unsupported
  let mimeType = 'image/webp';
  let testBlob = await canvasToBlob(canvas, mimeType, 0.82);
  if (!testBlob || testBlob.type !== 'image/webp') {
    mimeType = 'image/jpeg';
    testBlob = await canvasToBlob(canvas, mimeType, 0.82);
  }

  if (!testBlob) {
    throw new Error('บีบอัดรูปไม่สำเร็จ');
  }

  let bestBlob = testBlob;
  let quality = 0.78;
  while (bestBlob.size / 1024 > maxKB && quality >= 0.35) {
    const nextBlob = await canvasToBlob(canvas, mimeType, quality);
    if (nextBlob) {
      bestBlob = nextBlob;
    }
    quality -= 0.1;
  }

  // If still above maxKB (e.g., compact Firestore fallback), downscale dimensions once more
  if (bestBlob.size / 1024 > maxKB) {
    const ratio = Math.sqrt(maxKB / (bestBlob.size / 1024)) * 0.9;
    const smallCanvas = document.createElement('canvas');
    smallCanvas.width = Math.max(240, Math.round(width * ratio));
    smallCanvas.height = Math.max(240, Math.round(height * ratio));
    const sCtx = smallCanvas.getContext('2d');
    if (sCtx) {
      sCtx.drawImage(canvas, 0, 0, smallCanvas.width, smallCanvas.height);
      const smaller = await canvasToBlob(smallCanvas, mimeType, 0.62);
      if (smaller) {
        bestBlob = smaller;
      }
    }
  }

  const dataUrl = await blobToDataUrl(bestBlob);
  return {
    blob: bestBlob,
    dataUrl,
    mimeType,
    sizeKB: Math.round(bestBlob.size / 1024),
  };
}
