import { describe, expect, it } from 'vitest';
import type { UIChangeSpec } from '../src/types/change-spec';
import type { SelectedElementPayload } from '../src/types/messages';
import {
  buildAiMarkdownPrompt,
  buildComponentDragSnippet,
  buildJsonExport,
} from '../src/utils/prompt-builder';
import {
  extractTailwindTokensForProperty,
  patchTailwindClassesInSource,
  snapPxToTailwindMaxWidth,
  suggestTailwindClass,
} from '../src/utils/tailwind-mapper';

const SAMPLE_SPEC: UIChangeSpec = {
  id: 'chg_001',
  pageUrl: 'https://trantrongportfolio.pages.dev/#/work',
  element: {
    friendlyLabel: "Nút 'View my CV'",
    tagName: 'button',
    selector: 'main header button.cv-cta',
    textSnippet: 'View my CV',
  },
  changes: [
    {
      property: 'padding',
      tokenBefore: 'space-3 (12px 16px)',
      tokenAfter: 'space-4 (14px 22px)',
      cssBefore: '12px 16px',
      cssAfter: '14px 22px',
    },
    {
      property: 'backgroundColor',
      tokenBefore: 'surface-white (#FFFFFF)',
      tokenAfter: 'primary-600 (#1769E0)',
      cssBefore: 'rgb(255, 255, 255)',
      cssAfter: 'rgb(23, 105, 224)',
    },
  ],
  uxRationale: 'Tăng độ nổi bật cho nút xem CV chính.',
  status: 'ready',
  createdAt: '2026-12-22T13:40:00+07:00',
};

describe('prompt-builder and tailwind-mapper', () => {
  it('generates structured Markdown AI prompt with selector, before/after table, and rationale', () => {
    const md = buildAiMarkdownPrompt([SAMPLE_SPEC]);
    expect(md).toContain('# LensP UI Change Spec');
    expect(md).toContain('main header button.cv-cta');
    expect(md).toContain('Tăng độ nổi bật cho nút xem CV chính.');
    expect(md).toContain('space-3 (12px 16px) → **space-4 (14px 22px)**');
    expect(md).toContain('READY');
  });

  it('exports valid JSON array matching UIChangeSpec', () => {
    const json = buildJsonExport([SAMPLE_SPEC]);
    const parsed = JSON.parse(json) as UIChangeSpec[];
    expect(parsed).toHaveLength(1);
    expect(parsed[0].id).toBe('chg_001');
  });

  it('extracts matching Tailwind classes per CSS property and suggests classes', () => {
    const classes = ['px-4', 'py-2', 'gap-3', 'rounded-xl', 'bg-blue-600', 'text-sm', 'hover:bg-blue-700'];
    expect(extractTailwindTokensForProperty(classes, 'padding')).toEqual(['px-4', 'py-2']);
    expect(extractTailwindTokensForProperty(classes, 'gap')).toEqual(['gap-3']);
    expect(extractTailwindTokensForProperty(classes, 'borderRadius')).toEqual(['rounded-xl']);
    expect(extractTailwindTokensForProperty(classes, 'fontSize')).toEqual(['text-sm']);
    expect(suggestTailwindClass('fontSize', '16px')).toBe('text-base');
    expect(suggestTailwindClass('borderRadius', '12px')).toBe('rounded-xl');
  });

  it('builds variant drag snippet keeping original component unchanged', () => {
    const selected: SelectedElementPayload = {
      pageUrl: 'https://trantrongportfolio.pages.dev/',
      identity: SAMPLE_SPEC.element,
      rect: { width: 140, height: 44, top: 20, left: 20 },
      breadcrumbs: [],
      classNames: ['px-4', 'rounded-full'],
      computedSummary: {
        color: 'rgb(28, 28, 30)',
        backgroundColor: 'rgb(255, 255, 255)',
        fontSize: '14px',
        fontWeight: '500',
        fontStyle: 'normal',
        textAlign: 'left',
        padding: '12px 16px',
        gap: '8px',
        borderRadius: '9999px',
        boxShadow: 'none',
        width: '140px',
        maxWidth: 'none',
        height: '44px',
        display: 'flex',
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        opacity: '1',
        backdropFilter: 'none',
        border: 'none',
        transition: 'none',
        animation: 'none',
        hoverEffect: 'none',
      },
    };

    const chipText = buildComponentDragSnippet(selected, {
      property: 'padding',
      value: '16px 24px',
      tokenLabel: 'space-5 (16px 24px)',
    });
    expect(chipText).toContain('Keep original component unchanged');
    expect(chipText).toContain('space-5 (16px 24px)');

    const fullCardText = buildComponentDragSnippet(selected);
    expect(fullCardText).toContain('Clone / Create Variant');
    expect(fullCardText).toContain('px-4 rounded-full');
  });

  it('snaps resize widths to Tailwind max-w presets and patches JSX classes deterministically', () => {
    expect(snapPxToTailwindMaxWidth(892)).toEqual({ px: 896, twClass: 'max-w-4xl' });
    expect(suggestTailwindClass('fontWeight', '700')).toBe('font-bold');
    expect(suggestTailwindClass('flexDirection', 'column')).toBe('flex-col');

    const sampleTsx = `<section id="roadmap">
  <div className="max-w-2xl">
    <h2 className="mt-2 text-3xl font-semibold text-white">Từ Extension chỉnh UI tới bộ công cụ làm sản phẩm trọn gói</h2>
  </div>
</section>`;

    const res = patchTailwindClassesInSource(sampleTsx, {
      tagName: 'h2',
      textSnippet: 'Từ Extension chỉnh UI tới bộ công cụ',
      existingClasses: ['mt-2', 'text-3xl', 'font-semibold', 'text-white'],
      changes: [
        { property: 'fontWeight', cssAfter: '700' },
        { property: 'fontStyle', cssAfter: 'italic' },
      ],
    });
    expect(res.appliedCount).toBe(2);
    expect(res.updated).toContain('font-bold');
    expect(res.updated).toContain('italic');
    expect(res.updated).not.toContain('font-semibold');
  });
});
