import { Injectable, inject, signal } from '@angular/core';
import { LanguageService } from '../i18n/language.service';

export interface CurrencyOption {
  code: string;
  /** Multiply an EGP amount by this rate to get the display amount. */
  rateFromEGP: number;
  /** Translation key for the human-readable currency name. */
  nameKey: string;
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

  /** Every amount in forms/inputs is entered in this base currency. */
  readonly baseCode = 'EGP';

  readonly currencies: CurrencyOption[] = [
    { code: 'EGP', rateFromEGP: 1, nameKey: 'curEGP' },
    { code: 'USD', rateFromEGP: 0.0206, nameKey: 'curUSD' }, // 1 USD ≈ 48.5 EGP
    { code: 'EUR', rateFromEGP: 0.019, nameKey: 'curEUR' },
    { code: 'SAR', rateFromEGP: 0.0774, nameKey: 'curSAR' },
    { code: 'AED', rateFromEGP: 0.0757, nameKey: 'curAED' }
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

  /** Locale-aware money formatting: ar-EG for Arabic UI, en-US for English. */
  format(amountEGP: number): string {
    const code = this.selected();
    const locale = this.language.locale();
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: code,
      minimumFractionDigits: code === this.baseCode ? 0 : 2,
      maximumFractionDigits: 2
    }).format(this.convert(amountEGP));
  }

  /** Localized display label for a currency, e.g. "US Dollar (USD)". */
  label(option: CurrencyOption): string {
    return `${this.language.t(option.nameKey)} (${option.code})`;
  }

  private initialCurrency(): string {
    const saved = localStorage.getItem(CURRENCY_KEY);
    return saved && this.currencies.some((c) => c.code === saved) ? saved : 'EGP';
  }
}
