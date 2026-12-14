import React, { useEffect, useState } from 'react';
import {
  Atom,
  BookOpen,
  Camera,
  Check,
  Database,
  FileCheck2,
  HardDrive,
  Layers,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import {
  STEREOLAB_FEATURE_MODULES,
  STEREOLAB_INTEGRATIONS,
  TERMS_AND_PRIVACY_SECTIONS,
  TERMS_VERSION,
} from '../services/onboardingGate';
import { BrandLogo } from './BrandLogo';

export type LegalModalTab = 'terms' | 'integrations';

interface TermsAndIntegrationsModalProps {
  open: boolean;
  initialTab?: LegalModalTab;
  acceptedAt?: string | null;
  onClose: () => void;
  onAcceptTerms?: () => void;
}

const INTEGRATION_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  'threejs-webgl': Atom,
  'gemini-vision': Sparkles,
  'pubchem-nih': Database,
  'firebase-auth': ShieldCheck,
  'indexeddb-vault': HardDrive,
  'webrtc-sensory': Camera,
};

export const TermsAndIntegrationsModal: React.FC<TermsAndIntegrationsModalProps> = ({
  open,
  initialTab = 'terms',
  acceptedAt,
  onClose,
  onAcceptTerms,
}) => {
  const [tab, setTab] = useState<LegalModalTab>(initialTab);

  useEffect(() => {
    if (open) {
      setTab(initialTab);
    }
  }, [open, initialTab]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="terms-integrations-title"
      data-testid="terms-modal"
      className="backdrop-enter fixed inset-0 z-[80] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="modal-enter w-full max-w-2xl max-h-[88dvh] flex flex-col overflow-hidden rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-2xl text-[var(--text-primary)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="shrink-0 px-4 sm:px-6 py-4 border-b border-[var(--border-hairline)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <BrandLogo size="sm" />
            <div className="min-w-0">
              <h2
                id="terms-integrations-title"
                className="font-editorial text-base sm:text-lg font-semibold text-[var(--text-primary)] truncate"
              >
                StereoLab 3D · Terms &amp; Platform Directory
              </h2>
              <p className="text-xs text-[var(--text-secondary)] truncate">
                Version {TERMS_VERSION}
                {acceptedAt
                  ? ` · Accepted ${new Date(acceptedAt).toLocaleDateString()}`
                  : ' · Educational Chemistry Studio'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close terms and integrations modal"
            className="w-9 h-9 rounded-lg bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="shrink-0 px-4 sm:px-6 pt-3 pb-2 border-b border-[var(--border-hairline)] bg-[var(--bg-surface-muted)]/40">
          <div
            role="tablist"
            aria-label="Legal and platform sections"
            className="inline-flex items-center gap-1 p-1 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'terms'}
              data-testid="terms-modal-tab-terms"
              onClick={() => setTab('terms')}
              className={`h-8 px-3.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                tab === 'terms'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs border border-[var(--border-hairline)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <FileCheck2 className="w-3.5 h-3.5 shrink-0" />
              <span>Terms &amp; Privacy</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'integrations'}
              data-testid="terms-modal-tab-integrations"
              onClick={() => setTab('integrations')}
              className={`h-8 px-3.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                tab === 'integrations'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs border border-[var(--border-hairline)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Layers className="w-3.5 h-3.5 shrink-0" />
              <span>Integrations &amp; Features</span>
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 py-4 space-y-5">
          {tab === 'terms' ? (
            <div className="space-y-4">
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                By signing up, logging in, or continuing into StereoLab 3D, you agree to the
                following terms of educational use and local-first privacy commitments.
              </p>

              <div className="divide-y divide-[var(--border-hairline)] border-y border-[var(--border-hairline)]">
                {TERMS_AND_PRIVACY_SECTIONS.map((section) => (
                  <article key={section.id} className="py-3.5 space-y-1.5">
                    <h3 className="font-display text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                      {section.title}
                    </h3>
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                      {section.body}
                    </p>
                  </article>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Integrations */}
              <section className="space-y-3">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                    Integrated Engines &amp; Services
                  </h3>
                  <span className="font-mono-tabular text-[11px] text-[var(--text-muted)]">
                    {STEREOLAB_INTEGRATIONS.length} active integrations
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {STEREOLAB_INTEGRATIONS.map((item) => {
                    const Icon = INTEGRATION_ICONS[item.id] ?? BookOpen;
                    return (
                      <div
                        key={item.id}
                        className="p-3.5 rounded-2xl bg-[var(--bg-surface-muted)]/60 border border-[var(--border-hairline)] space-y-1.5"
                      >
                        <div className="flex items-center gap-2">
                          <Icon className="w-4 h-4 shrink-0 text-[var(--accent-primary)]" />
                          <p className="text-xs font-bold text-[var(--text-primary)] leading-snug">
                            {item.name}
                          </p>
                        </div>
                        <p className="text-[11px] text-[var(--text-muted)] font-medium">
                          {item.category}
                        </p>
                        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                          {item.summary}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Features */}
              <section className="space-y-3">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                    Chemistry Modules &amp; Capabilities
                  </h3>
                  <span className="font-mono-tabular text-[11px] text-[var(--text-muted)]">
                    {STEREOLAB_FEATURE_MODULES.length} workspaces
                  </span>
                </div>
                <div className="divide-y divide-[var(--border-hairline)] border-y border-[var(--border-hairline)]">
                  {STEREOLAB_FEATURE_MODULES.map((mod) => (
                    <div
                      key={mod.id}
                      className="py-3 flex flex-col sm:flex-row sm:items-baseline justify-between gap-1.5"
                    >
                      <div className="space-y-0.5 pr-3">
                        <p className="text-xs font-bold text-[var(--text-primary)]">
                          {mod.title}
                        </p>
                        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                          {mod.summary}
                        </p>
                      </div>
                      <span className="font-mono-tabular text-[11px] font-semibold text-[var(--accent-secondary)] whitespace-nowrap shrink-0">
                        {mod.metric}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="shrink-0 px-4 sm:px-6 py-3.5 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] text-[var(--text-muted)]">
            StereoLab 3D · Terms v{TERMS_VERSION}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-3.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer"
            >
              Close
            </button>
            {onAcceptTerms && (
              <button
                type="button"
                data-testid="terms-modal-accept-btn"
                onClick={() => {
                  onAcceptTerms();
                  onClose();
                }}
                className="studio-btn-primary h-9 px-4 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5 shrink-0" />
                <span>Accept Terms &amp; Continue</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
