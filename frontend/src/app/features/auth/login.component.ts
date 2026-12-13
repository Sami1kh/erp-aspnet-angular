import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../core/services/auth.service';
import { LanguageService } from '../../core/i18n/language.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, TranslatePipe],
  template: `
    <div class="d-flex align-items-center justify-content-center" style="min-height:100vh;background:#14304d">
      <div class="card shadow" style="width:420px">
        <div class="card-body p-4">
          <h3 class="mb-1">ERP System</h3>
          <p class="text-muted mb-4">{{ 'signInToContinue' | translate }}</p>

          @if (error) {
            <div class="alert alert-danger">{{ error }}</div>
          }

          <form [formGroup]="form" (ngSubmit)="submit()">
            <div class="mb-3">
              <label class="form-label">{{ 'usernameOrEmail' | translate }}</label>
              <input class="form-control" formControlName="usernameOrEmail" placeholder="admin@erp.local" />
            </div>
            <div class="mb-3">
              <label class="form-label">{{ 'password' | translate }}</label>
              <input type="password" class="form-control" formControlName="password" placeholder="Admin@123" />
            </div>
            <button class="btn btn-primary w-100" [disabled]="form.invalid || loading">
              {{ loading ? ('signingIn' | translate) : ('signIn' | translate) }}
            </button>
          </form>

          <button class="btn btn-link w-100 mt-2" (click)="fillDemo()">{{ 'fillDemo' | translate }}</button>
          <p class="small text-muted text-center mb-0">
            {{ 'apiHint' | translate }}
          </p>
        </div>
      </div>
    </div>
  `
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly lang = inject(LanguageService);
  private readonly router = inject(Router);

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
