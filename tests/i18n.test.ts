import { describe, expect, it } from 'vitest';
import {
  SUPPORTED_LOCALES,
  TRANSLATIONS,
  detectDefaultLocale,
  getLocaleMeta,
  translate,
  type LensPLocale,
} from '../src/utils/i18n';

describe('i18n multi-language system (6 languages)', () => {
  it('supports all 6 core languages with valid BCP-47 speech codes', () => {
    const codes = SUPPORTED_LOCALES.map((l) => l.code);
    expect(codes).toEqual(['vi', 'en', 'ja', 'ko', 'zh', 'es']);
    for (const meta of SUPPORTED_LOCALES) {
      expect(meta.nativeName.length).toBeGreaterThan(1);
      expect(meta.speechLang).toMatch(/^[a-z]{2}-[A-Z]{2}$/);
    }
  });

  it('has 100% translation key parity and non-empty values across all 6 locales', () => {
    const enKeys = Object.keys(TRANSLATIONS.en).sort();
    for (const locale of SUPPORTED_LOCALES.map((l) => l.code)) {
      const dict = TRANSLATIONS[locale];
      expect(Object.keys(dict).sort()).toEqual(enKeys);
      for (const key of enKeys) {
        const val = dict[key as keyof typeof dict];
        // Allow intentional empty prefix in Japanese/Korean/Spanish where word order puts action first
        if (key === 'onboardingTitleActivePrefix') {
          expect(typeof val).toBe('string');
        } else {
          expect(val.trim().length, `Missing ${locale}.${key}`).toBeGreaterThan(0);
        }
      }
    }
  });

  it('defaults to English out of the box for global users', () => {
    expect(detectDefaultLocale('vi-VN')).toBe('en');
    expect(detectDefaultLocale('en-US')).toBe('en');
    expect(detectDefaultLocale('ja-JP')).toBe('en');
    expect(detectDefaultLocale('ko-KR')).toBe('en');
    expect(detectDefaultLocale('zh-CN')).toBe('en');
    expect(detectDefaultLocale('es-MX')).toBe('en');
    expect(detectDefaultLocale('')).toBe('en');
  });

  it('interpolates variables accurately across locales', () => {
    expect(translate('vi', 'saveCode', { n: 3 })).toBe('Lưu code (3)');
    expect(translate('en', 'saveCode', { n: 3 })).toBe('Sync Code (3)');
    expect(translate('ja', 'saveCode', { n: 3 })).toBe('コード同期 (3)');
    expect(translate('ko', 'saveCode', { n: 3 })).toBe('코드 동기화 (3)');
    expect(translate('zh', 'saveCode', { n: 3 })).toBe('同步代码 (3)');
    expect(translate('es', 'saveCode', { n: 3 })).toBe('Sincronizar (3)');
  });

  it('returns accurate locale metadata for Voice Mic switching', () => {
    const cases: [LensPLocale, string][] = [
      ['vi', 'vi-VN'],
      ['en', 'en-US'],
      ['ja', 'ja-JP'],
      ['ko', 'ko-KR'],
      ['zh', 'zh-CN'],
      ['es', 'es-ES'],
    ];
    for (const [code, expectedSpeech] of cases) {
      expect(getLocaleMeta(code).speechLang).toBe(expectedSpeech);
    }
  });

  it('contains zero leaked Vietnamese diacritics in English dictionary', () => {
    const viRegex = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;
    for (const [key, val] of Object.entries(TRANSLATIONS.en)) {
      expect(viRegex.test(val), `Leaked Vietnamese in en.${key}: ${val}`).toBe(false);
    }
  });

  it('localizes Live Cloud 3-step Apple wizard & Publish UI across all 6 languages', () => {
    for (const locale of SUPPORTED_LOCALES.map((l) => l.code)) {
      const stepLabel = translate(locale, 'liveWizardStepOf', { step: 2, total: 3 });
      expect(stepLabel).toContain('2');
      expect(stepLabel).toContain('3');
      const toast = translate(locale, 'toastLivePublished', { n: 3, v: 2 });
      expect(toast).toContain('3');
      expect(toast).toContain('2');
      const pubBtn = translate(locale, 'publishLiveBtn', { n: 4 });
      expect(pubBtn).toContain('4');
      if (locale !== 'en') {
        expect(translate(locale, 'liveWizardStep1Title')).not.toBe(
          TRANSLATIONS.en.liveWizardStep1Title,
        );
        expect(translate(locale, 'liveCloudStep2Btn')).not.toBe(TRANSLATIONS.en.liveCloudStep2Btn);
        expect(translate(locale, 'confirmSyncNoteLiveCloud', { site: 'a.com' })).not.toBe(
          translate('en', 'confirmSyncNoteLiveCloud', { site: 'a.com' }),
        );
      }
      for (const [key, val] of Object.entries(TRANSLATIONS[locale])) {
        expect(val.includes('—'), `Em-dash found in ${locale}.${key}`).toBe(false);
        expect(
          /(1\s*giây|một giây|1\s*sec\b|1\s*second|one second|\b1s\b|1\s*秒|一秒|1\s*초|1\s*seg\b|1\s*segundo|un segundo)/i.test(
            val,
          ),
          `Exaggerated 1-second timing claim found in ${locale}.${key}: ${val}`,
        ).toBe(false);
      }
    }
    for (const [key, val] of Object.entries(TRANSLATIONS.vi)) {
      expect(/web thật/i.test(val), `Non-Apple phrasing "web thật" in vi.${key}`).toBe(false);
    }
  });
});
