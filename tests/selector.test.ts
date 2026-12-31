import { describe, expect, it } from 'vitest';
import {
  buildBreadcrumbChain,
  buildFriendlyLabel,
  generateStableSelector,
} from '../src/utils/selector';

describe('selector utilities', () => {
  it('prefers unique data-testid when present', () => {
    document.body.innerHTML = `
      <main>
        <button data-testid="cv-cta" class="btn primary">View my CV</button>
      </main>
    `;
    const btn = document.querySelector('button')!;
    expect(generateStableSelector(btn)).toBe('[data-testid="cv-cta"]');
    expect(buildFriendlyLabel(btn)).toBe("Button 'View my CV'");
  });

  it('prefers stable id and skips random generated ids', () => {
    document.body.innerHTML = `
      <section id="hero-section">
        <h1 id=":r1a:">Tran Duc Trong</h1>
      </section>
    `;
    const section = document.querySelector('section')!;
    const heading = document.querySelector('h1')!;
    expect(generateStableSelector(section)).toBe('#hero-section');
    expect(generateStableSelector(heading)).toBe('h1');
    expect(buildFriendlyLabel(heading)).toBe("Heading 'Tran Duc Trong'");
  });

  it('disambiguates identical sibling elements with nth-of-type', () => {
    document.body.innerHTML = `
      <nav>
        <a class="nav-link" href="#work">Work</a>
        <a class="nav-link" href="#about">About</a>
      </nav>
    `;
    const links = document.querySelectorAll('a');
    const secondSelector = generateStableSelector(links[1]);
    expect(document.querySelector(secondSelector)).toBe(links[1]);
    expect(secondSelector).toContain(':nth-of-type(2)');
  });

  it('builds breadcrumb chain from outermost ancestor to nested target', () => {
    document.body.innerHTML = `
      <main>
        <header>
          <button class="cv-cta">
            <span><svg></svg></span>
          </button>
        </header>
      </main>
    `;
    const svg = document.querySelector('svg')!;
    const chain = buildBreadcrumbChain(svg, 5);

    expect(chain.map((item) => item.tagName)).toEqual([
      'main',
      'header',
      'button',
      'span',
      'svg',
    ]);
    expect(chain[chain.length - 1].depthFromTarget).toBe(0);
    expect(chain[chain.length - 3].depthFromTarget).toBe(2);
    expect(chain[chain.length - 3].displayLabel).toBe('button.cv-cta');
  });
});
