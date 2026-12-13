export type StudioThemeId =
  | 'obsidian-cobalt'
  | 'nordic-indigo'
  | 'alabaster-lab'
  | 'emerald-quantum'
  | 'solaris-amber'
  | 'parchment-ivory';

export interface StudioThemePalette {
  id: StudioThemeId;
  name: string;
  shortName: string;
  mode: 'dark' | 'light';
  character: string;
  /** Preview colors: [canvas, surface, accentPrimary, accentSecondary, highlight] */
  swatches: [string, string, string, string, string];
  cssVars: {
    '--bg-canvas': string;
    '--bg-surface': string;
    '--bg-surface-muted': string;
    '--bg-elevated': string;
    '--bg-glass': string;
    '--bg-dot': string;
    '--border-hairline': string;
    '--border-strong': string;
    '--text-primary': string;
    '--text-secondary': string;
    '--text-muted': string;
    '--accent-primary': string;
    '--accent-primary-hover': string;
    '--accent-secondary': string;
    '--accent-soft': string;
    '--accent-contrast': string;
    '--highlight-warm': string;
    '--glow-a': string;
    '--glow-b': string;
    '--stage-from': string;
    '--stage-to': string;
    '--card-shadow': string;
  };
}

export const DEFAULT_STUDIO_THEME_ID: StudioThemeId = 'obsidian-cobalt';

export const STUDIO_THEMES: StudioThemePalette[] = [
  {
    id: 'obsidian-cobalt',
    name: 'Obsidian Cobalt',
    shortName: 'Obsidian',
    mode: 'dark',
    character: 'Deep titanium obsidian with precision cobalt & glacier cyan',
    swatches: ['#070A12', '#0F1526', '#2563EB', '#38BDF8', '#F59E0B'],
    cssVars: {
      '--bg-canvas': '#060911',
      '--bg-surface': '#0D1322',
      '--bg-surface-muted': '#141C30',
      '--bg-elevated': '#1C2640',
      '--bg-glass': 'rgba(13, 19, 34, 0.88)',
      '--bg-dot': 'rgba(148, 163, 184, 0.08)',
      '--border-hairline': 'rgba(148, 163, 184, 0.14)',
      '--border-strong': 'rgba(148, 163, 184, 0.26)',
      '--text-primary': '#F8FAFC',
      '--text-secondary': '#AEBBD0',
      '--text-muted': '#7688A6',
      '--accent-primary': '#2563EB',
      '--accent-primary-hover': '#1D4ED8',
      '--accent-secondary': '#38BDF8',
      '--accent-soft': 'rgba(37, 99, 235, 0.16)',
      '--accent-contrast': '#FFFFFF',
      '--highlight-warm': '#F59E0B',
      '--glow-a': 'rgba(37, 99, 235, 0.16)',
      '--glow-b': 'rgba(56, 189, 248, 0.11)',
      '--stage-from': '#0E162B',
      '--stage-to': '#060912',
      '--card-shadow':
        '0 14px 36px -20px rgba(0, 0, 0, 0.78), inset 0 1px 0 rgba(255, 255, 255, 0.04)',
    },
  },
  {
    id: 'nordic-indigo',
    name: 'Nordic Indigo',
    shortName: 'Nordic',
    mode: 'dark',
    character: 'Calm arctic slate-indigo with violet-iris & cool frost light',
    swatches: ['#0B0D18', '#14182B', '#6366F1', '#38BDF8', '#FBBF24'],
    cssVars: {
      '--bg-canvas': '#0A0C16',
      '--bg-surface': '#131729',
      '--bg-surface-muted': '#1B2038',
      '--bg-elevated': '#242B49',
      '--bg-glass': 'rgba(19, 23, 41, 0.88)',
      '--bg-dot': 'rgba(165, 180, 252, 0.08)',
      '--border-hairline': 'rgba(165, 180, 252, 0.14)',
      '--border-strong': 'rgba(165, 180, 252, 0.28)',
      '--text-primary': '#F5F7FF',
      '--text-secondary': '#B6BEE0',
      '--text-muted': '#7D87B0',
      '--accent-primary': '#5B5FF0',
      '--accent-primary-hover': '#4C4FE0',
      '--accent-secondary': '#7DD3FC',
      '--accent-soft': 'rgba(91, 95, 240, 0.17)',
      '--accent-contrast': '#FFFFFF',
      '--highlight-warm': '#FBBF24',
      '--glow-a': 'rgba(91, 95, 240, 0.18)',
      '--glow-b': 'rgba(125, 211, 252, 0.10)',
      '--stage-from': '#151932',
      '--stage-to': '#090B15',
      '--card-shadow':
        '0 14px 36px -20px rgba(3, 5, 16, 0.80), inset 0 1px 0 rgba(199, 210, 254, 0.06)',
    },
  },
  {
    id: 'alabaster-lab',
    name: 'Alabaster Lab',
    shortName: 'Alabaster',
    mode: 'light',
    character: 'Swiss clinical daylight canvas with sapphire instrument ink',
    swatches: ['#F4F6FA', '#FFFFFF', '#0F52BA', '#0284C7', '#D97706'],
    cssVars: {
      '--bg-canvas': '#F3F6FA',
      '--bg-surface': '#FFFFFF',
      '--bg-surface-muted': '#EBF0F7',
      '--bg-elevated': '#E0E7F1',
      '--bg-glass': 'rgba(255, 255, 255, 0.90)',
      '--bg-dot': 'rgba(15, 23, 42, 0.06)',
      '--border-hairline': 'rgba(15, 23, 42, 0.09)',
      '--border-strong': 'rgba(15, 23, 42, 0.18)',
      '--text-primary': '#0F172A',
      '--text-secondary': '#475569',
      '--text-muted': '#64748B',
      '--accent-primary': '#0F52BA',
      '--accent-primary-hover': '#0C4399',
      '--accent-secondary': '#0284C7',
      '--accent-soft': 'rgba(15, 82, 186, 0.10)',
      '--accent-contrast': '#FFFFFF',
      '--highlight-warm': '#D97706',
      '--glow-a': 'rgba(15, 82, 186, 0.07)',
      '--glow-b': 'rgba(2, 132, 199, 0.06)',
      '--stage-from': '#0E172A',
      '--stage-to': '#070C18',
      '--card-shadow':
        '0 8px 24px -14px rgba(15, 23, 42, 0.12), 0 1px 2px rgba(15, 23, 42, 0.05)',
    },
  },
  {
    id: 'emerald-quantum',
    name: 'Emerald Quantum',
    shortName: 'Emerald',
    mode: 'dark',
    character: 'Mineral carbon darkroom with luminous emerald & jade optics',
    swatches: ['#060D0C', '#0C1816', '#10B981', '#2DD4BF', '#FBBF24'],
    cssVars: {
      '--bg-canvas': '#050C0B',
      '--bg-surface': '#0B1715',
      '--bg-surface-muted': '#122421',
      '--bg-elevated': '#19312D',
      '--bg-glass': 'rgba(11, 23, 21, 0.88)',
      '--bg-dot': 'rgba(45, 212, 191, 0.08)',
      '--border-hairline': 'rgba(45, 212, 191, 0.14)',
      '--border-strong': 'rgba(45, 212, 191, 0.28)',
      '--text-primary': '#F0FDFA',
      '--text-secondary': '#9CC6BE',
      '--text-muted': '#67948C',
      '--accent-primary': '#10B981',
      '--accent-primary-hover': '#059669',
      '--accent-secondary': '#2DD4BF',
      '--accent-soft': 'rgba(16, 185, 129, 0.16)',
      '--accent-contrast': '#041512',
      '--highlight-warm': '#FBBF24',
      '--glow-a': 'rgba(16, 185, 129, 0.16)',
      '--glow-b': 'rgba(45, 212, 191, 0.10)',
      '--stage-from': '#0A1E1B',
      '--stage-to': '#050C0B',
      '--card-shadow':
        '0 14px 36px -20px rgba(0, 0, 0, 0.78), inset 0 1px 0 rgba(45, 212, 191, 0.06)',
    },
  },
  {
    id: 'solaris-amber',
    name: 'Solaris Graphite',
    shortName: 'Solaris',
    mode: 'dark',
    character: 'Architectural warm graphite with burnished amber & copper',
    swatches: ['#0B0A09', '#151311', '#F59E0B', '#FBBF24', '#38BDF8'],
    cssVars: {
      '--bg-canvas': '#0B0A09',
      '--bg-surface': '#151311',
      '--bg-surface-muted': '#201C19',
      '--bg-elevated': '#2B2521',
      '--bg-glass': 'rgba(21, 19, 17, 0.90)',
      '--bg-dot': 'rgba(251, 191, 36, 0.07)',
      '--border-hairline': 'rgba(251, 191, 36, 0.14)',
      '--border-strong': 'rgba(251, 191, 36, 0.28)',
      '--text-primary': '#FAFAF9',
      '--text-secondary': '#C9C0B7',
      '--text-muted': '#92877C',
      '--accent-primary': '#F59E0B',
      '--accent-primary-hover': '#D97706',
      '--accent-secondary': '#FBBF24',
      '--accent-soft': 'rgba(245, 158, 11, 0.16)',
      '--accent-contrast': '#0B0A09',
      '--highlight-warm': '#38BDF8',
      '--glow-a': 'rgba(217, 119, 6, 0.16)',
      '--glow-b': 'rgba(251, 191, 36, 0.09)',
      '--stage-from': '#1B1612',
      '--stage-to': '#0A0807',
      '--card-shadow':
        '0 14px 36px -20px rgba(0, 0, 0, 0.80), inset 0 1px 0 rgba(251, 191, 36, 0.06)',
    },
  },
  {
    id: 'parchment-ivory',
    name: 'Monograph Ivory',
    shortName: 'Monograph',
    mode: 'light',
    character: 'Editorial archival linen paper with deep teal & copper ink',
    swatches: ['#F7F4EC', '#FFFDF8', '#0F766E', '#B45309', '#4338CA'],
    cssVars: {
      '--bg-canvas': '#F6F2E9',
      '--bg-surface': '#FFFDF8',
      '--bg-surface-muted': '#EFEAE0',
      '--bg-elevated': '#E5DED0',
      '--bg-glass': 'rgba(255, 253, 248, 0.90)',
      '--bg-dot': 'rgba(68, 55, 38, 0.07)',
      '--border-hairline': 'rgba(68, 55, 38, 0.12)',
      '--border-strong': 'rgba(68, 55, 38, 0.22)',
      '--text-primary': '#1C1917',
      '--text-secondary': '#57534E',
      '--text-muted': '#78716C',
      '--accent-primary': '#0F766E',
      '--accent-primary-hover': '#115E59',
      '--accent-secondary': '#B45309',
      '--accent-soft': 'rgba(15, 118, 110, 0.11)',
      '--accent-contrast': '#FFFFFF',
      '--highlight-warm': '#B45309',
      '--glow-a': 'rgba(15, 118, 110, 0.07)',
      '--glow-b': 'rgba(180, 83, 9, 0.06)',
      '--stage-from': '#141B1A',
      '--stage-to': '#0A0F0E',
      '--card-shadow':
        '0 8px 24px -14px rgba(41, 33, 24, 0.12), 0 1px 2px rgba(41, 33, 24, 0.05)',
    },
  },
];

export function resolveStudioTheme(raw: string | null | undefined): StudioThemePalette {
  if (raw === 'light') {
    return STUDIO_THEMES.find((t) => t.id === 'alabaster-lab')!;
  }
  if (raw === 'dark') {
    return STUDIO_THEMES.find((t) => t.id === 'obsidian-cobalt')!;
  }
  const found = STUDIO_THEMES.find((t) => t.id === raw);
  return found ?? STUDIO_THEMES[0];
}

export function applyStudioThemeToElement(
  el: {
    classList: { toggle: (token: string, force?: boolean) => boolean };
    setAttribute: (name: string, value: string) => void;
    style: { setProperty: (prop: string, value: string) => void };
  },
  theme: StudioThemePalette,
): void {
  el.classList.toggle('dark', theme.mode === 'dark');
  el.setAttribute('data-theme', theme.id);
  for (const [key, value] of Object.entries(theme.cssVars)) {
    el.style.setProperty(key, value);
  }
}

/** Parse #RRGGBB hex string into linear WCAG relative luminance [0, 1]. */
export function hexRelativeLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  const r8 = parseInt(clean.slice(0, 2), 16) / 255;
  const g8 = parseInt(clean.slice(2, 4), 16) / 255;
  const b8 = parseInt(clean.slice(4, 6), 16) / 255;
  const toLinear = (c: number) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  return 0.2126 * toLinear(r8) + 0.7152 * toLinear(g8) + 0.0722 * toLinear(b8);
}

/** Compute WCAG 2.1 contrast ratio between two #RRGGBB colors. */
export function computeContrastRatio(hexA: string, hexB: string): number {
  const lumA = hexRelativeLuminance(hexA);
  const lumB = hexRelativeLuminance(hexB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}
