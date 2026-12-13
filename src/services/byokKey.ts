/**
 * Bring Your Own Key (BYOK) Gemini API key sanitization, format validation,
 * storage, and live verification helper.
 *
 * Security notes:
 * - Stored exclusively in browser localStorage under an app-scoped key.
 * - Never logged to console or appended to URL query parameters.
 * - Transmitted only via HTTPS headers (`x-goog-api-key` / `X-Gemini-Api-Key`).
 */

export const BYOK_STORAGE_KEY = 'stereolab_gemini_byok_v1';
export const BYOK_CHANGE_EVENT = 'stereolab:byok-changed';

export interface StoredByokRecord {
  apiKey: string;
  validated: boolean;
  validatedAt: string | null;
  fingerprint: string;
}

export interface KeyFormatValidationResult {
  valid: boolean;
  cleaned: string;
  error?: string;
}

export interface LiveKeyValidationResult {
  valid: boolean;
  status: 'valid' | 'format_error' | 'invalid' | 'quota' | 'network';
  message: string;
}

// Safe printable ASCII token for HTTP headers (no whitespace or control chars).
// Supports classic Google AI Studio keys (`AIza...`), newer Google Cloud / Vertex
// Express keys (`AQ....`), and any future Google API key format.
const SAFE_HEADER_KEY_REGEX = /^[\x21-\x7E]{20,256}$/;

/**
 * Cleans common copy/paste artifacts from mobile or desktop clipboards:
 * - zero-width / BOM Unicode characters & non-breaking spaces
 * - env variable assignments (e.g. `GEMINI_API_KEY=...`, `export GOOGLE_API_KEY=...`)
 * - `Bearer ` prefix
 * - surrounding single quotes, double quotes, or backticks
 * - accidental line breaks when copying across wrapped lines on mobile
 */
export function sanitizeGeminiApiKey(raw: string): string {
  if (typeof raw !== 'string') return '';

  let cleaned = raw
    // Remove invisible zero-width chars & BOM often inserted by mobile browsers/chat apps
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    // Replace non-breaking spaces with regular spaces so trimming catches them
    .replace(/\u00A0/g, ' ')
    .trim();

  // Strip accidental env-var prefixes such as `GEMINI_API_KEY=...` or `export API_KEY=...`
  cleaned = cleaned.replace(
    /^(?:export\s+)?(?:GEMINI_API_KEY|GOOGLE_API_KEY|GOOGLE_GENAI_API_KEY|API_KEY)\s*=\s*/i,
    '',
  );

  // Strip accidental `Bearer ` header prefix
  cleaned = cleaned.replace(/^Bearer\s+/i, '').trim();

  // Strip matching surrounding quotes or backticks (up to twice for nested quoting)
  for (let i = 0; i < 2; i++) {
    if (
      (cleaned.startsWith('"') && cleaned.endsWith('"')) ||
      (cleaned.startsWith("'") && cleaned.endsWith("'")) ||
      (cleaned.startsWith('`') && cleaned.endsWith('`'))
    ) {
      cleaned = cleaned.slice(1, -1).trim();
    }
  }

  // Collapse line breaks only (mobile text-selection wrapping), while preserving
  // internal spaces so accidental pasted sentences are still caught.
  cleaned = cleaned.replace(/[\r\n]+/g, '').trim();

  return cleaned;
}

/**
 * Pure, deterministic pre-flight validation for a user-supplied Gemini API key.
 * Intentionally avoids brittle prefix regexes (`^AIza...`) so all valid Google AI Studio
 * and Google Cloud Gemini key formats proceed to authoritative live verification.
 */
export function validateGeminiKeyFormat(raw: string): KeyFormatValidationResult {
  const cleaned = sanitizeGeminiApiKey(raw);
  if (!cleaned) {
    return {
      valid: false,
      cleaned: '',
      error: 'Enter your Gemini API key from Google AI Studio before running AI tools.',
    };
  }
  if (/\s/.test(cleaned)) {
    return {
      valid: false,
      cleaned,
      error:
        'API key cannot contain spaces. Copy only the key token from Google AI Studio without extra words.',
    };
  }
  if (/^sk-(?:proj-|ant-|live-|test-)?[A-Za-z0-9_-]{16,}$/.test(cleaned)) {
    return {
      valid: false,
      cleaned,
      error:
        'That looks like an OpenAI or Anthropic key ("sk-..."). Please paste a Google AI Studio Gemini API key instead.',
    };
  }
  if (cleaned.length < 20) {
    return {
      valid: false,
      cleaned,
      error:
        'This API key looks incomplete (too short). Make sure you copied the entire key from Google AI Studio.',
    };
  }
  if (!SAFE_HEADER_KEY_REGEX.test(cleaned)) {
    return {
      valid: false,
      cleaned,
      error:
        'API key contains unsupported special characters. Copy the plain key directly from Google AI Studio.',
    };
  }
  return { valid: true, cleaned };
}

/**
 * Masks an API key for safe display in UI readouts (never exposes full secret).
 */
export function maskApiKey(key: string): string {
  const cleaned = sanitizeGeminiApiKey(key);
  if (cleaned.length <= 10) return '••••••••';
  return `${cleaned.slice(0, 6)}••••••${cleaned.slice(-4)}`;
}

/**
 * Non-reversible lightweight FNV-1a fingerprint to detect if a stored key changed
 * since its last live validation without duplicating the raw key.
 */
export function computeKeyFingerprint(key: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < key.length; i++) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function emitByokChanged(): void {
  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(new CustomEvent(BYOK_CHANGE_EVENT));
  }
}

export function readStoredByokRecord(): StoredByokRecord | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(BYOK_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredByokRecord>;
    if (typeof parsed?.apiKey !== 'string' || !parsed.apiKey.trim()) {
      return null;
    }
    const apiKey = sanitizeGeminiApiKey(parsed.apiKey);
    if (!apiKey) return null;
    const expectedFp = computeKeyFingerprint(apiKey);
    const validated = Boolean(parsed.validated) && parsed.fingerprint === expectedFp;
    return {
      apiKey,
      validated,
      validatedAt: validated && typeof parsed.validatedAt === 'string' ? parsed.validatedAt : null,
      fingerprint: expectedFp,
    };
  } catch {
    return null;
  }
}

export function saveStoredByokRecord(apiKey: string, validated: boolean): StoredByokRecord {
  const cleaned = sanitizeGeminiApiKey(apiKey);
  const record: StoredByokRecord = {
    apiKey: cleaned,
    validated,
    validatedAt: validated ? new Date().toISOString() : null,
    fingerprint: computeKeyFingerprint(cleaned),
  };
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(BYOK_STORAGE_KEY, JSON.stringify(record));
  }
  emitByokChanged();
  return record;
}

export function clearStoredByokRecord(): void {
  if (typeof localStorage !== 'undefined') {
    localStorage.removeItem(BYOK_STORAGE_KEY);
  }
  emitByokChanged();
}

export function subscribeByokKeyChange(listener: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handleStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === BYOK_STORAGE_KEY) {
      listener();
    }
  };
  window.addEventListener(BYOK_CHANGE_EVENT, listener);
  window.addEventListener('storage', handleStorage);
  return () => {
    window.removeEventListener(BYOK_CHANGE_EVENT, listener);
    window.removeEventListener('storage', handleStorage);
  };
}

/**
 * Checks whether a stored BYOK key was already validated recently (within 12 hours).
 */
export function isRecordFreshlyValidated(
  record: StoredByokRecord | null,
  nowMs: number = Date.now(),
  ttlMs: number = 12 * 60 * 60 * 1000,
): boolean {
  if (!record || !record.validated || !record.validatedAt) return false;
  const format = validateGeminiKeyFormat(record.apiKey);
  if (!format.valid) return false;
  const ts = Date.parse(record.validatedAt);
  if (!Number.isFinite(ts)) return false;
  return nowMs - ts >= 0 && nowMs - ts <= ttlMs;
}

function extractGoogleErrorReason(rawBody: string): string | null {
  try {
    const parsed = JSON.parse(rawBody);
    const msg = parsed?.error?.message;
    return typeof msg === 'string' && msg.trim() ? msg.trim() : null;
  } catch {
    return null;
  }
}

/**
 * Validates a Gemini API key live using Google's lightweight models list endpoint
 * with the key passed strictly in the `x-goog-api-key` HTTPS header (never in URL).
 * Falls back to `/api/gemini/validate-key` if direct browser access is blocked or
 * if Google reports a referrer restriction on client-side calls.
 */
export async function validateGeminiApiKeyLive(
  rawKey: string,
  fetchImpl: typeof fetch = fetch,
): Promise<LiveKeyValidationResult> {
  const format = validateGeminiKeyFormat(rawKey);
  if (!format.valid) {
    return {
      valid: false,
      status: 'format_error',
      message: format.error || 'Invalid Gemini API key format.',
    };
  }

  const fetchWithTimeout = async (url: string, init: RequestInit): Promise<Response> => {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 12_000) : null;
    try {
      return await fetchImpl(url, {
        ...init,
        ...(controller ? { signal: controller.signal } : {}),
      });
    } finally {
      if (timer) clearTimeout(timer);
    }
  };

  let directRejectionMessage: string | null = null;

  // 1. Direct HTTPS verification against Google Gemini API (works on static hosts like *.workers.dev)
  try {
    const directRes = await fetchWithTimeout(
      'https://generativelanguage.googleapis.com/v1beta/models?pageSize=1',
      {
        method: 'GET',
        headers: {
          'x-goog-api-key': format.cleaned,
          Accept: 'application/json',
        },
      },
    );

    if (directRes.ok) {
      return {
        valid: true,
        status: 'valid',
        message: 'Gemini API key verified and ready for AI stereochemistry and camera scans.',
      };
    }

    const bodyText = await directRes.text();
    const googleReason = extractGoogleErrorReason(bodyText);

    if (directRes.status === 429) {
      return {
        valid: true,
        status: 'quota',
        message:
          'API key is valid, though Google Gemini currently reports a rate limit or quota cap.',
      };
    }

    if (directRes.status === 400 || directRes.status === 401 || directRes.status === 403) {
      if (googleReason && /HTTP_REFERRER|referer|referrer/i.test(googleReason)) {
        directRejectionMessage =
          'This key has an HTTP referrer restriction in Google Cloud Console. Either allow this site URL or remove referrer restrictions on the key.';
      } else if (googleReason && /API_KEY_SERVICE_BLOCKED|not been used|disabled/i.test(googleReason)) {
        directRejectionMessage =
          'Generative Language API is disabled for this key’s Google Cloud project. Enable "Generative Language API" or create a fresh key in Google AI Studio.';
      } else if (googleReason) {
        directRejectionMessage = `Gemini rejected this key: ${googleReason}`;
      } else {
        directRejectionMessage =
          'Gemini rejected this API key. Make sure it was created at aistudio.google.com/apikey and is active.';
      }
      // If referrer-restricted, also try server-side check before giving up
      if (!/referrer|referer/i.test(googleReason ?? '')) {
        return {
          valid: false,
          status: 'invalid',
          message: directRejectionMessage,
        };
      }
    }
  } catch {
    // Fall through to optional server validation endpoint if direct browser call is blocked
  }

  // 2. Fallback: verify via full-stack backend if available
  try {
    const serverRes = await fetchWithTimeout('/api/gemini/validate-key', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'X-Gemini-Api-Key': format.cleaned,
      },
      body: '{}',
    });
    const text = await serverRes.text();
    if (text.trim() && !/^<(?:!doctype|html)\b/i.test(text.trim())) {
      const parsed = JSON.parse(text) as Partial<LiveKeyValidationResult>;
      if (typeof parsed.valid === 'boolean' && typeof parsed.message === 'string') {
        return {
          valid: parsed.valid,
          status: parsed.status ?? (parsed.valid ? 'valid' : 'invalid'),
          message: parsed.message,
        };
      }
    }
  } catch {
    // ignore fallback failure
  }

  if (directRejectionMessage) {
    return {
      valid: false,
      status: 'invalid',
      message: directRejectionMessage,
    };
  }

  return {
    valid: false,
    status: 'network',
    message:
      'Could not reach Google Gemini to verify this key. Check your internet connection and try again.',
  };
}
