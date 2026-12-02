import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en.json';
import zh from './locales/zh.json';
import { browserLang, type Lang } from './lib/lang';

export type { Lang };
const KEY = 'kiwi-roam.lang';

function initialLang(): Lang {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'zh' || saved === 'en') return saved;
  } catch {
    /* storage blocked */
  }
  return browserLang();
}

/** Manual switch. Picking the browser's own language clears the override,
 *  so the site follows the browser again. */
export function setLang(lang: Lang) {
  void i18n.changeLanguage(lang);
  try {
    if (lang === browserLang()) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, lang);
  } catch {
    /* storage blocked */
  }
}

void i18n.use(initReactI18next).init({
  resources: { zh: { translation: zh }, en: { translation: en } },
  lng: initialLang(),
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
});

i18n.on('languageChanged', (lng) => {
  document.documentElement.lang = lng === 'zh' ? 'zh-CN' : 'en';
});
document.documentElement.lang = i18n.language === 'zh' ? 'zh-CN' : 'en';

export default i18n;
