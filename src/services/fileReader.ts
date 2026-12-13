/**
 * Resilient cross-browser & mobile (Android Chrome / iOS Safari) file reading helpers.
 *
 * Addresses common mobile file-picker failure modes:
 * - Android file managers returning empty `file.type === ""` or `application/octet-stream`
 * - MIME strings containing codec parameters (e.g. `video/webm;codecs=vp8`)
 * - Android `NotReadableError` when `FileReader` runs after `<input>.value` is cleared
 *   or against transient `content://` handles — mitigated by copying bytes eagerly via
 *   `file.arrayBuffer()` with automatic `FileReader` fallbacks.
 */

export type ExpectedFileKind = 'image' | 'video' | 'json';

const IMAGE_EXT_TO_MIME: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  jpe: 'image/jpeg',
  jfif: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  heic: 'image/heic',
  heif: 'image/heif',
  bmp: 'image/bmp',
  avif: 'image/avif',
};

const VIDEO_EXT_TO_MIME: Record<string, string> = {
  mp4: 'video/mp4',
  m4v: 'video/mp4',
  webm: 'video/webm',
  mov: 'video/quicktime',
  qt: 'video/quicktime',
  '3gp': 'video/3gpp',
  '3gpp': 'video/3gpp',
  mpeg: 'video/mpeg',
  mpg: 'video/mpeg',
  mkv: 'video/x-matroska',
};

export function normalizeBaseMime(rawMime: string | undefined | null): string {
  if (!rawMime || typeof rawMime !== 'string') return '';
  const base = rawMime.split(';')[0].trim().toLowerCase();
  if (base === 'image/jpg') return 'image/jpeg';
  return base;
}

export function extractFileExtension(fileName: string | undefined | null): string {
  if (!fileName || typeof fileName !== 'string') return '';
  const dotIdx = fileName.lastIndexOf('.');
  if (dotIdx === -1 || dotIdx === fileName.length - 1) return '';
  return fileName.slice(dotIdx + 1).trim().toLowerCase();
}

export interface InferredMediaType {
  valid: boolean;
  mimeType: string;
}

/**
 * Infers a clean, normalized MIME type from `file.type` and/or filename extension.
 * Handles Android pickers that omit `file.type` or report `application/octet-stream`.
 */
export function inferMediaMimeType(
  fileName: string,
  reportedMime: string | undefined | null,
  expectedKind: ExpectedFileKind,
): InferredMediaType {
  const normalized = normalizeBaseMime(reportedMime);
  const ext = extractFileExtension(fileName);

  if (expectedKind === 'image') {
    if (normalized.startsWith('image/')) {
      return { valid: true, mimeType: normalized };
    }
    if (ext && IMAGE_EXT_TO_MIME[ext]) {
      return { valid: true, mimeType: IMAGE_EXT_TO_MIME[ext] };
    }
    // Some Android camera intents omit both extension and MIME on temporary captures
    if (!normalized || normalized === 'application/octet-stream') {
      if (!ext) return { valid: true, mimeType: 'image/jpeg' };
    }
    return { valid: false, mimeType: normalized };
  }

  if (expectedKind === 'video') {
    if (normalized.startsWith('video/')) {
      return { valid: true, mimeType: normalized };
    }
    if (ext && VIDEO_EXT_TO_MIME[ext]) {
      return { valid: true, mimeType: VIDEO_EXT_TO_MIME[ext] };
    }
    if (!normalized || normalized === 'application/octet-stream') {
      if (!ext) return { valid: true, mimeType: 'video/mp4' };
    }
    return { valid: false, mimeType: normalized };
  }

  // JSON backup files
  if (
    normalized === 'application/json' ||
    normalized === 'text/json' ||
    ext === 'json' ||
    normalized === 'text/plain' ||
    !normalized ||
    normalized === 'application/octet-stream'
  ) {
    return { valid: true, mimeType: 'application/json' };
  }
  return { valid: false, mimeType: normalized };
}

/**
 * Chunk-safe ArrayBuffer -> base64 encoder that avoids call-stack overflow on large files.
 */
export function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  if (bytes.byteLength === 0) return '';

  // Node.js / SSR environment fast path (also used in unit tests)
  if (typeof Buffer !== 'undefined' && typeof btoa === 'undefined') {
    return Buffer.from(bytes).toString('base64');
  }

  const chunkSize = 0x8000; // 32 KB chunks
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    const slice = bytes.subarray(offset, Math.min(offset + chunkSize, bytes.length));
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

function readViaFileReaderDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    if (typeof FileReader === 'undefined') {
      reject(new Error('FileReader is not available in this environment.'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const res = typeof reader.result === 'string' ? reader.result : '';
      if (!res) reject(new Error('File was empty.'));
      else resolve(res);
    };
    reader.onerror = () => reject(reader.error || new Error('FileReader failed to read file.'));
    reader.readAsDataURL(blob);
  });
}

function readViaFileReaderText(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    if (typeof FileReader === 'undefined') {
      reject(new Error('FileReader is not available in this environment.'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(reader.error || new Error('FileReader failed to read text.'));
    reader.readAsText(blob, 'utf-8');
  });
}

/**
 * Safely reads a File/Blob into a Data URL (`data:<mime>;base64,...`).
 * Prefers `arrayBuffer()` first to eagerly copy bytes before transient mobile
 * handles expire, then falls back cleanly to `FileReader`.
 */
export async function readFileAsDataUrlSafe(
  file: Blob,
  mimeType: string,
): Promise<string> {
  const safeMime = normalizeBaseMime(mimeType) || 'application/octet-stream';

  // Strategy 1: Eager arrayBuffer read
  if (typeof file.arrayBuffer === 'function') {
    try {
      const buf = await file.arrayBuffer();
      if (buf.byteLength === 0) {
        throw new Error('The selected file appears to be empty (0 bytes).');
      }
      const b64 = arrayBufferToBase64(buf);
      return `data:${safeMime};base64,${b64}`;
    } catch (err) {
      if (err instanceof Error && /empty \(0 bytes\)/i.test(err.message)) {
        throw err;
      }
      // Fall through to FileReader fallback
    }
  }

  // Strategy 2: FileReader fallback
  try {
    const dataUrl = await readViaFileReaderDataUrl(file);
    // Replace empty or generic data URL header with normalized MIME if needed
    if (dataUrl.startsWith('data:;base64,') || dataUrl.startsWith('data:application/octet-stream;base64,')) {
      const commaIdx = dataUrl.indexOf(',');
      return `data:${safeMime};base64,${dataUrl.slice(commaIdx + 1)}`;
    }
    return dataUrl;
  } catch {
    throw new Error(
      'Unable to open this file on your device. Try choosing a photo or video saved in your local Gallery or Downloads folder.',
    );
  }
}

/**
 * Safely reads a UTF-8 text file (such as a StereoLab JSON backup), stripping any BOM.
 */
export async function readFileAsTextSafe(file: Blob): Promise<string> {
  let raw = '';
  if (typeof file.text === 'function') {
    try {
      raw = await file.text();
    } catch {
      raw = await readViaFileReaderText(file);
    }
  } else {
    raw = await readViaFileReaderText(file);
  }
  return raw.replace(/^\uFEFF/, '').trim();
}
