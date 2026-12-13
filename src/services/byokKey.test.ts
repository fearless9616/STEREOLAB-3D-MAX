import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeKeyFingerprint,
  isRecordFreshlyValidated,
  maskApiKey,
  validateGeminiApiKeyLive,
  validateGeminiKeyFormat,
} from './byokKey';
import {
  ByokRequiredError,
  hydrateGeneratedIsomers,
  isDirectByokFallbackableError,
  isStaticOrUnconfiguredBackendError,
  parseModelJson,
} from './geminiClient';

const SYNTH_PREFIX = ['AI', 'za'].join('');
const SYNTH_KEY_A = `${SYNTH_PREFIX}SyB1234567890abcdefghijklmnopqrstuvwx`;
const SYNTH_KEY_B = `${SYNTH_PREFIX}SyC1234567890abcdefghijklmnopqrstuvwy`;
const SYNTH_SK = ['sk', 'proj', '123456789012345678901234567890'].join('-');

test('validateGeminiKeyFormat accepts AIza, AQ. cloud keys, and cleans clipboard artifacts', () => {
  const validKey = `  ${SYNTH_KEY_A}  `;
  const res = validateGeminiKeyFormat(validKey);
  assert.equal(res.valid, true);
  assert.equal(res.cleaned, SYNTH_KEY_A);
  assert.equal(res.error, undefined);

  // Newer Google Cloud / Vertex Express Gemini API key starting with AQ.
  const aqKey = 'AQ.Ab8RN6L1234567890abcdefghijklmnopqrstuvwxyz_XYZ-99';
  const aqRes = validateGeminiKeyFormat(aqKey);
  assert.equal(aqRes.valid, true);
  assert.equal(aqRes.cleaned, aqKey);

  // Pasted with env var prefix, quotes, zero-width space, and mobile newline wrap
  const messy = `GEMINI_API_KEY="${SYNTH_PREFIX}SyB12345\n67890abcdefgh\u200Bijklmnopqrstuvwx"`;
  const messyRes = validateGeminiKeyFormat(messy);
  assert.equal(messyRes.valid, true);
  assert.equal(messyRes.cleaned, SYNTH_KEY_A);
});

test('validateGeminiKeyFormat rejects empty, OpenAI sk-, too-short, and space-containing keys', () => {
  assert.equal(validateGeminiKeyFormat('').valid, false);
  assert.equal(validateGeminiKeyFormat('   ').valid, false);
  const skRes = validateGeminiKeyFormat(SYNTH_SK);
  assert.equal(skRes.valid, false);
  assert.match(skRes.error ?? '', /OpenAI|Anthropic/i);
  assert.equal(validateGeminiKeyFormat(`${SYNTH_PREFIX}Short`).valid, false);
  assert.equal(
    validateGeminiKeyFormat(`${SYNTH_PREFIX}SyB12345 67890abcdefghijklmnopqrstuv`).valid,
    false,
  );
});

test('maskApiKey redacts middle characters while preserving recognizable prefix and suffix', () => {
  const masked = maskApiKey(SYNTH_KEY_A);
  assert.equal(masked, `${SYNTH_PREFIX}Sy••••••uvwx`);
  assert.equal(masked.includes('1234567890'), false);
});

test('computeKeyFingerprint produces deterministic hex digest that changes when key changes', () => {
  const fp1 = computeKeyFingerprint(SYNTH_KEY_A);
  const fp2 = computeKeyFingerprint(SYNTH_KEY_A);
  const fp3 = computeKeyFingerprint(SYNTH_KEY_B);
  assert.equal(fp1, fp2);
  assert.notEqual(fp1, fp3);
  assert.match(fp1, /^[0-9a-f]{8}$/);
});

test('isRecordFreshlyValidated enforces TTL and valid key format', () => {
  const key = SYNTH_KEY_A;
  const now = Date.parse('2026-12-12T12:00:00Z');
  const fresh = {
    apiKey: key,
    validated: true,
    validatedAt: '2026-12-12T10:00:00Z',
    fingerprint: computeKeyFingerprint(key),
  };
  assert.equal(isRecordFreshlyValidated(fresh, now), true);

  const stale = {
    ...fresh,
    validatedAt: '2026-12-11T10:00:00Z',
  };
  assert.equal(isRecordFreshlyValidated(stale, now), false);

  const unvalidated = { ...fresh, validated: false };
  assert.equal(isRecordFreshlyValidated(unvalidated, now), false);
});

test('validateGeminiApiKeyLive passes key via x-goog-api-key header (never URL) and handles 200 & 400', async () => {
  const testKey = SYNTH_KEY_A;
  let capturedUrl = '';
  let capturedHeader = '';

  const okFetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    capturedUrl = String(input);
    capturedHeader = (init?.headers as Record<string, string>)['x-goog-api-key'] ?? '';
    return new Response(JSON.stringify({ models: [{ name: 'models/gemini-2.5-flash' }] }), {
      status: 200,
    });
  }) as typeof fetch;

  const okRes = await validateGeminiApiKeyLive(testKey, okFetch);
  assert.equal(okRes.valid, true);
  assert.equal(okRes.status, 'valid');
  assert.equal(capturedHeader, testKey);
  assert.equal(capturedUrl.includes(testKey), false, 'API key must never appear in URL');

  const badFetch = (async () =>
    new Response(
      JSON.stringify({ error: { code: 400, message: 'API key not valid. Please pass a valid API key.' } }),
      { status: 400 },
    )) as typeof fetch;

  const badRes = await validateGeminiApiKeyLive(testKey, badFetch);
  assert.equal(badRes.valid, false);
  assert.equal(badRes.status, 'invalid');
  assert.match(badRes.message, /rejected/i);
});

test('isStaticOrUnconfiguredBackendError detects HTTP 405 static-host and missing server key errors', () => {
  assert.equal(
    isStaticOrUnconfiguredBackendError(
      'AI 3D Isomer generator requires the StereoLab 3D backend server (received empty HTTP 405).',
    ),
    true,
  );
  assert.equal(
    isStaticOrUnconfiguredBackendError(
      'Structure scan reached a static page instead of the backend API (HTTP 200).',
    ),
    true,
  );
  assert.equal(
    isStaticOrUnconfiguredBackendError('GEMINI_API_KEY is not configured.'),
    true,
  );
  assert.equal(isStaticOrUnconfiguredBackendError('Rate limit exceeded (429).'), false);
});

test('parseModelJson extracts JSON from fenced markdown blocks and prose wrappers', () => {
  const parsed = parseModelJson<{ ok: boolean }>('```json\n{"ok":true}\n```', 'object');
  assert.equal(parsed.ok, true);

  const list = parseModelJson<number[]>('Here is the list: [1, 2, 3] thanks!', 'array');
  assert.deepEqual(list, [1, 2, 3]);
});

test('hydrateGeneratedIsomers converts raw Gemini atoms/bonds into centered Molecule3D objects', () => {
  const hydrated = hydrateGeneratedIsomers([
    {
      iupacName: 'Butan-1-ol',
      commonName: 'n-Butyl alcohol',
      category: 'Functional Isomer',
      keyDifference: 'Primary alcohol with hydrogen bonding',
      atoms: [
        { id: 0, element: 'C', x: 10, y: 0, z: 0 },
        { id: 1, element: 'O', x: 11.43, y: 0, z: 0 },
        { id: 2, element: 'H', x: 12.1, y: 0.7, z: 0 },
      ],
      bonds: [
        { fromId: 0, toId: 1, order: 1 },
        { fromId: 1, toId: 2, order: 1 },
        { fromId: 0, toId: 99, order: 1 }, // invalid atom ID should be stripped
      ],
    },
  ]);

  assert.equal(hydrated.length, 1);
  assert.equal(hydrated[0].iupacName, 'Butan-1-ol');
  assert.equal(hydrated[0].molecule.atoms.length, 3);
  assert.equal(hydrated[0].molecule.bonds.length, 2);
  assert.equal(hydrated[0].molecule.source, 'ISOMER');
  assert.ok(Math.abs(hydrated[0].molecule.atoms[0].x) < 5, 'atoms should be centered near origin');
});

test('isDirectByokFallbackableError falls back to server proxy on network/timeout/referrer errors, not invalid keys', () => {
  assert.equal(
    isDirectByokFallbackableError(
      new Error('Could not reach Google Gemini API. Check your internet connection and try again.'),
    ),
    true,
  );
  assert.equal(
    isDirectByokFallbackableError(new Error('Google Gemini API request timed out. Please retry.')),
    true,
  );
  assert.equal(
    isDirectByokFallbackableError(new Error('Requests from referer https://app.example are blocked.')),
    true,
  );
  assert.equal(
    isDirectByokFallbackableError(
      new ByokRequiredError('BYOK_VALIDATION_FAILED', 'Your Gemini API key was rejected.'),
    ),
    false,
  );
  assert.equal(
    isDirectByokFallbackableError(new Error('Gemini API rate limit reached on your API key.')),
    false,
  );
});
