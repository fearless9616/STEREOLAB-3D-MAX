import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PRIMARY_MODEL = 'gemini-4-hydrogen';
const FALLBACK_MODEL = 'gemini-3.5-flash-lite';
const BYOK_PUBLIC_FALLBACK_MODELS = ['gemini-2.5-flash', 'gemini-2.5-flash-lite'] as const;

const GEMINI_BYOK_PATTERN = /^[\x21-\x7E]{20,256}$/;

function sanitizeHeaderKey(raw: string): string {
  let cleaned = raw
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/\u00A0/g, ' ')
    .trim();
  cleaned = cleaned.replace(
    /^(?:export\s+)?(?:GEMINI_API_KEY|GOOGLE_API_KEY|GOOGLE_GENAI_API_KEY|API_KEY)\s*=\s*/i,
    '',
  );
  cleaned = cleaned.replace(/^Bearer\s+/i, '').trim();
  if (
    (cleaned.startsWith('"') && cleaned.endsWith('"')) ||
    (cleaned.startsWith("'") && cleaned.endsWith("'")) ||
    (cleaned.startsWith('`') && cleaned.endsWith('`'))
  ) {
    cleaned = cleaned.slice(1, -1).trim();
  }
  return cleaned.replace(/[\r\n]+/g, '').trim();
}

function extractByokHeader(req?: Request): string | null {
  const raw = req?.header('x-gemini-api-key');
  if (typeof raw !== 'string') return null;
  const trimmed = sanitizeHeaderKey(raw);
  if (!trimmed) return null;
  if (!GEMINI_BYOK_PATTERN.test(trimmed)) {
    throw new Error('API_KEY_INVALID: Provided Gemini API key format is invalid.');
  }
  return trimmed;
}

function getGeminiClient(req?: Request): { ai: GoogleGenAI; isByok: boolean } {
  const byokKey = extractByokHeader(req);
  const apiKey = byokKey || process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Add your Gemini API key in Settings or check your Settings > Secrets panel.',
    );
  }
  return {
    isByok: Boolean(byokKey),
    ai: new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    }),
  };
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return new Promise<T>((resolve, reject) => {
    timer = setTimeout(() => {
      reject(new Error(`ETIMEDOUT: ${label} timed out after ${Math.round(timeoutMs / 1000)}s.`));
    }, timeoutMs);
    promise.then(
      (value) => {
        if (timer) clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        if (timer) clearTimeout(timer);
        reject(err);
      },
    );
  });
}

function isTransientGeminiError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error ?? '');
  return /\b(503|502|504|429)\b|UNAVAILABLE|RESOURCE_EXHAUSTED|high demand|overloaded|ETIMEDOUT|ECONNRESET|timed out|fetch failed|AbortError/i.test(
    msg,
  );
}

function isModelAccessFallbackError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error ?? '');
  if (/API_KEY_INVALID|API key not valid|API key expired|invalid api key|unregistered callers/i.test(msg)) {
    return false;
  }
  return /\b(404|403|400)\b|NOT_FOUND|not found|not supported|PERMISSION_DENIED/i.test(msg);
}

function extractReadableErrorMessage(
  error: unknown,
  isByok = false,
): { status: number; message: string } {
  const raw = error instanceof Error ? error.message : String(error ?? 'Unexpected error calling Gemini API.');
  let readable = raw;
  let code = 500;

  // Unwrap nested JSON error messages thrown by @google/genai
  const jsonStart = raw.indexOf('{');
  if (jsonStart !== -1) {
    try {
      const parsed = JSON.parse(raw.slice(jsonStart));
      const inner = parsed?.error ?? parsed;
      if (typeof inner?.message === 'string' && inner.message.trim()) {
        readable = inner.message.trim();
      }
      if (typeof inner?.code === 'number') {
        code = inner.code;
      }
    } catch {
      // keep raw string
    }
  }

  if (/GEMINI_API_KEY|API_KEY_INVALID|API key not valid|PERMISSION_DENIED/i.test(raw)) {
    return {
      status: 400,
      message: isByok
        ? `Your Gemini API key was rejected (${readable}). Verify or update it in Settings.`
        : 'Gemini API key is missing or invalid. Please check your Settings > Secrets panel.',
    };
  }
  if (code === 429 || /RESOURCE_EXHAUSTED|quota/i.test(raw)) {
    return {
      status: 429,
      message: 'Gemini API rate limit reached. Please wait a few seconds and try again.',
    };
  }
  if (code === 504 || /ETIMEDOUT|timed out/i.test(raw)) {
    return {
      status: 504,
      message: 'AI service took too long to respond. Please tap Retry.',
    };
  }
  if (code === 503 || /UNAVAILABLE|high demand|overloaded/i.test(raw)) {
    return {
      status: 503,
      message: 'AI vision service is experiencing a brief demand spike. Please tap Retry in a moment.',
    };
  }
  return {
    status: code >= 400 && code < 600 ? code : 500,
    message: readable,
  };
}

function stripJsonFences(text: string): string {
  const trimmed = text.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenced ? fenced[1].trim() : trimmed;
}

function parseModelJson<T>(rawText: string | undefined, expected: 'object' | 'array'): T {
  const cleaned = stripJsonFences(rawText ?? '');
  if (!cleaned) {
    throw new Error('The AI model returned an empty response. Please try again.');
  }
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    // Attempt to locate outermost JSON object/array if model added extra prose
    const openChar = expected === 'array' ? '[' : '{';
    const closeChar = expected === 'array' ? ']' : '}';
    const start = cleaned.indexOf(openChar);
    const end = cleaned.lastIndexOf(closeChar);
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1)) as T;
    }
    throw new Error('The AI model returned malformed JSON. Please retry the scan.');
  }
}

async function generateContentWithRetry(
  ai: GoogleGenAI,
  params: {
    contents: any;
    config?: Record<string, any>;
    useLowThinking?: boolean;
    isByok?: boolean;
    primaryTimeoutMs?: number;
    fallbackTimeoutMs?: number;
  },
) {
  const primaryTimeoutMs = params.primaryTimeoutMs ?? 20_000;
  const fallbackTimeoutMs = params.fallbackTimeoutMs ?? 24_000;
  const primaryConfig = {
    ...(params.config ?? {}),
    ...(params.useLowThinking
      ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
      : {}),
  };

  let lastError: unknown = null;
  const primaryDelaysMs = [0, 400];

  for (let attempt = 0; attempt < primaryDelaysMs.length; attempt++) {
    if (primaryDelaysMs[attempt] > 0) {
      await new Promise((r) => setTimeout(r, primaryDelaysMs[attempt]));
    }
    try {
      return await withTimeout(
        ai.models.generateContent({
          model: PRIMARY_MODEL,
          contents: params.contents,
          config: primaryConfig,
        }),
        primaryTimeoutMs,
        PRIMARY_MODEL,
      );
    } catch (err) {
      lastError = err;
      if (isModelAccessFallbackError(err)) {
        break;
      }
      if (!isTransientGeminiError(err)) {
        throw err;
      }
      // If primary timed out, immediately fail over to fast fallback model instead of waiting again
      if (/ETIMEDOUT|timed out/i.test(err instanceof Error ? err.message : String(err ?? ''))) {
        break;
      }
    }
  }

  // Fallback chain: always try FALLBACK_MODEL first; if user passed an external BYOK key
  // that lacks preview alias access, also fall back through standard public Gemini 2.5 models.
  const fallbackModels: string[] = params.isByok
    ? [FALLBACK_MODEL, ...BYOK_PUBLIC_FALLBACK_MODELS]
    : [FALLBACK_MODEL];

  for (const model of fallbackModels) {
    const delaysMs = model === FALLBACK_MODEL ? [0, 500] : [0];
    for (let attempt = 0; attempt < delaysMs.length; attempt++) {
      if (delaysMs[attempt] > 0) {
        await new Promise((r) => setTimeout(r, delaysMs[attempt]));
      }
      try {
        return await withTimeout(
          ai.models.generateContent({
            model,
            contents: params.contents,
            config: params.config ?? {},
          }),
          fallbackTimeoutMs,
          model,
        );
      } catch (fallbackErr) {
        lastError = fallbackErr;
        if (isModelAccessFallbackError(fallbackErr)) {
          break;
        }
        if (!isTransientGeminiError(fallbackErr)) {
          throw fallbackErr;
        }
      }
    }
  }

  throw lastError;
}

function handleGeminiRouteError(
  res: Response,
  error: unknown,
  context: string,
  isByok = false,
) {
  const { status, message } = extractReadableErrorMessage(error, isByok);
  const safeMsg = message
    .replace(/AIza[0-9A-Za-z_-]{10,}/g, '[REDACTED_KEY]')
    .replace(/AQ\.[0-9A-Za-z._-]{10,}/g, '[REDACTED_KEY]');
  console.error(`[StereoLab API] ${context} failed (HTTP ${status}):`, safeMsg);
  res.status(status).json({ error: safeMsg });
}

const app = express();
app.use(express.json({ limit: '30mb' }));

// Health check
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', service: 'StereoLab 3D' });
});

// 0. Live BYOK Gemini API Key Validation (key sent via header only, never logged)
app.post('/api/gemini/validate-key', async (req: Request, res: Response) => {
  const raw = req.header('x-gemini-api-key');
  const trimmed = typeof raw === 'string' ? sanitizeHeaderKey(raw) : '';
  if (!trimmed || !GEMINI_BYOK_PATTERN.test(trimmed)) {
    res.status(400).json({
      valid: false,
      status: 'format_error',
      message: 'API key appears incomplete or contains spaces. Copy the full key directly from Google AI Studio.',
    });
    return;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12_000);
  try {
    const check = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models?pageSize=1',
      {
        method: 'GET',
        headers: {
          'x-goog-api-key': trimmed,
          Accept: 'application/json',
        },
        signal: controller.signal,
      },
    );
    clearTimeout(timer);
    if (check.ok) {
      res.json({
        valid: true,
        status: 'valid',
        message: 'Gemini API key verified and ready for AI stereochemistry and camera scans.',
      });
      return;
    }
    if (check.status === 429) {
      res.json({
        valid: true,
        status: 'quota',
        message: 'API key is valid, though Google Gemini currently reports a quota or rate limit.',
      });
      return;
    }
    const errBody = await check.text();
    let reason = '';
    try {
      const parsed = JSON.parse(errBody);
      if (typeof parsed?.error?.message === 'string') reason = parsed.error.message.trim();
    } catch {
      // ignore
    }
    res.status(400).json({
      valid: false,
      status: 'invalid',
      message: reason
        ? `Gemini rejected this key: ${reason}`
        : 'Gemini rejected this API key. Check that the key is active in Google AI Studio.',
    });
  } catch {
    clearTimeout(timer);
    res.status(503).json({
      valid: false,
      status: 'network',
      message: 'Could not reach Google Gemini to verify this key right now.',
    });
  }
});

// 1. Deep Gemini Stereochemistry Analyzer
app.post('/api/gemini/analyze-stereo', async (req: Request, res: Response) => {
  try {
    const bodySource =
      req.body && typeof req.body.molecule === 'object' && req.body.molecule !== null
        ? req.body.molecule
        : (req.body ?? {});
    const { atoms, bonds, formula, currentName, commonName, iupacName } = bodySource;
    if (!Array.isArray(atoms) || atoms.length === 0 || !Array.isArray(bonds)) {
      res.status(400).json({ error: 'Valid atoms[] and bonds[] arrays are required.' });
      return;
    }

    const { ai, isByok } = getGeminiClient(req);
    const resolvedHintName =
      typeof currentName === 'string' && currentName.trim()
        ? currentName
        : typeof commonName === 'string' && commonName.trim()
          ? commonName
          : typeof iupacName === 'string'
            ? iupacName
            : '';
    const compactGraph = {
      formula: typeof formula === 'string' ? formula : '',
      hintName: resolvedHintName,
      atoms: atoms.slice(0, 120).map((a: Record<string, unknown>) => ({
        id: a.id,
        el: a.element,
        x: Number(Number(a.x ?? 0).toFixed(3)),
        y: Number(Number(a.y ?? 0).toFixed(3)),
        z: Number(Number(a.z ?? 0).toFixed(3)),
        hyb: a.hybridization,
      })),
      bonds: bonds.slice(0, 180).map((b: Record<string, unknown>) => ({
        from: b.fromId,
        to: b.toId,
        order: b.order,
        stereo: b.stereo,
      })),
    };

    const prompt = `You are a JEE Advanced Organic Chemistry & Stereochemistry Professor.
Analyze this 3D molecular graph carefully using Cahn-Ingold-Prelog (CIP) priority rules, 3D Cartesian coordinates, symmetry elements, and IUPAC nomenclature:
${JSON.stringify(compactGraph)}

Determine:
1. Authoritative IUPAC Name (with R/S and E/Z locants where applicable) and Common Name.
2. Optical Activity classification: strictly one of "Optically Active", "Optically Inactive (Meso)", or "Achiral".
3. Total possible stereoisomers count (integer >= 1).
4. Each chiral center with its atomIndex (matching atom.id), R or S configuration, and ordered CIP priority groups from 1 (highest) to 4 (lowest).
5. Geometric isomerism status (hasGeometricIsomerism, configuration such as "E", "Z", "Cis", "Trans", or "None", and a concise plane explanation).
6. Present symmetry elements (e.g., "Plane of symmetry (σ)", "Center of inversion (i)", "C2 axis of symmetry", or ["None (C1 asymmetric)"]).
7. A high-yield JEE Advanced insight on optical rotation, dipole moment, melting/boiling point, or stereoselective reactivity.`;

    const response = await generateContentWithRetry(ai, {
      contents: prompt,
      useLowThinking: true,
      isByok,
      primaryTimeoutMs: 22_000,
      fallbackTimeoutMs: 24_000,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            iupacName: { type: Type.STRING },
            commonName: { type: Type.STRING },
            opticalActivity: { type: Type.STRING },
            totalStereoisomers: { type: Type.INTEGER },
            chiralCenters: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  atomIndex: { type: Type.INTEGER },
                  configuration: { type: Type.STRING },
                  priorities: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                },
                required: ['atomIndex', 'configuration', 'priorities'],
              },
            },
            geometricInfo: {
              type: Type.OBJECT,
              properties: {
                hasGeometricIsomerism: { type: Type.BOOLEAN },
                configuration: { type: Type.STRING },
                planeExplanation: { type: Type.STRING },
              },
              required: ['hasGeometricIsomerism', 'configuration', 'planeExplanation'],
            },
            symmetryElements: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            jeeInsight: { type: Type.STRING },
          },
          required: [
            'iupacName',
            'commonName',
            'opticalActivity',
            'totalStereoisomers',
            'chiralCenters',
            'geometricInfo',
            'symmetryElements',
            'jeeInsight',
          ],
        },
      },
    });

    const parsed = parseModelJson<Record<string, unknown>>(response.text, 'object');
    res.json(parsed);
  } catch (error) {
    handleGeminiRouteError(res, error, 'analyze-stereo', Boolean(req.header('x-gemini-api-key')));
  }
});

// 2. AI Dynamic Isomer Generator
app.post('/api/gemini/generate-isomers', async (req: Request, res: Response) => {
  try {
    const bodySource =
      req.body && typeof req.body.molecule === 'object' && req.body.molecule !== null
        ? req.body.molecule
        : (req.body ?? {});
    const { formula, iupacName, commonName } = bodySource;
    if (typeof formula !== 'string' || !formula.trim()) {
      res.status(400).json({ error: 'A valid molecular formula is required.' });
      return;
    }

    const { ai, isByok } = getGeminiClient(req);
    const prompt = `You are a JEE Advanced Organic Chemistry expert.
Generate up to 6 distinct, chemically valid isomers covering ALL major applicable stereoisomers (Enantiomer, Diastereomer, E/Z Geometric, Meso Compound, Conformer) and structural isomers (Chain Isomer, Position Isomer, Functional Isomer, Tautomer, Metamer) for:
- IUPAC Name: ${iupacName || 'Unknown'}
- Common Name: ${commonName || 'Unknown'}
- Molecular Formula: ${formula}

For EVERY isomer, provide realistic 3D Cartesian coordinates in Angstroms (C-C ~1.54 Å, C=C ~1.34 Å, C-H ~1.09 Å, C-O ~1.43 Å, tetrahedral 109.5° or trigonal planar 120°), with integer atom IDs starting at 0, valid valence bonds, exact formula matching "${formula}", category from ["Enantiomer", "Diastereomer", "E/Z Geometric", "Meso Compound", "Chain Isomer", "Position Isomer", "Functional Isomer", "Metamer", "Tautomer", "Conformer"], and a concise keyDifference note explaining the structural/stereochemical difference and physical property impact (dipole, BP/MP, optical rotation).`;

    const response = await generateContentWithRetry(ai, {
      contents: prompt,
      useLowThinking: true,
      isByok,
      primaryTimeoutMs: 28_000,
      fallbackTimeoutMs: 28_000,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              iupacName: { type: Type.STRING },
              commonName: { type: Type.STRING },
              category: { type: Type.STRING },
              keyDifference: { type: Type.STRING },
              opticalActivityHint: { type: Type.STRING },
              atoms: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.INTEGER },
                    element: { type: Type.STRING },
                    x: { type: Type.NUMBER },
                    y: { type: Type.NUMBER },
                    z: { type: Type.NUMBER },
                  },
                  required: ['id', 'element', 'x', 'y', 'z'],
                },
              },
              bonds: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    fromId: { type: Type.INTEGER },
                    toId: { type: Type.INTEGER },
                    order: { type: Type.INTEGER },
                  },
                  required: ['fromId', 'toId', 'order'],
                },
              },
            },
            required: [
              'iupacName',
              'commonName',
              'category',
              'keyDifference',
              'atoms',
              'bonds',
            ],
          },
        },
      },
    });

    const parsed = parseModelJson<unknown[]>(response.text, 'array');
    res.json({ isomers: parsed });
  } catch (error) {
    handleGeminiRouteError(res, error, 'generate-isomers', Boolean(req.header('x-gemini-api-key')));
  }
});

// 3. Gemini Vision Camera & Photo Structure Scanner
app.post('/api/gemini/scan-structure', async (req: Request, res: Response) => {
  try {
    const { imageData, mimeType } = req.body ?? {};
    if (typeof imageData !== 'string' || imageData.length < 32) {
      res.status(400).json({ error: 'A valid base64 image payload is required.' });
      return;
    }
    const cleanBase64 = imageData.includes(',')
      ? imageData.split(',')[1]
      : imageData;
    const safeMime =
      typeof mimeType === 'string' && /^image\/(jpeg|png|webp)$/.test(mimeType)
        ? mimeType
        : 'image/jpeg';

    const { ai, isByok } = getGeminiClient(req);
    const prompt = `You are StereoLab 3D's multimodal organic chemistry structure scanner for JEE Advanced students.
Inspect the provided image (which may be a textbook chemical diagram, handwritten bond-line structure, Fischer/wedge-dash projection, or ball-and-stick photo).

Identify the chemical compound and reconstruct a clean, chemically accurate 3D molecular graph (atoms with integer ids starting from 0 and realistic 3D VSEPR coordinates in Angstroms centered around origin, plus explicit hydrogens and bonds with orders 1, 2, or 3).
Also provide:
- iupacName, commonName, formula
- hybridizationSummary (breakdown of sp3/sp2/sp atoms, bond angles, and molecular planes)
- stereochemistrySummary (chiral centers, CIP R/S, E/Z cis-trans, symmetry planes, optical activity)
- propertiesSummary (polarity, dipole, H-bonding, acidity/basicity, stability)
- possibleIsomers (3 to 5 key possible structural isomers and stereoisomers with name, type, and brief note)
- reactionPathways (4 to 6 key Class 11 & 12 JEE Organic Chemistry reactions with name, reagents, product, and mechanismNote explaining WHY the mechanism proceeds that way).`;

    const response = await generateContentWithRetry(ai, {
      useLowThinking: true,
      isByok,
      primaryTimeoutMs: 30_000,
      fallbackTimeoutMs: 30_000,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: safeMime,
              data: cleanBase64,
            },
          },
          { text: prompt },
        ],
      },
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            iupacName: { type: Type.STRING },
            commonName: { type: Type.STRING },
            formula: { type: Type.STRING },
            hybridizationSummary: { type: Type.STRING },
            stereochemistrySummary: { type: Type.STRING },
            propertiesSummary: { type: Type.STRING },
            possibleIsomers: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  type: { type: Type.STRING },
                  note: { type: Type.STRING },
                },
                required: ['name', 'type', 'note'],
              },
            },
            reactionPathways: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  reagents: { type: Type.STRING },
                  product: { type: Type.STRING },
                  mechanismNote: { type: Type.STRING },
                },
                required: ['name', 'reagents', 'product', 'mechanismNote'],
              },
            },
            atoms: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.INTEGER },
                  element: { type: Type.STRING },
                  x: { type: Type.NUMBER },
                  y: { type: Type.NUMBER },
                  z: { type: Type.NUMBER },
                },
                required: ['id', 'element', 'x', 'y', 'z'],
              },
            },
            bonds: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  fromId: { type: Type.INTEGER },
                  toId: { type: Type.INTEGER },
                  order: { type: Type.INTEGER },
                },
                required: ['fromId', 'toId', 'order'],
              },
            },
          },
          required: [
            'iupacName',
            'commonName',
            'formula',
            'hybridizationSummary',
            'stereochemistrySummary',
            'propertiesSummary',
            'possibleIsomers',
            'reactionPathways',
            'atoms',
            'bonds',
          ],
        },
      },
    });

    const parsed = parseModelJson<Record<string, unknown>>(response.text, 'object');
    res.json(parsed);
  } catch (error) {
    handleGeminiRouteError(res, error, 'scan-structure', Boolean(req.header('x-gemini-api-key')));
  }
});

// 4. JEE Stereochemistry AI Study Tutor (Contextual Q&A on active molecule)
app.post('/api/gemini/tutor', async (req: Request, res: Response) => {
  try {
    const { question, moleculeContext, topicTitle } = req.body ?? {};
    if (typeof question !== 'string' || !question.trim()) {
      res.status(400).json({ error: 'Please enter a chemistry question.' });
      return;
    }

    const { ai, isByok } = getGeminiClient(req);
    const contextHeader =
      typeof topicTitle === 'string' && topicTitle.trim()
        ? `Topic: ${topicTitle.trim()}\nActive Context: ${JSON.stringify(moleculeContext ?? {})}`
        : `Active Molecule Context: ${JSON.stringify(moleculeContext ?? {})}`;
    const response = await generateContentWithRetry(ai, {
      useLowThinking: true,
      isByok,
      primaryTimeoutMs: 18_000,
      fallbackTimeoutMs: 20_000,
      contents: `${contextHeader}\n\nStudent Question: ${question.trim()}`,
      config: {
        systemInstruction:
          'You are an expert JEE Advanced Organic & Inorganic Chemistry tutor inside StereoLab 3D. Answer concisely in clear, structured plain text with exact IUPAC/CIP/VSEPR/CFT terminology, periodic/stereochemical rules, exceptions, and exam takeaways. Keep responses focused and under 180 words.',
      },
    });

    res.json({ answer: (response.text ?? '').trim() });
  } catch (error) {
    handleGeminiRouteError(res, error, 'tutor', Boolean(req.header('x-gemini-api-key')));
  }
});

// 5. Floating Quick Gemini Multimodal Chat (Text + Photo + Video)
app.post('/api/gemini/quick-chat', async (req: Request, res: Response) => {
  try {
    const { message, history, media, activeModule, activeMoleculeName, activeMoleculeFormula } =
      req.body ?? {};
    const trimmedMsg = typeof message === 'string' ? message.trim() : '';
    const hasMedia =
      media &&
      typeof media === 'object' &&
      typeof media.base64 === 'string' &&
      media.base64.length >= 32;

    if (!trimmedMsg && !hasMedia) {
      res.status(400).json({ error: 'Enter a question or attach a photo or video to ask Gemini.' });
      return;
    }

    const { ai, isByok } = getGeminiClient(req);

    // Sanitize prior multi-turn text history (max last 10 turns)
    const contents: Array<{ role: 'user' | 'model'; parts: Array<Record<string, unknown>> }> = [];
    if (Array.isArray(history)) {
      for (const turn of history.slice(-10)) {
        if (!turn || typeof turn !== 'object') continue;
        const role = turn.role === 'model' ? 'model' : 'user';
        const text = typeof turn.text === 'string' ? turn.text.trim() : '';
        if (text) {
          contents.push({ role, parts: [{ text }] });
        }
      }
    }

    const userParts: Array<Record<string, unknown>> = [];
    if (hasMedia) {
      const cleanBase64 = media.base64.includes(',')
        ? media.base64.split(',')[1]
        : media.base64;
      const rawMime = typeof media.mimeType === 'string' ? media.mimeType.split(';')[0].trim().toLowerCase() : '';
      const normalizedMime = rawMime === 'image/jpg' ? 'image/jpeg' : rawMime;
      const isValidMime =
        /^image\/(jpeg|png|webp|gif|heic|heif|bmp|avif)$/i.test(normalizedMime) ||
        /^video\/(mp4|webm|quicktime|mpeg|3gpp|x-matroska|ogg)$/i.test(normalizedMime);
      if (!isValidMime) {
        res.status(400).json({
          error: 'Unsupported file format. Please upload a PNG/JPEG/WebP photo or MP4/WebM/MOV video.',
        });
        return;
      }
      userParts.push({
        inlineData: {
          mimeType: normalizedMime,
          data: cleanBase64,
        },
      });
    }

    const contextLine =
      activeModule || activeMoleculeName
        ? `[Workspace context: tab=${String(activeModule || 'home')}${
            activeMoleculeName
              ? `, active molecule=${String(activeMoleculeName)} (${String(activeMoleculeFormula || '')})`
              : ''
          }]\n`
        : '';

    userParts.push({
      text: `${contextLine}${
        trimmedMsg ||
        (hasMedia
          ? 'Analyze this uploaded chemistry photo or video step by step, identifying structures, mechanisms, stereochemistry, or concepts shown.'
          : '')
      }`,
    });

    contents.push({ role: 'user', parts: userParts });

    const response = await generateContentWithRetry(ai, {
      useLowThinking: true,
      isByok,
      primaryTimeoutMs: 48_000,
      fallbackTimeoutMs: 48_000,
      contents,
      config: {
        systemInstruction:
          'You are the quick-access JEE Advanced Organic, Inorganic, and Physical Chemistry assistant inside StereoLab 3D. You can inspect uploaded photos (handwritten problems, textbook structures, Fischer/Newman/chair sketches) and short videos (lab clips, reaction demos, problem walkthroughs). Give clear, accurate, concise step-by-step explanations using proper IUPAC, CIP (R/S, E/Z), conformational, and mechanistic terminology. Keep replies scannable and focused.',
      },
    });

    res.json({ reply: (response.text ?? '').trim() });
  } catch (error) {
    handleGeminiRouteError(res, error, 'quick-chat', Boolean(req.header('x-gemini-api-key')));
  }
});

// Return JSON (never HTML or empty body) for unknown /api routes or JSON body-parser errors
app.all('/api/*', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

app.use((err: any, _req: Request, res: Response, next: express.NextFunction) => {
  if (!err) {
    next();
    return;
  }
  if (err.type === 'entity.too.large' || err.status === 413) {
    res.status(413).json({
      error: 'Uploaded photo or video is too large. Please keep attachments under 18 MB.',
    });
    return;
  }
  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({ error: 'Invalid JSON request payload.' });
    return;
  }
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error.',
  });
});

function resolveServerPort(): number {
  const portFlagIdx = process.argv.indexOf('--port');
  if (portFlagIdx !== -1 && process.argv[portFlagIdx + 1]) {
    const parsed = Number(process.argv[portFlagIdx + 1]);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  const envPort = Number(process.env.PORT);
  return Number.isFinite(envPort) && envPort > 0 ? envPort : 3000;
}

async function startServer() {
  const PORT = resolveServerPort();
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`StereoLab 3D server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[StereoLab Server] Failed to start:', err);
  process.exit(1);
});
