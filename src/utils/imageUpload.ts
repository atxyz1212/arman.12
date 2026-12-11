/**
 * Reads an image File or Data URL from the user's phone or computer, resizes and compresses
 * it via canvas so the resulting JPEG data URL stays compact for Firestore
 * documents (< 350 KB) and fast on mobile connections.
 */
const MAX_DATA_URL_LENGTH = 350_000;

function renderScaledJpeg(
  img: HTMLImageElement,
  maxDimension: number,
  quality: number
): string {
  let width = img.naturalWidth || img.width;
  let height = img.naturalHeight || img.height;

  if (width > maxDimension || height > maxDimension) {
    if (width >= height) {
      height = Math.round((height / width) * maxDimension);
      width = maxDimension;
    } else {
      width = Math.round((width / height) * maxDimension);
      height = maxDimension;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, width);
  canvas.height = Math.max(1, height);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not process selected image.');
  }
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', quality);
}

async function compressDataUrl(dataUrl: string, maxDimension = 760, quality = 0.74): Promise<string> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Could not decode selected image.'));
    image.src = dataUrl;
  });

  let result = renderScaledJpeg(img, maxDimension, quality);
  if (result.length > MAX_DATA_URL_LENGTH) {
    result = renderScaledJpeg(img, Math.min(maxDimension, 600), 0.64);
  }
  if (result.length > MAX_DATA_URL_LENGTH) {
    result = renderScaledJpeg(img, 480, 0.52);
  }
  if (result.length > 430_000) {
    throw new Error('Selected photo is too large. Please try a smaller image.');
  }
  return result;
}

export async function compressImageFile(
  file: File,
  maxDimension = 760,
  quality = 0.74
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPG, PNG, or WebP).');
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });

  return compressDataUrl(dataUrl, maxDimension, quality);
}

export async function ensureCompactImage(src: string, fallback = ''): Promise<string> {
  const trimmed = (src || '').trim();
  if (!trimmed) return fallback;
  if (trimmed.length <= 420_000) return trimmed;
  if (trimmed.startsWith('data:image/')) {
    try {
      return await compressDataUrl(trimmed, 600, 0.65);
    } catch {
      return fallback;
    }
  }
  return fallback;
}
