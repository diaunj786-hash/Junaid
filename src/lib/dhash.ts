/**
 * In-Browser dHash (Difference Hash) and Photo Optimization for PTCL KnockTrace
 * 
 * Computes a robust 64-bit gradient hash using a 9x8 grayscale canvas matrix.
 * Compares adjacent horizontal pixels to determine gradient direction.
 * Hamming distance <= 5 indicates an identical, cropped, or re-photographed image.
 */

export interface OptimizedPhotoResult {
  dataUrl: string;
  blob: Blob;
  width: number;
  height: number;
  dHash: string;
}

/**
 * Resizes photo to ~800px width and computes 64-bit dHash
 */
export async function optimizePhotoAndComputeHash(
  imageSource: Blob | File | string,
  maxWidth = 800,
  quality = 0.8
): Promise<OptimizedPhotoResult> {
  const img = await loadImage(imageSource);

  // 1. Calculate target dimensions (max 800px width)
  let targetWidth = img.naturalWidth || img.width;
  let targetHeight = img.naturalHeight || img.height;

  if (targetWidth > maxWidth) {
    targetHeight = Math.round((targetHeight * maxWidth) / targetWidth);
    targetWidth = maxWidth;
  }

  // 2. Render resized photo on main canvas
  const mainCanvas = document.createElement('canvas');
  mainCanvas.width = targetWidth;
  mainCanvas.height = targetHeight;
  const ctx = mainCanvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context could not be created');
  }

  // Draw scaled image
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  // 3. Export compressed JPEG
  const dataUrl = mainCanvas.toDataURL('image/jpeg', quality);
  const blob = await new Promise<Blob>((resolve, reject) => {
    mainCanvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Failed to convert canvas to blob'))),
      'image/jpeg',
      quality
    );
  });

  // 4. Compute 64-bit dHash on 9x8 matrix
  const dHash = computeDHashFromCanvas(mainCanvas);

  return {
    dataUrl,
    blob,
    width: targetWidth,
    height: targetHeight,
    dHash,
  };
}

/**
 * Computes difference hash (dHash) from image canvas:
 * 1. Resizes down to 9 columns x 8 rows in grayscale.
 * 2. Compares brightness of pixel (x, y) with (x+1, y).
 * 3. Produces 8x8 = 64 bits = 16-character hex string.
 */
export function computeDHashFromCanvas(sourceCanvas: HTMLCanvasElement | HTMLImageElement): string {
  const hashCanvas = document.createElement('canvas');
  hashCanvas.width = 9;
  hashCanvas.height = 8;
  const ctx = hashCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return '0000000000000000';

  // Draw 9x8 scaled down
  ctx.drawImage(sourceCanvas, 0, 0, 9, 8);
  const imageData = ctx.getImageData(0, 0, 9, 8);
  const data = imageData.data;

  // Convert to grayscale luminance matrix: 8 rows, 9 columns
  const grayMatrix: number[][] = [];
  for (let y = 0; y < 8; y++) {
    const row: number[] = [];
    for (let x = 0; x < 9; x++) {
      const idx = (y * 9 + x) * 4;
      // Perceptual grayscale formula
      const luminance = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
      row.push(luminance);
    }
    grayMatrix.push(row);
  }

  // Compare adjacent pixels: if left > right => 1, else 0
  let binaryString = '';
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const left = grayMatrix[y][x];
      const right = grayMatrix[y][x + 1];
      binaryString += left > right ? '1' : '0';
    }
  }

  // Convert 64-bit binary to 16 hex characters
  let hexHash = '';
  for (let i = 0; i < 64; i += 4) {
    const nibble = binaryString.substring(i, i + 4);
    hexHash += parseInt(nibble, 2).toString(16);
  }

  return hexHash.padStart(16, '0');
}

/**
 * Calculates the Hamming distance (number of differing bits) between two 64-bit hex strings.
 * 0 = Identical image
 * 1-5 = Near identical, slight crop, compression artifact, or re-photographed
 * > 10 = Distinctly different images
 */
export function calculateHammingDistance(hashA?: string | null, hashB?: string | null): number {
  if (!hashA || !hashB || hashA.length !== 16 || hashB.length !== 16) {
    return 64; // Maximum divergence if invalid
  }

  let distance = 0;
  for (let i = 0; i < 16; i++) {
    const nibbleA = parseInt(hashA[i], 16);
    const nibbleB = parseInt(hashB[i], 16);
    let xor = nibbleA ^ nibbleB;
    // Count set bits
    while (xor > 0) {
      distance += xor & 1;
      xor >>= 1;
    }
  }

  return distance;
}

/**
 * Helper to load an image source into an HTMLImageElement
 */
function loadImage(source: Blob | File | string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';

    img.onload = () => resolve(img);
    img.onerror = (err) => reject(new Error('Failed to load image for processing: ' + err));

    if (typeof source === 'string') {
      img.src = source;
    } else {
      const objectUrl = URL.createObjectURL(source);
      img.src = objectUrl;
      img.onload = () => {
        URL.revokeObjectURL(objectUrl);
        resolve(img);
      };
    }
  });
}
