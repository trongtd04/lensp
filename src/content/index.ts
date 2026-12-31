import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import type { PickerStateSnapshot } from '../types/messages';
import { I18nProvider } from '../utils/i18n';
import { DomPreviewEngine } from './dom-preview';
import { FloatingApp, type FloatingUiVisibility } from './FloatingApp';
import floatingCss from './floating.css?inline';
import { ElementPickerController } from './picker';
import { SetupGuideOverlay } from './SetupGuideOverlay';

declare global {
  interface Window {
    __vuccInitialized?: boolean;
  }
}

if (!window.__vuccInitialized) {
  window.__vuccInitialized = true;

  // Load Inter + JetBrains Mono in document.head so Shadow DOM can render them reliably in Chrome
  if (!document.getElementById('lensp-google-fonts')) {
    const fontLink = document.createElement('link');
    fontLink.id = 'lensp-google-fonts';
    fontLink.rel = 'stylesheet';
    fontLink.href =
      'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap';
    document.head?.appendChild(fontLink);
  }

  const uiHost = document.createElement('div');
  uiHost.id = 'lensp-floating-ui-root';
  uiHost.setAttribute('data-lensp-ui', 'true');
  uiHost.style.cssText =
    'all: initial; position: fixed; inset: 0; pointer-events: none; z-index: 2147483647; font-family: "Inter", "Segoe UI", -apple-system, BlinkMacSystemFont, "Roboto", sans-serif !important; font-size: 16px !important; line-height: 1.5 !important; direction: ltr !important; text-align: left !important; -webkit-font-smoothing: antialiased;';
  const shadow = uiHost.attachShadow({ mode: 'open' });

  // Convert Tailwind rem units ONLY inside CSS declaration values (after ':'), never inside class selector names!
  // This makes LensP 100% immune to host sites with html { font-size: 10px } (YouTube, Webflow, Shopify, WordPress).
  const normalizedFloatingCss = floatingCss.replace(
    /(:[^;{}]*)/g,
    (decl) =>
      decl.replace(
        /(-?\d*\.?\d+)rem\b/g,
        (_, num: string) => `${Number((Number.parseFloat(num) * 16).toFixed(4))}px`,
      ),
  );

  const styleEl = document.createElement('style');
  styleEl.textContent = normalizedFloatingCss;

  const mountEl = document.createElement('div');
  shadow.append(styleEl, mountEl);
  document.documentElement.appendChild(uiHost);

  const root = createRoot(mountEl);
  const previewEngine = new DomPreviewEngine();

  let visibility: FloatingUiVisibility = 'hidden';
  let currentSnapshot: PickerStateSnapshot = {
    enabled: false,
    mode: 'click',
    selected: null,
    selectedList: [],
    activeSelectedIndex: 0,
    pageUrl: window.location.href,
  };

  const renderUI = () => {
    root.render(
      createElement(
        I18nProvider,
        null,
        createElement(FloatingApp, {
          picker,
          previewEngine,
          visibility,
          onVisibilityChange: setVisibility,
          pickerSnapshot: currentSnapshot,
        }),
        createElement(SetupGuideOverlay, null),
      ),
    );
  };

  const setVisibility = (next: FloatingUiVisibility) => {
    visibility = next;
    renderUI();
  };

  const picker = new ElementPickerController((snapshot) => {
    currentSnapshot = snapshot;
    renderUI();
  });

  currentSnapshot = picker.getSnapshot();
  renderUI();

  // Keyboard shortcut Alt+L to quickly hide/show LensP on any page
  window.addEventListener('keydown', (e) => {
    if (e.altKey && e.key.toLowerCase() === 'l') {
      e.preventDefault();
      if (visibility === 'open') {
        picker.setEnabled(false);
        setVisibility('minimized');
      } else {
        setVisibility('open');
      }
    }
  });

  chrome.runtime.onMessage.addListener((message: { type?: string }, _sender, sendResponse) => {
    if (message?.type === 'TOGGLE_UI_VISIBLE') {
      if (visibility === 'open') {
        picker.setEnabled(false);
        setVisibility('hidden');
      } else {
        setVisibility('open');
      }
      sendResponse({ ok: true, visibility });
      return false;
    }
    return false;
  });
}
