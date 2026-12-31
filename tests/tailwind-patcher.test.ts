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

  it('injects and merges <style id="lensp-overrides"> for JS-rendered bundled index.html SPAs', () => {
    const spaHtml = `<!doctype html><html><head><title>Portfolio</title></head><body><div id="root"></div><script>/* compiled bundle */</script></body></html>`;
    const first = patchSourceAuto('index.html', spaHtml, {
      selector: 'section#about > article.portfolio-card',
      tagName: 'article',
      textSnippet: "Hi, I'm Trong",
      existingClasses: ['portfolio-card'],
      changes: [{ property: 'height', cssAfter: '835px' }],
    });
    expect(first.appliedCount).toBe(1);
    expect(first.updated).toContain('<style id="lensp-overrides">');
    expect(first.updated).toContain('section#about > article.portfolio-card { height: 835px !important; }');

    const second = patchSourceAuto('index.html', first.updated, {
      selector: 'section#about > article.portfolio-card',
      tagName: 'article',
      textSnippet: "Hi, I'm Trong",
      existingClasses: ['portfolio-card'],
      changes: [{ property: 'boxShadow', cssAfter: '0 20px 48px rgba(0, 0, 0, 0.38)' }],
    });
    expect(second.appliedCount).toBe(1);
    expect(second.updated.match(/id="lensp-overrides"/g)?.length).toBe(1);
    expect(second.updated).toContain('height: 835px !important;');
    expect(second.updated).toContain('box-shadow: 0 20px 48px rgba(0, 0, 0, 0.38) !important;');
  });

  it('patches inline edited textContent at 0-token across JSX, plain HTML, and bundled SPA strings', () => {
    const jsx = `<p className="text-lg">I'm a Product Designer who started in graphic design.</p>`;
    const resJsx = patchSourceAuto('src/App.tsx', jsx, {
      tagName: 'p',
      textSnippet: "I'm a Product Designer",
      existingClasses: ['text-lg'],
      changes: [
        {
          property: 'textContent',
          cssBefore: "I'm a Product Designer who started in graphic design.",
          cssAfter: "I'm a Staff Product Designer building AI tools.",
        },
      ],
    });
    expect(resJsx.appliedCount).toBe(1);
    expect(resJsx.updated).toContain("I'm a Staff Product Designer building AI tools.");

    const bundledSpa = `<script>const copy="I live in Can Tho and I'm happy to relocate.";</script>`;
    const resSpa = patchSourceAuto('index.html', bundledSpa, {
      tagName: 'p',
      textSnippet: 'I live in Can Tho',
      existingClasses: [],
      changes: [
        {
          property: 'textContent',
          cssBefore: "I live in Can Tho and I'm happy to relocate.",
          cssAfter: 'Based in Can Tho, open to remote & relocation.',
        },
      ],
    });
    expect(resSpa.appliedCount).toBe(1);
    expect(resSpa.updated).toContain('Based in Can Tho, open to remote & relocation.');
  });

  it('auto-embeds standalone @keyframes into <style id="lensp-overrides"> when saving LensP Motion presets', () => {
    const spaHtml = `<!doctype html><html><head><title>Site</title></head><body><div id="root"></div></body></html>`;
    const res = patchSourceAuto('index.html', spaHtml, {
      selector: 'span.pt-notion-logo',
      tagName: 'span',
      textSnippet: '',
      existingClasses: ['pt-notion-logo'],
      changes: [{ property: 'animation', cssAfter: 'lensp-float 3.2s ease-in-out infinite' }],
    });
    expect(res.appliedCount).toBe(1);
    expect(res.updated).toContain('span.pt-notion-logo { animation: lensp-float 3.2s ease-in-out infinite !important; }');
    expect(res.updated).toContain('@keyframes lensp-float');
  });
});
