import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Atom,
  BookOpen,
  Camera,
  Check,
  ChevronDown,
  Database,
  HardDrive,
  Loader2,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import type { StudioThemeId, StudioThemePalette } from '../theme/studioThemes';
import {
  APP_VERSION,
  STEREOLAB_FEATURE_MODULES,
  STEREOLAB_INTEGRATIONS,
  STUDY_TRACKS,
  TERMS_VERSION,
  validateLocalLogInInput,
  validateLocalSignUpInput,
  type LocalScholarProfile,
  type StudyTrack,
} from '../services/onboardingGate';
import { BrandLogo } from './BrandLogo';
import { ThemeSwitcherPopover } from './ThemeSwitcherPopover';
import {
  TermsAndIntegrationsModal,
  type LegalModalTab,
} from './TermsAndIntegrationsModal';

interface WelcomeAuthScreenProps {
  activeTheme: StudioThemePalette;
  onSelectTheme: (id: StudioThemeId) => void;
  authLoading: boolean;
  authError: string | null;
  savedProfiles: LocalScholarProfile[];
  initialAcceptedTerms?: boolean;
  existingFirebaseName?: string | null;
  existingFirebaseEmail?: string | null;
  onGoogleContinue: (studyTrack: StudyTrack) => Promise<void>;
  onLocalAuthSuccess: (payload: {
    displayName: string;
    email?: string;
    studyTrack: StudyTrack;
  }) => void;
  onAcceptTermsForSignedInGoogle?: (studyTrack: StudyTrack) => void;
}

const INTEGRATION_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  'threejs-webgl': Atom,
  'gemini-vision': Sparkles,
  'pubchem-nih': Database,
  'firebase-auth': ShieldCheck,
  'indexeddb-vault': HardDrive,
  'webrtc-sensory': Camera,
};

export const WelcomeAuthScreen: React.FC<WelcomeAuthScreenProps> = ({
  activeTheme,
  onSelectTheme,
  authLoading,
  authError,
  savedProfiles,
  initialAcceptedTerms = false,
  existingFirebaseName,
  existingFirebaseEmail,
  onGoogleContinue,
  onLocalAuthSuccess,
  onAcceptTermsForSignedInGoogle,
}) => {
  const [authTab, setAuthTab] = useState<'signup' | 'login'>(
    savedProfiles.length > 0 ? 'login' : 'signup',
  );
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [studyTrack, setStudyTrack] = useState<StudyTrack>('JEE Mains & Advanced');
  const [loginIdentifier, setLoginIdentifier] = useState(
    savedProfiles[0]?.displayName ?? '',
  );
  const [acceptedTerms, setAcceptedTerms] = useState(initialAcceptedTerms);

  const [formErrors, setFormErrors] = useState<{
    fullName?: string;
    email?: string;
    identifier?: string;
    terms?: string;
  }>({});

  const [legalModalOpen, setLegalModalOpen] = useState(false);
  const [legalModalTab, setLegalModalTab] = useState<LegalModalTab>('terms');

  const openLegalModal = (tab: LegalModalTab) => {
    setLegalModalTab(tab);
    setLegalModalOpen(true);
  };

  const handleGoogleClick = async () => {
    if (!acceptedTerms) {
      setFormErrors((prev) => ({
        ...prev,
        terms: 'Please accept the Terms & Conditions before continuing.',
      }));
      return;
    }
    setFormErrors({});
    if (existingFirebaseName && onAcceptTermsForSignedInGoogle) {
      onAcceptTermsForSignedInGoogle(studyTrack);
      return;
    }
    await onGoogleContinue(studyTrack);
  };

  const handleSignUpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = validateLocalSignUpInput({
      fullName,
      email,
      acceptedTerms,
    });
    if (!result.valid) {
      setFormErrors(result.errors);
      return;
    }
    setFormErrors({});
    onLocalAuthSuccess({
      displayName: result.cleanedName,
      email: result.cleanedEmail,
      studyTrack,
    });
  };

  const handleLogInSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = validateLocalLogInInput({
      identifier: loginIdentifier,
      acceptedTerms,
      savedProfiles,
    });
    if (!result.valid) {
      setFormErrors(result.errors);
      return;
    }
    setFormErrors({});
    if (result.matchedProfile) {
      onLocalAuthSuccess({
        displayName: result.matchedProfile.displayName,
        email: result.matchedProfile.email,
        studyTrack: result.matchedProfile.studyTrack,
      });
    } else {
      const looksLikeEmail = result.cleanedIdentifier.includes('@');
      const derivedName = looksLikeEmail
        ? result.cleanedIdentifier.split('@')[0].replace(/[._-]+/g, ' ').trim() ||
          'Scholar'
        : result.cleanedIdentifier;
      onLocalAuthSuccess({
        displayName: derivedName,
        email: looksLikeEmail ? result.cleanedIdentifier.toLowerCase() : undefined,
        studyTrack,
      });
    }
  };

  const handleQuickSelectProfile = (profile: LocalScholarProfile) => {
    setLoginIdentifier(profile.displayName);
    setStudyTrack(profile.studyTrack);
    if (!acceptedTerms) {
      setFormErrors({
        terms: 'Please accept the Terms & Conditions before continuing.',
      });
      return;
    }
    setFormErrors({});
    onLocalAuthSuccess({
      displayName: profile.displayName,
      email: profile.email,
      studyTrack: profile.studyTrack,
    });
  };

  return (
    <div
      data-testid="welcome-auth-screen"
      className="min-h-[100dvh] w-full max-w-full overflow-x-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col"
    >
      {/* Slim Architectural Top Header */}
      <header className="shrink-0 h-14 sm:h-16 px-4 sm:px-8 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/90 backdrop-blur-md flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <BrandLogo size="sm" />
          <span className="font-editorial text-lg sm:text-xl font-semibold text-[var(--text-primary)] whitespace-nowrap leading-none">
            StereoLab{' '}
            <span
              className="font-sans text-xs font-semibold align-top"
              style={{ color: 'var(--accent-secondary)' }}
            >
              3D
            </span>
            <span className="ml-1.5 font-mono-tabular text-[11px] font-semibold text-[var(--text-muted)]">
              {APP_VERSION}
            </span>
          </span>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            data-testid="welcome-open-terms-header-btn"
            onClick={() => openLegalModal('terms')}
            className="hidden sm:inline-flex h-8 px-3 rounded-lg border border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] items-center transition-colors whitespace-nowrap cursor-pointer"
          >
            Terms &amp; Privacy
          </button>
          <ThemeSwitcherPopover
            activeTheme={activeTheme}
            onSelectTheme={onSelectTheme}
          />
        </div>
      </header>

      {/* Main Split Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 lg:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-9 items-start">
          {/* Right on Desktop, First on Mobile: Sign Up / Log In Card */}
          <section
            aria-labelledby="auth-card-heading"
            className="order-1 lg:order-2 lg:col-span-5 lg:sticky lg:top-8"
          >
            <div className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-lg p-5 sm:p-6 space-y-5">
              {/* Header + Segmented Auth Mode Switch */}
              <div className="space-y-3.5">
                <div className="flex items-center justify-between gap-3">
                  <h2
                    id="auth-card-heading"
                    className="font-editorial text-xl sm:text-2xl font-semibold text-[var(--text-primary)] leading-tight"
                  >
                    {existingFirebaseName
                      ? 'Confirm Terms to Enter'
                      : authTab === 'signup'
                        ? 'Create your study space'
                        : 'Welcome back'}
                  </h2>
                  {!existingFirebaseName && (
                    <div
                      role="tablist"
                      aria-label="Authentication mode"
                      className="inline-flex items-center p-1 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] shrink-0"
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={authTab === 'signup'}
                        data-testid="auth-tab-signup"
                        onClick={() => {
                          setAuthTab('signup');
                          setFormErrors({});
                        }}
                        className={`h-7 px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                          authTab === 'signup'
                            ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        Sign Up
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={authTab === 'login'}
                        data-testid="auth-tab-login"
                        onClick={() => {
                          setAuthTab('login');
                          setFormErrors({});
                        }}
                        className={`h-7 px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                          authTab === 'login'
                            ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        Log In
                      </button>
                    </div>
                  )}
                </div>

                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  {existingFirebaseName
                    ? `Signed in as ${existingFirebaseName}${existingFirebaseEmail ? ` (${existingFirebaseEmail})` : ''}. Review and accept Terms v${TERMS_VERSION} to unlock your studio.`
                    : authTab === 'signup'
                      ? 'Sign up with Google via Firebase Auth or start immediately with a private on-device study profile.'
                      : 'Sign in with Google or resume an existing study profile stored on this device.'}
                </p>
              </div>

              {/* Mandatory Terms & Conditions Acceptance Box */}
              <div
                className={`p-3.5 rounded-2xl border transition-colors ${
                  formErrors.terms
                    ? 'bg-rose-500/8 border-rose-500/50'
                    : acceptedTerms
                      ? 'bg-emerald-500/6 border-emerald-500/35'
                      : 'bg-[var(--bg-surface-muted)]/70 border-[var(--border-hairline)]'
                }`}
              >
                <label
                  htmlFor="accept-terms-checkbox"
                  className="flex items-start gap-3 cursor-pointer select-none"
                >
                  <input
                    id="accept-terms-checkbox"
                    data-testid="accept-terms-checkbox"
                    type="checkbox"
                    checked={acceptedTerms}
                    onChange={(e) => {
                      setAcceptedTerms(e.target.checked);
                      if (e.target.checked && formErrors.terms) {
                        setFormErrors((prev) => ({ ...prev, terms: undefined }));
                      }
                    }}
                    className="mt-0.5 w-4 h-4 rounded accent-[var(--accent-primary)] shrink-0 cursor-pointer"
                  />
                  <span className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    I accept the{' '}
                    <button
                      type="button"
                      data-testid="open-terms-link"
                      onClick={(e) => {
                        e.preventDefault();
                        openLegalModal('terms');
                      }}
                      className="font-semibold underline underline-offset-2 hover:opacity-80 cursor-pointer"
                      style={{ color: 'var(--accent-primary)' }}
                    >
                      Terms &amp; Conditions
                    </button>{' '}
                    and{' '}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        openLegalModal('terms');
                      }}
                      className="font-semibold underline underline-offset-2 hover:opacity-80 cursor-pointer"
                      style={{ color: 'var(--accent-primary)' }}
                    >
                      Privacy Notice
                    </button>{' '}
                    (v{TERMS_VERSION}) and acknowledge the educational scope and integrated APIs.
                  </span>
                </label>

                {formErrors.terms && (
                  <p
                    role="alert"
                    data-testid="terms-error-msg"
                    className="mt-2 text-xs font-medium text-rose-600 dark:text-[#FB7185] flex items-center gap-1.5"
                  >
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>{formErrors.terms}</span>
                  </p>
                )}
              </div>

              {/* Primary Real Firebase Google Sign-In CTA */}
              <div className="space-y-2">
                <button
                  type="button"
                  data-testid="welcome-google-btn"
                  disabled={authLoading}
                  onClick={() => void handleGoogleClick()}
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-900 border border-slate-300 shadow-xs text-sm font-semibold flex items-center justify-center gap-2.5 transition-colors disabled:opacity-55 cursor-pointer"
                >
                  {authLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin text-slate-700" />
                  ) : (
                    <svg
                      version="1.1"
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 48 48"
                      aria-hidden="true"
                      className="w-4 h-4 block shrink-0"
                    >
                      <path
                        fill="#EA4335"
                        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                      />
                      <path
                        fill="#4285F4"
                        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                      />
                      <path
                        fill="#34A853"
                        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                      />
                    </svg>
                  )}
                  <span>
                    {existingFirebaseName
                      ? `Continue as ${existingFirebaseName.split(' ')[0]}`
                      : authLoading
                        ? 'Connecting to Google...'
                        : authTab === 'signup'
                          ? 'Sign up with Google'
                          : 'Log in with Google'}
                  </span>
                </button>

                {authError && (
                  <p
                    role="alert"
                    className="text-xs text-rose-600 dark:text-[#FB7185] bg-rose-500/10 border border-rose-500/35 rounded-xl p-2.5 leading-relaxed"
                  >
                    {authError}
                  </p>
                )}
              </div>

              {!existingFirebaseName && (
                <>
                  {/* Hairline Divider */}
                  <div className="relative flex items-center gap-3">
                    <div className="flex-1 h-px bg-[var(--border-hairline)]" />
                    <span className="text-[11px] font-medium text-[var(--text-muted)] whitespace-nowrap">
                      or use an on-device study profile
                    </span>
                    <div className="flex-1 h-px bg-[var(--border-hairline)]" />
                  </div>

                  {authTab === 'signup' ? (
                    <form
                      onSubmit={handleSignUpSubmit}
                      noValidate
                      className="space-y-3.5"
                    >
                      <div className="space-y-1">
                        <label
                          htmlFor="signup-fullname"
                          className="block text-xs font-semibold text-[var(--text-primary)]"
                        >
                          Full Name
                        </label>
                        <input
                          id="signup-fullname"
                          data-testid="signup-name-input"
                          type="text"
                          autoComplete="name"
                          value={fullName}
                          onChange={(e) => {
                            setFullName(e.target.value);
                            if (formErrors.fullName) {
                              setFormErrors((prev) => ({
                                ...prev,
                                fullName: undefined,
                              }));
                            }
                          }}
                          placeholder="e.g. Aarav Sharma"
                          className="w-full h-11 px-3.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] focus:border-[var(--accent-primary)] focus:outline-none text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                        />
                        {formErrors.fullName && (
                          <p
                            role="alert"
                            data-testid="signup-name-error"
                            className="text-xs text-rose-600 dark:text-[#FB7185]"
                          >
                            {formErrors.fullName}
                          </p>
                        )}
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <label
                            htmlFor="signup-email"
                            className="text-xs font-semibold text-[var(--text-primary)]"
                          >
                            Email
                          </label>
                          <span className="text-[11px] text-[var(--text-muted)]">
                            Optional
                          </span>
                        </div>
                        <input
                          id="signup-email"
                          data-testid="signup-email-input"
                          type="email"
                          autoComplete="email"
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            if (formErrors.email) {
                              setFormErrors((prev) => ({
                                ...prev,
                                email: undefined,
                              }));
                            }
                          }}
                          placeholder="scholar@example.com"
                          className="w-full h-11 px-3.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] focus:border-[var(--accent-primary)] focus:outline-none text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                        />
                        {formErrors.email && (
                          <p
                            role="alert"
                            className="text-xs text-rose-600 dark:text-[#FB7185]"
                          >
                            {formErrors.email}
                          </p>
                        )}
                      </div>

                      <div className="space-y-1">
                        <label
                          htmlFor="signup-track"
                          className="block text-xs font-semibold text-[var(--text-primary)]"
                        >
                          Study Track
                        </label>
                        <div className="relative">
                          <select
                            id="signup-track"
                            data-testid="signup-track-select"
                            value={studyTrack}
                            onChange={(e) =>
                              setStudyTrack(e.target.value as StudyTrack)
                            }
                            className="w-full h-11 pl-3.5 pr-9 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] focus:border-[var(--accent-primary)] focus:outline-none text-sm text-[var(--text-primary)] appearance-none cursor-pointer"
                          >
                            {STUDY_TRACKS.map((track) => (
                              <option key={track} value={track}>
                                {track}
                              </option>
                            ))}
                          </select>
                          <ChevronDown
                            aria-hidden="true"
                            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]"
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        data-testid="signup-submit-btn"
                        className="studio-btn-primary w-full min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <span>Create Study Profile &amp; Enter Lab</span>
                        <ArrowRight className="w-4 h-4 shrink-0" />
                      </button>
                    </form>
                  ) : (
                    <div className="space-y-4">
                      {savedProfiles.length > 0 && (
                        <div className="space-y-2">
                          <p className="text-xs font-semibold text-[var(--text-secondary)]">
                            Saved profiles on this device
                          </p>
                          <div className="space-y-1.5">
                            {savedProfiles.slice(0, 3).map((prof) => (
                              <button
                                key={prof.id}
                                type="button"
                                data-testid={`saved-profile-${prof.id}`}
                                onClick={() => handleQuickSelectProfile(prof)}
                                className="w-full p-3 rounded-xl bg-[var(--bg-surface-muted)]/70 hover:bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] hover:border-[var(--accent-primary)] flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                              >
                                <div className="min-w-0">
                                  <p className="text-xs font-bold text-[var(--text-primary)] truncate">
                                    {prof.displayName}
                                  </p>
                                  <p className="text-[11px] text-[var(--text-muted)] truncate">
                                    {prof.studyTrack}
                                    {prof.email ? ` · ${prof.email}` : ''}
                                  </p>
                                </div>
                                <UserCheck className="w-4 h-4 shrink-0 text-[var(--accent-primary)]" />
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      <form
                        onSubmit={handleLogInSubmit}
                        noValidate
                        className="space-y-3.5"
                      >
                        <div className="space-y-1">
                          <label
                            htmlFor="login-identifier"
                            className="block text-xs font-semibold text-[var(--text-primary)]"
                          >
                            Name or Email
                          </label>
                          <input
                            id="login-identifier"
                            data-testid="login-identifier-input"
                            type="text"
                            autoComplete="username"
                            value={loginIdentifier}
                            onChange={(e) => {
                              setLoginIdentifier(e.target.value);
                              if (formErrors.identifier) {
                                setFormErrors((prev) => ({
                                  ...prev,
                                  identifier: undefined,
                                }));
                              }
                            }}
                            placeholder="Enter your profile name or email"
                            className="w-full h-11 px-3.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] focus:border-[var(--accent-primary)] focus:outline-none text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                          />
                          {formErrors.identifier && (
                            <p
                              role="alert"
                              data-testid="login-identifier-error"
                              className="text-xs text-rose-600 dark:text-[#FB7185]"
                            >
                              {formErrors.identifier}
                            </p>
                          )}
                        </div>

                        <button
                          type="submit"
                          data-testid="login-submit-btn"
                          className="studio-btn-primary w-full min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <span>Log In &amp; Open Studio</span>
                          <ArrowRight className="w-4 h-4 shrink-0" />
                        </button>
                      </form>
                    </div>
                  )}
                </>
              )}

              {/* Quiet Privacy Reassurance */}
              <div className="pt-2.5 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[11px] text-[var(--text-muted)] text-center">
                <span>Local-first IndexedDB vault</span>
                <span aria-hidden="true">·</span>
                <span>Zero Drive access</span>
                <span aria-hidden="true">·</span>
                <span>Sign out anytime</span>
              </div>
            </div>
          </section>

          {/* Left on Desktop, Second on Mobile: Editorial Intro + Integrations & Features */}
          <section className="order-2 lg:order-1 lg:col-span-7 space-y-6 min-w-0">
            {/* Editorial Headline */}
            <div className="space-y-2.5">
              <p className="text-xs font-medium text-[var(--text-muted)] flex flex-wrap items-center gap-x-2 gap-y-1">
                <span>Organic · Inorganic · Physical Chemistry</span>
                <span aria-hidden="true">·</span>
                <span>JEE Mains &amp; Advanced Workbench</span>
              </p>
              <h1
                className="font-editorial text-3xl sm:text-4xl lg:text-[38px] font-semibold tracking-tight text-[var(--text-primary)] leading-[1.12]"
                style={{ textWrap: 'balance' }}
              >
                Explore 3D stereochemistry, VSEPR geometry, and reaction mechanisms.
              </h1>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed max-w-2xl">
                Build constrained 3D structures at 60 FPS, compare enantiomers side by side, flip cyclohexane chairs in real time, and scan handwritten formulas with Gemini Vision.
              </p>
            </div>

            {/* Integrated Engines & Platforms */}
            <div className="space-y-3" data-testid="welcome-integrations-list">
              <div className="flex items-baseline justify-between gap-3 border-b border-[var(--border-hairline)] pb-1.5">
                <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
                  Integrations Provided
                </h2>
                <button
                  type="button"
                  onClick={() => openLegalModal('integrations')}
                  className="text-xs font-semibold hover:underline cursor-pointer"
                  style={{ color: 'var(--accent-primary)' }}
                >
                  Full directory
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {STEREOLAB_INTEGRATIONS.map((item) => {
                  const Icon = INTEGRATION_ICONS[item.id] ?? BookOpen;
                  return (
                    <div
                      key={item.id}
                      className="p-3 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] space-y-1"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Icon className="w-4 h-4 shrink-0 text-[var(--accent-primary)]" />
                        <h3 className="text-xs font-bold text-[var(--text-primary)] truncate">
                          {item.name}
                        </h3>
                      </div>
                      <p className="text-[11px] font-medium text-[var(--text-muted)]">
                        {item.category}
                      </p>
                      <p className="text-xs text-[var(--text-secondary)] leading-snug">
                        {item.summary}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Core Features Provided */}
            <div className="space-y-3.5" data-testid="welcome-features-list">
              <div className="flex items-baseline justify-between gap-3 border-b border-[var(--border-hairline)] pb-2">
                <h2 className="font-display text-sm font-bold text-[var(--text-primary)]">
                  Features Included in Your Studio
                </h2>
                <span className="font-mono-tabular text-[11px] text-[var(--text-muted)]">
                  6 integrated workspaces
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3.5">
                {STEREOLAB_FEATURE_MODULES.map((mod) => (
                  <div key={mod.id} className="flex items-start gap-2.5 min-w-0">
                    <span
                      aria-hidden="true"
                      className="mt-0.5 w-4 h-4 rounded-full bg-[var(--accent-soft)] text-[var(--accent-primary)] flex items-center justify-center shrink-0"
                    >
                      <Check className="w-2.5 h-2.5" />
                    </span>
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-baseline gap-x-2">
                        <h3 className="text-xs font-bold text-[var(--text-primary)]">
                          {mod.title}
                        </h3>
                        <span className="font-mono-tabular text-[11px] font-medium text-[var(--accent-secondary)]">
                          {mod.metric}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                        {mod.summary}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      </main>

      {/* Minimal Quiet Footer */}
      <footer className="shrink-0 border-t border-[var(--border-hairline)] px-4 sm:px-8 py-4 text-[11px] text-[var(--text-muted)]">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <p>
            © {new Date().getFullYear()} StereoLab 3D · Crafted by Meeran Ali (fearless9616) · Made with ❤️ in India
          </p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <button
              type="button"
              onClick={() => openLegalModal('terms')}
              className="hover:text-[var(--text-primary)] hover:underline cursor-pointer"
            >
              Terms &amp; Conditions
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => openLegalModal('integrations')}
              className="hover:text-[var(--text-primary)] hover:underline cursor-pointer"
            >
              Integrations &amp; Features
            </button>
          </div>
        </div>
      </footer>

      {/* Terms & Integrations Reader Modal */}
      <TermsAndIntegrationsModal
        open={legalModalOpen}
        initialTab={legalModalTab}
        onClose={() => setLegalModalOpen(false)}
        onAcceptTerms={() => {
          setAcceptedTerms(true);
          setFormErrors((prev) => ({ ...prev, terms: undefined }));
        }}
      />
    </div>
  );
};
