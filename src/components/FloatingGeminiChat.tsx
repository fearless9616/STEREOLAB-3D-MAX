import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Film,
  ImagePlus,
  Loader2,
  Send,
  Settings,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { AppModule, Molecule3D } from '../types/chemistry';
import {
  isByokRequiredError,
  sendQuickGeminiChat,
  type QuickChatMediaAttachment,
  type QuickChatTurn,
} from '../services/geminiClient';
import { triggerSensoryFeedback } from '../services/sensoryFeedback';
import { inferMediaMimeType, readFileAsDataUrlSafe } from '../services/fileReader';

interface FloatingGeminiChatProps {
  open: boolean;
  onClose: () => void;
  activeModule: AppModule;
  activeMolecule: Molecule3D;
  onOpenSettings: () => void;
}

interface ChatMessageItem {
  id: string;
  role: 'user' | 'model';
  text: string;
  attachment?: {
    kind: 'image' | 'video';
    previewUrl: string;
    fileName: string;
  };
}

interface PendingAttachment {
  kind: 'image' | 'video';
  mimeType: string;
  base64: string;
  previewUrl: string;
  fileName: string;
  sizeMb: number;
}

const MAX_MEDIA_BYTES = 18 * 1024 * 1024; // 18 MB raw limit (~24 MB base64, safely inside 30 MB server limit)

const QUICK_STARTERS = [
  'How do I check R/S when priority ④ is horizontal in a Fischer cross?',
  'Why is cis-1,3-cyclohexanediol more stable in the diaxial chair?',
  'Compare anti vs gauche stability in ethylene glycol Newman projection.',
];

async function maybeOptimizeChatImage(
  dataUrl: string,
  mimeType: string,
  rawBytes: number,
): Promise<{ dataUrl: string; mimeType: string }> {
  // Keep small standard PNG/JPEG/WEBP/GIF files untouched; downscale huge camera shots or non-standard formats (e.g. BMP/HEIC decoded by browser)
  const isStandard = /^image\/(jpeg|png|webp|gif)$/.test(mimeType);
  if (isStandard && rawBytes <= 2.2 * 1024 * 1024) {
    return { dataUrl, mimeType };
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const maxDim = 1440;
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        if (!w || !h) {
          resolve({ dataUrl, mimeType });
          return;
        }
        const scale = Math.min(1, maxDim / Math.max(w, h));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(w * scale));
        canvas.height = Math.max(1, Math.round(h * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({ dataUrl, mimeType });
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL('image/jpeg', 0.86);
        resolve({ dataUrl: compressed, mimeType: 'image/jpeg' });
      } catch {
        resolve({ dataUrl, mimeType });
      }
    };
    img.onerror = () => resolve({ dataUrl, mimeType });
    img.src = dataUrl;
  });
}

export const FloatingGeminiChat: React.FC<FloatingGeminiChatProps> = ({
  open,
  onClose,
  activeModule,
  activeMolecule,
  onOpenSettings,
}) => {
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [input, setInput] = useState('');
  const [pendingMedia, setPendingMedia] = useState<PendingAttachment | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<{ message: string; needsKey: boolean } | null>(null);

  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const focusTimer = window.setTimeout(() => textareaRef.current?.focus(), 60);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, sending, open]);

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>, kind: 'image' | 'video') => {
    const inputEl = e.currentTarget;
    const file = inputEl.files?.[0];
    if (!file) return;

    setError(null);
    try {
      if (file.size > MAX_MEDIA_BYTES) {
        setError({
          message: `${file.name} is ${(file.size / (1024 * 1024)).toFixed(1)} MB. Please attach a photo or short video under 18 MB.`,
          needsKey: false,
        });
        return;
      }

      const inferred = inferMediaMimeType(file.name, file.type, kind);
      if (!inferred.valid) {
        setError({
          message:
            kind === 'image'
              ? 'Please select a valid image file (JPG, PNG, WebP, or GIF).'
              : 'Please select a valid video file (MP4, WebM, MOV, or 3GP).',
          needsKey: false,
        });
        return;
      }

      // Read file bytes BEFORE clearing inputEl.value (prevents Android content:// NotReadableError)
      const rawDataUrl = await readFileAsDataUrlSafe(file, inferred.mimeType);
      const finalMedia =
        kind === 'image'
          ? await maybeOptimizeChatImage(rawDataUrl, inferred.mimeType, file.size)
          : { dataUrl: rawDataUrl, mimeType: inferred.mimeType };

      setPendingMedia({
        kind,
        mimeType: finalMedia.mimeType,
        base64: finalMedia.dataUrl,
        previewUrl: finalMedia.dataUrl,
        fileName: file.name || (kind === 'image' ? 'photo.jpg' : 'video.mp4'),
        sizeMb: Number((file.size / (1024 * 1024)).toFixed(2)),
      });
      triggerSensoryFeedback('atomSelect', { element: 'O' });
    } catch (err) {
      setError({
        message: err instanceof Error ? err.message : 'Unable to load attachment.',
        needsKey: false,
      });
    } finally {
      inputEl.value = '';
    }
  };

  const handleSend = async (overrideText?: string) => {
    const promptText = (overrideText ?? input).trim();
    if (sending || (!promptText && !pendingMedia)) return;

    setError(null);
    const currentMedia = pendingMedia;
    const history: QuickChatTurn[] = messages.slice(-10).map((m) => ({
      role: m.role,
      text: m.text,
    }));

    const userMsg: ChatMessageItem = {
      id: `u_${Date.now()}`,
      role: 'user',
      text:
        promptText ||
        (currentMedia?.kind === 'video'
          ? 'Analyze this chemistry video.'
          : 'Analyze this chemistry photo.'),
      attachment: currentMedia
        ? {
            kind: currentMedia.kind,
            previewUrl: currentMedia.previewUrl,
            fileName: currentMedia.fileName,
          }
        : undefined,
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!overrideText) setInput('');
    setPendingMedia(null);
    setSending(true);

    try {
      const mediaPayload: QuickChatMediaAttachment | null = currentMedia
        ? {
            base64: currentMedia.base64,
            mimeType: currentMedia.mimeType,
            kind: currentMedia.kind,
            fileName: currentMedia.fileName,
          }
        : null;

      const reply = await sendQuickGeminiChat({
        message: promptText,
        history,
        media: mediaPayload,
        activeModule,
        activeMoleculeName: activeMolecule.commonName || activeMolecule.iupacName,
        activeMoleculeFormula: activeMolecule.formula,
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `m_${Date.now()}`,
          role: 'model',
          text: reply,
        },
      ]);
      triggerSensoryFeedback('quizCorrect');
    } catch (err) {
      const needsKey = isByokRequiredError(err);
      setError({
        message:
          err instanceof Error
            ? err.message
            : 'Gemini could not reply right now. Please try again.',
        needsKey,
      });
      // Restore pending media on error so the user does not have to re-pick their file
      if (currentMedia) setPendingMedia(currentMedia);
      triggerSensoryFeedback('quizIncorrect');
    } finally {
      setSending(false);
    }
  };

  const moduleLabel =
    activeModule === 'home'
      ? 'Home Studio'
      : activeModule === 'organic'
        ? 'Organic Chemistry'
        : activeModule === 'inorganic'
          ? 'Inorganic Lab'
          : activeModule === 'physical'
            ? 'Physical Chemistry'
            : activeModule === 'quiz'
              ? 'JEE Quiz Arena'
              : '3D Molecular Lab';

  return (
    <>
      {/* Hidden native file inputs for Photo & Video uploads */}
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        aria-label="Upload photo for Gemini chat"
        data-testid="quick-chat-photo-input"
        onChange={(e) => void handleFilePick(e, 'image')}
        className="hidden"
      />
      <input
        ref={videoInputRef}
        type="file"
        accept="video/*"
        aria-label="Upload video for Gemini chat"
        data-testid="quick-chat-video-input"
        onChange={(e) => void handleFilePick(e, 'video')}
        className="hidden"
      />

      {/* Centered 90% Viewport Popup Window below main bar (preserves active tab & data underneath) */}
      {open && (
        <div
          data-testid="floating-gemini-chat-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          className="backdrop-enter fixed inset-x-0 top-14 sm:top-[60px] bottom-0 z-50 bg-black/55 flex items-center justify-center p-2 sm:p-3"
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-label="Gemini Quick Chemistry Chat"
            data-testid="floating-gemini-chat-drawer"
            className="modal-enter w-[90vw] h-[92%] max-h-[90dvh] flex flex-col rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] shadow-2xl overflow-hidden text-[var(--text-primary)]"
          >
            {/* Header */}
            <div className="shrink-0 px-4 sm:px-5 py-3 border-b border-[var(--border-hairline)] bg-[var(--bg-surface-muted)]/60 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: 'var(--accent-soft)',
                    color: 'var(--accent-primary)',
                  }}
                >
                  <Sparkles className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-editorial text-sm sm:text-base font-semibold text-[var(--text-primary)] leading-tight truncate">
                    Gemini Chemistry Chat
                  </h2>
                  <p className="text-[11px] text-[var(--text-muted)] truncate">
                    {moduleLabel} · Photo &amp; Video Ready · Current tab stays intact
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {messages.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setMessages([]);
                      setError(null);
                    }}
                    aria-label="Clear chat history"
                    title="Clear chat"
                    className="w-8 h-8 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  data-testid="floating-gemini-chat-close"
                  onClick={onClose}
                  aria-label="Close Gemini Quick Chat"
                  className="w-8 h-8 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

          {/* Scrollable Message Thread */}
          <div
            ref={scrollRef}
            className="flex-1 min-h-[210px] overflow-y-auto px-4 py-3.5 space-y-3 bg-[var(--bg-canvas)]/45"
          >
            {messages.length === 0 ? (
              <div className="space-y-3 py-1">
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Ask any JEE Organic, Inorganic, or Physical Chemistry question — or upload a{' '}
                  <strong className="text-[var(--text-primary)]">photo</strong> of a handwritten reaction/Fischer projection or a short{' '}
                  <strong className="text-[var(--text-primary)]">video</strong> clip for step-by-step analysis.
                </p>
                <div className="space-y-1.5">
                  <p className="text-[11px] font-medium text-[var(--text-muted)]">
                    Quick prompts
                  </p>
                  {QUICK_STARTERS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => void handleSend(q)}
                      className="w-full text-left px-3 py-2 rounded-xl bg-[var(--bg-surface)] hover:border-[var(--accent-primary)] border border-[var(--border-hairline)] text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col gap-1.5 ${
                    msg.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    style={
                      msg.role === 'user'
                        ? {
                            backgroundColor: 'var(--accent-primary)',
                            color: 'var(--accent-contrast)',
                          }
                        : undefined
                    }
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap break-words ${
                      msg.role === 'user'
                        ? 'rounded-br-sm'
                        : 'bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-primary)] rounded-bl-sm'
                    }`}
                  >
                    {msg.attachment && (
                      <div className="mb-2 rounded-lg overflow-hidden border border-black/15 bg-black/20">
                        {msg.attachment.kind === 'image' ? (
                          <img
                            src={msg.attachment.previewUrl}
                            alt={msg.attachment.fileName}
                            className="max-h-40 w-full object-cover"
                          />
                        ) : (
                          <video
                            src={msg.attachment.previewUrl}
                            controls
                            muted
                            playsInline
                            className="max-h-40 w-full bg-black"
                          />
                        )}
                      </div>
                    )}
                    {msg.text}
                  </div>
                </div>
              ))
            )}

            {sending && (
              <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] py-1">
                <Loader2 className="w-3.5 h-3.5 animate-spin" style={{ color: 'var(--accent-primary)' }} />
                <span>Gemini is analyzing…</span>
              </div>
            )}
          </div>

          {/* Inline Error Alert */}
          {error && (
            <div className="shrink-0 mx-3 mb-2 px-3 py-2 rounded-xl bg-rose-500/10 border border-rose-500/35 text-xs text-rose-600 dark:text-[#FB7185] flex items-start justify-between gap-2">
              <div className="flex items-start gap-1.5 min-w-0">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span className="leading-snug">{error.message}</span>
              </div>
              {error.needsKey && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenSettings();
                  }}
                  className="shrink-0 px-2 py-1 rounded-lg bg-rose-500 text-white text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Settings className="w-3 h-3" />
                  <span>Settings</span>
                </button>
              )}
            </div>
          )}

          {/* Pending Photo or Video Attachment Preview */}
          {pendingMedia && (
            <div
              data-testid="quick-chat-attachment-preview"
              className="shrink-0 mx-3 mb-2 p-2 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] flex items-center gap-2.5"
            >
              {pendingMedia.kind === 'image' ? (
                <img
                  src={pendingMedia.previewUrl}
                  alt={pendingMedia.fileName}
                  className="w-12 h-12 rounded-lg object-cover shrink-0 border border-[var(--border-hairline)]"
                />
              ) : (
                <video
                  src={pendingMedia.previewUrl}
                  muted
                  playsInline
                  className="w-12 h-12 rounded-lg object-cover shrink-0 bg-black border border-[var(--border-hairline)]"
                />
              )}
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                  {pendingMedia.fileName}
                </p>
                <p className="text-[11px] text-[var(--text-muted)] font-mono-tabular">
                  {pendingMedia.kind === 'video' ? 'Video' : 'Photo'} · {pendingMedia.sizeMb} MB
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPendingMedia(null)}
                aria-label="Remove attached file"
                className="w-7 h-7 rounded-lg hover:bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-primary)] flex items-center justify-center cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Composer Footer: Photo + Video Upload Controls + Text Input + Send */}
          <div className="shrink-0 p-3 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] space-y-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                data-testid="quick-chat-attach-photo-btn"
                onClick={() => imageInputRef.current?.click()}
                disabled={sending}
                className="h-7 px-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] hover:border-[var(--accent-primary)] text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <ImagePlus className="w-3.5 h-3.5" style={{ color: 'var(--accent-primary)' }} />
                <span>Photo</span>
              </button>
              <button
                type="button"
                data-testid="quick-chat-attach-video-btn"
                onClick={() => videoInputRef.current?.click()}
                disabled={sending}
                className="h-7 px-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface-muted)] hover:border-[var(--accent-secondary)] text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Film className="w-3.5 h-3.5" style={{ color: 'var(--accent-secondary)' }} />
                <span>Video</span>
              </button>
              <span className="ml-auto text-[10px] text-[var(--text-muted)] font-mono-tabular">
                ≤ 18 MB
              </span>
            </div>

            <div className="flex items-end gap-2">
              <textarea
                ref={textareaRef}
                rows={1}
                value={input}
                data-testid="quick-chat-textarea"
                aria-label="Ask Gemini a chemistry question"
                placeholder="Ask chemistry or attach photo/video…"
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void handleSend();
                  }
                }}
                className="flex-1 min-h-[42px] max-h-24 px-3 py-2.5 rounded-xl bg-[var(--bg-surface-muted)] border border-[var(--border-hairline)] focus:border-[var(--accent-primary)] focus:outline-none text-xs leading-snug text-[var(--text-primary)] placeholder:text-[var(--text-muted)] resize-none"
              />
              <button
                type="button"
                data-testid="quick-chat-send-btn"
                disabled={sending || (!input.trim() && !pendingMedia)}
                onClick={() => void handleSend()}
                aria-label="Send message to Gemini"
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  color: 'var(--accent-contrast)',
                }}
                className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed transition-opacity"
              >
                {sending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
          </section>
        </div>
      )}
    </>
  );
};
