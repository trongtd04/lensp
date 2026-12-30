import type { UIChangeSpec } from '../types/change-spec';
import type { SelectedElementPayload, SupportedCssProperty } from '../types/messages';
import { suggestTailwindClass } from './tailwind-mapper';

const PROP_LABEL: Record<string, string> = {
  backgroundColor: 'Background',
  color: 'Text Color',
  padding: 'Padding',
  gap: 'Gap',
  borderRadius: 'Border Radius',
  boxShadow: 'Shadow / Glow',
  fontSize: 'Font Size',
  width: 'Width',
  height: 'Height',
  opacity: 'Opacity',
  backdropFilter: 'Glass Blur',
  border: 'Border',
  transition: 'Transition',
  animation: 'Motion Animation',
  hoverEffect: 'Hover Effect',
};

export function buildAiMarkdownPrompt(items: UIChangeSpec[], fallbackPageUrl = ''): string {
  if (items.length === 0) return '';

  const pageUrl = items[0]?.pageUrl || fallbackPageUrl;
  const lines: string[] = [
    '# LensP UI Change Spec',
    '',
    `- **Page URL:** ${pageUrl}`,
    `- **Total Targets:** ${items.length}`,
    '- **Instruction:** Apply the exact visual & Design System token updates below to the codebase while preserving existing layout behavior and accessibility.',
    '',
  ];

  items.forEach((item, index) => {
    lines.push(`## ${index + 1}. ${item.element.friendlyLabel} (${item.status.toUpperCase()})`);
    lines.push(`- **Tag:** \`<${item.element.tagName}>\``);
    lines.push(`- **Selector:** \`${item.element.selector}\``);
    if (item.element.textSnippet) {
      lines.push(`- **Text:** "${item.element.textSnippet}"`);
    }
    if (item.uxRationale.trim()) {
      lines.push(`- **UX Rationale:** ${item.uxRationale.trim()}`);
    }
    lines.push('');
    lines.push('| Property | Token Before → After | CSS Before → After | Tailwind Hint |');
    lines.push('| :--- | :--- | :--- | :--- |');

    item.changes.forEach((chg) => {
      const label = PROP_LABEL[chg.property] ?? chg.property;
      const tw = suggestTailwindClass(chg.property as SupportedCssProperty, chg.cssAfter) ?? '—';
      lines.push(
        `| ${label} | ${chg.tokenBefore} → **${chg.tokenAfter}** | \`${chg.cssBefore}\` → \`${chg.cssAfter}\` | \`${tw}\` |`,
      );
    });

    lines.push('');
  });

  return lines.join('\n').trim();
}

export function buildJsonExport(items: UIChangeSpec[]): string {
  return JSON.stringify(items, null, 2);
}

export function buildComponentDragSnippet(
  selected: SelectedElementPayload,
  draftOverride?: { property: SupportedCssProperty; value: string; tokenLabel?: string },
): string {
  if (draftOverride) {
    const label = PROP_LABEL[draftOverride.property] ?? draftOverride.property;
    const before = selected.computedSummary[draftOverride.property];
    const tw = suggestTailwindClass(draftOverride.property, draftOverride.value);
    return [
      `[LensP Variant Chip — Keep original component unchanged]`,
      `Target: ${selected.identity.friendlyLabel} (\`${selected.identity.selector}\`)`,
      `Override ${label}: \`${before}\` → \`${draftOverride.tokenLabel || draftOverride.value}\`${tw ? ` (Tailwind: \`${tw}\`)` : ''}`,
    ].join('\n');
  }

  const lines = [
    `[LensP Component Reference — Clone / Create Variant]`,
    `- Component: ${selected.identity.friendlyLabel}`,
    `- Selector: \`${selected.identity.selector}\``,
    `- Size: ${selected.computedSummary.width} × ${selected.computedSummary.height}`,
    `- Background: ${selected.computedSummary.backgroundColor}`,
    `- Text Color: ${selected.computedSummary.color}`,
    `- Font Size: ${selected.computedSummary.fontSize}`,
    `- Padding: ${selected.computedSummary.padding}`,
    `- Gap: ${selected.computedSummary.gap}`,
    `- Radius: ${selected.computedSummary.borderRadius}`,
    `- Shadow: ${selected.computedSummary.boxShadow}`,
  ];
  if (selected.classNames.length > 0) {
    lines.push(`- Classes: \`${selected.classNames.slice(0, 12).join(' ')}\``);
  }
  return lines.join('\n');
}

export function buildMultiComponentDragSnippet(items: SelectedElementPayload[]): string {
  if (items.length <= 1 && items[0]) {
    return buildComponentDragSnippet(items[0]);
  }
  const header = `[LensP Multi-Component Selection (${items.length} components)]`;
  const blocks = items.map((item, idx) =>
    [
      `### ${idx + 1}. ${item.identity.friendlyLabel}`,
      `- Selector: \`${item.identity.selector}\``,
      `- Size: ${item.computedSummary.width} × ${item.computedSummary.height}`,
      `- Fill: ${item.computedSummary.backgroundColor} | Text: ${item.computedSummary.color} | Font: ${item.computedSummary.fontSize}`,
      `- Padding: ${item.computedSummary.padding} | Gap: ${item.computedSummary.gap} | Radius: ${item.computedSummary.borderRadius}`,
      item.classNames.length > 0
        ? `- Classes: \`${item.classNames.slice(0, 10).join(' ')}\``
        : null,
    ]
      .filter(Boolean)
      .join('\n'),
  );
  return `${header}\n\n${blocks.join('\n\n')}`;
}
