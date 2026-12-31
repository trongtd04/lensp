import { describe, expect, it } from 'vitest';
import { compileEditsToLiveCloudPayload } from '../src/utils/tailwind-mapper';

describe('LensP Live Cloud payload compiler', () => {
  it('compiles CSS style edits with !important and embeds required @keyframes for Motion presets', () => {
    const payload = compileEditsToLiveCloudPayload([
      {
        selector: '.pt-notion-logo',
        changes: [
          { property: 'animation', cssAfter: 'lensp-float 3.2s ease-in-out infinite' },
          { property: 'borderRadius', cssAfter: '16px' },
        ],
      },
    ]);

    expect(payload.totalCount).toBe(2);
    expect(payload.css).toContain(
      '.pt-notion-logo { animation: lensp-float 3.2s ease-in-out infinite !important; border-radius: 16px !important; }',
    );
    expect(payload.css).toContain('@keyframes lensp-float');
    expect(payload.texts).toEqual([]);
    expect(payload.htmls).toEqual([]);
  });

  it('compiles inline textContent edits into texts patches without polluting CSS', () => {
    const payload = compileEditsToLiveCloudPayload([
      {
        selector: 'h1.hero-title',
        changes: [
          { property: 'textContent', cssAfter: 'Design & Ship in 1 Second' },
          { property: 'color', cssAfter: '#FFFFFF' },
        ],
      },
    ]);

    expect(payload.totalCount).toBe(2);
    expect(payload.texts).toEqual([
      { selector: 'h1.hero-title', text: 'Design & Ship in 1 Second' },
    ]);
    expect(payload.css).toContain('h1.hero-title { color: #FFFFFF !important; }');
  });

  it('merges AI Live Preview CSS and HTML snippets cleanly', () => {
    const payload = compileEditsToLiveCloudPayload(
      [
        {
          selector: '.cta-link',
          changes: [{ property: 'aiPreview', cssAfter: 'AI HTML + CSS applied' }],
        },
      ],
      [
        {
          targetSelector: '.cta-link',
          cssText: '.featured-badge { background: #3b82f6; color: #fff; }',
          htmlSnippet: '<span class="featured-badge">Featured</span>',
        },
      ],
    );

    expect(payload.totalCount).toBe(2);
    expect(payload.css).toContain('.featured-badge { background: #3b82f6; color: #fff; }');
    expect(payload.htmls).toEqual([
      {
        selector: '.cta-link',
        html: '<span class="featured-badge">Featured</span>',
      },
    ]);
  });

  it('blocks selector injection containing </style', () => {
    const payload = compileEditsToLiveCloudPayload([
      {
        selector: 'body </style><script>alert(1)</script>',
        changes: [{ property: 'color', cssAfter: '#FF0000' }],
      },
    ]);

    expect(payload.totalCount).toBe(0);
    expect(payload.css).toBe('');
  });
});
