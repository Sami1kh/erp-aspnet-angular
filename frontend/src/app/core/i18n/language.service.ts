import { Injectable, computed, signal } from '@angular/core';
import { Lang, translations } from './translations';

const LANG_KEY = 'erp_lang';

/**
 * Runtime EN/AR switcher.
 * - Reacts via a signal, so every translated template updates instantly.
 * - Sets document dir/lang and toggles Bootstrap's RTL stylesheet
 *   (public/bootstrap.rtl.min.css, disabled by default in index.html).
 * - Persists the choice in localStorage.
 */
@Injectable({ providedIn: 'root' })
export class LanguageService {
  readonly lang = signal<Lang>(this.initialLang());
  readonly isArabic = computed(() => this.lang() === 'ar');

  constructor() {
    this.apply(this.lang());
  }

  setLang(lang: Lang): void {
    this.lang.set(lang);
    localStorage.setItem(LANG_KEY, lang);
    this.apply(lang);
  }

  toggle(): void {
    this.setLang(this.lang() === 'en' ? 'ar' : 'en');
  }

  t(key: string): string {
    return translations[this.lang()][key] ?? translations.en[key] ?? key;
  }

  private initialLang(): Lang {
    return localStorage.getItem(LANG_KEY) === 'ar' ? 'ar' : 'en';
  }

  private apply(lang: Lang): void {
    const root = document.documentElement;
    root.lang = lang;
    root.dir = lang === 'ar' ? 'rtl' : 'ltr';

    const rtlLink = document.getElementById('bootstrap-rtl') as HTMLLinkElement | null;
    if (rtlLink) {
      rtlLink.disabled = lang !== 'ar';
    }
  }
}
