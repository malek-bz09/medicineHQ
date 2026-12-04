/**
 * MedHQ Design System Tokens — "Structured Soft Origami"
 *
 * Clean modular cards, layered surfaces, fold-inspired transitions, and restrained hierarchy.
 * Core Palette: #2563EB (Primary Blue), #142B4D (Deep Navy), #EFF6FF (Light Blue),
 * #DBEAFE (Soft Blue), #F8FAFC (Off White), #FFFFFF (Surface White),
 * #172033 (Dark Text), #64748B (Slate), #E2E8F0 (Border),
 * #16A34A (Success), #D97706 (Warning), #DC2626 (Error).
 */

export const tokens = {
  colors: {
    brand: {
      navy: '#142B4D',
      azure: '#2563EB',
      sky: '#81C1D9',
      white: '#FFFFFF',
    },
    sidebar: '#003A75',
    gradients: {
      lightStart: '#D6EAF6',
      lightEnd: '#84C1DA',
      deepStart: '#008CCB',
      deepEnd: '#003A75',
      coursePanels:
        'linear-gradient(135deg, color-mix(in srgb, var(--color-grad-deep-start) 20%, var(--color-surface-primary)), color-mix(in srgb, var(--color-grad-deep-end) 20%, var(--color-surface-primary)))',
    },
    surface: {
      canvas: '#F8FAFC',        // Off White background
      primary: '#FFFFFF',       // Pure white card surface
      secondary: '#EFF6FF',     // Light blue layered surface
      tertiary: '#DBEAFE',      // Soft blue secondary surface
      deep: '#142B4D',          // Deep navy container
      deepest: '#0F213D',       // Deepest navy tone
    },
    text: {
      primary: '#172033',       // Main dark text
      secondary: '#64748B',     // Slate secondary text
      muted: '#64748B',         // Slate captions/metadata
      inverse: '#FFFFFF',       // Pure white on deep navy / primary gradient
      inverseMuted: '#DBEAFE',  // Soft blue on deep navy
      accent: '#2563EB',        // Primary blue links & highlights
    },
    border: {
      subtle: '#E2E8F0',        // Clean modular light gray border
      default: '#CBD5E1',       // Standard input / control border
      strong: '#94A3B8',        // Emphasized hover border
      focus: '#2563EB',         // Keyboard focus ring
    },
    semantic: {
      successBg: '#F0FDF4',
      successBorder: '#BBF7D0',
      successText: '#16A34A',
      infoBg: '#EFF6FF',
      infoBorder: '#BFDBFE',
      infoText: '#142B4D',
      warningBg: '#FFFBEB',
      warningBorder: '#FDE68A',
      warningText: '#D97706',
      dangerBg: '#FEF2F2',
      dangerBorder: '#FECACA',
      dangerText: '#DC2626',
    },
  },

  radius: {
    none: '0px',
    xs: '4px',
    sm: '8px',
    md: '12px',
    lg: '16px',
    xl: '20px',
    full: '9999px',
  },

  shadows: {
    none: 'none',
    layer: '0 1px 2px 0 rgba(20, 43, 77, 0.04)',
    soft: '0 6px 20px -4px rgba(20, 43, 77, 0.08), 0 2px 6px -2px rgba(37, 99, 235, 0.05)',
    elevated: '0 16px 40px -8px rgba(20, 43, 77, 0.14), 0 4px 12px -2px rgba(20, 43, 77, 0.06)',
    focus: '0 0 0 3px rgba(37, 99, 235, 0.22)',
  },

  spacing: {
    px: '1px',
    0: '0px',
    1: '0.25rem',
    2: '0.5rem',
    3: '0.75rem',
    4: '1rem',
    5: '1.25rem',
    6: '1.5rem',
    8: '2rem',
    10: '2.5rem',
    12: '3rem',
    16: '4rem',
    20: '5rem',
    24: '6rem',
  },

  typography: {
    fonts: {
      /** Sora: Selected headings, titles and key metrics */
      heading: 'var(--font-sora), "Sora", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      display: 'var(--font-sora), "Sora", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      metric: 'var(--font-sora), "Sora", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      metrics: 'var(--font-sora), "Sora", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',

      /** Inter: Body text, labels, navigation and interface */
      body: 'var(--font-inter), "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      interface: 'var(--font-inter), "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      label: 'var(--font-inter), "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      navigation: 'var(--font-inter), "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      sans: 'var(--font-inter), "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',

      /** Arabic typography: Noto Sans Arabic */
      arabic: 'var(--font-noto-arabic), "Noto Sans Arabic", "Noto Sans", -apple-system, BlinkMacSystemFont, sans-serif',

      mono: '"JetBrains Mono", ui-monospace, monospace',
    },
    sizes: {
      xs: '0.75rem',
      sm: '0.875rem',
      base: '1rem',
      lg: '1.125rem',
      xl: '1.25rem',
      '2xl': '1.5rem',
      '3xl': '1.875rem',
      '4xl': '2.25rem',
      hero: 'clamp(2.25rem, 4.2vw, 3.5rem)',
    },
    weights: {
      regular: 400,
      medium: 500,
      semibold: 600,
      bold: 700,
    },
    lineHeights: {
      tight: '1.15',
      snug: '1.3',
      normal: '1.6',
      relaxed: '1.7',
    },
  },

  origami: {
    foldAngle: '45deg',
    negativeFoldAngle: '-45deg',
    facetSkew: '-12deg',
    motionDurationFast: '150ms',
    motionDurationBase: '220ms',
    motionEasing: 'cubic-bezier(0.16, 1, 0.3, 1)',
  },

  layout: {
    containerMax: '1240px',
    narrowMax: '560px',
    headerHeight: '72px',
  },
} as const;

export type DesignTokens = typeof tokens;
