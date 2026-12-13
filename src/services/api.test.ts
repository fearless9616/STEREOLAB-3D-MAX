import test from 'node:test';
import assert from 'node:assert/strict';
import { parseApiJsonResponse, postJsonApi } from './api';

test('parseApiJsonResponse parses valid JSON on HTTP 200', () => {
  const result = parseApiJsonResponse<{ iupacName: string }>(
    200,
    true,
    '{"iupacName":"Ethanol"}',
    'Structure scan',
  );
  assert.equal(result.iupacName, 'Ethanol');
});

test('parseApiJsonResponse reports actionable message on empty 404/405 static host response', () => {
  assert.throws(
    () => parseApiJsonResponse(405, false, '', 'Structure scan'),
    /requires the StereoLab 3D backend server/i,
  );
});

test('parseApiJsonResponse reports actionable message on empty 504 gateway timeout', () => {
  assert.throws(
    () => parseApiJsonResponse(504, false, '', 'Structure scan'),
    /timed out or is temporarily busy/i,
  );
});

test('parseApiJsonResponse catches HTML SPA fallback instead of throwing raw JSON error', () => {
  assert.throws(
    () =>
      parseApiJsonResponse(
        200,
        true,
        '<!doctype html><html><body>StereoLab</body></html>',
        'Structure scan',
      ),
    /reached a static page instead of the backend API/i,
  );
});

test('parseApiJsonResponse surfaces server JSON error message on 503', () => {
  assert.throws(
    () =>
      parseApiJsonResponse(
        503,
        false,
        '{"error":"AI vision service is experiencing a brief demand spike."}',
        'Structure scan',
      ),
    /brief demand spike/i,
  );
});

test('postJsonApi forwards custom headers and surfaces friendly timeout errors', async () => {
  const originalFetch = globalThis.fetch;
  try {
    let seenKey = '';
    globalThis.fetch = (async (_url: RequestInfo | URL, init?: RequestInit) => {
      seenKey = (init?.headers as Record<string, string>)['X-Gemini-Api-Key'] ?? '';
      return new Response(JSON.stringify({ answer: 'ok' }), { status: 200 });
    }) as typeof fetch;

    const mockHeaderToken = 'test-client-header-token-001';
    const ok = await postJsonApi<{ answer: string }>(
      '/api/gemini/tutor',
      { question: 'Why?' },
      'Tutor',
      { headers: { 'X-Gemini-Api-Key': mockHeaderToken }, timeoutMs: 5000 },
    );
    assert.equal(ok.answer, 'ok');
    assert.equal(seenKey, mockHeaderToken);

    globalThis.fetch = (async (_url: RequestInfo | URL, init?: RequestInit) => {
      return new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          const err = new Error('Aborted');
          err.name = 'AbortError';
          reject(err);
        });
      });
    }) as typeof fetch;

    await assert.rejects(
      () => postJsonApi('/api/gemini/tutor', { question: 'Why?' }, 'Tutor', { timeoutMs: 25 }),
      /timed out waiting for the server/i,
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});
