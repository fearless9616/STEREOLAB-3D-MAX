import React, { useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Command,
  Copy,
  Mail,
} from 'lucide-react';
import type { AppModule } from '../types/chemistry';
import type { OrganicHubTab } from './OrganicHubWorkspace';
import type { PhysicalSubTab } from './PhysicalWorkspace';
import type { QuizHubTab } from './QuizHubWorkspace';
import type { LabHubTab } from './LabHubWorkspace';
import { BrandLogo } from './BrandLogo';
import {
  TermsAndIntegrationsModal,
  type LegalModalTab,
} from './TermsAndIntegrationsModal';
import {
  APP_VERSION,
  readOnboardingSession,
} from '../services/onboardingGate';

interface StudioFooterProps {
  onNavigate?: (module: AppModule) => void;
  onJumpToOrganicTab?: (tab: OrganicHubTab) => void;
  onJumpToPhysicalTab?: (tab: PhysicalSubTab) => void;
  onJumpToQuizTab?: (tab: QuizHubTab) => void;
  onJumpToLabTab?: (tab: LabHubTab) => void;
  onOpenSettings?: () => void;
  onOpenCommandPalette?: () => void;
}

const SUPPORT_EMAIL = 'meeranali419@gmail.com';
const GITHUB_URL = 'https://github.com/fearless9616';

export const StudioFooter: React.FC<StudioFooterProps> = ({
  onNavigate,
  onJumpToOrganicTab,
  onJumpToPhysicalTab,
  onJumpToQuizTab,
  onJumpToLabTab,
  onOpenSettings,
  onOpenCommandPalette,
}) => {
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [legalOpen, setLegalOpen] = useState(false);
  const [legalTab, setLegalTab] = useState<LegalModalTab>('terms');

  const openLegal = (tab: LegalModalTab) => {
    setLegalTab(tab);
    setLegalOpen(true);
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      // Fallback: open mail client if clipboard unavailable
      window.location.href = `mailto:${SUPPORT_EMAIL}`;
    }
  };

  return (
    <footer
      data-testid="studio-footer"
      className="mt-8 pt-8 pb-6 border-t border-[var(--border-hairline)] text-[var(--text-secondary)]"
    >
      <div className="space-y-7">
        {/* Top Row: Brand Identity, Quick Studio Links & Crafted India Stamp */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          {/* Brand & Creator Identity */}
          <div className="md:col-span-5 space-y-3 min-w-0">
            <div className="flex items-center gap-2.5">
              <BrandLogo size="sm" />
              <div className="min-w-0">
                <p className="font-editorial text-base font-semibold text-[var(--text-primary)] leading-tight">
                  StereoLab 3D{' '}
                  <span className="font-mono-tabular text-[11px] font-semibold text-[var(--text-muted)]">
                    {APP_VERSION}
                  </span>
                </p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Class 11 &amp; 12 JEE Organic · Inorganic · Physical Chemistry
                </p>
              </div>
            </div>

            <p className="text-xs text-[var(--text-secondary)] leading-relaxed max-w-sm">
              Minimal interactive 3D molecular studio, orbital visualizer, AR desk projector, and chapterwise JEE Mains &amp; Advanced practice workbench.
            </p>

            {/* Creator Attribution & Direct Contact Links */}
            <div className="pt-1 space-y-2">
              <p className="text-xs text-[var(--text-secondary)]">
                Crafted by{' '}
                <span className="font-semibold text-[var(--text-primary)]">
                  Meeran Ali
                </span>{' '}
                <span className="text-[var(--text-muted)]">aka</span>{' '}
                <a
                  href={GITHUB_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono-tabular font-semibold hover:underline"
                  style={{ color: 'var(--accent-primary)' }}
                >
                  fearless9616
                </a>
              </p>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
                <a
                  href={GITHUB_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="footer-github-link"
                  className="inline-flex items-center gap-1.5 text-[var(--text-primary)] hover:underline whitespace-nowrap"
                >
                  <svg
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    className="w-3.5 h-3.5 fill-current shrink-0"
                  >
                    <path d="M12 0.5C5.65 0.5 0.5 5.65 0.5 12c0 5.08 3.29 9.39 7.86 10.91 0.58 0.11 0.79-0.25 0.79-0.56 0-0.27-0.01-1.18-0.02-2.14-3.2 0.7-3.88-1.36-3.88-1.36-0.52-1.33-1.28-1.69-1.28-1.69-1.05-0.72 0.08-0.7 0.08-0.7 1.16 0.08 1.77 1.19 1.77 1.19 1.03 1.77 2.71 1.26 3.37 0.96 0.1-0.75 0.4-1.26 0.73-1.55-2.55-0.29-5.24-1.28-5.24-5.68 0-1.26 0.45-2.28 1.19-3.09-0.12-0.29-0.52-1.46 0.11-3.05 0 0 0.97-0.31 3.17 1.18a11.04 11.04 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18 0.63 1.59 0.23 2.76 0.11 3.05 0.74 0.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.39-5.26 5.67 0.42 0.36 0.78 1.06 0.78 2.14 0 1.54-0.01 2.79-0.01 3.17 0 0.31 0.21 0.68 0.8 0.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35 0.5 12 0.5z" />
                  </svg>
                  <span>github.com/fearless9616</span>
                  <ArrowUpRight className="w-3 h-3 text-[var(--text-muted)]" />
                </a>

                <div className="inline-flex items-center gap-1.5 min-w-0">
                  <a
                    href={`mailto:${SUPPORT_EMAIL}`}
                    data-testid="footer-email-link"
                    className="inline-flex items-center gap-1.5 text-[var(--text-primary)] hover:underline truncate"
                  >
                    <Mail
                      className="w-3.5 h-3.5 shrink-0"
                      style={{ color: 'var(--accent-secondary)' }}
                    />
                    <span className="truncate">{SUPPORT_EMAIL}</span>
                  </a>
                  <button
                    type="button"
                    data-testid="footer-copy-email-btn"
                    onClick={() => void handleCopyEmail()}
                    aria-label="Copy support email address"
                    title="Copy support email"
                    className="p-1 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] transition-colors cursor-pointer shrink-0"
                  >
                    {copiedEmail ? (
                      <Check className="w-3.5 h-3.5 text-emerald-500 dark:text-[#34D399]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                  {copiedEmail && (
                    <span className="text-[11px] font-medium text-emerald-600 dark:text-[#34D399]">
                      Copied
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Minimal Studio Navigation Links */}
          <div className={`md:col-span-4 grid ${onNavigate ? 'grid-cols-2' : 'grid-cols-1'} gap-4 text-xs`}>
            {onNavigate && (
              <div className="space-y-2">
                <p className="font-display font-semibold text-[var(--text-primary)]">
                  Sections
                </p>
                <ul className="space-y-1.5">
                  <li>
                    <button
                      type="button"
                      onClick={() => onNavigate('organic')}
                      className="hover:text-[var(--text-primary)] hover:underline transition-colors cursor-pointer"
                    >
                      Organic Chemistry
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => onNavigate('inorganic')}
                      className="hover:text-[var(--text-primary)] hover:underline transition-colors cursor-pointer"
                    >
                      Inorganic Studio
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => onNavigate('physical')}
                      className="hover:text-[var(--text-primary)] hover:underline transition-colors cursor-pointer"
                    >
                      Physical Chemistry
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => onNavigate('quiz')}
                      className="hover:text-[var(--text-primary)] hover:underline transition-colors cursor-pointer"
                    >
                      JEE Quiz Hub (226 Qs)
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => onNavigate('lab')}
                      className="hover:text-[var(--text-primary)] hover:underline transition-colors cursor-pointer"
                    >
                      3D Lab &amp; AR Desk
                    </button>
                  </li>
                </ul>
              </div>
            )}

            <div className="space-y-2">
              <p className="font-display font-semibold text-[var(--text-primary)]">
                JEE Power Tools
              </p>
              <ul className="space-y-1.5">
                <li>
                  <button
                    type="button"
                    onClick={() =>
                      onJumpToQuizTab ? onJumpToQuizTab('grand-mock') : onNavigate?.('quiz')
                    }
                    className="hover:text-[var(--text-primary)] hover:underline transition-colors cursor-pointer"
                  >
                    Full-Syllabus Grand Mock
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() =>
                      onJumpToPhysicalTab
                        ? onJumpToPhysicalTab('formulas')
                        : onNavigate?.('physical')
                    }
                    className="hover:text-[var(--text-primary)] hover:underline transition-colors cursor-pointer"
                  >
                    Physical Formula Vault
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() =>
                      onJumpToOrganicTab ? onJumpToOrganicTab('tests') : onNavigate?.('organic')
                    }
                    className="hover:text-[var(--text-primary)] hover:underline transition-colors cursor-pointer"
                  >
                    Organic Wet-Lab Tests
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() =>
                      onJumpToLabTab ? onJumpToLabTab('scan') : onNavigate?.('lab')
                    }
                    className="hover:text-[var(--text-primary)] hover:underline transition-colors cursor-pointer"
                  >
                    AI Photo &amp; Sketch Scanner
                  </button>
                </li>
                {onOpenSettings && (
                  <li>
                    <button
                      type="button"
                      onClick={onOpenSettings}
                      className="hover:text-[var(--text-primary)] hover:underline transition-colors cursor-pointer"
                    >
                      Gemini API Key &amp; Backup
                    </button>
                  </li>
                )}
              </ul>
            </div>
          </div>

          {/* Stamped "Made with ❤️ in India" Architectural Seal + Quick Search Trigger */}
          <div className="md:col-span-3 flex flex-col items-start md:items-end justify-between gap-3.5">
            <div
              data-testid="made-in-india-stamp"
              className="relative overflow-hidden rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-3 shadow-xs transition-transform duration-200 hover:-translate-y-0.5"
            >
              {/* Subtle Indian Tricolor Hairline Crest */}
              <div
                aria-hidden="true"
                className="absolute top-0 inset-x-0 h-[2.5px] grid grid-cols-3"
              >
                <span className="bg-[#FF9933]/85" />
                <span className="bg-slate-200 dark:bg-slate-100/90" />
                <span className="bg-[#138808]/85" />
              </div>

              <div className="flex items-center gap-2.5 pt-0.5">
                <div
                  aria-hidden="true"
                  className="w-8 h-8 rounded-full border border-dashed border-[var(--border-strong)] flex items-center justify-center text-sm shrink-0 bg-[var(--bg-surface-muted)]"
                >
                  <span role="img" aria-label="heart">
                    ❤️
                  </span>
                </div>
                <div className="leading-tight">
                  <p className="font-display text-xs font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap">
                    Made with ❤️ in India
                  </p>
                  <p className="font-mono-tabular text-[10px] text-[var(--text-muted)] mt-0.5 whitespace-nowrap">
                    Meeran Ali · fearless9616
                  </p>
                </div>
              </div>
            </div>

            {onOpenCommandPalette && (
              <button
                type="button"
                data-testid="footer-command-btn"
                onClick={onOpenCommandPalette}
                className="h-8 px-3 rounded-lg bg-[var(--bg-surface)] hover:border-[var(--accent-primary)] border border-[var(--border-hairline)] text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Command className="w-3.5 h-3.5 shrink-0" />
                <span>Quick Jump</span>
                <kbd className="font-mono-tabular text-[10px] text-[var(--text-muted)] px-1 py-0.5 rounded bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]">
                  Ctrl K
                </kbd>
              </button>
            )}
          </div>
        </div>

        {/* Bottom Quiet Legal & Attribution Bar */}
        <div className="pt-4 border-t border-[var(--border-hairline)] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
          <p>
            © {new Date().getFullYear()} StereoLab 3D {APP_VERSION} · Built for JEE Mains &amp; Advanced Class 11 &amp; 12 scholars.
          </p>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span>100% Local-First Vault</span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              data-testid="footer-terms-btn"
              onClick={() => openLegal('terms')}
              className="hover:text-[var(--text-primary)] hover:underline cursor-pointer"
            >
              Terms &amp; Conditions
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              data-testid="footer-integrations-btn"
              onClick={() => openLegal('integrations')}
              className="hover:text-[var(--text-primary)] hover:underline cursor-pointer"
            >
              Integrations &amp; Features
            </button>
          </div>
        </div>
      </div>

      <TermsAndIntegrationsModal
        open={legalOpen}
        initialTab={legalTab}
        acceptedAt={readOnboardingSession()?.acceptedAt ?? null}
        onClose={() => setLegalOpen(false)}
      />
    </footer>
  );
};
