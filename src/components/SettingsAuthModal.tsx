import React, { useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  HardDrive,
  KeyRound,
  Loader2,
  LogOut,
  Settings,
  Share2,
  ShieldCheck,
  Trash2,
  Upload,
  Vibrate,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  clearStoredByokRecord,
  maskApiKey,
  readStoredByokRecord,
  saveStoredByokRecord,
  validateGeminiApiKeyLive,
  validateGeminiKeyFormat,
  type StoredByokRecord,
} from '../services/byokKey';
import {
  isVibrationSupported,
  readSensoryPreferences,
  saveSensoryPreferences,
  subscribeSensoryPreferences,
  triggerSensoryFeedback,
  type SensoryPreferences,
} from '../services/sensoryFeedback';
import { BrandLogo } from './BrandLogo';
import { TERMS_VERSION, type OnboardingSession } from '../services/onboardingGate';
import type { LegalModalTab } from './TermsAndIntegrationsModal';

interface SettingsAuthModalProps {
  open: boolean;
  onClose: () => void;
  user: User | null;
  authLoading: boolean;
  authError: string | null;
  onGoogleSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  lastExportedAt: string | null;
  onShareJsonBackup: () => Promise<string>;
  onDownloadJsonBackup: () => Promise<string>;
  onImportJsonFile: (file: File) => Promise<void>;
  localCounts: { molecules: number; scans: number; quizAnswered: number };
  onboardingSession?: OnboardingSession | null;
  onOpenLegalModal?: (tab: LegalModalTab) => void;
}

export const SettingsAuthModal: React.FC<SettingsAuthModalProps> = ({
  open,
  onClose,
  user,
  authLoading,
  authError,
  onGoogleSignIn,
  onSignOut,
  lastExportedAt,
  onShareJsonBackup,
  onDownloadJsonBackup,
  onImportJsonFile,
  localCounts,
  onboardingSession,
  onOpenLegalModal,
}) => {
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const [backupFeedback, setBackupFeedback] = useState<string | null>(null);
  const [backupError, setBackupError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // BYOK Gemini API key state
  const [storedByok, setStoredByok] = useState<StoredByokRecord | null>(() =>
    readStoredByokRecord(),
  );
  const [keyInput, setKeyInput] = useState<string>(() => readStoredByokRecord()?.apiKey ?? '');
  const [showKey, setShowKey] = useState(false);
  const [keyValidating, setKeyValidating] = useState(false);
  const [lastNetworkErrorKey, setLastNetworkErrorKey] = useState<string | null>(null);
  const [keyFeedback, setKeyFeedback] = useState<{
    kind: 'success' | 'warning' | 'error';
    message: string;
  } | null>(null);

  // Subtle Audio & Haptics preferences
  const [sensoryPrefs, setSensoryPrefs] = useState<SensoryPreferences>(() =>
    readSensoryPreferences(),
  );
  const vibrationAvailable = isVibrationSupported();

  useEffect(() => {
    return subscribeSensoryPreferences((next) => setSensoryPrefs(next));
  }, []);

  // Refresh stored BYOK record whenever modal opens
  useEffect(() => {
    if (!open) return;
    const latest = readStoredByokRecord();
    setStoredByok(latest);
    setKeyInput(latest?.apiKey ?? '');
    setShowKey(false);
    setKeyFeedback(null);
    setLastNetworkErrorKey(null);
    setSensoryPrefs(readSensoryPreferences());
  }, [open]);

  // Close on Escape key
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleValidateAndSaveKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setLastNetworkErrorKey(null);
    const format = validateGeminiKeyFormat(keyInput);
    if (!format.valid) {
      setKeyFeedback({
        kind: 'error',
        message: format.error || 'Please enter a valid Gemini API key.',
      });
      return;
    }

    // Update input cleanly if clipboard quotes / env prefixes were stripped
    if (format.cleaned !== keyInput) {
      setKeyInput(format.cleaned);
    }

    setKeyValidating(true);
    setKeyFeedback(null);
    try {
      const result = await validateGeminiApiKeyLive(format.cleaned);
      if (result.valid) {
        const saved = saveStoredByokRecord(format.cleaned, true);
        setStoredByok(saved);
        setKeyInput(saved.apiKey);
        setKeyFeedback({
          kind: result.status === 'quota' ? 'warning' : 'success',
          message: result.message,
        });
      } else {
        if (result.status === 'network') {
          setLastNetworkErrorKey(format.cleaned);
        }
        setKeyFeedback({
          kind: 'error',
          message: result.message,
        });
      }
    } finally {
      setKeyValidating(false);
    }
  };

  const handleSaveUnverifiedOffline = () => {
    if (!lastNetworkErrorKey) return;
    const saved = saveStoredByokRecord(lastNetworkErrorKey, false);
    setStoredByok(saved);
    setLastNetworkErrorKey(null);
    setKeyFeedback({
      kind: 'warning',
      message:
        'Saved key locally. It will be verified automatically the next time you run an AI tool.',
    });
  };

  const handleClearKey = () => {
    clearStoredByokRecord();
    setStoredByok(null);
    setKeyInput('');
    setShowKey(false);
    setKeyFeedback({
      kind: 'warning',
      message: 'Gemini API key removed from this browser.',
    });
  };

  const handleShare = async () => {
    setBusy(true);
    setBackupError(null);
    try {
      const msg = await onShareJsonBackup();
      setBackupFeedback(msg);
    } catch (err) {
      setBackupError(err instanceof Error ? err.message : 'Unable to share backup JSON.');
    } finally {
      setBusy(false);
    }
  };

  const handleDownload = async () => {
    setBusy(true);
    setBackupError(null);
    try {
      const msg = await onDownloadJsonBackup();
      setBackupFeedback(msg);
    } catch (err) {
      setBackupError(err instanceof Error ? err.message : 'Unable to export backup JSON.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      className="backdrop-enter fixed inset-0 z-[70] bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="modal-enter w-full max-w-xl max-h-[90dvh] flex flex-col overflow-hidden rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-2xl text-[var(--text-primary)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Fixed Non-Overlapping Modal Header */}
        <div className="shrink-0 px-4 sm:px-5 py-4 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <BrandLogo size="sm" />
            <div className="min-w-0">
              <h2
                id="settings-modal-title"
                className="font-display text-base sm:text-lg font-bold text-[var(--text-primary)] flex items-center gap-1.5 truncate"
              >
                <Settings
                  className="w-4 h-4 shrink-0"
                  style={{ color: 'var(--accent-primary)' }}
                />
                <span className="truncate">Settings &amp; API Key</span>
              </h2>
              <p className="text-xs text-[var(--text-secondary)] truncate">
                Bring Your Own Gemini Key, Account &amp; Local Study Backup
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings modal"
            className="w-9 h-9 rounded-lg bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* 1. Bring Your Own Key (BYOK) Gemini API Key Section */}
          <section
            aria-labelledby="byok-section-heading"
            className="p-4 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-strong)] space-y-3.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <KeyRound
                  className="w-4 h-4 shrink-0"
                  style={{ color: 'var(--accent-primary)' }}
                />
                <h3
                  id="byok-section-heading"
                  className="font-display text-sm font-bold text-[var(--text-primary)]"
                >
                  Gemini API Key (BYOK)
                </h3>
              </div>

              {storedByok?.validated ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-[#34D399]">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Verified ({maskApiKey(storedByok.apiKey)})</span>
                </span>
              ) : storedByok ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-600 dark:text-[#FBBF24]">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>Needs Verification</span>
                </span>
              ) : (
                <span className="text-[11px] font-medium text-[var(--text-muted)]">
                  Not configured
                </span>
              )}
            </div>

            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Add your personal Google AI Studio Gemini API key to run{' '}
              <strong className="text-[var(--text-primary)]">
                Deep AI Stereochemistry, 3D Isomer Generation, Camera Photo Scans
              </strong>{' '}
              and JEE Tutor Q&amp;A directly from this browser—including on static deployments.
            </p>

            <form onSubmit={(e) => void handleValidateAndSaveKey(e)} className="space-y-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="byok-gemini-key-input"
                    className="text-xs font-semibold text-[var(--text-primary)]"
                  >
                    Gemini API Key
                  </label>
                  <a
                    href="https://aistudio.google.com/apikey"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold hover:underline"
                    style={{ color: 'var(--accent-primary)' }}
                  >
                    <span>Get key in Google AI Studio</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                <div className="flex items-center gap-1.5">
                  <div className="relative flex-1 min-w-0">
                    <input
                      id="byok-gemini-key-input"
                      data-testid="byok-key-input"
                      type={showKey ? 'text' : 'password'}
                      value={keyInput}
                      onChange={(e) => {
                        setKeyInput(e.target.value);
                        if (keyFeedback) setKeyFeedback(null);
                      }}
                      autoComplete="off"
                      spellCheck={false}
                      placeholder="Paste Google AI Studio key (AIza... or AQ....)"
                      className="w-full h-10 pl-3 pr-10 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] focus:border-[var(--accent-primary)] focus:outline-none font-mono-tabular text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowKey((v) => !v)}
                      aria-label={showKey ? 'Hide Gemini API key' : 'Show Gemini API key'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      {showKey ? (
                        <EyeOff className="w-3.5 h-3.5" />
                      ) : (
                        <Eye className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="submit"
                  data-testid="byok-validate-save-btn"
                  disabled={keyValidating || !keyInput.trim()}
                  className="studio-btn-primary h-10 px-4 rounded-xl text-xs font-semibold flex items-center gap-1.5 disabled:opacity-45 cursor-pointer"
                >
                  {keyValidating ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <ShieldCheck className="w-3.5 h-3.5" />
                  )}
                  <span>{keyValidating ? 'Validating Key...' : 'Validate & Save Key'}</span>
                </button>

                {lastNetworkErrorKey && !keyValidating && (
                  <button
                    type="button"
                    onClick={handleSaveUnverifiedOffline}
                    className="h-10 px-3.5 rounded-xl bg-[var(--bg-surface)] hover:border-[var(--accent-primary)] border border-[var(--border-hairline)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
                  >
                    Save Offline &amp; Verify Later
                  </button>
                )}

                {storedByok && (
                  <button
                    type="button"
                    data-testid="byok-clear-btn"
                    disabled={keyValidating}
                    onClick={handleClearKey}
                    className="h-10 px-3.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/18 border border-rose-500/35 text-xs font-semibold text-rose-600 dark:text-[#FB7185] flex items-center gap-1.5 disabled:opacity-45 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove Key</span>
                  </button>
                )}
              </div>
            </form>

            {keyFeedback && (
              <div
                role={keyFeedback.kind === 'error' ? 'alert' : 'status'}
                data-testid="byok-feedback"
                className={`p-3 rounded-xl border text-xs leading-relaxed flex items-start gap-2 ${
                  keyFeedback.kind === 'success'
                    ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-700 dark:text-[#34D399]'
                    : keyFeedback.kind === 'warning'
                      ? 'bg-amber-500/10 border-amber-500/35 text-amber-700 dark:text-[#FBBF24]'
                      : 'bg-rose-500/10 border-rose-500/40 text-rose-600 dark:text-[#FB7185]'
                }`}
              >
                {keyFeedback.kind === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>{keyFeedback.message}</span>
              </div>
            )}

            <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">
              Saved only in this browser&apos;s <span className="font-mono-tabular">localStorage</span> and sent directly to Google&apos;s Gemini API via HTTPS headers—never stored on third-party servers. Remove your key when using a shared device.
            </p>
          </section>

          {/* 2. Subtle Audio Feedback & Vibration Haptics Section */}
          <section
            aria-labelledby="sensory-section-heading"
            data-testid="settings-sensory-section"
            className="p-4 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] space-y-3.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                {sensoryPrefs.audioEnabled ? (
                  <Volume2
                    className="w-4 h-4 shrink-0"
                    style={{ color: 'var(--accent-secondary)' }}
                  />
                ) : (
                  <VolumeX className="w-4 h-4 shrink-0 text-[var(--text-muted)]" />
                )}
                <h3
                  id="sensory-section-heading"
                  className="font-display text-sm font-bold text-[var(--text-primary)]"
                >
                  Audio Feedback &amp; Vibration Haptics
                </h3>
              </div>
              <span className="font-mono-tabular text-[11px] text-[var(--text-muted)]">
                {sensoryPrefs.audioEnabled ? `Audio ${Math.round(sensoryPrefs.volume * 100)}%` : 'Muted'} ·{' '}
                {sensoryPrefs.hapticsEnabled ? 'Haptics On' : 'Haptics Off'}
              </span>
            </div>

            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Restrained laboratory acoustics and gentle tactile pulses when clicking 3D atoms &amp; bonds, flipping stereocenters, or checking quiz answers.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {/* Audio Toggle */}
              <div className="p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[var(--text-primary)]">
                    Subtle Sound Cues
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    Synthesized Web Audio tones
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={sensoryPrefs.audioEnabled}
                  aria-label="Toggle subtle sound cues"
                  data-testid="settings-audio-toggle"
                  onClick={() => {
                    const next = saveSensoryPreferences({
                      audioEnabled: !sensoryPrefs.audioEnabled,
                    });
                    if (next.audioEnabled) {
                      triggerSensoryFeedback('atomSelect', { element: 'O' });
                    }
                  }}
                  style={
                    sensoryPrefs.audioEnabled
                      ? { backgroundColor: 'var(--accent-primary)' }
                      : undefined
                  }
                  className={`relative w-10 h-6 rounded-full transition-colors shrink-0 cursor-pointer ${
                    sensoryPrefs.audioEnabled
                      ? ''
                      : 'bg-[var(--bg-elevated)] border border-[var(--border-strong)]'
                  }`}
                >
                  <span
                    className={`block w-4 h-4 rounded-full bg-white shadow-xs transition-transform ${
                      sensoryPrefs.audioEnabled ? 'translate-x-5' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {/* Haptics Toggle */}
              <div className="p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1">
                    <Vibrate className="w-3.5 h-3.5 shrink-0 text-[var(--text-muted)]" />
                    <span>Vibration Haptics</span>
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {vibrationAvailable ? 'Tactile device pulse' : 'Supported on mobile browsers'}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={sensoryPrefs.hapticsEnabled}
                  aria-label="Toggle vibration haptics"
                  data-testid="settings-haptics-toggle"
                  onClick={() => {
                    const next = saveSensoryPreferences({
                      hapticsEnabled: !sensoryPrefs.hapticsEnabled,
                    });
                    if (next.hapticsEnabled) {
                      triggerSensoryFeedback('bondInteract', { bondOrder: 2 });
                    }
                  }}
                  style={
                    sensoryPrefs.hapticsEnabled
                      ? { backgroundColor: 'var(--accent-primary)' }
                      : undefined
                  }
                  className={`relative w-10 h-6 rounded-full transition-colors shrink-0 cursor-pointer ${
                    sensoryPrefs.hapticsEnabled
                      ? ''
                      : 'bg-[var(--bg-elevated)] border border-[var(--border-strong)]'
                  }`}
                >
                  <span
                    className={`block w-4 h-4 rounded-full bg-white shadow-xs transition-transform ${
                      sensoryPrefs.hapticsEnabled ? 'translate-x-5' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* Volume Slider */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label
                  htmlFor="sensory-volume-slider"
                  className="font-medium text-[var(--text-secondary)]"
                >
                  Acoustic Level
                </label>
                <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                  {Math.round(sensoryPrefs.volume * 100)}%
                </span>
              </div>
              <input
                id="sensory-volume-slider"
                data-testid="settings-audio-volume"
                type="range"
                min={15}
                max={80}
                step={5}
                disabled={!sensoryPrefs.audioEnabled}
                value={Math.round(sensoryPrefs.volume * 100)}
                onChange={(e) => {
                  saveSensoryPreferences({ volume: Number(e.target.value) / 100 });
                }}
                className="w-full accent-[var(--accent-primary)] disabled:opacity-40 cursor-pointer"
              />
            </div>

            {/* Preview Tactile Cues */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-[11px] font-medium text-[var(--text-muted)]">
                Preview:
              </span>
              <button
                type="button"
                data-testid="test-cue-bond"
                onClick={() => triggerSensoryFeedback('bondInteract', { bondOrder: 2 })}
                className="h-7 px-2.5 rounded-lg bg-[var(--bg-surface)] hover:border-[var(--accent-primary)] border border-[var(--border-hairline)] text-[11px] font-semibold text-[var(--text-primary)] whitespace-nowrap shrink-0 cursor-pointer"
              >
                3D Bond
              </button>
              <button
                type="button"
                data-testid="test-cue-correct"
                onClick={() => triggerSensoryFeedback('quizCorrect')}
                className="h-7 px-2.5 rounded-lg bg-[var(--bg-surface)] hover:border-emerald-500/60 border border-[var(--border-hairline)] text-[11px] font-semibold text-emerald-600 dark:text-[#34D399] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Correct Chime
              </button>
              <button
                type="button"
                data-testid="test-cue-incorrect"
                onClick={() => triggerSensoryFeedback('quizIncorrect')}
                className="h-7 px-2.5 rounded-lg bg-[var(--bg-surface)] hover:border-rose-500/60 border border-[var(--border-hairline)] text-[11px] font-semibold text-rose-600 dark:text-[#FB7185] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Incorrect Pulse
              </button>
            </div>
          </section>

          {/* 3. Standard Firebase Google Sign-In Section (openid, email, profile only) */}
          <section className="space-y-3">
            {user ? (
              <div className="p-4 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[var(--text-primary)] truncate flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-500 dark:text-[#34D399] shrink-0" />
                    <span>{user.displayName || 'Signed in with Google'}</span>
                  </p>
                  <p className="text-xs text-[var(--text-secondary)] truncate">{user.email}</p>
                  <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                    Standard Firebase Auth (openid, email, profile)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void onSignOut()}
                  className="px-3.5 py-1.5 rounded-xl bg-rose-500/12 border border-rose-500/40 text-xs font-semibold text-rose-600 dark:text-[#FB7185] flex items-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="text-sm font-bold text-[var(--text-primary)]">
                    Sign in with Google
                  </p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Standard Firebase Auth (openid, email, profile only—zero cloud drive permissions).
                  </p>
                </div>
                <button
                  type="button"
                  disabled={authLoading}
                  onClick={() => void onGoogleSignIn()}
                  className="gsi-material-button shrink-0"
                >
                  <div className="gsi-material-button-content-wrapper">
                    <div className="gsi-material-button-icon">
                      <svg
                        version="1.1"
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 48 48"
                        className="w-4 h-4 block"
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
                    </div>
                    <span>{authLoading ? 'Signing in...' : 'Sign in with Google'}</span>
                  </div>
                </button>
              </div>
            )}

            {!user && onboardingSession?.signedIn && (
              <div className="p-4 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[var(--text-primary)] truncate flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-500 dark:text-[#34D399] shrink-0" />
                    <span>{onboardingSession.displayName}</span>
                  </p>
                  <p className="text-xs text-[var(--text-secondary)] truncate">
                    {onboardingSession.studyTrack}
                    {onboardingSession.email ? ` · ${onboardingSession.email}` : ''}
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                    Local Study Profile · Private on-device IndexedDB vault
                  </p>
                </div>
                <button
                  type="button"
                  data-testid="settings-sign-out-btn"
                  onClick={() => void onSignOut()}
                  className="px-3.5 py-1.5 rounded-xl bg-rose-500/12 border border-rose-500/40 text-xs font-semibold text-rose-600 dark:text-[#FB7185] flex items-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            )}

            {authError && (
              <p className="text-xs text-rose-500 dark:text-[#FB7185] bg-rose-500/10 border border-rose-500/40 rounded-2xl p-3">
                {authError}
              </p>
            )}
          </section>

          {/* 4. Terms & Conditions and Platform Integrations */}
          {onOpenLegalModal && (
            <section className="p-4 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5 min-w-0">
                <p className="text-xs font-bold text-[var(--text-primary)]">
                  Terms &amp; Platform Integrations
                </p>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  {onboardingSession?.acceptedTerms
                    ? `Terms v${onboardingSession.termsVersion || TERMS_VERSION} accepted on ${new Date(onboardingSession.acceptedAt).toLocaleDateString()}`
                    : `Terms & Conditions v${TERMS_VERSION}`}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  data-testid="settings-open-terms-btn"
                  onClick={() => onOpenLegalModal('terms')}
                  className="h-8 px-3 rounded-lg bg-[var(--bg-surface)] hover:border-[var(--accent-primary)] border border-[var(--border-hairline)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
                >
                  Terms
                </button>
                <button
                  type="button"
                  data-testid="settings-open-integrations-btn"
                  onClick={() => onOpenLegalModal('integrations')}
                  className="h-8 px-3 rounded-lg bg-[var(--bg-surface)] hover:border-[var(--accent-primary)] border border-[var(--border-hairline)] text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
                >
                  Integrations
                </button>
              </div>
            </section>
          )}

          {/* 3. Local IndexedDB + Manual JSON Export / Web Share / Import */}
          <section className="p-4 rounded-2xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <HardDrive
                  className="w-4 h-4 shrink-0"
                  style={{ color: 'var(--accent-secondary)' }}
                />
                <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                  IndexedDB Storage & Portable JSON Backup
                </h3>
              </div>
              <span className="font-mono-tabular text-xs text-[var(--text-secondary)]">
                {localCounts.molecules} mols · {localCounts.scans} scans · {localCounts.quizAnswered} quiz
              </span>
            </div>

            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Saved molecules, AI camera scans, and quiz stats stay privately on this device in IndexedDB. Export or restore your archive anytime as a portable JSON file.
            </p>

            <p className="text-xs text-[var(--text-secondary)]">
              Last exported:{' '}
              <span className="font-mono-tabular text-[var(--text-primary)]">
                {lastExportedAt ? new Date(lastExportedAt).toLocaleString() : 'Not exported yet'}
              </span>
            </p>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleShare()}
                className="studio-btn-primary px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 disabled:opacity-45 cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Share Backup</span>
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => void handleDownload()}
                className="px-3.5 py-2 rounded-xl bg-[var(--bg-surface)] hover:border-[var(--accent-primary)] border border-[var(--border-hairline)] text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5 disabled:opacity-45 transition-colors cursor-pointer"
              >
                <Download
                  className="w-3.5 h-3.5"
                  style={{ color: 'var(--accent-secondary)' }}
                />
                <span>Download JSON</span>
              </button>

              <input
                ref={importInputRef}
                type="file"
                accept=".json,application/json,text/plain"
                className="hidden"
                onChange={async (e) => {
                  const inputEl = e.currentTarget;
                  const f = inputEl.files?.[0];
                  if (!f) return;
                  setBackupError(null);
                  try {
                    await onImportJsonFile(f);
                    setBackupFeedback('Backup JSON imported into IndexedDB successfully.');
                  } catch (err) {
                    setBackupError(
                      err instanceof Error ? err.message : 'Failed to parse backup JSON.',
                    );
                  } finally {
                    inputEl.value = '';
                  }
                }}
              />
              <button
                type="button"
                disabled={busy}
                onClick={() => importInputRef.current?.click()}
                className="px-3.5 py-2 rounded-xl bg-[var(--bg-surface)] hover:border-[var(--accent-primary)] border border-[var(--border-hairline)] text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5 disabled:opacity-45 transition-colors cursor-pointer"
              >
                <Upload
                  className="w-3.5 h-3.5"
                  style={{ color: 'var(--accent-primary)' }}
                />
                <span>Import JSON</span>
              </button>
            </div>

            {backupFeedback && (
              <p className="text-xs text-emerald-600 dark:text-[#34D399] font-medium flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>{backupFeedback}</span>
              </p>
            )}
            {backupError && (
              <p className="text-xs text-rose-500 dark:text-[#FB7185] font-medium">{backupError}</p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
