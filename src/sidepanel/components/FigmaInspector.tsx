import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignHorizontalJustifyCenter,
  AlignHorizontalJustifyEnd,
  AlignHorizontalJustifyStart,
  AlignHorizontalSpaceBetween,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowRight,
  BetweenVerticalStart,
  ChevronDown,
  Code2,
  GripVertical,
  Italic,
  LayoutGrid,
  Maximize2,
  Play,
  RefreshCw,
  Scan,
  Sparkles,
  SquareDashed,
  Type,
  Wand2,
} from 'lucide-react';
import type { SelectedElementPayload, SupportedCssProperty } from '../../types/messages';
import type { DesignToken, DesignTokenSet } from '../../types/tokens';
import {
  DEFAULT_SPACING_TOKENS,
  rgbToHex,
  stepTokenScale,
} from '../../utils/default-tokens';
import { useI18n } from '../../utils/i18n';
import {
  BLUR_PRESETS,
  HOVER_EFFECT_PRESETS,
  MOTION_PRESETS,
  MOTION_SPEED_OPTIONS,
  SHADOW_GLOW_PRESETS,
  detectMotionPresetFromCss,
  type HoverEffectPresetId,
  type MotionEasingId,
  type MotionPresetId,
  type QuickEffectSuggestion,
} from '../../utils/effects-presets';
import { buildComponentDragSnippet } from '../../utils/prompt-builder';
import { TAILWIND_MAX_W_PRESETS } from '../../utils/tailwind-mapper';

export interface AttachedPromptChip {
  id: string;
  label: string;
  snippet: string;
  kind: 'variant' | 'component';
}

interface FigmaInspectorProps {
  selected: SelectedElementPayload;
  tokens: DesignTokenSet;
  pendingChangeCount?: number;
  canDirectSync?: boolean;
  syncMode?: 'none' | 'local' | 'github' | 'live_cloud';
  syncingCode?: boolean;
  onSyncToCode?: () => void;
  onReplayAnimation?: () => void;
  onPreviewQuickEffect?: (preview: {
    previewKind: QuickEffectSuggestion['previewKind'];
    previewAnimation?: string;
  }) => void;
  onClearPreviewQuickEffect?: () => void;
  onApplyValue: (property: SupportedCssProperty, value: string, tokenName?: string) => void;
  onAttachChip: (chip: AttachedPromptChip) => void;
  onStartPointerDrag?: (chip: AttachedPromptChip, startEvent: React.PointerEvent) => void;
  onRescanTokens: () => void;
  requestedFeatureTab?: { tab: FeaturePanelTab; seq: number } | null;
}

export type FeaturePanelTab = 'autolayout' | 'effect' | 'motion' | null;
type ActiveEffectCategory =
  | 'none'
  | 'glass'
  | 'shadow'
  | 'glow'
  | 'hover-lift'
  | 'hover-shimmer'
  | 'hover-scale';

const GAP_SCALE: DesignToken[] = [
  { name: '0px', category: 'spacing', value: '0px', source: 'default-scale' },
  { name: '4px', category: 'spacing', value: '4px', source: 'default-scale' },
  { name: '8px', category: 'spacing', value: '8px', source: 'default-scale' },
  { name: '12px', category: 'spacing', value: '12px', source: 'default-scale' },
  { name: '16px', category: 'spacing', value: '16px', source: 'default-scale' },
  { name: '20px', category: 'spacing', value: '20px', source: 'default-scale' },
  { name: '24px', category: 'spacing', value: '24px', source: 'default-scale' },
  { name: '32px', category: 'spacing', value: '32px', source: 'default-scale' },
];

const SHADOW_PRESETS: DesignToken[] = SHADOW_GLOW_PRESETS.map((p) => ({
  name: p.label,
  category: 'spacing' as const,
  value: p.cssValue,
  source: 'default-scale' as const,
}));

const MAX_W_TOKENS: DesignToken[] = [
  { name: 'None', category: 'spacing', value: 'none', source: 'default-scale' },
  ...TAILWIND_MAX_W_PRESETS.map((p) => ({
    name: p.twClass,
    category: 'spacing' as const,
    value: `${p.px}px`,
    source: 'default-scale' as const,
  })),
];

const FONT_WEIGHT_OPTIONS: { label: string; value: string; tw: string }[] = [
  { label: 'Light', value: '300', tw: 'font-light' },
  { label: 'Regular', value: '400', tw: 'font-normal' },
  { label: 'Medium', value: '500', tw: 'font-medium' },
  { label: 'Semibold', value: '600', tw: 'font-semibold' },
  { label: 'Bold', value: '700', tw: 'font-bold' },
  { label: 'Extrabold', value: '800', tw: 'font-extrabold' },
];

const MOTION_VI_LABELS: Record<MotionPresetId, string> = {
  none: 'None',
  'fade-up': 'Fade Up',
  'blur-in': 'Blur In',
  'zoom-in': 'Zoom In',
  float: 'Float',
  'pulse-glow': 'Pulse Glow',
};

const PROP_LABEL: Record<SupportedCssProperty, string> = {
  width: 'Width',
  maxWidth: 'Max width',
  height: 'Height',
  padding: 'Padding',
  gap: 'Gap',
  borderRadius: 'Corner radius',
  boxShadow: 'Shadow / Glow',
  backgroundColor: 'Fill',
  color: 'Text color',
  fontSize: 'Font size',
  fontWeight: 'Font weight',
  fontStyle: 'Font style',
  textAlign: 'Text align',
  display: 'Auto layout',
  flexDirection: 'Direction',
  justifyContent: 'Justify',
  alignItems: 'Align items',
  opacity: 'Opacity',
  backdropFilter: 'Glass Blur',
  border: 'Stroke',
  transition: 'Transition',
  animation: 'Motion',
  hoverEffect: 'Hover',
  textContent: 'Text',
};

export function normalizeNumericInput(prop: SupportedCssProperty, raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const isNonNegativeNumericProp =
    prop === 'width' ||
    prop === 'maxWidth' ||
    prop === 'height' ||
    prop === 'padding' ||
    prop === 'gap' ||
    prop === 'borderRadius' ||
    prop === 'fontSize';

  if (isNonNegativeNumericProp) {
    const singleNumMatch = trimmed.match(/^(-?\d+(?:\.\d+)?)(px)?$/i);
    if (singleNumMatch) {
      const parsed = Number.parseFloat(singleNumMatch[1]);
      const minVal = prop === 'fontSize' ? 8 : 0;
      const clamped = Math.max(minVal, parsed);
      return `${clamped}px`;
    }
    if (/-\d/.test(trimmed)) {
      return trimmed.replace(/-\d+(?:\.\d+)?/g, '0');
    }
  }
  return trimmed;
}

function stripPxForDisplay(val: string): string {
  const trimmed = val.trim();
  if (/^-?\d+(?:\.\d+)?px$/i.test(trimmed)) {
    return trimmed.replace(/px$/i, '');
  }
  return trimmed;
}

function normalizeFontWeight(raw: string): string {
  const v = raw.trim().toLowerCase();
  if (v === 'normal') return '400';
  if (v === 'bold') return '700';
  const num = Number.parseInt(v, 10);
  if (!Number.isNaN(num)) {
    const snapped = Math.min(800, Math.max(300, Math.round(num / 100) * 100));
    return String(snapped);
  }
  return '400';
}

function parseStrokeFromBorder(borderCss: string): { widthPx: number; colorHex: string } {
  if (!borderCss || borderCss === 'none' || borderCss.startsWith('0px')) {
    return { widthPx: 0, colorHex: '#FFFFFF' };
  }
  const widthMatch = borderCss.match(/^(\d+(?:\.\d+)?)px/i);
  const widthPx = widthMatch ? Math.max(0, Number.parseFloat(widthMatch[1])) : 1;
  const hexMatch = borderCss.match(/#[0-9a-f]{3,8}/i);
  if (hexMatch) {
    return { widthPx, colorHex: hexMatch[0].toUpperCase() };
  }
  const rgbMatch = borderCss.match(/rgba?\([^)]+\)/i);
  const converted = rgbMatch ? rgbToHex(rgbMatch[0]) : null;
  return { widthPx, colorHex: converted ?? '#FFFFFF' };
}

function detectActiveEffectCategory(values: Record<SupportedCssProperty, string>): ActiveEffectCategory {
  if (values.hoverEffect === 'lift') return 'hover-lift';
  if (values.hoverEffect === 'shimmer') return 'hover-shimmer';
  if (values.hoverEffect === 'scale') return 'hover-scale';
  if (values.backdropFilter && values.backdropFilter !== 'none') return 'glass';
  if (values.boxShadow && values.boxShadow !== 'None' && values.boxShadow !== 'none') {
    if (values.boxShadow.toLowerCase().includes('glow') || values.boxShadow.includes('59, 130, 246') || values.boxShadow.includes('139, 92, 246') || values.boxShadow.includes('16, 185, 129')) {
      return 'glow';
    }
    return 'shadow';
  }
  return 'none';
}

export function FigmaInspector({
  selected,
  tokens,
  pendingChangeCount = 0,
  canDirectSync = false,
  syncMode = 'none',
  syncingCode = false,
  onSyncToCode,
  onReplayAnimation,
  onPreviewQuickEffect,
  onClearPreviewQuickEffect,
  onApplyValue,
  onAttachChip,
  onStartPointerDrag,
  onRescanTokens,
  requestedFeatureTab,
}: FigmaInspectorProps) {
  const { t } = useI18n();
  const motionLabel = (id: MotionPresetId): string => {
    const map: Record<MotionPresetId, string> = {
      none: t('motionNone'),
      'fade-up': t('motionFadeUp'),
      'blur-in': t('motionBlurIn'),
      'zoom-in': t('motionZoomIn'),
      float: t('motionFloat'),
      'pulse-glow': t('motionPulseGlow'),
    };
    return map[id] ?? id;
  };
  const [values, setValues] = useState<Record<SupportedCssProperty, string>>({
    width: '',
    maxWidth: '',
    height: '',
    padding: '',
    gap: '',
    borderRadius: '',
    boxShadow: '',
    backgroundColor: '',
    color: '',
    fontSize: '',
    fontWeight: '400',
    fontStyle: 'normal',
    textAlign: 'left',
    display: 'block',
    flexDirection: 'row',
    justifyContent: 'flex-start',
    alignItems: 'stretch',
    opacity: '1',
    backdropFilter: 'none',
    border: 'none',
    transition: 'none',
    animation: 'none',
    hoverEffect: 'none',
    textContent: '',
  });
  const [strokeWidth, setStrokeWidth] = useState<number>(0);
  const [strokeWidthInput, setStrokeWidthInput] = useState<string>('0');
  const [strokeColor, setStrokeColor] = useState<string>('#FFFFFF');
  const [openPickerProp, setOpenPickerProp] = useState<SupportedCssProperty | null>(null);
  const [activeFeatureTab, setActiveFeatureTab] = useState<FeaturePanelTab>(null);
  const [selectedEffectCat, setSelectedEffectCat] = useState<ActiveEffectCategory>('none');
  const [motionSpeedMs, setMotionSpeedMs] = useState<number>(300);
  const [motionEasing, setMotionEasing] = useState<MotionEasingId>('ease-out');
  const featurePanelRef = useRef<HTMLDivElement | null>(null);
  const featureSettingsRef = useRef<HTMLDivElement | null>(null);
  const lastSelectedSelectorRef = useRef<string>('');

  useEffect(() => {
    const s = selected.computedSummary;
    const matchedShadow = SHADOW_GLOW_PRESETS.find((p) => p.cssValue === s.boxShadow);
    const nextValues: Record<SupportedCssProperty, string> = {
      width: stripPxForDisplay(s.width),
      maxWidth: s.maxWidth === 'none' ? 'None' : stripPxForDisplay(s.maxWidth),
      height: stripPxForDisplay(s.height),
      padding: stripPxForDisplay(s.padding),
      gap: stripPxForDisplay(s.gap),
      borderRadius: stripPxForDisplay(s.borderRadius),
      boxShadow: s.boxShadow === 'none' ? 'None' : matchedShadow?.label || 'Custom',
      backgroundColor: rgbToHex(s.backgroundColor) ?? 'None',
      color: rgbToHex(s.color) ?? 'None',
      fontSize: stripPxForDisplay(s.fontSize),
      fontWeight: normalizeFontWeight(s.fontWeight),
      fontStyle: s.fontStyle === 'italic' ? 'italic' : 'normal',
      textAlign: s.textAlign || 'left',
      display: s.display || 'block',
      flexDirection: s.flexDirection || 'row',
      justifyContent: s.justifyContent || 'flex-start',
      alignItems: s.alignItems || 'stretch',
      opacity: s.opacity || '1',
      backdropFilter: s.backdropFilter || 'none',
      border: s.border || 'none',
      transition: s.transition || 'none',
      animation: s.animation || 'none',
      hoverEffect: s.hoverEffect || 'none',
      textContent: s.textContent || '',
    };
    setValues(nextValues);
    const parsedStroke = parseStrokeFromBorder(s.border);
    setStrokeWidth(parsedStroke.widthPx);
    setStrokeWidthInput(String(parsedStroke.widthPx));
    setStrokeColor(parsedStroke.colorHex);
    // Only auto-detect effect category when switching to a DIFFERENT element,
    // so live preview style updates never override the user's active effect toggle!
    if (lastSelectedSelectorRef.current !== selected.identity.selector) {
      lastSelectedSelectorRef.current = selected.identity.selector;
      setSelectedEffectCat(detectActiveEffectCategory(nextValues));
    }
  }, [selected]);

  const isFlexLayout = values.display === 'flex' || values.display === 'inline-flex';
  const activeMotionId = detectMotionPresetFromCss(values.animation);
  const hasAnyEffectActive = selectedEffectCat !== 'none';

  // Open requested feature tab when jumping from Queue item
  useEffect(() => {
    if (!requestedFeatureTab) return;
    setActiveFeatureTab(requestedFeatureTab.tab);
  }, [requestedFeatureTab]);

  // Auto-scroll smoothly when user opens Auto Layout / Effect / Motion tab
  useEffect(() => {
    if (!activeFeatureTab) return;
    const raf = window.requestAnimationFrame(() => {
      featurePanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    });
    return () => window.cancelAnimationFrame(raf);
  }, [activeFeatureTab]);

  // Auto-scroll smoothly when user picks a specific Effect or Motion so its tuning panel is immediately visible
  useEffect(() => {
    if (
      (activeFeatureTab === 'effect' && selectedEffectCat !== 'none') ||
      (activeFeatureTab === 'motion' && activeMotionId !== 'none')
    ) {
      const raf = window.requestAnimationFrame(() => {
        featureSettingsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
      });
      return () => window.cancelAnimationFrame(raf);
    }
  }, [activeFeatureTab, selectedEffectCat, activeMotionId]);

  const applyStroke = (nextWidth: number, nextColor: string) => {
    const clampedW = Math.max(0, Math.min(32, Number(nextWidth.toFixed(1))));
    setStrokeWidth(clampedW);
    setStrokeWidthInput(String(clampedW));
    setStrokeColor(nextColor);
    if (clampedW === 0) {
      setValues((prev) => ({ ...prev, border: 'none' }));
      onApplyValue('border', 'none', 'border-0');
      return;
    }
    const css = `${clampedW}px solid ${nextColor}`;
    const tw =
      clampedW === 1
        ? `border border-[${nextColor}]`
        : Number.isInteger(clampedW) && [2, 4, 8].includes(clampedW)
          ? `border-${clampedW} border-[${nextColor}]`
          : `border-[${clampedW}px] border-[${nextColor}]`;
    setValues((prev) => ({ ...prev, border: css }));
    onApplyValue('border', css, tw);
  };

  const commitStrokeWidthInput = (raw: string) => {
    const cleaned = raw.trim().replace(/px$/i, '');
    const parsed = Number.parseFloat(cleaned);
    if (Number.isNaN(parsed)) {
      setStrokeWidthInput(String(strokeWidth));
      return;
    }
    applyStroke(Math.max(0, parsed), strokeColor);
  };

  const getScale = (prop: SupportedCssProperty): DesignToken[] => {
    switch (prop) {
      case 'backgroundColor':
      case 'color':
        return tokens.colors;
      case 'padding':
        return tokens.spacing.length > 0 ? tokens.spacing : DEFAULT_SPACING_TOKENS;
      case 'gap':
        return GAP_SCALE;
      case 'maxWidth':
        return MAX_W_TOKENS;
      case 'borderRadius':
        return tokens.radius;
      case 'fontSize':
        return tokens.typography;
      case 'boxShadow':
        return SHADOW_PRESETS;
      default:
        return [];
    }
  };

  const pickerTokens = useMemo(() => {
    if (!openPickerProp) return [];
    const list = getScale(openPickerProp);
    const seen = new Set<string>();
    return list.filter((t) => {
      const k = t.value.trim().toLowerCase();
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }, [openPickerProp, tokens]);

  const commitValue = (prop: SupportedCssProperty, rawInput: string, tokenName?: string) => {
    const normalized = normalizeNumericInput(prop, rawInput);
    if (!normalized) return;
    onApplyValue(prop, normalized, tokenName);
  };

  const handleKeyAdjust = (
    e: React.KeyboardEvent<HTMLInputElement>,
    prop: SupportedCssProperty,
  ) => {
    if (e.key === 'Enter') {
      e.currentTarget.blur();
      commitValue(prop, values[prop]);
      return;
    }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      const scale = getScale(prop);
      if (scale.length === 0) return;
      e.preventDefault();
      const next = stepTokenScale(
        selected.computedSummary[prop] ?? '',
        scale,
        e.key === 'ArrowUp' ? 1 : -1,
      );
      setValues((prev) => ({ ...prev, [prop]: stripPxForDisplay(next.value) }));
      onApplyValue(prop, next.value, next.name);
    }
  };

  const buildChip = (prop: SupportedCssProperty): AttachedPromptChip => {
    const raw = normalizeNumericInput(prop, values[prop]) || selected.computedSummary[prop] || '';
    return {
      id: `chip_${prop}_${Date.now().toString(36)}`,
      label: `${PROP_LABEL[prop]}: ${raw}`,
      snippet: buildComponentDragSnippet(selected, {
        property: prop,
        value: raw,
        tokenLabel: raw,
      }),
      kind: 'variant',
    };
  };

  const renderFigmaInput = (
    prop: SupportedCssProperty,
    prefix: React.ReactNode,
    opts?: { hasDropdown?: boolean },
  ) => {
    const isOpen = openPickerProp === prop;
    return (
      <div
        className={`group flex h-7 items-center gap-1.5 rounded-[7px] bg-[#222226] px-2 transition hover:bg-[#2a2a2f] focus-within:bg-[#1e1e22] focus-within:ring-1 focus-within:ring-[#3b82f6] ${
          isOpen ? 'ring-1 ring-[#3b82f6]' : ''
        }`}
      >
        <span
          onPointerDown={(e) => onStartPointerDrag?.(buildChip(prop), e)}
          title="Hold and drag into the Prompt bar below"
          className="flex shrink-0 cursor-grab items-center text-[#71717a] hover:text-[#e4e4e7] active:cursor-grabbing"
        >
          {prefix}
        </span>

        <input
          type="text"
          aria-label={PROP_LABEL[prop]}
          data-lensp-input={prop}
          value={values[prop]}
          onChange={(e) => setValues((prev) => ({ ...prev, [prop]: e.target.value }))}
          onBlur={() => {
            const currentNorm = normalizeNumericInput(prop, values[prop]);
            if (currentNorm && currentNorm !== selected.computedSummary[prop]) {
              commitValue(prop, values[prop]);
            }
          }}
          onKeyDown={(e) => handleKeyAdjust(e, prop)}
          className="min-w-0 flex-1 bg-transparent text-[11px] font-medium text-[#f4f4f5] focus:outline-none"
        />

        {opts?.hasDropdown && (
          <button
            type="button"
            aria-label={`Select ${PROP_LABEL[prop]} suggestion`}
            data-lensp-action={`open-picker-${prop}`}
            onClick={() => setOpenPickerProp(isOpen ? null : prop)}
            title={`Select ${PROP_LABEL[prop]} suggestion or attach to Prompt`}
            className="flex shrink-0 items-center text-[#71717a] hover:text-white"
          >
            <ChevronDown
              className={`h-3 w-3 transition ${isOpen ? 'rotate-180 text-[#60a5fa]' : ''}`}
            />
          </button>
        )}
      </div>
    );
  };

  const renderColorRow = (prop: 'backgroundColor' | 'color', label: string) => {
    const isOpen = openPickerProp === prop;
    const computedHex = rgbToHex(selected.computedSummary[prop]);
    const localVal = values[prop]?.trim();
    const displayHex =
      localVal && /^#[0-9a-f]{3,8}$/i.test(localVal)
        ? localVal
        : localVal === 'None' || localVal === 'transparent'
          ? null
          : computedHex;
    const colorInputVal =
      displayHex && /^#[0-9a-f]{6}$/i.test(displayHex) ? displayHex : '#ffffff';

    return (
      <div
        className={`group flex h-8 items-center justify-between gap-2 rounded-[7px] bg-[#222226] px-2 transition hover:bg-[#2a2a2f] ${
          isOpen ? 'ring-1 ring-[#3b82f6]' : ''
        }`}
      >
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <label
            title="Pick color directly"
            className="relative h-4 w-4 shrink-0 cursor-pointer overflow-hidden rounded-[4px] border border-white/25"
            style={{
              backgroundColor: displayHex ?? 'transparent',
              backgroundImage: !displayHex
                ? 'linear-gradient(45deg, #3f3f46 25%, transparent 25%, transparent 75%, #3f3f46 75%)'
                : undefined,
              backgroundSize: '6px 6px',
            }}
          >
            <input
              type="color"
              aria-label={`Pick ${label} color`}
              data-lensp-input={`color-${prop}`}
              value={colorInputVal}
              onChange={(e) => {
                const nextHex = e.target.value.toUpperCase();
                setValues((prev) => ({ ...prev, [prop]: nextHex }));
                onApplyValue(prop, nextHex, nextHex);
              }}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
          </label>

          <button
            type="button"
            aria-label={`Open ${label} color palette`}
            onClick={() => setOpenPickerProp(isOpen ? null : prop)}
            className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
          >
            <span className="truncate font-mono text-[11px] font-medium text-[#f4f4f5]">
              {values[prop] || displayHex || 'None'}
            </span>
            <span className="text-[10px] text-[#71717a]">{label}</span>
          </button>
        </div>

        <div className="flex shrink-0 items-center gap-1 opacity-60 transition group-hover:opacity-100">
          <button
            type="button"
            aria-label={`Attach ${label} color to Prompt`}
            onClick={() => onAttachChip(buildChip(prop))}
            title="Attach to Prompt bar"
            className="rounded px-1.5 py-0.5 text-[10px] font-medium text-[#93c5fd] hover:bg-white/10"
          >
            + Prompt
          </button>
          <span
            onPointerDown={(e) => onStartPointerDrag?.(buildChip(prop), e)}
            title="Hold and drag into Prompt bar"
            className="cursor-grab text-[#71717a] hover:text-white active:cursor-grabbing"
          >
            <GripVertical className="h-3 w-3" />
          </span>
        </div>
      </div>
    );
  };

  const selectEffectCategory = (cat: ActiveEffectCategory) => {
    onClearPreviewQuickEffect?.();
    const isTurningOff = cat !== 'none' && selectedEffectCat === cat;
    const resolvedCat: ActiveEffectCategory = isTurningOff ? 'none' : cat;
    setSelectedEffectCat(resolvedCat);

    if (isTurningOff) {
      // Only clear the specific property being toggled off (1-click clean toggle, no extra Queue clutter)
      if (cat === 'glass') {
        setValues((prev) => ({ ...prev, backdropFilter: 'none' }));
        onApplyValue('backdropFilter', 'none', 'backdrop-blur-none');
      } else if (cat === 'shadow' || cat === 'glow') {
        setValues((prev) => ({ ...prev, boxShadow: 'None' }));
        onApplyValue('boxShadow', 'none', 'shadow-none');
      } else if (cat === 'hover-lift' || cat === 'hover-shimmer' || cat === 'hover-scale') {
        setValues((prev) => ({ ...prev, hoverEffect: 'none' }));
        onApplyValue('hoverEffect', 'none', 'none');
      }
      return;
    }

    if (resolvedCat === 'none') {
      if (values.backdropFilter && values.backdropFilter !== 'none') {
        setValues((prev) => ({ ...prev, backdropFilter: 'none' }));
        onApplyValue('backdropFilter', 'none', 'backdrop-blur-none');
      }
      if (values.boxShadow && values.boxShadow !== 'None' && values.boxShadow !== 'none') {
        setValues((prev) => ({ ...prev, boxShadow: 'None' }));
        onApplyValue('boxShadow', 'none', 'shadow-none');
      }
      if (values.hoverEffect && values.hoverEffect !== 'none') {
        setValues((prev) => ({ ...prev, hoverEffect: 'none' }));
        onApplyValue('hoverEffect', 'none', 'none');
      }
      return;
    }
    if (resolvedCat === 'glass') {
      setValues((prev) => ({ ...prev, backdropFilter: 'blur(12px)' }));
      onApplyValue('backdropFilter', 'blur(12px)', 'backdrop-blur-md');
      if (strokeWidth === 0) {
        applyStroke(1, '#3F3F46');
      }
      return;
    }
    if (resolvedCat === 'shadow') {
      const preset = SHADOW_GLOW_PRESETS.find((p) => p.id === 'md')!;
      setValues((prev) => ({ ...prev, boxShadow: preset.label }));
      onApplyValue('boxShadow', preset.cssValue, preset.twClass);
      return;
    }
    if (resolvedCat === 'glow') {
      const preset = SHADOW_GLOW_PRESETS.find((p) => p.id === 'glow-blue')!;
      setValues((prev) => ({ ...prev, boxShadow: preset.label }));
      onApplyValue('boxShadow', preset.cssValue, preset.twClass);
      return;
    }
    if (
      resolvedCat === 'hover-lift' ||
      resolvedCat === 'hover-shimmer' ||
      resolvedCat === 'hover-scale'
    ) {
      const hoverId = resolvedCat.replace('hover-', '') as HoverEffectPresetId;
      setValues((prev) => ({ ...prev, hoverEffect: hoverId }));
      onApplyValue('hoverEffect', hoverId, `hover:${hoverId}`);
    }
  };

  const toggleFeatureTab = (tab: Exclude<FeaturePanelTab, null>) => {
    setActiveFeatureTab((prev) => (prev === tab ? null : tab));
  };

  return (
    <section className="select-none">
      {/* Section 1: Layout (Top) */}
      <div className="border-b border-white/[0.08] px-3.5 py-3">
        <div className="mb-2.5 flex items-center justify-between gap-1.5">
          <span className="text-[12px] font-semibold text-[#f4f4f5]">Layout</span>
          <div className="flex items-center gap-1">
            {(canDirectSync || syncMode !== 'none') && pendingChangeCount > 0 && onSyncToCode && (
              <button
                type="button"
                disabled={syncingCode}
                onClick={onSyncToCode}
                title={
                  syncMode === 'live_cloud'
                    ? 'Publish live to all devices in ~1 second (0 tokens)'
                    : syncMode === 'github'
                      ? 'Commit directly to GitHub to auto-deploy live site (0 tokens)'
                      : t('saveCodeTooltip')
                }
                className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-semibold text-white transition disabled:opacity-50 ${
                  syncMode === 'live_cloud'
                    ? 'bg-[#0891b2] hover:bg-[#0e7490]'
                    : syncMode === 'github'
                      ? 'bg-[#7c3aed] hover:bg-[#6d28d9]'
                      : 'bg-[#2563eb] hover:bg-[#1d4ed8]'
                }`}
              >
                <Code2 className="h-2.5 w-2.5" />
                <span>
                  {syncingCode
                    ? t('saving')
                    : syncMode === 'github' || syncMode === 'live_cloud'
                      ? `Publish Live (${pendingChangeCount})`
                      : t('saveCode', { n: pendingChangeCount })}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={onRescanTokens}
              className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] text-[#71717a] hover:bg-white/[0.06] hover:text-[#e4e4e7]"
              title={t('rescanTokens')}
            >
              <RefreshCw className="h-2.5 w-2.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {renderFigmaInput('width', <span className="text-[10px] font-semibold">W</span>)}
          {renderFigmaInput('height', <span className="text-[10px] font-semibold">H</span>)}
        </div>

        <div className="mt-2 grid grid-cols-2 gap-2">
          <div>
            <div className="mb-1 text-[10px] font-medium text-[#a1a1aa]">Corner radius</div>
            {renderFigmaInput('borderRadius', <Scan className="h-3 w-3" />, {
              hasDropdown: true,
            })}
          </div>
          <div>
            <div className="mb-1 text-[10px] font-medium text-[#a1a1aa]">Max width</div>
            {renderFigmaInput('maxWidth', <Maximize2 className="h-3 w-3" />, {
              hasDropdown: true,
            })}
          </div>
        </div>

        <div className="mt-2 grid grid-cols-2 gap-2">
          <div>
            <div className="mb-1 text-[10px] font-medium text-[#a1a1aa]">Padding</div>
            {renderFigmaInput('padding', <SquareDashed className="h-3 w-3" />, {
              hasDropdown: true,
            })}
          </div>
          <div>
            <div className="mb-1 text-[10px] font-medium text-[#a1a1aa]">Gap</div>
            {renderFigmaInput('gap', <BetweenVerticalStart className="h-3 w-3" />, {
              hasDropdown: true,
            })}
          </div>
        </div>
      </div>

      {/* Section 2: Fill & Stroke */}
      <div className="border-b border-white/[0.08] px-3.5 py-3">
        <div className="mb-2.5 text-[12px] font-semibold text-[#f4f4f5]">Fill &amp; Stroke</div>

        <div className="flex flex-col gap-1.5">
          {/* Fill */}
          {renderColorRow('backgroundColor', 'Fill')}

          {/* Stroke (Border color + width) */}
          <div
            data-lensp-action="stroke-control"
            className="group flex h-8 items-center justify-between gap-2 rounded-[7px] bg-[#222226] px-2 transition hover:bg-[#2a2a2f]"
          >
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <label
                title="Pick Stroke color"
                className="relative h-4 w-4 shrink-0 cursor-pointer overflow-hidden rounded-[4px] border border-white/25"
                style={{
                  backgroundColor: strokeWidth > 0 ? strokeColor : 'transparent',
                  backgroundImage:
                    strokeWidth === 0
                      ? 'linear-gradient(45deg, #3f3f46 25%, transparent 25%, transparent 75%, #3f3f46 75%)'
                      : undefined,
                  backgroundSize: '6px 6px',
                }}
              >
                <input
                  type="color"
                  aria-label="Stroke color"
                  value={/^#[0-9a-f]{6}$/i.test(strokeColor) ? strokeColor : '#FFFFFF'}
                  onChange={(e) => {
                    const nextHex = e.target.value.toUpperCase();
                    applyStroke(strokeWidth === 0 ? 1 : strokeWidth, nextHex);
                  }}
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                />
              </label>

              <span className="truncate font-mono text-[11px] font-medium text-[#f4f4f5]">
                {strokeWidth > 0 ? strokeColor : 'None'}
              </span>
              <span className="text-[10px] text-[#71717a]">Stroke</span>
            </div>

            <div className="flex h-6 w-16 shrink-0 items-center gap-1 rounded-[5px] bg-[#18181b] px-1.5 ring-1 ring-white/[0.06] focus-within:ring-[#3b82f6]">
              <input
                type="text"
                inputMode="decimal"
                aria-label="Stroke width (px)"
                data-lensp-action="stroke-width-input"
                value={strokeWidthInput}
                onChange={(e) => setStrokeWidthInput(e.target.value)}
                onBlur={() => commitStrokeWidthInput(strokeWidthInput)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.currentTarget.blur();
                    commitStrokeWidthInput(strokeWidthInput);
                    return;
                  }
                  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                    e.preventDefault();
                    const delta = e.key === 'ArrowUp' ? 1 : -1;
                    applyStroke(Math.max(0, strokeWidth + delta), strokeColor);
                  }
                }}
                className="min-w-0 flex-1 bg-transparent text-right font-mono text-[11px] font-medium text-[#f4f4f5] focus:outline-none"
              />
              <span className="shrink-0 text-[9px] text-[#71717a]">px</span>
            </div>
          </div>
        </div>
      </div>

      {/* Section 3: Typography (Separated cleanly from Fill) */}
      <div className="border-b border-white/[0.08] px-3.5 py-3">
        <div className="mb-2.5 text-[12px] font-semibold text-[#f4f4f5]">Typography</div>
        {renderColorRow('color', 'Text')}

        <div className="mt-2 grid grid-cols-2 gap-2">
          <div>
            <div className="mb-1 text-[10px] font-medium text-[#a1a1aa]">Font size</div>
            {renderFigmaInput('fontSize', <Type className="h-3 w-3" />, {
              hasDropdown: true,
            })}
          </div>
          <div>
            <div className="mb-1 text-[10px] font-medium text-[#a1a1aa]">Weight</div>
            <select
              aria-label="Font weight"
              data-lensp-input="fontWeight"
              value={values.fontWeight}
              onChange={(e) => {
                const nextVal = e.target.value;
                const opt = FONT_WEIGHT_OPTIONS.find((o) => o.value === nextVal);
                setValues((prev) => ({ ...prev, fontWeight: nextVal }));
                onApplyValue('fontWeight', nextVal, opt?.tw);
              }}
              className="h-7 w-full cursor-pointer rounded-[7px] bg-[#222226] px-2 text-[11px] font-medium text-[#f4f4f5] outline-none hover:bg-[#2a2a2f] focus:ring-1 focus:ring-[#3b82f6]"
            >
              {FONT_WEIGHT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value} className="bg-[#18181b] text-[#f4f4f5]">
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-2 flex items-center gap-2">
          <button
            type="button"
            title="Italic"
            onClick={() => {
              const next = values.fontStyle === 'italic' ? 'normal' : 'italic';
              setValues((prev) => ({ ...prev, fontStyle: next }));
              onApplyValue('fontStyle', next, next === 'italic' ? 'italic' : 'not-italic');
            }}
            className={`flex h-7 w-8 items-center justify-center rounded-[7px] transition ${
              values.fontStyle === 'italic'
                ? 'bg-[#3b82f6] text-white'
                : 'bg-[#222226] text-[#a1a1aa] hover:bg-[#2a2a2f] hover:text-white'
            }`}
          >
            <Italic className="h-3.5 w-3.5" />
          </button>

          <div className="flex flex-1 justify-between rounded-[7px] bg-[#222226] p-0.5">
            {(
              [
                { val: 'left', tw: 'text-left', icon: AlignLeft, title: 'Align left' },
                { val: 'center', tw: 'text-center', icon: AlignCenter, title: 'Align center' },
                { val: 'right', tw: 'text-right', icon: AlignRight, title: 'Align right' },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = values.textAlign === item.val;
              return (
                <button
                  key={item.val}
                  type="button"
                  title={`${item.title} (${item.tw})`}
                  onClick={() => {
                    setValues((prev) => ({ ...prev, textAlign: item.val }));
                    onApplyValue('textAlign', item.val, item.tw);
                  }}
                  className={`flex flex-1 items-center justify-center rounded-[5px] py-1 transition ${
                    active ? 'bg-[#3b82f6] text-white' : 'text-[#a1a1aa] hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Section 4: Click-to-Open Tool Strip (Auto Layout · Hiệu ứng · Chuyển động) */}
      <div className="px-3.5 py-3">
        <div className="grid grid-cols-3 gap-1.5">
          {(
            [
              {
                id: 'autolayout' as const,
                label: t('tabAutoLayout'),
                icon: LayoutGrid,
                hasActiveValue: isFlexLayout,
              },
              {
                id: 'effect' as const,
                label: t('tabEffects'),
                icon: Sparkles,
                hasActiveValue: hasAnyEffectActive,
              },
              {
                id: 'motion' as const,
                label: t('tabMotion'),
                icon: Wand2,
                hasActiveValue: activeMotionId !== 'none',
              },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const isOpen = activeFeatureTab === tab.id;
            const isApplied = tab.hasActiveValue;
            return (
              <button
                key={tab.id}
                type="button"
                data-lensp-action={`feature-tab-${tab.id}`}
                data-applied={isApplied ? 'true' : 'false'}
                aria-expanded={isOpen}
                title={
                  isApplied
                    ? t('tabAppliedHint', { tab: tab.label })
                    : t('tabOpenHint', { tab: tab.label })
                }
                className={`relative flex items-center justify-center gap-1 rounded-[8px] px-1.5 py-1.5 text-[10px] font-semibold whitespace-nowrap transition ${
                  isApplied
                    ? 'bg-[#2563eb] text-white hover:bg-[#1d4ed8]'
                    : 'bg-[#222226] text-[#d4d4d8] hover:bg-[#2a2a2f] hover:text-white'
                } ${
                  isOpen
                    ? 'ring-2 ring-[#60a5fa] ring-offset-1 ring-offset-[#121214]'
                    : ''
                }`}
                onClick={() => toggleFeatureTab(tab.id)}
              >
                <Icon className="h-3 w-3 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Panel A: Auto Layout (Click to open) */}
        {activeFeatureTab === 'autolayout' && (
          <div
            ref={featurePanelRef}
            data-lensp-panel="autolayout"
            className="mt-2.5 rounded-[9px] border border-white/[0.08] bg-[#18181b] p-2.5"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[#e4e4e7]">Auto Layout (Flex)</span>
              <button
                type="button"
                role="switch"
                aria-checked={isFlexLayout}
                aria-label="Toggle Auto Layout Flex"
                data-lensp-action="toggle-flex-switch"
                onClick={() => {
                  const next = isFlexLayout ? 'block' : 'flex';
                  setValues((prev) => ({ ...prev, display: next }));
                  onApplyValue('display', next, next === 'flex' ? 'flex' : 'block');
                }}
                className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                  isFlexLayout ? 'bg-[#3b82f6]' : 'bg-[#3f3f46]'
                }`}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
                    isFlexLayout ? 'translate-x-[18px]' : 'translate-x-[3px]'
                  }`}
                />
              </button>
            </div>

            {isFlexLayout && (
              <div className="mt-2.5 flex flex-col gap-2">
                <div className="flex items-center gap-1.5">
                  <div className="flex rounded-[6px] bg-[#222226] p-0.5">
                    <button
                      type="button"
                      title="Horizontal (flex-row)"
                      onClick={() => {
                        setValues((prev) => ({ ...prev, flexDirection: 'row' }));
                        onApplyValue('flexDirection', 'row', 'flex-row');
                      }}
                      className={`rounded-[5px] p-1 transition ${
                        values.flexDirection === 'row'
                          ? 'bg-[#3b82f6] text-white'
                          : 'text-[#a1a1aa] hover:text-white'
                      }`}
                    >
                      <ArrowRight className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      title="Vertical (flex-col)"
                      onClick={() => {
                        setValues((prev) => ({ ...prev, flexDirection: 'column' }));
                        onApplyValue('flexDirection', 'column', 'flex-col');
                      }}
                      className={`rounded-[5px] p-1 transition ${
                        values.flexDirection === 'column'
                          ? 'bg-[#3b82f6] text-white'
                          : 'text-[#a1a1aa] hover:text-white'
                      }`}
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                  </div>

                  <div className="flex flex-1 justify-between rounded-[6px] bg-[#222226] p-0.5">
                    {(
                      [
                        { val: 'flex-start', tw: 'justify-start', icon: AlignHorizontalJustifyStart, title: 'Start' },
                        { val: 'center', tw: 'justify-center', icon: AlignHorizontalJustifyCenter, title: 'Center' },
                        { val: 'flex-end', tw: 'justify-end', icon: AlignHorizontalJustifyEnd, title: 'End' },
                        { val: 'space-between', tw: 'justify-between', icon: AlignHorizontalSpaceBetween, title: 'Space between' },
                      ] as const
                    ).map((item) => {
                      const Icon = item.icon;
                      const active = values.justifyContent === item.val;
                      return (
                        <button
                          key={item.val}
                          type="button"
                          title={`Justify: ${item.title} (${item.tw})`}
                          onClick={() => {
                            setValues((prev) => ({ ...prev, justifyContent: item.val }));
                            onApplyValue('justifyContent', item.val, item.tw);
                          }}
                          className={`flex flex-1 items-center justify-center rounded-[5px] py-1 transition ${
                            active ? 'bg-[#3b82f6] text-white' : 'text-[#a1a1aa] hover:text-white'
                          }`}
                        >
                          <Icon className="h-3 w-3" />
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-1">
                  {(
                    [
                      { label: 'Start', val: 'flex-start', tw: 'items-start' },
                      { label: 'Center', val: 'center', tw: 'items-center' },
                      { label: 'End', val: 'flex-end', tw: 'items-end' },
                      { label: 'Stretch', val: 'stretch', tw: 'items-stretch' },
                    ] as const
                  ).map((item) => {
                    const active = values.alignItems === item.val;
                    return (
                      <button
                        key={item.val}
                        type="button"
                        onClick={() => {
                          setValues((prev) => ({ ...prev, alignItems: item.val }));
                          onApplyValue('alignItems', item.val, item.tw);
                        }}
                        className={`rounded-[5px] py-0.5 text-[10px] font-medium transition ${
                          active
                            ? 'bg-[#3b82f6] text-white'
                            : 'bg-[#222226] text-[#a1a1aa] hover:text-white'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Panel B: Effects (Step 1: Pick Effect -> Step 2: Tuning controls appear ONLY for chosen effect) */}
        {activeFeatureTab === 'effect' && (
          <div
            ref={featurePanelRef}
            data-lensp-panel="effect"
            className="mt-2.5 rounded-[9px] border border-white/[0.08] bg-[#18181b] p-2.5"
          >
            <div className="mb-1.5 flex items-center justify-between text-[10px] text-[#a1a1aa]">
              <span className="font-semibold text-[#e4e4e7]">{t('chooseEffect')}</span>
              <span className="text-[9px] text-[#71717a]">{t('hoverToPreview')}</span>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: 'none', label: t('effectNone'), previewKind: null },
                  { id: 'glass', label: t('effectGlass'), previewKind: 'glass' },
                  { id: 'shadow', label: t('effectShadow'), previewKind: null },
                  { id: 'glow', label: t('effectGlow'), previewKind: 'hover-glow' },
                  { id: 'hover-lift', label: t('effectLift'), previewKind: 'hover-lift' },
                  { id: 'hover-shimmer', label: t('effectShimmer'), previewKind: 'hover-shimmer' },
                  { id: 'hover-scale', label: t('effectScale'), previewKind: 'hover-scale' },
                ] as const
              ).map((item) => {
                const active = selectedEffectCat === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-lensp-action={`effect-choice-${item.id}`}
                    aria-pressed={active}
                    onMouseEnter={() => {
                      if (item.previewKind) {
                        onPreviewQuickEffect?.({ previewKind: item.previewKind });
                      }
                    }}
                    onMouseLeave={() => onClearPreviewQuickEffect?.()}
                    onClick={() => selectEffectCategory(item.id)}
                    className={`rounded-[7px] px-2 py-1.5 text-[10px] font-medium transition ${
                      active
                        ? 'bg-[#3b82f6] text-white'
                        : 'bg-[#222226] text-[#d4d4d8] hover:bg-[#2a2a2f] hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            {/* Step 2: Dedicated tuning controls appear ONLY after picking an effect */}
            {selectedEffectCat !== 'none' && (
              <div
                ref={featureSettingsRef}
                data-lensp-panel="effect-settings"
                className="mt-2.5 flex flex-col gap-2 border-t border-white/[0.08] pt-2.5"
              >
                {selectedEffectCat === 'glass' && (
                  <>
                    <div>
                      <div className="mb-1 text-[10px] font-medium text-[#a1a1aa]">{t('glassBlurLabel')}</div>
                      <div className="grid grid-cols-4 gap-1">
                        {BLUR_PRESETS.filter((p) => p.id !== 'none').map((preset) => {
                          const active = values.backdropFilter
                            .toLowerCase()
                            .includes(preset.cssValue.toLowerCase());
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              data-lensp-action={`effect-blur-${preset.id}`}
                              onClick={() => {
                                setValues((prev) => ({ ...prev, backdropFilter: preset.cssValue }));
                                onApplyValue('backdropFilter', preset.cssValue, preset.twClass);
                              }}
                              className={`rounded-[6px] py-1 text-[10px] font-medium transition ${
                                active
                                  ? 'bg-[#3b82f6] text-white'
                                  : 'bg-[#222226] text-[#a1a1aa] hover:text-white'
                              }`}
                            >
                              {preset.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <div className="mb-1 flex items-center justify-between text-[10px] text-[#a1a1aa]">
                        <span>{t('opacityLabel')}</span>
                        <span className="font-mono text-[#e4e4e7]">
                          {Math.round(
                            Math.min(1, Math.max(0, Number.parseFloat(values.opacity || '1') || 0)) *
                              100,
                          )}
                          %
                        </span>
                      </div>
                      <input
                        type="range"
                        min={10}
                        max={100}
                        step={5}
                        aria-label="Opacity"
                        data-lensp-action="effect-opacity"
                        value={Math.round(
                          Math.min(1, Math.max(0, Number.parseFloat(values.opacity || '1') || 0)) *
                            100,
                        )}
                        onChange={(e) => {
                          const pct = Number.parseInt(e.target.value, 10);
                          const nextVal = String(Number((pct / 100).toFixed(2)));
                          setValues((prev) => ({ ...prev, opacity: nextVal }));
                          onApplyValue('opacity', nextVal, `opacity-${pct}`);
                        }}
                        className="h-1.5 w-full cursor-pointer accent-[#3b82f6]"
                      />
                    </div>
                  </>
                )}

                {selectedEffectCat === 'shadow' && (
                  <div>
                    <div className="mb-1 text-[10px] font-medium text-[#a1a1aa]">{t('shadowDepthLabel')}</div>
                    <div className="grid grid-cols-3 gap-1">
                      {SHADOW_GLOW_PRESETS.filter((p) => ['sm', 'md', 'lg'].includes(p.id)).map(
                        (preset) => {
                          const active = values.boxShadow === preset.label;
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() => {
                                setValues((prev) => ({ ...prev, boxShadow: preset.label }));
                                onApplyValue('boxShadow', preset.cssValue, preset.twClass);
                              }}
                              className={`rounded-[6px] py-1 text-[10px] font-medium transition ${
                                active
                                  ? 'bg-[#3b82f6] text-white'
                                  : 'bg-[#222226] text-[#a1a1aa] hover:text-white'
                              }`}
                            >
                              {preset.id === 'sm' ? t('shadowLight') : preset.id === 'md' ? t('shadowMedium') : t('shadowDeep')}
                            </button>
                          );
                        },
                      )}
                    </div>
                  </div>
                )}

                {selectedEffectCat === 'glow' && (
                  <div>
                    <div className="mb-1 text-[10px] font-medium text-[#a1a1aa]">{t('glowColorLabel')}</div>
                    <div className="grid grid-cols-3 gap-1">
                      {SHADOW_GLOW_PRESETS.filter((p) => p.id.startsWith('glow-')).map((preset) => {
                        const active = values.boxShadow === preset.label;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => {
                              setValues((prev) => ({ ...prev, boxShadow: preset.label }));
                              onApplyValue('boxShadow', preset.cssValue, preset.twClass);
                            }}
                            className={`rounded-[6px] py-1 text-[10px] font-medium transition ${
                              active
                                ? 'bg-[#3b82f6] text-white'
                                : 'bg-[#222226] text-[#a1a1aa] hover:text-white'
                            }`}
                          >
                            {preset.id === 'glow-blue'
                              ? t('glowBlue')
                              : preset.id === 'glow-violet'
                                ? t('glowPurple')
                                : t('glowGreen')}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {(selectedEffectCat === 'hover-lift' ||
                  selectedEffectCat === 'hover-shimmer' ||
                  selectedEffectCat === 'hover-scale') && (
                  <div className="flex items-center justify-between gap-2 text-[10px] text-[#a1a1aa]">
                    <span>{t('hoverPreviewHint')}</span>
                    <button
                      type="button"
                      onClick={() => {
                        const hoverId = selectedEffectCat.replace('hover-', '');
                        const preset = HOVER_EFFECT_PRESETS.find((p) => p.id === hoverId);
                        if (!preset) return;
                        onAttachChip({
                          id: `chip_hover_${Date.now().toString(36)}`,
                          label: `Hover: ${preset.label}`,
                          snippet: `[LensP Hover Effect]\nTarget: ${selected.identity.friendlyLabel} (\`${selected.identity.selector}\`)\n${preset.promptSnippet}`,
                          kind: 'variant',
                        });
                      }}
                      className="shrink-0 rounded-md bg-[#3b82f6]/18 px-2 py-0.5 font-semibold text-[#93c5fd] hover:bg-[#3b82f6] hover:text-white"
                    >
                      + Prompt
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Panel C: Motion (Step 1: Pick Motion -> Step 2: Tuning controls appear ONLY for chosen motion) */}
        {activeFeatureTab === 'motion' && (
          <div
            ref={featurePanelRef}
            data-lensp-panel="motion"
            className="mt-2.5 rounded-[9px] border border-white/[0.08] bg-[#18181b] p-2.5"
          >
            <div className="mb-1.5 flex items-center justify-between text-[10px] text-[#a1a1aa]">
              <span className="font-semibold text-[#e4e4e7]">{t('chooseMotion')}</span>
              <span className="text-[9px] text-[#71717a]">{t('hoverToPreview')}</span>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {MOTION_PRESETS.map((preset) => {
                const active = activeMotionId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    data-lensp-action={`motion-preset-${preset.id}`}
                    aria-pressed={active}
                    title={preset.description}
                    onMouseEnter={() => {
                      if (preset.id !== 'none') {
                        onPreviewQuickEffect?.({
                          previewKind: 'motion',
                          previewAnimation: preset.buildCssAnimation(motionSpeedMs, motionEasing),
                        });
                      }
                    }}
                    onMouseLeave={() => onClearPreviewQuickEffect?.()}
                    onClick={() => {
                      onClearPreviewQuickEffect?.();
                      const shouldTurnOff = preset.id !== 'none' && active;
                      const cssAnim = shouldTurnOff
                        ? 'none'
                        : preset.buildCssAnimation(motionSpeedMs, motionEasing);
                      setValues((prev) => ({ ...prev, animation: cssAnim }));
                      onApplyValue(
                        'animation',
                        cssAnim,
                        shouldTurnOff || preset.id === 'none'
                          ? 'animate-none'
                          : motionLabel(preset.id),
                      );
                    }}
                    className={`rounded-[7px] px-1.5 py-1.5 text-[10px] font-medium transition ${
                      active
                        ? 'bg-[#3b82f6] text-white'
                        : 'bg-[#222226] text-[#d4d4d8] hover:bg-[#2a2a2f] hover:text-white'
                    }`}
                  >
                    {motionLabel(preset.id)}
                  </button>
                );
              })}
            </div>

            {/* Step 2: Motion tuning controls appear ONLY after choosing a motion */}
            {activeMotionId !== 'none' && (
              <div
                ref={featureSettingsRef}
                data-lensp-panel="motion-settings"
                className="mt-2.5 flex flex-col gap-2 border-t border-white/[0.08] pt-2.5"
              >
                <div className="grid grid-cols-2 gap-1.5">
                  <div className="flex rounded-[6px] bg-[#222226] p-0.5">
                    {MOTION_SPEED_OPTIONS.map((sp) => {
                      const active = motionSpeedMs === sp.ms;
                      return (
                        <button
                          key={sp.ms}
                          type="button"
                          onClick={() => {
                            setMotionSpeedMs(sp.ms);
                            const preset = MOTION_PRESETS.find((p) => p.id === activeMotionId);
                            if (preset && !preset.isLoop) {
                              const nextCss = preset.buildCssAnimation(sp.ms, motionEasing);
                              setValues((prev) => ({ ...prev, animation: nextCss }));
                              onApplyValue(
                                'animation',
                                nextCss,
                                `${MOTION_VI_LABELS[preset.id]} (${sp.label})`,
                              );
                            }
                          }}
                          className={`flex-1 rounded-[5px] py-0.5 text-[10px] font-medium transition ${
                            active ? 'bg-[#3b82f6] text-white' : 'text-[#a1a1aa] hover:text-white'
                          }`}
                        >
                          {sp.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex rounded-[6px] bg-[#222226] p-0.5">
                    {(
                      [
                        { id: 'ease-out', label: t('easeSmooth') },
                        { id: 'spring', label: t('easeSpring') },
                      ] as const
                    ).map((ea) => {
                      const active = motionEasing === ea.id;
                      return (
                        <button
                          key={ea.id}
                          type="button"
                          onClick={() => {
                            setMotionEasing(ea.id);
                            const preset = MOTION_PRESETS.find((p) => p.id === activeMotionId);
                            if (preset && !preset.isLoop) {
                              const nextCss = preset.buildCssAnimation(motionSpeedMs, ea.id);
                              setValues((prev) => ({ ...prev, animation: nextCss }));
                              onApplyValue(
                                'animation',
                                nextCss,
                                `${MOTION_VI_LABELS[preset.id]} (${ea.label})`,
                              );
                            }
                          }}
                          className={`flex-1 rounded-[5px] py-0.5 text-[10px] font-medium transition ${
                            active ? 'bg-[#3b82f6] text-white' : 'text-[#a1a1aa] hover:text-white'
                          }`}
                        >
                          {ea.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  {onReplayAnimation && (
                    <button
                      type="button"
                      data-lensp-action="replay-motion"
                      onClick={onReplayAnimation}
                      className="inline-flex items-center gap-1 rounded-md bg-[#222226] px-2.5 py-1 text-[10px] font-semibold text-[#e4e4e7] transition hover:bg-[#3b82f6] hover:text-white"
                    >
                      <Play className="h-2.5 w-2.5 fill-current" />
                      <span>{t('replayLabel')}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      const preset = MOTION_PRESETS.find((p) => p.id === activeMotionId);
                      if (!preset) return;
                      onAttachChip({
                        id: `chip_motion_${Date.now().toString(36)}`,
                        label: `Motion: ${MOTION_VI_LABELS[preset.id]}`,
                        snippet: `[LensP Motion Animation]\nTarget: ${selected.identity.friendlyLabel} (\`${selected.identity.selector}\`)\n${preset.promptSnippet}`,
                        kind: 'variant',
                      });
                    }}
                    className="ml-auto rounded-md bg-[#3b82f6]/18 px-2 py-1 text-[10px] font-semibold text-[#93c5fd] hover:bg-[#3b82f6] hover:text-white"
                  >
                    + Prompt
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Clean Dropdown Drawer for Token Pickers */}
      {openPickerProp && (
        <div className="border-t border-white/10 bg-[#18181b] px-3.5 py-2.5">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#e4e4e7]">
              {PROP_LABEL[openPickerProp]}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onAttachChip(buildChip(openPickerProp))}
                className="inline-flex items-center gap-1 rounded-md bg-[#3b82f6]/15 px-2 py-0.5 text-[10px] font-semibold text-[#93c5fd] hover:bg-[#3b82f6] hover:text-white"
              >
                <Sparkles className="h-2.5 w-2.5" />
                <span>+ Prompt</span>
              </button>
              <button
                type="button"
                onClick={() => setOpenPickerProp(null)}
                className="text-[10px] text-[#71717a] hover:text-white"
              >
                {t('closeLabel')}
              </button>
            </div>
          </div>

          {openPickerProp === 'backgroundColor' || openPickerProp === 'color' ? (
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  placeholder="#3B82F6"
                  value={values[openPickerProp] === 'None' ? '' : values[openPickerProp]}
                  onChange={(e) =>
                    setValues((prev) => ({ ...prev, [openPickerProp]: e.target.value }))
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      const val = values[openPickerProp].trim();
                      if (val) onApplyValue(openPickerProp, val, val);
                    }
                  }}
                  className="h-7 min-w-0 flex-1 rounded-[6px] bg-[#26262b] px-2 font-mono text-[11px] text-[#f4f4f5] outline-none focus:ring-1 focus:ring-[#3b82f6]"
                />
                {openPickerProp === 'backgroundColor' && (
                  <button
                    type="button"
                    onClick={() => {
                      setValues((prev) => ({ ...prev, backgroundColor: 'None' }));
                      onApplyValue('backgroundColor', 'transparent', 'bg-transparent');
                    }}
                    className="h-7 rounded-[6px] bg-[#26262b] px-2 text-[10px] font-medium text-[#a1a1aa] hover:bg-white/10 hover:text-white"
                  >
                    {t('transparentLabel')}
                  </button>
                )}
              </div>

              <div className="grid max-h-24 grid-cols-7 gap-1.5 overflow-y-auto pr-1">
                {pickerTokens.slice(0, 21).map((token) => (
                  <button
                    key={`${token.source}-${token.name}`}
                    type="button"
                    onClick={() => {
                      const label = token.cssVariable || token.name;
                      setValues((prev) => ({ ...prev, [openPickerProp]: token.value }));
                      onApplyValue(openPickerProp, token.value, label);
                    }}
                    title={`${(token.cssVariable || token.name).replace(/^--/, '')} · ${token.value}`}
                    className="h-6 w-full rounded-[5px] border border-white/15 transition hover:scale-105 hover:border-white/60"
                    style={{ backgroundColor: token.value }}
                  />
                ))}
              </div>
            </div>
          ) : (
            <div className="flex max-h-24 flex-wrap gap-1.5 overflow-y-auto pr-1">
              {pickerTokens.slice(0, 14).map((token) => (
                <button
                  key={`${token.source}-${token.name}`}
                  type="button"
                  onClick={() => {
                    const label = token.cssVariable || token.name;
                    setValues((prev) => ({
                      ...prev,
                      [openPickerProp]:
                        openPickerProp === 'boxShadow'
                          ? token.name
                          : stripPxForDisplay(token.value),
                    }));
                    onApplyValue(openPickerProp, token.value, label);
                  }}
                  className="rounded-[6px] bg-[#26262b] px-2 py-1 font-mono text-[11px] text-[#e4e4e7] transition hover:bg-[#3b82f6] hover:text-white"
                >
                  {openPickerProp === 'boxShadow' || openPickerProp === 'maxWidth'
                    ? token.name
                    : token.value}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
