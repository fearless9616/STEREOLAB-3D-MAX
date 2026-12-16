export const APP_VERSION = 'V2.0';
export const TERMS_VERSION = '2.0';
export const ONBOARDING_STORAGE_KEY = 'stereolab_onboarding_session_v1';
export const LOCAL_PROFILES_STORAGE_KEY = 'stereolab_local_profiles_v1';

export type StudyTrack =
  | 'JEE Mains & Advanced'
  | 'Class 11 Chemistry'
  | 'Class 12 Boards & JEE'
  | 'Organic & University Lab';

export const STUDY_TRACKS: StudyTrack[] = [
  'JEE Mains & Advanced',
  'Class 11 Chemistry',
  'Class 12 Boards & JEE',
  'Organic & University Lab',
];

export type AuthSessionMode = 'google' | 'local';

export interface OnboardingSession {
  signedIn: boolean;
  mode: AuthSessionMode;
  displayName: string;
  email?: string;
  studyTrack: StudyTrack;
  acceptedTerms: boolean;
  termsVersion: string;
  acceptedAt: string;
  lastLoginAt: string;
}

export interface LocalScholarProfile {
  id: string;
  displayName: string;
  email?: string;
  studyTrack: StudyTrack;
  createdAt: string;
  lastLoginAt: string;
}

export interface IntegrationItem {
  id: string;
  name: string;
  category: string;
  summary: string;
}

export interface FeatureModuleItem {
  id: string;
  title: string;
  metric: string;
  summary: string;
}

export interface TermsSection {
  id: string;
  title: string;
  body: string;
}

export const STEREOLAB_INTEGRATIONS: IntegrationItem[] = [
  {
    id: 'threejs-webgl',
    name: 'Three.js WebGL 60 FPS Pipeline',
    category: '3D Graphics',
    summary:
      'Hardware-accelerated instanced rendering with adaptive LOD, VSEPR lone-pair lobes, H-bonds, and coordinate bonds.',
  },
  {
    id: 'gemini-vision',
    name: 'Google Gemini Vision & Tutor AI',
    category: 'Multimodal AI',
    summary:
      'Hand-drawn structure photo scanner, deep stereochemistry breakdowns, 3D isomer generation, and interactive chat.',
  },
  {
    id: 'pubchem-nih',
    name: 'PubChem NIH 3D Conformer API',
    category: 'Chemical Database',
    summary:
      'Live lookup importing experimental 3D atomic coordinates, IUPAC names, and SDF structures straight into the lab.',
  },
  {
    id: 'firebase-auth',
    name: 'Firebase Auth & Firestore Security',
    category: 'Authentication',
    summary:
      'Google OAuth sign-in (openid, email, profile only) paired with strict owner-isolated Firestore rules.',
  },
  {
    id: 'indexeddb-vault',
    name: 'IndexedDB Vault & Web Share Backup',
    category: 'Local-First Storage',
    summary:
      'Private on-device storage for saved molecules, scan history, and quiz progress with portable JSON export and import.',
  },
  {
    id: 'webrtc-sensory',
    name: 'WebRTC AR Desk & Acoustic Haptics',
    category: 'Device Hardware',
    summary:
      'Live camera tabletop molecular projection with subtle Web Audio tones and optional mobile vibration feedback.',
  },
];

export const STEREOLAB_FEATURE_MODULES: FeatureModuleItem[] = [
  {
    id: 'lab-3d',
    title: '3D Molecular Builder & VSEPR Lab',
    metric: '46 Presets · 60 Pieces',
    summary:
      'Build molecules & bicyclo rings with POS/COS/AOS symmetry planes, lockable bond lengths & angles, Most Stable optimization, and CIP (R/S).',
  },
  {
    id: 'compare-3d',
    title: 'Side-by-Side 3D Stereoisomer Viewer',
    metric: 'Dual Sync',
    summary:
      'Compare enantiomers, diastereomers, and meso forms concurrently with synchronized rotation and polarimeter readouts.',
  },
  {
    id: 'chair-newman',
    title: '3D Cyclohexane Chair Flip & Newman',
    metric: 'Live Ring Flip',
    summary:
      'Interactive 3D chair inversion with axial/equatorial hydrogens, substituents, 1,3-diaxial strain energy, and Newman projections.',
  },
  {
    id: 'organic-suite',
    title: 'Organic Syllabus, Mechanisms & Wet-Lab',
    metric: 'Name Reactions',
    summary:
      'Curved-arrow reaction stages, reagent flashcards, qualitative wet-lab test matrix, and isomer explorer.',
  },
  {
    id: 'inorganic-physical',
    title: 'Inorganic Periodic & Physical Chem Labs',
    metric: '118 Elements',
    summary:
      'Interactive periodic trends, coordination & VSEPR calculators, MO σ/π orbitals, and physical chemistry formula simulators.',
  },
  {
    id: 'jee-quiz-hub',
    title: 'JEE Mains & Advanced Quiz Hub',
    metric: '226 Questions',
    summary:
      'Chapterwise Organic, Inorganic, and Physical drills plus timed Full-Syllabus Grand Mocks with mastery analytics.',
  },
];

export const TERMS_AND_PRIVACY_SECTIONS: TermsSection[] = [
  {
    id: 'educational-use',
    title: '1. Educational Purpose & Scientific Accuracy',
    body: 'StereoLab 3D is designed as an interactive chemistry visualization and JEE Mains/Advanced study studio. Molecular energies, stereochemical assignments, and AI explanations are provided for educational use and should not be used to guide hazardous laboratory synthesis without qualified supervision.',
  },
  {
    id: 'authentication',
    title: '2. Sign-In & Account Privacy',
    body: 'You may sign in with Google via Firebase Authentication (requesting only basic openid, email, and profile identity—never Google Drive, Gmail, or Workspace files) or create an on-device Local Study Profile. You can sign out at any time from Settings.',
  },
  {
    id: 'local-storage',
    title: '3. Local-First Data & Portable Backups',
    body: 'Saved 3D molecules, camera scan records, quiz statistics, and mastered topic progress are stored privately in your browser’s IndexedDB and localStorage. Exporting or sharing JSON backups is strictly user-initiated.',
  },
  {
    id: 'third-party-integrations',
    title: '4. Third-Party Services & Optional Gemini API Key',
    body: 'Compound 3D searches query the public NIH PubChem REST API. Optional AI features (Photo Scanner, Deep AI Analyzer, and Chemistry Tutor Chat) use Google Gemini via the app proxy or your optional Bring-Your-Own-Key (BYOK), which stays in your browser localStorage and is sent directly over HTTPS.',
  },
  {
    id: 'camera-permissions',
    title: '5. Camera & AR Desk Access',
    body: 'Camera access is requested only when you explicitly launch the AR Desk or AI Photo Scanner. Live camera frames for AR Desk remain entirely on your device and are never uploaded.',
  },
];

export interface SignUpValidationInput {
  fullName: string;
  email?: string;
  acceptedTerms: boolean;
}

export interface SignUpValidationResult {
  valid: boolean;
  cleanedName: string;
  cleanedEmail?: string;
  errors: {
    fullName?: string;
    email?: string;
    terms?: string;
  };
}

const SIMPLE_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateLocalSignUpInput(
  input: SignUpValidationInput,
): SignUpValidationResult {
  const cleanedName = input.fullName.trim().replace(/\s+/g, ' ');
  const rawEmail = (input.email ?? '').trim().toLowerCase();
  const errors: SignUpValidationResult['errors'] = {};

  if (!cleanedName) {
    errors.fullName = 'Please enter your name to create a study profile.';
  } else if (cleanedName.length < 2) {
    errors.fullName = 'Name must be at least 2 characters long.';
  } else if (cleanedName.length > 60) {
    errors.fullName = 'Name must be 60 characters or fewer.';
  }

  if (rawEmail && !SIMPLE_EMAIL_RE.test(rawEmail)) {
    errors.email = 'Enter a valid email address or leave this field blank.';
  }

  if (!input.acceptedTerms) {
    errors.terms = 'Please accept the Terms & Conditions before continuing.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    cleanedName,
    cleanedEmail: rawEmail || undefined,
    errors,
  };
}

export interface LogInValidationInput {
  identifier: string;
  acceptedTerms: boolean;
  savedProfiles: LocalScholarProfile[];
}

export interface LogInValidationResult {
  valid: boolean;
  matchedProfile: LocalScholarProfile | null;
  cleanedIdentifier: string;
  errors: {
    identifier?: string;
    terms?: string;
  };
}

export function validateLocalLogInInput(
  input: LogInValidationInput,
): LogInValidationResult {
  const cleanedIdentifier = input.identifier.trim().replace(/\s+/g, ' ');
  const normalized = cleanedIdentifier.toLowerCase();
  const errors: LogInValidationResult['errors'] = {};

  if (!cleanedIdentifier) {
    errors.identifier = 'Enter your profile name or email to log in.';
  } else if (cleanedIdentifier.length < 2) {
    errors.identifier = 'Enter at least 2 characters to continue.';
  }

  if (!input.acceptedTerms) {
    errors.terms = 'Please accept the Terms & Conditions before continuing.';
  }

  const matchedProfile =
    cleanedIdentifier.length >= 2
      ? input.savedProfiles.find(
          (p) =>
            p.displayName.toLowerCase() === normalized ||
            (p.email && p.email.toLowerCase() === normalized),
        ) ?? null
      : null;

  return {
    valid: Object.keys(errors).length === 0,
    matchedProfile,
    cleanedIdentifier,
    errors,
  };
}

export interface AuthGateDecisionInput {
  hasFirebaseUser: boolean;
  session: OnboardingSession | null;
  searchQuery?: string;
}

export function isAutostartBypass(searchQuery?: string): boolean {
  if (!searchQuery) return false;
  try {
    const params = new URLSearchParams(searchQuery);
    return params.get('autostart') === '1';
  } catch {
    return false;
  }
}

export function shouldShowAuthGate(input: AuthGateDecisionInput): boolean {
  if (isAutostartBypass(input.searchQuery)) {
    return false;
  }
  const hasCurrentTerms =
    Boolean(input.session?.acceptedTerms) &&
    input.session?.termsVersion === TERMS_VERSION;

  if (!hasCurrentTerms) {
    return true;
  }

  if (input.hasFirebaseUser) {
    return false;
  }

  return !input.session?.signedIn;
}

export function readOnboardingSession(): OnboardingSession | null {
  try {
    const raw = localStorage.getItem(ONBOARDING_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<OnboardingSession>;
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      typeof parsed.displayName !== 'string' ||
      typeof parsed.acceptedTerms !== 'boolean'
    ) {
      return null;
    }
    return {
      signedIn: Boolean(parsed.signedIn),
      mode: parsed.mode === 'google' ? 'google' : 'local',
      displayName: parsed.displayName,
      email: typeof parsed.email === 'string' ? parsed.email : undefined,
      studyTrack: STUDY_TRACKS.includes(parsed.studyTrack as StudyTrack)
        ? (parsed.studyTrack as StudyTrack)
        : 'JEE Mains & Advanced',
      acceptedTerms: parsed.acceptedTerms,
      termsVersion:
        typeof parsed.termsVersion === 'string' ? parsed.termsVersion : TERMS_VERSION,
      acceptedAt:
        typeof parsed.acceptedAt === 'string'
          ? parsed.acceptedAt
          : new Date().toISOString(),
      lastLoginAt:
        typeof parsed.lastLoginAt === 'string'
          ? parsed.lastLoginAt
          : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function saveOnboardingSession(session: OnboardingSession): OnboardingSession {
  try {
    localStorage.setItem(ONBOARDING_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // ignore storage quota errors
  }
  return session;
}

export function signOutOnboardingSession(
  current: OnboardingSession | null,
): OnboardingSession | null {
  if (!current) {
    try {
      localStorage.removeItem(ONBOARDING_STORAGE_KEY);
    } catch {
      // ignore
    }
    return null;
  }
  const signedOut: OnboardingSession = {
    ...current,
    signedIn: false,
  };
  saveOnboardingSession(signedOut);
  return signedOut;
}

export function readSavedLocalProfiles(): LocalScholarProfile[] {
  try {
    const raw = localStorage.getItem(LOCAL_PROFILES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is LocalScholarProfile =>
          Boolean(item) &&
          typeof item.id === 'string' &&
          typeof item.displayName === 'string' &&
          item.displayName.trim().length > 0,
      )
      .slice(0, 6);
  } catch {
    return [];
  }
}

export function upsertSavedLocalProfile(profile: {
  displayName: string;
  email?: string;
  studyTrack: StudyTrack;
}): LocalScholarProfile[] {
  const existing = readSavedLocalProfiles();
  const now = new Date().toISOString();
  const normalizedName = profile.displayName.trim().toLowerCase();
  const normalizedEmail = profile.email?.trim().toLowerCase();

  const matchIdx = existing.findIndex(
    (item) =>
      item.displayName.toLowerCase() === normalizedName ||
      (normalizedEmail && item.email?.toLowerCase() === normalizedEmail),
  );

  let next: LocalScholarProfile[];
  if (matchIdx >= 0) {
    const updated: LocalScholarProfile = {
      ...existing[matchIdx],
      displayName: profile.displayName.trim(),
      email: normalizedEmail || existing[matchIdx].email,
      studyTrack: profile.studyTrack,
      lastLoginAt: now,
    };
    next = [updated, ...existing.filter((_, i) => i !== matchIdx)];
  } else {
    const created: LocalScholarProfile = {
      id: `scholar_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      displayName: profile.displayName.trim(),
      email: normalizedEmail || undefined,
      studyTrack: profile.studyTrack,
      createdAt: now,
      lastLoginAt: now,
    };
    next = [created, ...existing].slice(0, 6);
  }

  try {
    localStorage.setItem(LOCAL_PROFILES_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}
