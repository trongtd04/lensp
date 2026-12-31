export type HoverEffectPresetId = 'none' | 'lift' | 'scale' | 'glow' | 'shimmer';
export type MotionPresetId = 'none' | 'fade-up' | 'blur-in' | 'zoom-in' | 'float' | 'pulse-glow';
export type MotionEasingId = 'ease-out' | 'spring';

export interface BlurPreset {
  id: string;
  label: string;
  cssValue: string;
  twClass: string;
}

export interface ShadowPreset {
  id: string;
  label: string;
  cssValue: string;
  twClass: string;
}

export interface HoverEffectPreset {
  id: HoverEffectPresetId;
  label: string;
  description: string;
  twClasses: string;
  promptSnippet: string;
}

export interface MotionPreset {
  id: MotionPresetId;
  label: string;
  description: string;
  isLoop: boolean;
  defaultDurationMs: number;
  buildCssAnimation: (durationMs: number, easing: MotionEasingId) => string;
  twHint: string;
  promptSnippet: string;
}

export const MOTION_EASING_CSS: Record<MotionEasingId, string> = {
  'ease-out': 'cubic-bezier(0.16, 1, 0.3, 1)',
  spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
};

export const MOTION_SPEED_OPTIONS: { label: string; ms: number; twClass: string }[] = [
  { label: '150ms', ms: 150, twClass: 'duration-150' },
  { label: '300ms', ms: 300, twClass: 'duration-300' },
  { label: '500ms', ms: 500, twClass: 'duration-500' },
];

export const BLUR_PRESETS: BlurPreset[] = [
  { id: 'none', label: 'None', cssValue: 'none', twClass: 'backdrop-blur-none' },
  { id: 'sm', label: 'SM', cssValue: 'blur(4px)', twClass: 'backdrop-blur-sm' },
  { id: 'md', label: 'MD', cssValue: 'blur(12px)', twClass: 'backdrop-blur-md' },
  { id: 'lg', label: 'LG', cssValue: 'blur(16px)', twClass: 'backdrop-blur-lg' },
  { id: 'xl', label: 'XL', cssValue: 'blur(24px)', twClass: 'backdrop-blur-xl' },
];

export const SHADOW_GLOW_PRESETS: ShadowPreset[] = [
  { id: 'none', label: 'None', cssValue: 'none', twClass: 'shadow-none' },
  { id: 'sm', label: 'Soft', cssValue: '0 2px 8px rgba(0, 0, 0, 0.16)', twClass: 'shadow-sm' },
  { id: 'md', label: 'Elevated', cssValue: '0 10px 28px rgba(0, 0, 0, 0.26)', twClass: 'shadow-lg' },
  { id: 'lg', label: 'Deep', cssValue: '0 20px 48px rgba(0, 0, 0, 0.38)', twClass: 'shadow-2xl' },
  {
    id: 'glow-blue',
    label: 'Blue Glow',
    cssValue: '0 0 28px rgba(59, 130, 246, 0.45)',
    twClass: 'shadow-[0_0_28px_rgba(59,130,246,0.45)]',
  },
  {
    id: 'glow-violet',
    label: 'Violet Glow',
    cssValue: '0 0 28px rgba(139, 92, 246, 0.45)',
    twClass: 'shadow-[0_0_28px_rgba(139,92,246,0.45)]',
  },
  {
    id: 'glow-emerald',
    label: 'Emerald Glow',
    cssValue: '0 0 24px rgba(16, 185, 129, 0.42)',
    twClass: 'shadow-[0_0_24px_rgba(16,185,129,0.42)]',
  },
];

export const HOVER_EFFECT_PRESETS: HoverEffectPreset[] = [
  {
    id: 'none',
    label: 'None',
    description: 'Disable hover effect',
    twClasses: '',
    promptSnippet: 'Remove custom hover animation.',
  },
  {
    id: 'lift',
    label: 'Lift',
    description: 'Gently lifts up with a deeper shadow',
    twClasses: 'transition-all duration-200 hover:-translate-y-1 hover:shadow-lg',
    promptSnippet:
      'Add smooth hover lift micro-interaction: `transition-all duration-200 ease-out hover:-translate-y-1 hover:shadow-lg`.',
  },
  {
    id: 'scale',
    label: 'Scale',
    description: 'Smoothly scales 1.03x on hover',
    twClasses: 'transition-transform duration-200 hover:scale-[1.03] active:scale-[0.99]',
    promptSnippet:
      'Add subtle hover scale micro-interaction: `transition-transform duration-200 ease-out hover:scale-[1.03] active:scale-[0.99]`.',
  },
  {
    id: 'glow',
    label: 'Glow',
    description: 'Glowing blue border and shadow on hover',
    twClasses: 'transition-all duration-200 hover:shadow-[0_0_26px_rgba(59,130,246,0.5)]',
    promptSnippet:
      'Add accent glow on hover: `transition-all duration-200 hover:shadow-[0_0_26px_rgba(59,130,246,0.5)]`.',
  },
  {
    id: 'shimmer',
    label: 'Shimmer',
    description: 'Metallic light sweep across on hover',
    twClasses: 'relative overflow-hidden transition-all duration-300',
    promptSnippet:
      'Add glossy shimmer sweep on hover using a pseudo-element `::after` linear-gradient (`rgba(255,255,255,0.24)`) translating from `-120%` to `120%` over `650ms ease-out`.',
  },
];

export const MOTION_PRESETS: MotionPreset[] = [
  {
    id: 'none',
    label: 'None',
    description: 'No animation',
    isLoop: false,
    defaultDurationMs: 300,
    buildCssAnimation: () => 'none',
    twHint: 'animate-none',
    promptSnippet: 'Remove entrance/loop CSS animation (`animate-none`).',
  },
  {
    id: 'fade-up',
    label: 'Fade Up',
    description: 'Fades in while sliding smoothly upward',
    isLoop: false,
    defaultDurationMs: 500,
    buildCssAnimation: (ms, easing) => `lensp-fade-up ${ms}ms ${MOTION_EASING_CSS[easing]} both`,
    twHint: 'animate-[fade-up_500ms_cubic-bezier(0.16,1,0.3,1)_both]',
    promptSnippet:
      'Add Fade Up entrance animation (`@keyframes fade-up { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: translateY(0); } }`).',
  },
  {
    id: 'blur-in',
    label: 'Blur In',
    description: 'Transitions from soft blur to sharp focus',
    isLoop: false,
    defaultDurationMs: 500,
    buildCssAnimation: (ms, easing) => `lensp-blur-in ${ms}ms ${MOTION_EASING_CSS[easing]} both`,
    twHint: 'animate-[blur-in_500ms_cubic-bezier(0.16,1,0.3,1)_both]',
    promptSnippet:
      'Add Blur In entrance animation (`@keyframes blur-in { from { opacity: 0; filter: blur(10px); transform: scale(0.98); } to { opacity: 1; filter: blur(0); transform: scale(1); } }`).',
  },
  {
    id: 'zoom-in',
    label: 'Zoom In',
    description: 'Subtle scale-in from 0.94 to 1.0',
    isLoop: false,
    defaultDurationMs: 400,
    buildCssAnimation: (ms, easing) => `lensp-zoom-in ${ms}ms ${MOTION_EASING_CSS[easing]} both`,
    twHint: 'animate-[zoom-in_400ms_cubic-bezier(0.16,1,0.3,1)_both]',
    promptSnippet:
      'Add Zoom In entrance animation (`@keyframes zoom-in { from { opacity: 0; transform: scale(0.94); } to { opacity: 1; transform: scale(1); } }`).',
  },
  {
    id: 'float',
    label: 'Float',
    description: 'Gentle continuous floating motion',
    isLoop: true,
    defaultDurationMs: 3200,
    buildCssAnimation: () => 'lensp-float 3.2s ease-in-out infinite',
    twHint: 'animate-[float_3.2s_ease-in-out_infinite]',
    promptSnippet:
      'Add gentle continuous Float animation (`@keyframes float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }`).',
  },
  {
    id: 'pulse-glow',
    label: 'Pulse Glow',
    description: 'Soft pulsing glow for CTAs or badges',
    isLoop: true,
    defaultDurationMs: 2400,
    buildCssAnimation: () => 'lensp-pulse-glow 2.4s ease-in-out infinite',
    twHint: 'animate-[pulse-glow_2.4s_ease-in-out_infinite]',
    promptSnippet:
      'Add Pulse Glow loop animation (`@keyframes pulse-glow { 0%, 100% { box-shadow: 0 0 0 0 rgba(59,130,246,0.45); } 50% { box-shadow: 0 0 26px 4px rgba(59,130,246,0.35); } }`).',
  },
];

export interface QuickEffectSuggestion {
  id: string;
  label: string;
  hint: string;
  kind: 'glass' | 'hover' | 'motion';
  applyOps: { property: 'backdropFilter' | 'border' | 'hoverEffect' | 'animation'; value: string; tokenName: string }[];
  previewKind: 'glass' | 'hover-lift' | 'hover-scale' | 'hover-glow' | 'hover-shimmer' | 'motion';
  previewAnimation?: string;
}

export function getQuickEffectSuggestions(tagName: string): QuickEffectSuggestion[] {
  const tag = (tagName || '').toLowerCase();
  const isButtonLike = tag === 'button' || tag === 'a';
  const isTextLike =
    tag === 'h1' ||
    tag === 'h2' ||
    tag === 'h3' ||
    tag === 'h4' ||
    tag === 'h5' ||
    tag === 'h6' ||
    tag === 'p' ||
    tag === 'span' ||
    tag === 'label';

  if (isButtonLike) {
    return [
      {
        id: 'quick-hover-lift',
        label: 'Hover Lift',
        hint: 'Lifts button with soft shadow on hover',
        kind: 'hover',
        previewKind: 'hover-lift',
        applyOps: [{ property: 'hoverEffect', value: 'lift', tokenName: 'Hover Lift' }],
      },
      {
        id: 'quick-hover-shimmer',
        label: 'Shimmer Sweep',
        hint: 'Metallic shimmer glides across the button',
        kind: 'hover',
        previewKind: 'hover-shimmer',
        applyOps: [{ property: 'hoverEffect', value: 'shimmer', tokenName: 'Shimmer Sweep' }],
      },
      {
        id: 'quick-hover-glow',
        label: 'Hover Glow',
        hint: 'Subtle blue glow on hover',
        kind: 'hover',
        previewKind: 'hover-glow',
        applyOps: [{ property: 'hoverEffect', value: 'glow', tokenName: 'Hover Glow' }],
      },
      {
        id: 'quick-hover-scale',
        label: 'Hover Scale',
        hint: 'Smooth 1.03x scale on hover',
        kind: 'hover',
        previewKind: 'hover-scale',
        applyOps: [{ property: 'hoverEffect', value: 'scale', tokenName: 'Hover Scale' }],
      },
    ];
  }

  if (isTextLike) {
    return [
      {
        id: 'quick-motion-blur-in',
        label: 'Blur In',
        hint: 'Text sharpens smoothly from blur',
        kind: 'motion',
        previewKind: 'motion',
        previewAnimation: 'lensp-blur-in 500ms cubic-bezier(0.16, 1, 0.3, 1) both',
        applyOps: [
          {
            property: 'animation',
            value: 'lensp-blur-in 500ms cubic-bezier(0.16, 1, 0.3, 1) both',
            tokenName: 'Blur In',
          },
        ],
      },
      {
        id: 'quick-motion-fade-up',
        label: 'Fade Up',
        hint: 'Fades in and glides smoothly up',
        kind: 'motion',
        previewKind: 'motion',
        previewAnimation: 'lensp-fade-up 500ms cubic-bezier(0.16, 1, 0.3, 1) both',
        applyOps: [
          {
            property: 'animation',
            value: 'lensp-fade-up 500ms cubic-bezier(0.16, 1, 0.3, 1) both',
            tokenName: 'Fade Up',
          },
        ],
      },
      {
        id: 'quick-motion-zoom-in',
        label: 'Zoom In',
        hint: 'Scales in smoothly from 94% to 100%',
        kind: 'motion',
        previewKind: 'motion',
        previewAnimation: 'lensp-zoom-in 400ms cubic-bezier(0.16, 1, 0.3, 1) both',
        applyOps: [
          {
            property: 'animation',
            value: 'lensp-zoom-in 400ms cubic-bezier(0.16, 1, 0.3, 1) both',
            tokenName: 'Zoom In',
          },
        ],
      },
      {
        id: 'quick-hover-scale',
        label: 'Hover Scale',
        hint: 'Subtle zoom when hovered',
        kind: 'hover',
        previewKind: 'hover-scale',
        applyOps: [{ property: 'hoverEffect', value: 'scale', tokenName: 'Hover Scale' }],
      },
    ];
  }

  return [
    {
      id: 'quick-glass',
      label: 'Frosted Glass',
      hint: 'Blurs backdrop with a crisp glass border',
      kind: 'glass',
      previewKind: 'glass',
      applyOps: [
        { property: 'backdropFilter', value: 'blur(12px)', tokenName: 'backdrop-blur-md' },
        { property: 'border', value: '1px solid rgba(255, 255, 255, 0.14)', tokenName: 'border border-white/15' },
      ],
    },
    {
      id: 'quick-hover-lift',
      label: 'Hover Lift',
      hint: 'Card lifts softly on hover',
      kind: 'hover',
      previewKind: 'hover-lift',
      applyOps: [{ property: 'hoverEffect', value: 'lift', tokenName: 'Hover Lift' }],
    },
    {
      id: 'quick-motion-fade-up',
      label: 'Slide Up In',
      hint: 'Enters smoothly from below',
      kind: 'motion',
      previewKind: 'motion',
      previewAnimation: 'lensp-fade-up 500ms cubic-bezier(0.16, 1, 0.3, 1) both',
      applyOps: [
        {
          property: 'animation',
          value: 'lensp-fade-up 500ms cubic-bezier(0.16, 1, 0.3, 1) both',
          tokenName: 'Slide Up In',
        },
      ],
    },
    {
      id: 'quick-motion-float',
      label: 'Gentle Float',
      hint: 'Continuous subtle floating loop',
      kind: 'motion',
      previewKind: 'motion',
      previewAnimation: 'lensp-float 3.2s ease-in-out infinite',
      applyOps: [
        {
          property: 'animation',
          value: 'lensp-float 3.2s ease-in-out infinite',
          tokenName: 'Gentle Float',
        },
      ],
    },
  ];
}

export function detectMotionPresetFromCss(animationCss: string): MotionPresetId {
  const lower = (animationCss || '').toLowerCase();
  if (lower.includes('lensp-fade-up') || lower.includes('fade-up')) return 'fade-up';
  if (lower.includes('lensp-blur-in') || lower.includes('blur-in')) return 'blur-in';
  if (lower.includes('lensp-zoom-in') || lower.includes('zoom-in')) return 'zoom-in';
  if (lower.includes('lensp-float') || lower.includes('float')) return 'float';
  if (lower.includes('lensp-pulse-glow') || lower.includes('pulse-glow')) return 'pulse-glow';
  return 'none';
}

export const LENSP_EFFECTS_STYLE_ID = 'lensp-effects-runtime-style';

/**
 * Clean-room W3C CSS keyframes & hover micro-interaction rules injected lazily into the inspected page.
 * Uses data-lensp-hover attributes so original classList is never mutated during preview.
 */
export const LENSP_EFFECTS_RUNTIME_CSS = `
@keyframes lensp-fade-up {
  from { opacity: 0; transform: translateY(16px); }
  to { opacity: 1; transform: translateY(0); }
}
@keyframes lensp-blur-in {
  from { opacity: 0; filter: blur(10px); transform: scale(0.98); }
  to { opacity: 1; filter: blur(0); transform: scale(1); }
}
@keyframes lensp-zoom-in {
  from { opacity: 0; transform: scale(0.94); }
  to { opacity: 1; transform: scale(1); }
}
@keyframes lensp-float {
  0%, 100% { transform: translateY(0px); }
  50% { transform: translateY(-6px); }
}
@keyframes lensp-pulse-glow {
  0%, 100% { box-shadow: 0 0 0 0 rgba(59, 130, 246, 0.45); }
  50% { box-shadow: 0 0 26px 4px rgba(59, 130, 246, 0.35); }
}
@keyframes lensp-shimmer-sweep {
  from { transform: translateX(-140%) skewX(-20deg); }
  to { transform: translateX(240%) skewX(-20deg); }
}

[data-lensp-hover="lift"] {
  transition: transform 220ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 220ms cubic-bezier(0.16, 1, 0.3, 1) !important;
}
[data-lensp-hover="lift"]:hover {
  transform: translateY(-3px) !important;
  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.28) !important;
}

[data-lensp-hover="scale"] {
  transition: transform 220ms cubic-bezier(0.16, 1, 0.3, 1) !important;
}
[data-lensp-hover="scale"]:hover {
  transform: scale(1.03) !important;
}
[data-lensp-hover="scale"]:active {
  transform: scale(0.99) !important;
}

[data-lensp-hover="glow"] {
  transition: box-shadow 220ms cubic-bezier(0.16, 1, 0.3, 1), border-color 220ms ease !important;
}
[data-lensp-hover="glow"]:hover {
  box-shadow: 0 0 26px rgba(59, 130, 246, 0.5) !important;
}

[data-lensp-hover="shimmer"] {
  position: relative !important;
  overflow: hidden !important;
}
[data-lensp-hover="shimmer"]::after {
  content: "" !important;
  position: absolute !important;
  inset: 0 !important;
  width: 45% !important;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.26), transparent) !important;
  transform: translateX(-140%) skewX(-20deg) !important;
  pointer-events: none !important;
}
[data-lensp-hover="shimmer"]:hover::after {
  animation: lensp-shimmer-sweep 680ms cubic-bezier(0.16, 1, 0.3, 1) !important;
}

/* Canva-style live hover-to-preview states (demonstrates effect immediately while cursor is in Inspector) */
[data-lensp-preview="hover-lift"] {
  transition: transform 220ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 220ms cubic-bezier(0.16, 1, 0.3, 1) !important;
  transform: translateY(-4px) !important;
  box-shadow: 0 14px 30px rgba(0, 0, 0, 0.32) !important;
}
[data-lensp-preview="hover-scale"] {
  transition: transform 220ms cubic-bezier(0.16, 1, 0.3, 1) !important;
  transform: scale(1.04) !important;
}
[data-lensp-preview="hover-glow"] {
  transition: box-shadow 220ms cubic-bezier(0.16, 1, 0.3, 1) !important;
  box-shadow: 0 0 28px rgba(59, 130, 246, 0.58) !important;
}
[data-lensp-preview="hover-shimmer"] {
  position: relative !important;
  overflow: hidden !important;
}
[data-lensp-preview="hover-shimmer"]::after {
  content: "" !important;
  position: absolute !important;
  inset: 0 !important;
  width: 45% !important;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.3), transparent) !important;
  pointer-events: none !important;
  animation: lensp-shimmer-sweep 700ms cubic-bezier(0.16, 1, 0.3, 1) !important;
}
[data-lensp-preview="glass"] {
  backdrop-filter: blur(12px) !important;
  -webkit-backdrop-filter: blur(12px) !important;
  border: 1px solid rgba(255, 255, 255, 0.16) !important;
}
`;
