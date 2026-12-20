import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../core/services/auth.service';
import { LanguageService } from '../../core/i18n/language.service';
import { CurrencyService } from '../../core/currency/currency.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { IconComponent } from '../../shared/icon.component';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, TranslatePipe, IconComponent],
  template: `
    <div class="login-page">
      <div class="login-toolbar">
        <div class="btn-group btn-group-sm lang-switch" role="group" [attr.aria-label]="'language' | translate">
          <button type="button" class="btn" [class]="lang.lang() === 'en' ? 'btn-light' : 'btn-outline-light'"
                  [attr.aria-pressed]="lang.lang() === 'en'" (click)="lang.setLang('en')">EN</button>
          <button type="button" class="btn" [class]="lang.lang() === 'ar' ? 'btn-light' : 'btn-outline-light'"
                  [attr.aria-pressed]="lang.lang() === 'ar'" (click)="lang.setLang('ar')">عربي</button>
        </div>
        <select class="form-select form-select-sm currency-select" [value]="cur.selected()"
                (change)="cur.setCurrency($any($event.target).value)"
                [attr.aria-label]="'currency' | translate" [title]="'amountsIn' | translate">
          @for (c of cur.currencies; track c.code) {
            <option [value]="c.code" [selected]="c.code === cur.selected()">{{ c.code }}</option>
          }
        </select>
      </div>

      <div class="card login-card">
        <div class="row g-0">
          <div class="col-md-5 d-none d-md-flex login-brand flex-column justify-content-between text-white">
            <div class="d-flex align-items-center gap-2">
              <span class="brand-mark"><app-icon name="box" /></span>
              <strong class="fs-5">{{ 'appName' | translate }}</strong>
            </div>

            <div>
              <h2 class="text-white mb-2">{{ 'loginHeroTitle' | translate }}</h2>
              <p class="text-white-50 mb-0">{{ 'loginHeroText' | translate }}</p>
              <ul class="feature-list">
                <li><app-icon name="check" /><span>{{ 'featureSales' | translate }}</span></li>
                <li><app-icon name="check" /><span>{{ 'featureInventory' | translate }}</span></li>
                <li><app-icon name="check" /><span>{{ 'featureReports' | translate }}</span></li>
                <li><app-icon name="globe" /><span>{{ 'featureI18n' | translate }}</span></li>
              </ul>
            </div>

            <small class="text-white-50">ASP.NET Core 8 · Angular 20</small>
          </div>

          <div class="col-12 col-md-7 bg-white p-4 p-sm-5">
            <div class="d-md-none d-flex align-items-center gap-2 mb-3">
              <span class="brand-mark brand-mark-light"><app-icon name="box" /></span>
              <strong class="fs-5">{{ 'appName' | translate }}</strong>
            </div>

            <h3 class="mb-1">{{ 'signIn' | translate }}</h3>
            <p class="text-muted mb-4">{{ 'signInToContinue' | translate }}</p>

            @if (error) {
              <div class="alert alert-danger py-2">{{ error }}</div>
            }

            <form [formGroup]="form" (ngSubmit)="submit()">
              <div class="mb-3">
                <label class="form-label" for="login-username">{{ 'usernameOrEmail' | translate }}</label>
                <input id="login-username" class="form-control" formControlName="usernameOrEmail"
                       autocomplete="username" placeholder="admin@erp.local" />
              </div>
              <div class="mb-3">
                <label class="form-label" for="login-password">{{ 'password' | translate }}</label>
                <input id="login-password" type="password" class="form-control" formControlName="password"
                       autocomplete="current-password" placeholder="Admin@123" />
              </div>
              <button class="btn btn-primary w-100 py-2" [disabled]="form.invalid || loading">
                @if (loading) { <span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span> }
                {{ loading ? ('signingIn' | translate) : ('signIn' | translate) }}
              </button>
            </form>

            <button type="button" class="btn btn-outline-secondary w-100 mt-2" (click)="fillDemo()">
              {{ 'fillDemo' | translate }}
            </button>
            <p class="small text-muted text-center mt-3 mb-0">
              {{ (isProd ? 'demoCreds' : 'apiHint') | translate }}
            </p>
          </div>
        </div>
      </div>
    </div>
  `
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  readonly lang = inject(LanguageService);
  readonly cur = inject(CurrencyService);
  readonly isProd = environment.production;

  error = '';
  loading = false;

  form = this.fb.nonNullable.group({
    usernameOrEmail: ['', Validators.required],
    password: ['', Validators.required]
  });

  fillDemo(): void {
    this.form.setValue({ usernameOrEmail: 'admin@erp.local', password: 'Admin@123' });
  }

  submit(): void {
    this.error = '';
    this.loading = true;
    const { usernameOrEmail, password } = this.form.getRawValue();
    this.auth.login(usernameOrEmail, password).subscribe({
      next: () => this.router.navigate(['/dashboard']),
      error: (err: HttpErrorResponse) => {
        this.loading = false;
        this.error = err.error?.message ?? this.lang.t('loginFailed');
      }
    });
  }
}
