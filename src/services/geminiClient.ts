/**
 * Unified Gemini AI client for StereoLab 3D.
 *
 * Execution strategy:
 * 1. When a user provides a Bring Your Own Key (BYOK) Gemini API key in Settings:
 *    - Validates the key format and live status before running AI stereochemistry
 *      analysis, camera photo scans, 3D isomer generation, or JEE tutor Q&A.
 *    - Sends requests directly to Google's Gemini REST API via HTTPS `x-goog-api-key`
 *      header so all AI features work seamlessly on both static hosts (e.g. Cloudflare
 *      Workers static deploy) and full-stack servers with zero HTTP 405 errors.
 * 2. When no BYOK key is saved:
 *    - Calls StereoLab 3D's full-stack server routes (`/api/gemini/*`).
 *    - If the deployment is static-only (empty HTTP 404/405 or HTML SPA fallback) or
 *      lacks a server key, throws an actionable `ByokRequiredError` so the UI offers
 *      a direct one-click button to configure a Gemini API key in Settings.
 */

import type { Molecule3D, StereoAnalysisResult } from '../types/chemistry';
import { analyzeLocalStereochemistry, centerAtoms } from '../chemistry/engine';
import { postJsonApi } from './api';
import {
  isRecordFreshlyValidated,
  readStoredByokRecord,
  saveStoredByokRecord,
  validateGeminiApiKeyLive,
  validateGeminiKeyFormat,
} from './byokKey';

export type ByokErrorCode = 'BYOK_MISSING' | 'BYOK_INVALID' | 'BYOK_VALIDATION_FAILED';

export class ByokRequiredError extends Error {
  readonly code: ByokErrorCode;

  constructor(code: ByokErrorCode, message: string) {
    super(message);
    this.name = 'ByokRequiredError';
    this.code = code;
  }
}

export function isByokRequiredError(err: unknown): err is ByokRequiredError {
  return err instanceof ByokRequiredError || (err instanceof Error && err.name === 'ByokRequiredError');
}

export interface HydratedGeneratedIsomer {
  iupacName: string;
  commonName: string;
  category: string;
  keyDifference: string;
  molecule: Molecule3D;
}

const DIRECT_MODEL_CHAIN = [
  'gemini-4-hydrogen',
  'gemini-3.5-flash-lite',
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
] as const;

/**
 * Pure helper to detect whether a server error indicates a static-only host
 * (e.g. HTTP 405 Method Not Allowed on Cloudflare Workers static deploy)
 * or missing server-side GEMINI_API_KEY.
 */
export function isStaticOrUnconfiguredBackendError(message: string): boolean {
  return /requires the StereoLab 3D backend server|no backend API route detected|needs a Gemini API key on this host|reached a static page instead of the backend API|HTTP 405|GEMINI_API_KEY|API key is missing/i.test(
    message,
  );
}

/**
 * Pure helper to detect whether a failed direct browser BYOK call should retry
 * via the StereoLab full-stack backend proxy with `X-Gemini-Api-Key` header
 * (for example when a browser firewall/proxy blocks direct Google endpoints,
 * times out, or a key has an HTTP referrer restriction).
 */
export function isDirectByokFallbackableError(err: unknown): boolean {
  if (isByokRequiredError(err)) return false;
  const msg = err instanceof Error ? err.message : String(err ?? '');
  return /Could not reach Google Gemini API|timed out|HTTP_REFERRER|referrer|referer|NOT_FOUND|not found|not supported/i.test(
    msg,
  );
}

export function stripJsonFences(text: string): string {
  const trimmed = text.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenced ? fenced[1].trim() : trimmed;
}

export function parseModelJson<T>(rawText: string | undefined, expected: 'object' | 'array'): T {
  const cleaned = stripJsonFences(rawText ?? '');
  if (!cleaned) {
    throw new Error('The AI model returned an empty response. Please try again.');
  }
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const openChar = expected === 'array' ? '[' : '{';
    const closeChar = expected === 'array' ? ']' : '}';
    const start = cleaned.indexOf(openChar);
    const end = cleaned.lastIndexOf(closeChar);
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1)) as T;
    }
    throw new Error('The AI model returned malformed JSON. Please retry.');
  }
}

/**
 * Converts raw Gemini isomer items (atoms + bonds) into validated, centered,
 * stereochemistry-annotated Molecule3D objects ready for 3D Lab loading.
 */
export function hydrateGeneratedIsomers(rawList: unknown): HydratedGeneratedIsomer[] {
  if (!Array.isArray(rawList)) return [];
  const results: HydratedGeneratedIsomer[] = [];

  for (let idx = 0; idx < rawList.length; idx++) {
    const item = rawList[idx] as Record<string, any> | null;
    if (!item || typeof item !== 'object') continue;

    // Support already-hydrated shape as well as raw Gemini atoms/bonds shape
    const sourceAtoms = Array.isArray(item.atoms)
      ? item.atoms
      : Array.isArray(item.molecule?.atoms)
        ? item.molecule.atoms
        : [];
    const sourceBonds = Array.isArray(item.bonds)
      ? item.bonds
      : Array.isArray(item.molecule?.bonds)
        ? item.molecule.bonds
        : [];

    if (sourceAtoms.length === 0) continue;

    const rawAtoms = sourceAtoms.map((a: any, i: number) => ({
      id: typeof a.id === 'number' ? a.id : i,
      element: String(a.element || 'C'),
      x: Number(a.x) || 0,
      y: Number(a.y) || 0,
      z: Number(a.z) || 0,
      hybridization: a.element === 'H' ? ('NONE' as const) : ('SP3' as const),
    }));

    const validIds = new Set(rawAtoms.map((a: { id: number }) => a.id));
    const bonds = sourceBonds
      .map((b: any) => ({
        fromId: Number(b.fromId),
        toId: Number(b.toId),
        order: (b.order === 3 ? 3 : b.order === 2 ? 2 : 1) as 1 | 2 | 3,
        stereo: 'NONE' as const,
      }))
      .filter(
        (b: { fromId: number; toId: number }) =>
          validIds.has(b.fromId) && validIds.has(b.toId) && b.fromId !== b.toId,
      );

    const centered = centerAtoms(rawAtoms);
    const { annotatedAtoms, summary } = analyzeLocalStereochemistry(centered, bonds);
    const iupacName = String(item.iupacName || item.molecule?.iupacName || `Isomer ${idx + 1}`);
    const commonName = String(item.commonName || item.molecule?.commonName || iupacName);
    const keyDifference = String(item.keyDifference || item.molecule?.description || '');

    const mol: Molecule3D = {
      id: `ai_iso_${Date.now()}_${idx}`,
      iupacName,
      commonName,
      formula: summary.formula,
      molecularWeight: summary.molecularWeight,
      atoms: annotatedAtoms,
      bonds,
      opticalActivityHint: String(
        item.opticalActivityHint || item.molecule?.opticalActivityHint || summary.opticalActivity,
      ),
      source: 'ISOMER',
      description: keyDifference,
    };

    results.push({
      iupacName: mol.iupacName,
      commonName: mol.commonName,
      category: String(item.category || 'Structural Isomer'),
      keyDifference,
      molecule: mol,
    });
  }

  return results;
}

/**
 * Validates any stored BYOK Gemini key BEFORE running an AI call.
 * Returns the validated BYOK key if configured, or `null` to use the full-stack server route.
 */
async function resolveValidatedByokKey(): Promise<string | null> {
  const record = readStoredByokRecord();
  if (!record) return null;

  const format = validateGeminiKeyFormat(record.apiKey);
  if (!format.valid) {
    saveStoredByokRecord(record.apiKey, false);
    throw new ByokRequiredError(
      'BYOK_INVALID',
      format.error || 'Your saved Gemini API key has an invalid format. Update it in Settings.',
    );
  }

  if (isRecordFreshlyValidated(record)) {
    return format.cleaned;
  }

  const live = await validateGeminiApiKeyLive(format.cleaned);
  if (!live.valid) {
    saveStoredByokRecord(format.cleaned, false);
    throw new ByokRequiredError('BYOK_VALIDATION_FAILED', live.message);
  }

  saveStoredByokRecord(format.cleaned, true);
  return format.cleaned;
}

function isRetryableStatus(status: number, msg: string): boolean {
  return status === 429 || status === 502 || status === 503 || status === 504 || /UNAVAILABLE|overloaded|high demand/i.test(msg);
}

/**
 * Calls Google's Gemini REST API directly from the browser using ONLY the user's
 * explicitly supplied BYOK key via the `x-goog-api-key` HTTPS header.
 */
async function generateDirectWithByok(
  apiKey: string,
  requestBody: Record<string, unknown>,
): Promise<string> {
  let lastError: Error | null = null;

  for (const model of DIRECT_MODEL_CHAIN) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
    const bodyForModel: Record<string, unknown> = { ...requestBody };

    // Only pass thinkingConfig on Gemini 4 models (unsupported on other models)
    if (model !== 'gemini-4-hydrogen' && bodyForModel.generationConfig) {
      const cfg = { ...(bodyForModel.generationConfig as Record<string, unknown>) };
      delete cfg.thinkingConfig;
      bodyForModel.generationConfig = cfg;
    }

    for (let attempt = 0; attempt < 2; attempt++) {
      if (attempt > 0) {
        await new Promise((r) => setTimeout(r, 450));
      }
      let res: Response;
      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = controller ? setTimeout(() => controller.abort(), 28_000) : null;
      try {
        res = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            'x-goog-api-key': apiKey,
          },
          body: JSON.stringify(bodyForModel),
          ...(controller ? { signal: controller.signal } : {}),
        });
      } catch (err) {
        if (timer) clearTimeout(timer);
        const aborted = err instanceof Error && err.name === 'AbortError';
        lastError = new Error(
          aborted
            ? 'Google Gemini API request timed out. Please retry.'
            : 'Could not reach Google Gemini API. Check your internet connection and try again.',
        );
        if (aborted) break;
        continue;
      } finally {
        if (timer) clearTimeout(timer);
      }

      const rawText = await res.text();
      let parsed: any = null;
      try {
        parsed = rawText ? JSON.parse(rawText) : null;
      } catch {
        parsed = null;
      }

      if (res.ok) {
        const parts = parsed?.candidates?.[0]?.content?.parts;
        const text = Array.isArray(parts)
          ? parts
              .map((p: any) => (typeof p?.text === 'string' ? p.text : ''))
              .join('')
              .trim()
          : '';
        if (text) return text;
        lastError = new Error('The AI model returned an empty response. Please try again.');
        break;
      }

      const errMsg =
        typeof parsed?.error?.message === 'string' && parsed.error.message.trim()
          ? parsed.error.message.trim()
          : `Gemini API returned HTTP ${res.status}.`;

      if (res.status === 400 || res.status === 401 || res.status === 403) {
        const isDefiniteBadKey =
          /API_KEY_INVALID|API key not valid|API key expired|invalid api key|unregistered callers/i.test(
            errMsg,
          );
        if (isDefiniteBadKey) {
          saveStoredByokRecord(apiKey, false);
          throw new ByokRequiredError(
            'BYOK_VALIDATION_FAILED',
            `Your Gemini API key was rejected (${errMsg}). Please verify or update it in Settings.`,
          );
        }
        // Model-level 403/400 (e.g. key doesn't have preview access to an internal model alias)
        // — try the next model in DIRECT_MODEL_CHAIN before failing!
        lastError = new Error(errMsg);
        break;
      }

      // If this external BYOK key does not have access to an internal/preview model alias, try next model
      if (res.status === 404 || /NOT_FOUND|not found|not supported/i.test(errMsg)) {
        lastError = new Error(errMsg);
        break;
      }

      if (isRetryableStatus(res.status, errMsg)) {
        lastError = new Error(
          res.status === 429
            ? 'Gemini API rate limit reached on your API key. Please wait a moment and try again.'
            : 'Gemini AI is experiencing a brief demand spike. Please retry in a moment.',
        );
        continue;
      }

      throw new Error(errMsg);
    }
  }

  throw lastError ?? new Error('Unable to complete AI request with your Gemini API key.');
}

async function runWithServerOrByok<T>(options: {
  actionLabel: string;
  serverPath: string;
  serverPayload: unknown;
  directRequest: () => Record<string, unknown>;
  parseDirectText: (text: string) => T;
}): Promise<T> {
  const byokKey = await resolveValidatedByokKey();

  // If user configured a validated BYOK key, call Google Gemini directly via HTTPS header
  // (works identically on static hosts like *.workers.dev and full-stack servers).
  // If direct browser access is blocked by network/TLS/proxy or referrer rules, seamlessly
  // fall back to calling StereoLab's backend proxy with the user's X-Gemini-Api-Key header.
  if (byokKey) {
    try {
      const text = await generateDirectWithByok(byokKey, options.directRequest());
      return options.parseDirectText(text);
    } catch (directErr) {
      if (isDirectByokFallbackableError(directErr)) {
        try {
          return await postJsonApi<T>(
            options.serverPath,
            options.serverPayload,
            options.actionLabel,
            { headers: { 'X-Gemini-Api-Key': byokKey } },
          );
        } catch (proxyErr) {
          const proxyMsg = proxyErr instanceof Error ? proxyErr.message : String(proxyErr ?? '');
          if (isStaticOrUnconfiguredBackendError(proxyMsg)) {
            throw directErr;
          }
          throw proxyErr;
        }
      }
      throw directErr;
    }
  }

  // Otherwise use the full-stack server endpoint (which owns process.env.GEMINI_API_KEY)
  try {
    return await postJsonApi<T>(options.serverPath, options.serverPayload, options.actionLabel);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err ?? '');
    if (isStaticOrUnconfiguredBackendError(msg)) {
      throw new ByokRequiredError(
        'BYOK_MISSING',
        `${options.actionLabel} needs a Gemini API key on this static host. Open Settings to enter and verify your personal Gemini API key.`,
      );
    }
    throw err;
  }
}

// ============================================================================
// 1. Deep AI Stereochemistry Analysis
// ============================================================================
export async function runAiStereoAnalysis(params: {
  atoms: Molecule3D['atoms'];
  bonds: Molecule3D['bonds'];
  formula: string;
  currentName: string;
}): Promise<StereoAnalysisResult> {
  const compactGraph = {
    formula: params.formula,
    hintName: params.currentName,
    atoms: params.atoms.slice(0, 120).map((a) => ({
      id: a.id,
      el: a.element,
      x: Number(Number(a.x ?? 0).toFixed(3)),
      y: Number(Number(a.y ?? 0).toFixed(3)),
      z: Number(Number(a.z ?? 0).toFixed(3)),
      hyb: a.hybridization,
    })),
    bonds: params.bonds.slice(0, 180).map((b) => ({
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

  return runWithServerOrByok<StereoAnalysisResult>({
    actionLabel: 'Deep AI Stereochemistry analysis',
    serverPath: '/api/gemini/analyze-stereo',
    serverPayload: {
      atoms: params.atoms,
      bonds: params.bonds,
      formula: params.formula,
      currentName: params.currentName,
    },
    directRequest: () => ({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'OBJECT',
          properties: {
            iupacName: { type: 'STRING' },
            commonName: { type: 'STRING' },
            opticalActivity: { type: 'STRING' },
            totalStereoisomers: { type: 'INTEGER' },
            chiralCenters: {
              type: 'ARRAY',
              items: {
                type: 'OBJECT',
                properties: {
                  atomIndex: { type: 'INTEGER' },
                  configuration: { type: 'STRING' },
                  priorities: { type: 'ARRAY', items: { type: 'STRING' } },
                },
                required: ['atomIndex', 'configuration', 'priorities'],
              },
            },
            geometricInfo: {
              type: 'OBJECT',
              properties: {
                hasGeometricIsomerism: { type: 'BOOLEAN' },
                configuration: { type: 'STRING' },
                planeExplanation: { type: 'STRING' },
              },
              required: ['hasGeometricIsomerism', 'configuration', 'planeExplanation'],
            },
            symmetryElements: { type: 'ARRAY', items: { type: 'STRING' } },
            jeeInsight: { type: 'STRING' },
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
    }),
    parseDirectText: (text) => parseModelJson<StereoAnalysisResult>(text, 'object'),
  });
}

// ============================================================================
// 2. AI 3D Isomer Generator
// ============================================================================
export async function runAiGenerateIsomers(params: {
  formula: string;
  iupacName?: string;
  commonName?: string;
}): Promise<HydratedGeneratedIsomer[]> {
  const prompt = `You are a JEE Advanced Organic Chemistry expert.
Generate up to 6 distinct, chemically valid isomers covering ALL major applicable stereoisomers (Enantiomer, Diastereomer, E/Z Geometric, Meso Compound, Conformer) and structural isomers (Chain Isomer, Position Isomer, Functional Isomer, Tautomer, Metamer) for:
- IUPAC Name: ${params.iupacName || 'Unknown'}
- Common Name: ${params.commonName || 'Unknown'}
- Molecular Formula: ${params.formula}

For EVERY isomer, provide realistic 3D Cartesian coordinates in Angstroms (C-C ~1.54 Å, C=C ~1.34 Å, C-H ~1.09 Å, C-O ~1.43 Å, tetrahedral 109.5° or trigonal planar 120°), with integer atom IDs starting at 0, valid valence bonds, exact formula matching "${params.formula}", category from ["Enantiomer", "Diastereomer", "E/Z Geometric", "Meso Compound", "Chain Isomer", "Position Isomer", "Functional Isomer", "Metamer", "Tautomer", "Conformer"], and a concise keyDifference note explaining the structural/stereochemical difference and physical property impact (dipole, BP/MP, optical rotation).`;

  const raw = await runWithServerOrByok<{ isomers?: unknown[] }>({
    actionLabel: 'AI 3D Isomer generator',
    serverPath: '/api/gemini/generate-isomers',
    serverPayload: {
      formula: params.formula,
      iupacName: params.iupacName || '',
      commonName: params.commonName || '',
    },
    directRequest: () => ({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'ARRAY',
          items: {
            type: 'OBJECT',
            properties: {
              iupacName: { type: 'STRING' },
              commonName: { type: 'STRING' },
              category: { type: 'STRING' },
              keyDifference: { type: 'STRING' },
              opticalActivityHint: { type: 'STRING' },
              atoms: {
                type: 'ARRAY',
                items: {
                  type: 'OBJECT',
                  properties: {
                    id: { type: 'INTEGER' },
                    element: { type: 'STRING' },
                    x: { type: 'NUMBER' },
                    y: { type: 'NUMBER' },
                    z: { type: 'NUMBER' },
                  },
                  required: ['id', 'element', 'x', 'y', 'z'],
                },
              },
              bonds: {
                type: 'ARRAY',
                items: {
                  type: 'OBJECT',
                  properties: {
                    fromId: { type: 'INTEGER' },
                    toId: { type: 'INTEGER' },
                    order: { type: 'INTEGER' },
                  },
                  required: ['fromId', 'toId', 'order'],
                },
              },
            },
            required: ['iupacName', 'commonName', 'category', 'keyDifference', 'atoms', 'bonds'],
          },
        },
      },
    }),
    parseDirectText: (text) => ({ isomers: parseModelJson<unknown[]>(text, 'array') }),
  });

  return hydrateGeneratedIsomers(raw.isomers);
}

// ============================================================================
// 3. Multimodal Camera & Photo Structure Scanner
// ============================================================================
export async function runAiScanStructure(params: {
  imageData: string;
  mimeType?: string;
}): Promise<Record<string, any>> {
  const cleanBase64 = params.imageData.includes(',')
    ? params.imageData.split(',')[1]
    : params.imageData;
  const safeMime =
    params.mimeType && /^image\/(jpeg|png|webp)$/.test(params.mimeType)
      ? params.mimeType
      : 'image/jpeg';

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

  return runWithServerOrByok<Record<string, any>>({
    actionLabel: 'Camera photo structure scan',
    serverPath: '/api/gemini/scan-structure',
    serverPayload: {
      imageData: cleanBase64,
      mimeType: safeMime,
    },
    directRequest: () => ({
      contents: [
        {
          role: 'user',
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
      ],
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'OBJECT',
          properties: {
            iupacName: { type: 'STRING' },
            commonName: { type: 'STRING' },
            formula: { type: 'STRING' },
            hybridizationSummary: { type: 'STRING' },
            stereochemistrySummary: { type: 'STRING' },
            propertiesSummary: { type: 'STRING' },
            possibleIsomers: {
              type: 'ARRAY',
              items: {
                type: 'OBJECT',
                properties: {
                  name: { type: 'STRING' },
                  type: { type: 'STRING' },
                  note: { type: 'STRING' },
                },
                required: ['name', 'type', 'note'],
              },
            },
            reactionPathways: {
              type: 'ARRAY',
              items: {
                type: 'OBJECT',
                properties: {
                  name: { type: 'STRING' },
                  reagents: { type: 'STRING' },
                  product: { type: 'STRING' },
                  mechanismNote: { type: 'STRING' },
                },
                required: ['name', 'reagents', 'product', 'mechanismNote'],
              },
            },
            atoms: {
              type: 'ARRAY',
              items: {
                type: 'OBJECT',
                properties: {
                  id: { type: 'INTEGER' },
                  element: { type: 'STRING' },
                  x: { type: 'NUMBER' },
                  y: { type: 'NUMBER' },
                  z: { type: 'NUMBER' },
                },
                required: ['id', 'element', 'x', 'y', 'z'],
              },
            },
            bonds: {
              type: 'ARRAY',
              items: {
                type: 'OBJECT',
                properties: {
                  fromId: { type: 'INTEGER' },
                  toId: { type: 'INTEGER' },
                  order: { type: 'INTEGER' },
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
    }),
    parseDirectText: (text) => parseModelJson<Record<string, any>>(text, 'object'),
  });
}

// ============================================================================
// 4. Contextual JEE Chemistry AI Tutor
// ============================================================================
export async function runAiChemistryTutor(params: {
  question: string;
  moleculeContext?: Record<string, unknown>;
  topicTitle?: string;
  actionLabel?: string;
}): Promise<string> {
  const contextHeader =
    params.topicTitle && params.topicTitle.trim()
      ? `Topic: ${params.topicTitle.trim()}\nActive Context: ${JSON.stringify(params.moleculeContext ?? {})}`
      : `Active Molecule Context: ${JSON.stringify(params.moleculeContext ?? {})}`;

  const result = await runWithServerOrByok<{
    answer?: string;
    explanation?: string;
    reply?: string;
  }>({
    actionLabel: params.actionLabel || 'JEE Chemistry Tutor',
    serverPath: '/api/gemini/tutor',
    serverPayload: {
      question: params.question.trim(),
      moleculeContext: params.moleculeContext,
      topicTitle: params.topicTitle,
    },
    directRequest: () => ({
      systemInstruction: {
        parts: [
          {
            text: 'You are an expert JEE Advanced Organic & Inorganic Chemistry tutor inside StereoLab 3D. Answer concisely in clear, structured plain text with exact IUPAC/CIP/VSEPR/CFT terminology, periodic/stereochemical rules, exceptions, and exam takeaways. Keep responses focused and under 180 words.',
          },
        ],
      },
      contents: [
        {
          role: 'user',
          parts: [{ text: `${contextHeader}\n\nStudent Question: ${params.question.trim()}` }],
        },
      ],
    }),
    parseDirectText: (text) => ({ answer: text.trim() }),
  });

  return (
    result.answer ||
    result.explanation ||
    result.reply ||
    'No explanation returned from AI tutor.'
  ).trim();
}

// ============================================================================
// 5. Floating Quick Gemini Multimodal Chat (Text + Photo + Video)
// ============================================================================
export interface QuickChatTurn {
  role: 'user' | 'model';
  text: string;
}

export interface QuickChatMediaAttachment {
  base64: string;
  mimeType: string;
  kind: 'image' | 'video';
  fileName?: string;
}

export async function sendQuickGeminiChat(params: {
  message: string;
  history: QuickChatTurn[];
  media?: QuickChatMediaAttachment | null;
  activeModule?: string;
  activeMoleculeName?: string;
  activeMoleculeFormula?: string;
}): Promise<string> {
  const cleanMedia = params.media
    ? {
        ...params.media,
        base64: params.media.base64.includes(',')
          ? params.media.base64.split(',')[1]
          : params.media.base64,
        mimeType:
          params.media.mimeType.toLowerCase() === 'image/jpg'
            ? 'image/jpeg'
            : params.media.mimeType.toLowerCase(),
      }
    : undefined;

  const contextLine =
    params.activeModule || params.activeMoleculeName
      ? `[Workspace context: tab=${params.activeModule || 'home'}${
          params.activeMoleculeName
            ? `, active molecule=${params.activeMoleculeName} (${params.activeMoleculeFormula || ''})`
            : ''
        }]\n`
      : '';

  const result = await runWithServerOrByok<{ reply?: string; answer?: string }>({
    actionLabel: 'Gemini Quick Chat',
    serverPath: '/api/gemini/quick-chat',
    serverPayload: {
      message: params.message.trim(),
      history: params.history.slice(-10),
      media: cleanMedia,
      activeModule: params.activeModule,
      activeMoleculeName: params.activeMoleculeName,
      activeMoleculeFormula: params.activeMoleculeFormula,
    },
    directRequest: () => {
      const contents: Array<{ role: 'user' | 'model'; parts: Array<Record<string, unknown>> }> =
        params.history
          .slice(-10)
          .filter((h) => h.text.trim().length > 0)
          .map((h) => ({ role: h.role, parts: [{ text: h.text.trim() }] }));

      const currentParts: Array<Record<string, unknown>> = [];
      if (cleanMedia) {
        currentParts.push({
          inlineData: {
            mimeType: cleanMedia.mimeType,
            data: cleanMedia.base64,
          },
        });
      }
      currentParts.push({
        text: `${contextLine}${
          params.message.trim() ||
          'Analyze this uploaded chemistry photo or video step by step, identifying structures, mechanisms, stereochemistry, or concepts shown.'
        }`,
      });
      contents.push({ role: 'user', parts: currentParts });

      return {
        systemInstruction: {
          parts: [
            {
              text: 'You are the quick-access JEE Advanced Organic, Inorganic, and Physical Chemistry assistant inside StereoLab 3D. You can inspect uploaded photos and short videos. Give clear, accurate, concise step-by-step explanations using proper IUPAC, CIP (R/S, E/Z), conformational, and mechanistic terminology.',
            },
          ],
        },
        contents,
      };
    },
    parseDirectText: (text) => ({ reply: text.trim() }),
  });

  return (result.reply || result.answer || 'No response returned from Gemini.').trim();
}

