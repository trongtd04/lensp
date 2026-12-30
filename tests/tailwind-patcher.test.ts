import { describe, expect, it } from 'vitest';
import { patchSourceAuto, patchTailwindClassesInSource } from '../src/utils/tailwind-mapper';

describe('patchTailwindClassesInSource', () => {
  it('patches static className strings cleanly', () => {
    const src = `<a href="#cta" className="inline-flex rounded-xl bg-[#3b82f6] px-5 py-3">Cài Chrome Extension</a>`;
    const res = patchTailwindClassesInSource(src, {
      tagName: 'a',
      textSnippet: 'Cài Chrome Extension',
      existingClasses: ['inline-flex', 'rounded-xl', 'bg-[#3b82f6]', 'px-5', 'py-3'],
      changes: [
        { property: 'borderRadius', cssAfter: '24px' },
        { property: 'backgroundColor', cssAfter: '#10B981' },
      ],
    });
    expect(res.appliedCount).toBe(2);
    expect(res.updated).toContain('rounded-3xl');
    expect(res.updated).toContain('bg-[#10B981]');
    expect(res.updated).not.toContain('bg-[#3b82f6]');
  });

  it('safely patches template literal className without duplicating attributes', () => {
    const src = `<div className={\`rounded-2xl border p-6 \${phase.active ? 'border-blue-500' : 'border-white/10'}\`}><h3>Visual UI Command Center</h3></div>`;
    const res = patchTailwindClassesInSource(src, {
      tagName: 'div',
      textSnippet: 'Visual UI Command Center',
      existingClasses: ['rounded-2xl', 'border', 'p-6'],
      changes: [{ property: 'borderRadius', cssAfter: '8px' }],
    });
    expect(res.appliedCount).toBe(1);
    expect(res.updated.match(/className=/g)?.length).toBe(1);
    expect(res.updated).toContain('rounded-lg');
    expect(res.updated).toContain('${phase.active ?');
  });

  it('skips unsupported dynamic className expressions instead of breaking JSX', () => {
    const src = `<div className={clsx(baseClass, isActive && 'active')}><h3>Dynamic Card</h3></div>`;
    const res = patchTailwindClassesInSource(src, {
      tagName: 'div',
      textSnippet: 'Dynamic Card',
      existingClasses: ['active'],
      changes: [{ property: 'padding', cssAfter: '16px' }],
    });
    expect(res.appliedCount).toBe(0);
    expect(res.updated).toBe(src);
  });

  it('patches plain HTML index.html inline styles cleanly (Cloudflare Pages / static sites)', () => {
    const html = `<article class="portfolio-card"><div class="about-copy"><p>I live in Can Tho and I'm happy to interview in person or relocate when the role needs it.</p></div></article>`;
    const res = patchSourceAuto('index.html', html, {
      tagName: 'p',
      textSnippet: "I live in Can Tho and I'm happy to interview",
      existingClasses: [],
      changes: [
        { property: 'fontSize', cssAfter: '21px' },
        { property: 'color', cssAfter: '#111827' },
      ],
    });
    expect(res.appliedCount).toBe(2);
    expect(res.updated).toContain('<p style="font-size: 21px; color: #111827">');
  });

  it('patches external .css rules cleanly by class/id selector', () => {
    const css = `.about-copy {\n  font-size: 16px;\n  color: #424242;\n}\n`;
    const res = patchSourceAuto('styles.css', css, {
      selector: 'div.about-copy',
      tagName: 'div',
      textSnippet: '',
      existingClasses: ['about-copy'],
      changes: [
        { property: 'fontSize', cssAfter: '20px' },
        { property: 'borderRadius', cssAfter: '16px' },
      ],
    });
    expect(res.appliedCount).toBe(2);
    expect(res.updated).toContain('font-size: 20px;');
    expect(res.updated).toContain('border-radius: 16px;');
    expect(res.updated).not.toContain('font-size: 16px;');
  });
});
