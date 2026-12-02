export type Lang = 'zh' | 'en';

/** First supported language in the browser's preference list, else English. */
export function browserLang(langs: readonly string[] = navigator.languages ?? [navigator.language]): Lang {
  for (const l of langs) {
    const code = l?.toLowerCase() ?? '';
    if (code.startsWith('zh')) return 'zh';
    if (code.startsWith('en')) return 'en';
  }
  return 'en';
}
