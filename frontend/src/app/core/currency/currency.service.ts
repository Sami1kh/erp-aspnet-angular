import { Injectable, inject, signal } from '@angular/core';
import { LanguageService } from '../i18n/language.service';

export interface CurrencyOption {
  code: string;
  /** Multiply an EGP amount by this rate to get the display amount. */
  rateFromEGP: number;
}

const CURRENCY_KEY = 'erp_currency';

/**
 * Multi-currency display.
 *
 * IMPORTANT design point: amounts are always STORED in EGP in the database
 * (the API's price fields are EGP). This service only converts for display
 * in the UI; switching currency never mutates saved data. Rates below are
 * fixed demo approximations - a production system would fetch live rates
 * (e.g. from the Central Bank / an FX API) and cache them server-side.
 */
@Injectable({ providedIn: 'root' })
export class CurrencyService {
  private readonly language = inject(LanguageService);

  readonly currencies: CurrencyOption[] = [
    { code: 'EGP', rateFromEGP: 1 },
    { code: 'USD', rateFromEGP: 0.0206 }, // 1 USD ≈ 48.5 EGP
    { code: 'EUR', rateFromEGP: 0.019 },
    { code: 'SAR', rateFromEGP: 0.0774 },
    { code: 'AED', rateFromEGP: 0.0757 }
  ];

  readonly selected = signal<string>(this.initialCurrency());

  setCurrency(code: string): void {
    if (!this.currencies.some((c) => c.code === code)) return;
    this.selected.set(code);
    localStorage.setItem(CURRENCY_KEY, code);
  }

  convert(amountEGP: number): number {
    const rate = this.currencies.find((c) => c.code === this.selected())?.rateFromEGP ?? 1;
    return amountEGP * rate;
  }

  /** Locale-aware money formatting: en-US for English, ar-EG for Arabic UI. */
  format(amountEGP: number): string {
    const code = this.selected();
    const locale = this.language.lang() === 'ar' ? 'ar-EG' : 'en-US';
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: code,
      minimumFractionDigits: code === 'EGP' ? 0 : 2,
      maximumFractionDigits: 2
    }).format(this.convert(amountEGP));
  }

  private initialCurrency(): string {
    const saved = localStorage.getItem(CURRENCY_KEY);
    return saved && this.currencies.some((c) => c.code === saved) ? saved : 'EGP';
  }
}
