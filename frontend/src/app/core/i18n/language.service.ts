import { Injectable, computed, signal } from '@angular/core';
import { Lang, translations } from './translations';

const LANG_KEY = 'erp_lang';

/**
 * Runtime EN/AR switcher.
 * - Reacts via a signal, so every translated template updates instantly.
 * - Sets document dir/lang and toggles Bootstrap's RTL stylesheet
 *   (public/bootstrap.rtl.min.css, disabled by default in index.html).
 * - Persists the choice in localStorage.
 * - Also centralises locale-aware date/number formatting so dates and
 *   digits follow the selected language everywhere in the UI.
 */
@Injectable({ providedIn: 'root' })
export class LanguageService {
  readonly lang = signal<Lang>(this.initialLang());
  readonly isArabic = computed(() => this.lang() === 'ar');
  /** BCP-47 locale used by Intl formatters. */
  readonly locale = computed(() => (this.lang() === 'ar' ? 'ar-EG' : 'en-US'));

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

  /** Translate a key; fills {placeholders} from params. */
  t(key: string, params?: Record<string, string | number>): string {
    let text = translations[this.lang()][key] ?? translations.en[key] ?? key;
    if (params) {
      for (const [name, value] of Object.entries(params)) {
        text = text.replaceAll(`{${name}}`, String(value));
      }
    }
    return text;
  }

  /** Locale-aware number formatting (digits follow the language). */
  number(value: number): string {
    return new Intl.NumberFormat(this.locale()).format(value);
  }

  /**
   * Locale-aware date formatting. `style` picks the Intl preset;
   * `short` also includes the time (used in tables).
   */
  date(value: string | Date, style: 'short' | 'mediumDate' | 'longDate' = 'short'): string {
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return '-';

    const options: Intl.DateTimeFormatOptions =
      style === 'short'
        ? { dateStyle: 'short', timeStyle: 'short' }
        : style === 'longDate'
          ? { dateStyle: 'long' }
          : { dateStyle: 'medium' };

    return new Intl.DateTimeFormat(this.locale(), options).format(date);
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
