// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import {
  applyAiLivePreview,
  extractCodeBlocksFromMarkdown,
} from '../src/content/ai-live-preview';
import { injectRawCssIntoHtmlOverrides } from '../src/utils/tailwind-mapper';

describe('AI Live Preview (HTML/CSS on Live Sites + Ctrl+Z Revert + Publish Live)', () => {
  it('extracts fenced html and css blocks from markdown replies', () => {
    const md = [
      'Here is your pill badge:',
      '```html',
      '<span class="featured-pill">Featured</span>',
      '```',
      '```css',
      '.featured-pill { background: #3b82f6; color: #fff; border-radius: 9999px; }',
      '```',
    ].join('\n');
    const blocks = extractCodeBlocksFromMarkdown(md);
    expect(blocks).toHaveLength(2);
    expect(blocks[0].lang).toBe('html');
    expect(blocks[1].lang).toBe('css');
  });

  it('injects CSS style tag and appends sanitized HTML pill onto selected element, then reverts cleanly on Ctrl+Z', () => {
    document.head.innerHTML = '';
    document.body.innerHTML = `<a id="prd-link" href="#prd">Product Thinking &amp; Mini-PRDs</a>`;

    const handle = applyAiLivePreview({
      id: 'test_ai_1',
      cssBlocks: ['.featured-pill { background: #2563eb; color: #fff; padding: 2px 8px; }'],
      htmlBlocks: [
        '<span class="featured-pill" onclick="alert(1)">Featured</span><script>window.__xss=1</script>',
      ],
      targetSelector: '#prd-link',
      doc: document,
    });

    expect(handle).not.toBeNull();
    const styleEl = document.querySelector('style[data-lensp-ai-preview="test_ai_1"]');
    expect(styleEl?.textContent).toContain('.featured-pill');

    const link = document.getElementById('prd-link')!;
    const pill = link.querySelector('.featured-pill');
    expect(pill?.textContent).toBe('Featured');
    expect(pill?.getAttribute('onclick')).toBeNull();
    expect(link.querySelector('script')).toBeNull();

    // Ctrl+Z revert removes both <style> and inserted badge
    handle!.revert();
    expect(document.querySelector('style[data-lensp-ai-preview="test_ai_1"]')).toBeNull();
    expect(link.querySelector('.featured-pill')).toBeNull();
    expect(link.textContent).toBe('Product Thinking & Mini-PRDs');

    // Ctrl+Y reapply restores both cleanly
    handle!.reapply();
    expect(document.querySelector('style[data-lensp-ai-preview="test_ai_1"]')).not.toBeNull();
    expect(link.querySelector('.featured-pill')?.textContent).toBe('Featured');
  });

  it('injects raw AI CSS cleanly into <style id="lensp-overrides"> for Publish Live without duplicating', () => {
    const html = `<!doctype html><html><head><title>Site</title></head><body><div id="root"></div></body></html>`;
    const css = `.featured-pill { background: #2563eb; color: #fff; }`;
    const once = injectRawCssIntoHtmlOverrides(html, css);
    expect(once).toContain('<style id="lensp-overrides">');
    expect(once).toContain(css);

    const twice = injectRawCssIntoHtmlOverrides(once, css);
    expect(twice).toBe(once);
  });

  it('returns null instead of creating empty AI Style Update when HTML block only contains <script>', () => {
    document.body.innerHTML = `<div id="app">Hello</div>`;
    const handle = applyAiLivePreview({
      id: 'script_only',
      cssBlocks: [],
      htmlBlocks: ['<script src="https://lensp-live.trantrong.workers.dev/s/lp_abc.js" defer></script>'],
      targetSelector: '#app',
      doc: document,
    });
    expect(handle).toBeNull();
  });
});
