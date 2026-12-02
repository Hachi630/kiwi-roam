import { describe, expect, it } from 'vitest';
import { browserLang } from './lang';

describe('browserLang', () => {
  it('picks the first supported language in preference order', () => {
    expect(browserLang(['ja-JP', 'zh-CN', 'en'])).toBe('zh');
    expect(browserLang(['fr', 'en-NZ', 'zh-TW'])).toBe('en');
    expect(browserLang(['zh-Hant-TW'])).toBe('zh');
  });
  it('falls back to English', () => {
    expect(browserLang(['ja', 'ko'])).toBe('en');
    expect(browserLang([])).toBe('en');
  });
});
