import React, { Component, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Atom,
  Beaker,
  GraduationCap,
  Layers,
  MessageSquare,
  Settings,
  ShieldCheck,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  AppModule,
  Molecule3D,
  QuizStats,
  SavedScanRecord,
} from './types/chemistry';
import {
  applyStudioThemeToElement,
  resolveStudioTheme,
  type StudioThemeId,
} from './theme/studioThemes';
import { LACTIC_ACID_R } from './chemistry/presets';
import {
  signInWithGoogle,
  signOutUser,
  subscribeAuthState,
} from './services/firebase';
import {
  buildBackupPayload,
  DEFAULT_QUIZ_STATS,
  deleteMoleculeLocal,
  deleteScanLocal,
  exportBackupWithWebShare,
  loadLocalStudyData,
  parseBackupJson,
  replaceAllLocalData,
  saveLastExportedAtLocal,
  saveMoleculeLocal,
  saveQuizStatsLocal,
  saveScanLocal,
} from './services/storage';
import { readFileAsTextSafe } from './services/fileReader';
import { HomeWorkspace } from './components/HomeWorkspace';
import { OrganicHubWorkspace, type OrganicHubTab } from './components/OrganicHubWorkspace';
import { InorganicWorkspace, type InorganicSubTab } from './components/InorganicWorkspace';
import { PhysicalWorkspace, type PhysicalSubTab } from './components/PhysicalWorkspace';
import { QuizHubWorkspace, type QuizHubTab } from './components/QuizHubWorkspace';
import { LabHubWorkspace, type LabHubTab } from './components/LabHubWorkspace';
import { SettingsAuthModal } from './components/SettingsAuthModal';
import { CommandPaletteModal } from './components/CommandPaletteModal';
import { BrandLogo } from './components/BrandLogo';
import { ThemeSwitcherPopover } from './components/ThemeSwitcherPopover';
import { FloatingGeminiChat } from './components/FloatingGeminiChat';
import {
  readSensoryPreferences,
  saveSensoryPreferences,
  subscribeSensoryPreferences,
  triggerSensoryFeedback,
  type SensoryPreferences,
} from './services/sensoryFeedback';
import {
  APP_VERSION,
  readOnboardingSession,
  readSavedLocalProfiles,
  saveOnboardingSession,
  shouldShowAuthGate,
  signOutOnboardingSession,
  TERMS_VERSION,
  upsertSavedLocalProfile,
  type LocalScholarProfile,
  type OnboardingSession,
  type StudyTrack,
} from './services/onboardingGate';
import { WelcomeAuthScreen } from './components/WelcomeAuthScreen';
import {
  TermsAndIntegrationsModal,
  type LegalModalTab,
} from './components/TermsAndIntegrationsModal';

const THEME_STORAGE_KEY = 'stereolab_theme_mode';
const MASTERED_TOPICS_KEY = 'stereolab_mastered_topics_v1';
const MASTERED_FLASHCARDS_KEY = 'stereolab_mastered_flashcards_v1';

class AppErrorBoundary extends Component<
  { children: React.ReactNode },
  { error: Error | null }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex items-center justify-center p-6">
          <div className="max-w-md w-full p-6 ios-card space-y-3">
            <h1 className="font-display text-lg font-bold text-rose-500">
              StereoLab 3D encountered an error
            </h1>
            <p className="text-xs text-[var(--text-secondary)] font-mono-tabular break-words">
              {this.state.error.message}
            </p>
            <button
              type="button"
              onClick={() => this.setState({ error: null })}
              className="studio-btn-primary px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
            >
              Reload Workspace
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const NAV_ITEMS: Array<{
  id: AppModule;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'organic', label: 'Organic', shortLabel: 'Organic', icon: GraduationCap },
  { id: 'inorganic', label: 'Inorganic', shortLabel: 'Inorganic', icon: Layers },
  { id: 'physical', label: 'Physical', shortLabel: 'Physical', icon: Beaker },
  { id: 'quiz', label: 'Quizzes', shortLabel: 'Quizzes', icon: Trophy },
  { id: 'lab', label: '3D Lab', shortLabel: '3D Lab', icon: Atom },
];

function readLocalStringArray(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [activeModule, setActiveModule] = useState<AppModule>('home');
  const [themeId, setThemeId] = useState<StudioThemeId>(() => {
    try {
      const stored = localStorage.getItem(THEME_STORAGE_KEY);
      return resolveStudioTheme(stored).id;
    } catch {
      return resolveStudioTheme(null).id;
    }
  });
  const activeTheme = resolveStudioTheme(themeId);

  // Synchronize Tailwind `.dark` class, `data-theme`, and semantic CSS variables on <html>
  useEffect(() => {
    applyStudioThemeToElement(document.documentElement, activeTheme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, activeTheme.id);
    } catch {
      // ignore storage errors
    }
  }, [activeTheme]);

  // Active 3D Lab molecule + Undo/Redo history stack
  const [history, setHistory] = useState<Molecule3D[]>([LACTIC_ACID_R]);
  const [historyIdx, setHistoryIdx] = useState(0);
  const activeMolecule = history[historyIdx] ?? LACTIC_ACID_R;

  // Cross-section deep-jump targets
  const [pendingPubChemQuery, setPendingPubChemQuery] = useState<string | null>(null);
  const [requestedOrganicTab, setRequestedOrganicTab] = useState<OrganicHubTab | null>(null);
  const [requestedInorganicTab, setRequestedInorganicTab] = useState<InorganicSubTab | null>(null);
  const [requestedPhysicalTab, setRequestedPhysicalTab] = useState<PhysicalSubTab | null>(null);
  const [requestedQuizTab, setRequestedQuizTab] = useState<QuizHubTab | null>(null);
  const [requestedQuizChapterId, setRequestedQuizChapterId] = useState<string | null>(null);
  const [requestedLabTab, setRequestedLabTab] = useState<LabHubTab | null>(null);
  const [requestedArOpen, setRequestedArOpen] = useState(false);

  // Syllabus & Flashcard mastery persisted locally
  const [masteredTopicIds, setMasteredTopicIds] = useState<string[]>(() =>
    readLocalStringArray(MASTERED_TOPICS_KEY),
  );
  const [masteredFlashcardIds, setMasteredFlashcardIds] = useState<string[]>(() =>
    readLocalStringArray(MASTERED_FLASHCARDS_KEY),
  );

  // Local IndexedDB study state
  const [savedMolecules, setSavedMolecules] = useState<Molecule3D[]>([]);
  const [savedScans, setSavedScans] = useState<SavedScanRecord[]>([]);
  const [quizStats, setQuizStats] = useState<QuizStats>(DEFAULT_QUIZ_STATS);
  const [lastExportedAt, setLastExportedAt] = useState<string | null>(null);

  // Standard Firebase Auth state (openid, email, profile only) + First-Visit Onboarding Gate
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [onboardingSession, setOnboardingSession] = useState<OnboardingSession | null>(() =>
    readOnboardingSession(),
  );
  const [savedProfiles, setSavedProfiles] = useState<LocalScholarProfile[]>(() =>
    readSavedLocalProfiles(),
  );
  const [legalModal, setLegalModal] = useState<{ open: boolean; tab: LegalModalTab }>({
    open: false,
    tab: 'terms',
  });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [sensoryPrefs, setSensoryPrefs] = useState<SensoryPreferences>(() =>
    readSensoryPreferences(),
  );

  useEffect(() => {
    return subscribeSensoryPreferences((next) => setSensoryPrefs(next));
  }, []);

  // Global Ctrl+K / Cmd+K shortcut for instant JEE Command Palette
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const latestDataRef = useRef({
    molecules: savedMolecules,
    scans: savedScans,
    quizStats,
    lastExportedAt,
  });
  latestDataRef.current = {
    molecules: savedMolecules,
    scans: savedScans,
    quizStats,
    lastExportedAt,
  };

  useEffect(() => {
    void loadLocalStudyData().then((snap) => {
      setSavedMolecules(snap.molecules);
      setSavedScans(snap.scans);
      setQuizStats(snap.quizStats);
      setLastExportedAt(snap.lastExportedAt);
    });

    const unsub = subscribeAuthState((u) => {
      setUser(u);
      setAuthReady(true);
    });
    return () => {
      unsub();
    };
  }, []);

  const toggleMasteredTopic = (topicId: string) => {
    setMasteredTopicIds((prev) => {
      const next = prev.includes(topicId)
        ? prev.filter((id) => id !== topicId)
        : [...prev, topicId];
      try {
        localStorage.setItem(MASTERED_TOPICS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const toggleMasteredFlashcard = (cardId: string) => {
    setMasteredFlashcardIds((prev) => {
      const next = prev.includes(cardId)
        ? prev.filter((id) => id !== cardId)
        : [...prev, cardId];
      try {
        localStorage.setItem(MASTERED_FLASHCARDS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleChangeMolecule = (next: Molecule3D, pushHistory = true) => {
    if (!pushHistory) {
      setHistory((prev) => {
        const copy = [...prev];
        copy[historyIdx] = next;
        return copy;
      });
      return;
    }
    setHistory((prev) => [...prev.slice(0, historyIdx + 1), next].slice(-30));
    setHistoryIdx((idx) => Math.min(idx + 1, 29));
  };

  const handleOpenInLab = (mol: Molecule3D) => {
    handleChangeMolecule(mol, true);
    setRequestedLabTab('builder');
    setActiveModule('lab');
  };

  const jumpToOrganicTab = (tab: OrganicHubTab) => {
    setRequestedOrganicTab(tab);
    setActiveModule('organic');
  };

  const jumpToPhysicalTab = (tab: PhysicalSubTab) => {
    setRequestedPhysicalTab(tab);
    setActiveModule('physical');
  };

  const jumpToQuizTab = (tab: QuizHubTab, chapterId?: string) => {
    setRequestedQuizTab(tab);
    setRequestedQuizChapterId(chapterId ?? null);
    setActiveModule('quiz');
  };

  const jumpToLabTab = (tab: LabHubTab) => {
    setRequestedLabTab(tab);
    setActiveModule('lab');
  };

  const handleSaveMolecule = async (mol: Molecule3D) => {
    await saveMoleculeLocal(mol);
    const updated = await loadLocalStudyData();
    setSavedMolecules(updated.molecules);
  };

  const handleDeleteMolecule = async (id: string) => {
    await deleteMoleculeLocal(id);
    const updated = await loadLocalStudyData();
    setSavedMolecules(updated.molecules);
  };

  const handleSaveScan = async (scan: SavedScanRecord) => {
    await saveScanLocal(scan);
    const updated = await loadLocalStudyData();
    setSavedScans(updated.scans);
  };

  const handleDeleteScan = async (id: string) => {
    await deleteScanLocal(id);
    const updated = await loadLocalStudyData();
    setSavedScans(updated.scans);
  };

  const handleUpdateQuizStats = async (nextStats: QuizStats) => {
    setQuizStats(nextStats);
    await saveQuizStatsLocal(nextStats);
  };

  const handleGoogleSignIn = async (studyTrack: StudyTrack = 'JEE Mains & Advanced') => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const signedInUser = await signInWithGoogle();
      setUser(signedInUser);
      const now = new Date().toISOString();
      const nextSession = saveOnboardingSession({
        signedIn: true,
        mode: 'google',
        displayName: signedInUser.displayName || signedInUser.email?.split('@')[0] || 'Scholar',
        email: signedInUser.email ?? undefined,
        studyTrack: onboardingSession?.studyTrack ?? studyTrack,
        acceptedTerms: true,
        termsVersion: TERMS_VERSION,
        acceptedAt: onboardingSession?.acceptedAt ?? now,
        lastLoginAt: now,
      });
      setOnboardingSession(nextSession);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Google Sign-In was cancelled or failed.',
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLocalAuthSuccess = (payload: {
    displayName: string;
    email?: string;
    studyTrack: StudyTrack;
  }) => {
    const now = new Date().toISOString();
    const updatedProfiles = upsertSavedLocalProfile(payload);
    setSavedProfiles(updatedProfiles);
    const nextSession = saveOnboardingSession({
      signedIn: true,
      mode: 'local',
      displayName: payload.displayName,
      email: payload.email,
      studyTrack: payload.studyTrack,
      acceptedTerms: true,
      termsVersion: TERMS_VERSION,
      acceptedAt: now,
      lastLoginAt: now,
    });
    setOnboardingSession(nextSession);
    setAuthError(null);
    setActiveModule('home');
    triggerSensoryFeedback('quizCorrect');
  };

  const handleAcceptTermsForSignedInGoogle = (studyTrack: StudyTrack) => {
    if (!user) return;
    const now = new Date().toISOString();
    const nextSession = saveOnboardingSession({
      signedIn: true,
      mode: 'google',
      displayName: user.displayName || user.email?.split('@')[0] || 'Scholar',
      email: user.email ?? undefined,
      studyTrack,
      acceptedTerms: true,
      termsVersion: TERMS_VERSION,
      acceptedAt: now,
      lastLoginAt: now,
    });
    setOnboardingSession(nextSession);
  };

  const handleSignOut = async () => {
    if (user) {
      await signOutUser();
      setUser(null);
    }
    const nextSession = signOutOnboardingSession(onboardingSession);
    setOnboardingSession(nextSession);
    setSettingsOpen(false);
    setChatOpen(false);
  };

  const handleShareJsonBackup = async (): Promise<string> => {
    const payload = buildBackupPayload(latestDataRef.current);
    const res = await exportBackupWithWebShare(payload, true);
    if (res.status === 'cancelled') {
      return 'Share sheet dismissed.';
    }
    const now = new Date().toISOString();
    setLastExportedAt(now);
    await saveLastExportedAtLocal(now);
    return res.status === 'shared'
      ? `Shared ${res.filename} via system share sheet.`
      : `Web Share file export unavailable on this browser — downloaded ${res.filename} directly.`;
  };

  const handleDownloadJsonBackup = async (): Promise<string> => {
    const payload = buildBackupPayload(latestDataRef.current);
    const res = await exportBackupWithWebShare(payload, false);
    const now = new Date().toISOString();
    setLastExportedAt(now);
    await saveLastExportedAtLocal(now);
    return `Downloaded ${res.filename} from IndexedDB.`;
  };

  const handleImportJsonFile = async (file: File) => {
    const text = await readFileAsTextSafe(file);
    const parsed = parseBackupJson(text);
    await replaceAllLocalData(parsed);
    const reloaded = await loadLocalStudyData();
    setSavedMolecules(reloaded.molecules);
    setSavedScans(reloaded.scans);
    setQuizStats(reloaded.quizStats);
  };

  const searchQuery = typeof window !== 'undefined' ? window.location.search : '';
  const showAuthGate = shouldShowAuthGate({
    hasFirebaseUser: Boolean(user),
    session: onboardingSession,
    searchQuery,
  });

  const activeDisplayName =
    user?.displayName ||
    (onboardingSession?.signedIn ? onboardingSession.displayName : null);

  if (!authReady && showAuthGate) {
    return (
      <AppErrorBoundary>
        <div className="min-h-[100dvh] w-full bg-[var(--bg-canvas)] text-[var(--text-primary)] flex items-center justify-center p-6">
          <div className="flex items-center gap-3">
            <BrandLogo size="md" />
            <span className="font-editorial text-xl font-semibold">StereoLab 3D</span>
          </div>
        </div>
      </AppErrorBoundary>
    );
  }

  if (showAuthGate) {
    return (
      <AppErrorBoundary>
        <WelcomeAuthScreen
          activeTheme={activeTheme}
          onSelectTheme={setThemeId}
          authLoading={authLoading}
          authError={authError}
          savedProfiles={savedProfiles}
          initialAcceptedTerms={Boolean(
            onboardingSession?.acceptedTerms &&
              onboardingSession.termsVersion === TERMS_VERSION,
          )}
          existingFirebaseName={user?.displayName ?? user?.email ?? null}
          existingFirebaseEmail={user?.email ?? null}
          onGoogleContinue={(track) => handleGoogleSignIn(track)}
          onLocalAuthSuccess={handleLocalAuthSuccess}
          onAcceptTermsForSignedInGoogle={handleAcceptTermsForSignedInGoogle}
        />
      </AppErrorBoundary>
    );
  }

  return (
    <AppErrorBoundary>
      <div className="h-[100dvh] w-full max-w-full overflow-hidden flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
        {/* Architectural 3-Zone Top Navigation Bar (stays above chat popup so tapping chat icon toggles it cleanly) */}
        <header className="shrink-0 h-14 sm:h-[60px] px-3.5 sm:px-6 lg:px-8 bg-[var(--bg-surface)]/95 backdrop-blur-md border-b border-[var(--border-hairline)] flex items-center justify-between gap-3 sm:gap-6 lg:gap-8 relative z-[60] w-full max-w-full">
          {/* Zone 1: Sculpted Brand Wordmark */}
          <button
            type="button"
            data-testid="nav-home"
            aria-label="StereoLab 3D Home Studio"
            aria-current={activeModule === 'home' ? 'page' : undefined}
            onClick={() => setActiveModule('home')}
            className="flex items-center gap-2.5 text-left min-w-0 shrink group cursor-pointer"
          >
            <BrandLogo
              size="sm"
              className="group-hover:scale-[1.04] transition-transform duration-150"
            />
            <span className="font-editorial text-[18px] sm:text-[19px] font-semibold text-[var(--text-primary)] whitespace-nowrap truncate leading-none">
              StereoLab{' '}
              <span
                className="font-sans text-[12px] font-semibold align-top"
                style={{ color: 'var(--accent-secondary)' }}
              >
                3D
              </span>
              <span className="hidden sm:inline ml-1.5 font-mono-tabular text-[10px] font-semibold text-[var(--text-muted)]">
                {APP_VERSION}
              </span>
            </span>
          </button>

          {/* Zone 2: Clean Unboxed Single-Line Navigation Links (>= 768px) */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 lg:gap-7 h-full shrink-0"
          >
            {NAV_ITEMS.map(({ id, label, shortLabel }) => {
              const active = activeModule === id;
              return (
                <button
                  key={id}
                  type="button"
                  data-testid={`nav-${id}`}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => setActiveModule(id)}
                  className={`group relative h-full px-0.5 text-[13px] font-medium flex items-center transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-[var(--text-primary)] font-semibold'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span className="lg:hidden">{shortLabel}</span>
                  <span className="hidden lg:inline">{label}</span>
                  <span
                    aria-hidden="true"
                    className={`absolute inset-x-0 bottom-0 h-[2px] rounded-full origin-center transition-transform duration-200 ease-out ${
                      active
                        ? 'scale-x-100 opacity-100'
                        : 'scale-x-0 opacity-60 group-hover:scale-x-100'
                    }`}
                    style={{ backgroundColor: 'var(--accent-primary)' }}
                  />
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Understated Utility Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              data-testid="floating-gemini-chat-trigger"
              aria-pressed={chatOpen}
              aria-expanded={chatOpen}
              aria-label={
                chatOpen
                  ? 'Hide Gemini Chemistry Chat popup'
                  : 'Open Gemini Chemistry Chat popup with photo and video support'
              }
              title={chatOpen ? 'Hide Gemini Chat' : 'Open Gemini Chat'}
              onClick={() => {
                setChatOpen((prev) => !prev);
                triggerSensoryFeedback('quizSelect');
              }}
              style={
                chatOpen
                  ? {
                      backgroundColor: 'var(--accent-primary)',
                      color: 'var(--accent-contrast)',
                      borderColor: 'var(--accent-primary)',
                    }
                  : undefined
              }
              className={`studio-tab-btn h-8 sm:h-9 w-8 sm:w-auto sm:px-2.5 rounded-lg border flex items-center justify-center gap-1.5 text-xs font-semibold shrink-0 cursor-pointer ${
                chatOpen
                  ? 'shadow-xs'
                  : 'bg-transparent border-[var(--border-hairline)] text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-muted)]/60'
              }`}
            >
              <MessageSquare
                className="w-4 h-4 shrink-0"
                style={chatOpen ? undefined : { color: 'var(--accent-primary)' }}
              />
              <span className="hidden sm:inline">Chat</span>
            </button>

            <button
              type="button"
              data-testid="header-audio-toggle-btn"
              aria-pressed={sensoryPrefs.audioEnabled}
              aria-label={
                sensoryPrefs.audioEnabled
                  ? 'Mute subtle sound effects'
                  : 'Enable subtle sound effects'
              }
              title={
                sensoryPrefs.audioEnabled
                  ? 'Audio cues on (click to mute)'
                  : 'Audio cues muted (click to enable)'
              }
              onClick={() => {
                const next = saveSensoryPreferences({
                  audioEnabled: !sensoryPrefs.audioEnabled,
                });
                if (next.audioEnabled) {
                  triggerSensoryFeedback('atomSelect', { element: 'O' });
                }
              }}
              className={`w-8 h-8 sm:w-9 sm:h-9 rounded-lg border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                sensoryPrefs.audioEnabled
                  ? 'bg-transparent border-[var(--border-hairline)] text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-muted)]/60'
                  : 'bg-transparent border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {sensoryPrefs.audioEnabled ? (
                <Volume2
                  className="w-4 h-4 shrink-0"
                  style={{ color: 'var(--accent-secondary)' }}
                />
              ) : (
                <VolumeX className="w-4 h-4 shrink-0" />
              )}
            </button>

            <ThemeSwitcherPopover
              activeTheme={activeTheme}
              onSelectTheme={setThemeId}
            />

            <button
              type="button"
              data-testid="open-settings-btn"
              onClick={() => setSettingsOpen(true)}
              aria-label="Open Settings and Gemini API Key"
              className="h-8 sm:h-9 px-2.5 sm:px-3 rounded-lg bg-transparent hover:bg-[var(--bg-surface-muted)]/70 hover:border-[var(--border-strong)] border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-primary)] flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {activeDisplayName ? (
                <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-emerald-500 dark:text-[#34D399]" />
              ) : (
                <Settings
                  className="w-3.5 h-3.5 shrink-0"
                  style={{ color: 'var(--accent-secondary)' }}
                />
              )}
              <span className="hidden sm:inline">
                {activeDisplayName ? activeDisplayName.split(' ')[0] : 'Settings'}
              </span>
            </button>
          </div>
        </header>

        {/* Main Workspace Container with Smooth View-Transition on Module Switch */}
        <main className="flex-1 min-w-0 min-h-0 overflow-hidden">
          <div key={activeModule} className="h-full min-h-0 view-enter">
          {activeModule === 'home' && (
            <HomeWorkspace
              userName={activeDisplayName}
              activeMolecule={activeMolecule}
              activeTheme={activeTheme}
              onSelectTheme={setThemeId}
              savedMolecules={savedMolecules}
              savedScans={savedScans}
              quizStats={quizStats}
              masteredTopicIds={masteredTopicIds}
              masteredFlashcardIds={masteredFlashcardIds}
              onNavigate={setActiveModule}
              onOpenInLab={handleOpenInLab}
              onQuickPubChemSearch={(q) => {
                setPendingPubChemQuery(q);
                jumpToOrganicTab('isomers');
              }}
              onJumpToOrganicTab={jumpToOrganicTab}
              onJumpToPhysicalTab={jumpToPhysicalTab}
              onJumpToQuizTab={(tab) => jumpToQuizTab(tab)}
              onJumpToLabTab={jumpToLabTab}
              onLaunchArDesk={(mol) => {
                handleChangeMolecule(mol, true);
                setRequestedLabTab('builder');
                setRequestedArOpen(true);
                setActiveModule('lab');
              }}
              onOpenSettings={() => setSettingsOpen(true)}
              onOpenCommandPalette={() => setCommandPaletteOpen(true)}
            />
          )}

          {activeModule === 'organic' && (
            <OrganicHubWorkspace
              initialTab={requestedOrganicTab}
              onConsumeInitialTab={() => setRequestedOrganicTab(null)}
              masteredTopicIds={masteredTopicIds}
              onToggleMasteredTopic={toggleMasteredTopic}
              masteredFlashcardIds={masteredFlashcardIds}
              onToggleFlashcardMastered={toggleMasteredFlashcard}
              savedMolecules={savedMolecules}
              savedScans={savedScans}
              onOpenInLab={handleOpenInLab}
              onSaveMolecule={handleSaveMolecule}
              onDeleteMolecule={handleDeleteMolecule}
              onDeleteScan={handleDeleteScan}
              lastExportedAt={lastExportedAt}
              initialPubChemQuery={pendingPubChemQuery}
              onConsumeInitialQuery={() => setPendingPubChemQuery(null)}
              onNavigate={setActiveModule}
              onJumpToOrganicQuiz={(chapterId) => jumpToQuizTab('organic', chapterId)}
              onOpenSettings={() => setSettingsOpen(true)}
              onOpenCommandPalette={() => setCommandPaletteOpen(true)}
            />
          )}

          {activeModule === 'inorganic' && (
            <InorganicWorkspace
              initialSubTab={requestedInorganicTab}
              onConsumeInitialSubTab={() => setRequestedInorganicTab(null)}
              onNavigate={setActiveModule}
              onOpenSettings={() => setSettingsOpen(true)}
              onOpenCommandPalette={() => setCommandPaletteOpen(true)}
            />
          )}

          {activeModule === 'physical' && (
            <PhysicalWorkspace
              initialSubTab={requestedPhysicalTab}
              onConsumeInitialSubTab={() => setRequestedPhysicalTab(null)}
              onNavigate={setActiveModule}
              onJumpToPhysicalQuiz={() => jumpToQuizTab('physical')}
              onOpenSettings={() => setSettingsOpen(true)}
              onOpenCommandPalette={() => setCommandPaletteOpen(true)}
            />
          )}

          {activeModule === 'quiz' && (
            <QuizHubWorkspace
              initialTab={requestedQuizTab}
              initialChapterId={requestedQuizChapterId}
              onConsumeInitialTarget={() => {
                setRequestedQuizTab(null);
                setRequestedQuizChapterId(null);
              }}
              quizStats={quizStats}
              onUpdateQuizStats={handleUpdateQuizStats}
              onNavigate={setActiveModule}
              onOpenSettings={() => setSettingsOpen(true)}
              onOpenCommandPalette={() => setCommandPaletteOpen(true)}
            />
          )}

          {activeModule === 'lab' && (
            <LabHubWorkspace
              initialTab={requestedLabTab}
              onConsumeInitialTab={() => setRequestedLabTab(null)}
              molecule={activeMolecule}
              savedMolecules={savedMolecules}
              onChangeMolecule={handleChangeMolecule}
              onUndo={() => setHistoryIdx((i) => Math.max(0, i - 1))}
              onRedo={() => setHistoryIdx((i) => Math.min(history.length - 1, i + 1))}
              canUndo={historyIdx > 0}
              canRedo={historyIdx < history.length - 1}
              onSaveMolecule={handleSaveMolecule}
              onSaveScan={handleSaveScan}
              onOpenInLab={handleOpenInLab}
              initialArOpen={requestedArOpen}
              onConsumeInitialAr={() => setRequestedArOpen(false)}
              onNavigate={setActiveModule}
              onOpenSettings={() => setSettingsOpen(true)}
              onOpenCommandPalette={() => setCommandPaletteOpen(true)}
            />
          )}
          </div>
        </main>

        {/* Compact 5-Column Mobile Bottom Dock (< 768px only) */}
        <nav
          aria-label="Mobile navigation"
          className="md:hidden shrink-0 w-full max-w-full min-h-[52px] px-1.5 pt-0.5 pb-[max(0.25rem,env(safe-area-inset-bottom))] bg-[var(--bg-surface)] border-t border-[var(--border-hairline)] grid grid-cols-5 items-center gap-1"
        >
          {NAV_ITEMS.map(({ id, shortLabel, icon: Icon }) => {
            const active = activeModule === id;
            return (
              <button
                key={id}
                type="button"
                data-testid={`mobile-nav-${id}`}
                aria-current={active ? 'page' : undefined}
                onClick={() => setActiveModule(id)}
                style={
                  active
                    ? {
                        color: 'var(--accent-primary)',
                        backgroundColor: 'var(--accent-soft)',
                      }
                    : undefined
                }
                className={`min-w-0 w-full min-h-[44px] flex flex-col items-center justify-center gap-0.5 py-1 px-1 rounded-xl text-[10px] font-semibold transition-colors whitespace-nowrap overflow-hidden cursor-pointer ${
                  active ? '' : 'text-[var(--text-secondary)]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="leading-[1.15] truncate max-w-full">{shortLabel}</span>
              </button>
            );
          })}
        </nav>

        {/* Account, Gemini API Key (BYOK), Local IndexedDB & Backup Modal */}
        <SettingsAuthModal
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          user={user}
          authLoading={authLoading}
          authError={authError}
          onGoogleSignIn={() => handleGoogleSignIn()}
          onSignOut={handleSignOut}
          lastExportedAt={lastExportedAt}
          onShareJsonBackup={handleShareJsonBackup}
          onDownloadJsonBackup={handleDownloadJsonBackup}
          onImportJsonFile={handleImportJsonFile}
          localCounts={{
            molecules: savedMolecules.length,
            scans: savedScans.length,
            quizAnswered: quizStats.totalAnswered,
          }}
          onboardingSession={onboardingSession}
          onOpenLegalModal={(tab) => {
            setSettingsOpen(false);
            setLegalModal({ open: true, tab });
          }}
        />

        {/* Terms & Conditions + Integrations Directory Modal */}
        <TermsAndIntegrationsModal
          open={legalModal.open}
          initialTab={legalModal.tab}
          acceptedAt={onboardingSession?.acceptedAt ?? null}
          onClose={() => setLegalModal((prev) => ({ ...prev, open: false }))}
        />

        {/* Quick Keyboard Command Palette (Ctrl+K / Cmd+K) */}
        <CommandPaletteModal
          open={commandPaletteOpen}
          onClose={() => setCommandPaletteOpen(false)}
          onNavigate={setActiveModule}
          onJumpToOrganicTab={jumpToOrganicTab}
          onJumpToPhysicalTab={jumpToPhysicalTab}
          onJumpToQuizTab={(tab) => jumpToQuizTab(tab)}
          onJumpToLabTab={jumpToLabTab}
          onOpenInLab={handleOpenInLab}
          onSelectTheme={setThemeId}
          onOpenSettings={() => setSettingsOpen(true)}
        />

        {/* Non-obstructive 90% Popup Gemini Chat Overlay (toggled from main bar without disturbing current tab) */}
        <FloatingGeminiChat
          open={chatOpen}
          onClose={() => setChatOpen(false)}
          activeModule={activeModule}
          activeMolecule={activeMolecule}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      </div>
    </AppErrorBoundary>
  );
}
