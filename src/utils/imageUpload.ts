/**
 * Automatically resizes, center-crops to the target aspect ratio, and compresses
 * any uploaded phone/desktop image (portrait, landscape, square, PNG, WebP, JPG)
 * into a crisp, fast-loading image suited for its slot and Firestore storage.
 */
export type ImageSlotPreset = 'hero' | 'dish' | 'gallery';

interface PresetDimensions {
  width: number;
  height: number;
  targetMaxBytes: number;
  initialQuality: number;
}

const SLOT_DIMENSIONS: Record<ImageSlotPreset, PresetDimensions> = {
  // Storefront Hero slot is 4:3 (16:12) — crisp high-res banner
  hero: { width: 960, height: 720, targetMaxBytes: 180_000, initialQuality: 0.82 },
  // Menu Dish card image slot is 4:3 — fast loading & sharp
  dish: { width: 720, height: 540, targetMaxBytes: 120_000, initialQuality: 0.8 },
  // Gallery grid slot is 1:1 square
  gallery: { width: 640, height: 640, targetMaxBytes: 120_000, initialQuality: 0.8 },
};

const HARD_MAX_DATA_URL_LENGTH = 360_000;

function renderFittedJpeg(
  img: HTMLImageElement,
  targetW: number,
  targetH: number,
  quality: number
): string {
  const srcW = Math.max(1, img.naturalWidth || img.width);
  const srcH = Math.max(1, img.naturalHeight || img.height);
  const targetRatio = targetW / targetH;
  const srcRatio = srcW / srcH;

  // Center-crop ("cover") math so any portrait/wide/square image fills the frame cleanly
  let cropW = srcW;
  let cropH = srcH;
  let cropX = 0;
  let cropY = 0;

  if (srcRatio > targetRatio) {
    // Source is wider than target -> crop left/right evenly
    cropW = Math.round(srcH * targetRatio);
    cropX = Math.round((srcW - cropW) / 2);
  } else if (srcRatio < targetRatio) {
    // Source is taller than target -> crop top/bottom evenly
    cropH = Math.round(srcW / targetRatio);
    cropY = Math.round((srcH - cropH) / 2);
  }

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not process selected image.');
  }

  // Fill warm neutral background first in case source PNG/WebP has transparency
  ctx.fillStyle = '#FAF9F7';
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, cropX, cropY, cropW, cropH, 0, 0, targetW, targetH);

  return canvas.toDataURL('image/jpeg', quality);
}

async function decodeImage(src: string): Promise<HTMLImageElement> {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Could not decode selected image.'));
    image.src = src;
  });
}

async function compressDataUrlForSlot(
  dataUrl: string,
  preset: ImageSlotPreset
): Promise<string> {
  const img = await decodeImage(dataUrl);
  const spec = SLOT_DIMENSIONS[preset];

  let result = renderFittedJpeg(img, spec.width, spec.height, spec.initialQuality);

  if (result.length > spec.targetMaxBytes) {
    result = renderFittedJpeg(img, spec.width, spec.height, 0.68);
  }
  if (result.length > spec.targetMaxBytes) {
    const scale = 0.8;
    result = renderFittedJpeg(
      img,
      Math.round(spec.width * scale),
      Math.round(spec.height * scale),
      0.62
    );
  }
  if (result.length > HARD_MAX_DATA_URL_LENGTH) {
    const scale = 0.65;
    result = renderFittedJpeg(
      img,
      Math.round(spec.width * scale),
      Math.round(spec.height * scale),
      0.56
    );
  }
  if (result.length > 430_000) {
    throw new Error('Selected photo is too large. Please try a different image.');
  }

  return result;
}

export async function compressImageFile(
  file: File,
  presetOrDimension: ImageSlotPreset | number = 'dish'
): Promise<string> {
  const looksLikeImage =
    file.type.startsWith('image/') ||
    /\.(jpe?g|png|webp|gif|bmp|avif|heic|heif)$/i.test(file.name);

  if (!looksLikeImage) {
    throw new Error('Please choose a valid photo (JPG, PNG, or WebP).');
  }

  const preset: ImageSlotPreset =
    typeof presetOrDimension === 'string' ? presetOrDimension : 'dish';

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });

  return compressDataUrlForSlot(dataUrl, preset);
}

export async function ensureCompactImage(
  src: string,
  fallback = '',
  preset: ImageSlotPreset = 'dish'
): Promise<string> {
  const trimmed = (src || '').trim();
  if (!trimmed) return fallback;
  if (trimmed.length <= 250_000) return trimmed;
  if (trimmed.startsWith('data:image/')) {
    try {
      return await compressDataUrlForSlot(trimmed, preset);
    } catch {
      return fallback;
    }
  }
  return fallback;
}
