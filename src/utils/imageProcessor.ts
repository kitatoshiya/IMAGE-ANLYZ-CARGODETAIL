import { PreprocessOptions } from '../types';

/**
 * Applies an unsharp mask / sharpening convolution filter to crisp up small details (like decimal points)
 */
function applySharpenFilter(ctx: CanvasRenderingContext2D, width: number, height: number, amount: number = 0.6) {
  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;
  const copy = new Uint8ClampedArray(data);

  // 3x3 sharpen kernel:
  // [  0, -a,  0 ]
  // [ -a, 1+4a, -a ]
  // [  0, -a,  0 ]
  const a = amount;
  const centerWeight = 1 + 4 * a;

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = (y * width + x) * 4;

      for (let c = 0; c < 3; c++) {
        const top = copy[((y - 1) * width + x) * 4 + c];
        const bottom = copy[((y + 1) * width + x) * 4 + c];
        const left = copy[(y * width + (x - 1)) * 4 + c];
        const right = copy[(y * width + (x + 1)) * 4 + c];
        const center = copy[i + c];

        const val = centerWeight * center - a * (top + bottom + left + right);
        data[i + c] = val < 0 ? 0 : val > 255 ? 255 : val;
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
}

/**
 * Preprocesses an image HTMLImageElement using Canvas 2D
 * Applies grayscale, contrast, thresholding, and returns a processed DataURL or Canvas element
 */
export async function preprocessImage(
  imageSource: HTMLImageElement | HTMLCanvasElement,
  options: PreprocessOptions
): Promise<{ processedCanvas: HTMLCanvasElement; dataUrl: string }> {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    throw new Error('Canvas 2D Context could not be created');
  }

  // Set canvas size (scale up small resolution images to ensure small dots like periods/decimals are crisp)
  let width = imageSource.width || 800;
  let height = imageSource.height || 600;

  // Scale up small/medium resolution images to 2400px minimum dimension for crisp character separation
  const minDim = 2400;
  if (width < minDim || height < minDim) {
    const scale = Math.max(minDim / width, minDim / height);
    width = Math.round(width * scale);
    height = Math.round(height * scale);
  }

  canvas.width = width;
  canvas.height = height;

  // Draw original image with high quality smoothing
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(imageSource, 0, 0, width, height);

  // Apply unsharp mask sharpening filter to make small/faint decimal dots crisp and dark
  applySharpenFilter(ctx, width, height, 0.6);

  // Get image pixel data
  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;

  // Auto-contrast boost if options.contrast is 0 (default) to make faint decimal dots stand out from white background
  const effectiveContrast = options.contrast === 0 ? 25 : options.contrast;

  // Contrast factor calculation: contrast range [-100..100]
  const contrastFactor = (259 * (effectiveContrast + 255)) / (255 * (259 - effectiveContrast));
  const brightness = options.brightness || 0;

  for (let i = 0; i < data.length; i += 4) {
    let r = data[i];
    let g = data[i + 1];
    let b = data[i + 2];

    // Apply brightness
    r += brightness;
    g += brightness;
    b += brightness;

    // Apply Grayscale if requested or if binarizing
    if (options.grayscale || options.binarize) {
      // Rec. 709 luminance weights
      const gray = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      r = gray;
      g = gray;
      b = gray;
    }

    // Apply Contrast
    if (options.contrast !== 0) {
      r = contrastFactor * (r - 128) + 128;
      g = contrastFactor * (g - 128) + 128;
      b = contrastFactor * (b - 128) + 128;
    }

    // Clamp values
    r = Math.min(255, Math.max(0, r));
    g = Math.min(255, Math.max(0, g));
    b = Math.min(255, Math.max(0, b));

    // Binarize / Otsu Thresholding
    if (options.binarize) {
      const v = (r + g + b) / 3;
      const th = options.binarizeThreshold || 140;
      const bw = v > th ? 255 : 0;
      r = bw;
      g = bw;
      b = bw;
    }

    data[i] = r;
    data[i + 1] = g;
    data[i + 2] = b;
  }

  ctx.putImageData(imgData, 0, 0);

  const dataUrl = canvas.toDataURL('image/png');
  return { processedCanvas: canvas, dataUrl };
}

/**
 * Loads an image from a File or Data URL into an HTMLImageElement
 */
export function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = (err) => reject(err);
      img.src = e.target?.result as string;
    };
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
}

export function loadImageFromSrc(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}
