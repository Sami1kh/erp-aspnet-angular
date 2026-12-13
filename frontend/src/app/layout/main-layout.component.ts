import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/services/auth.service';
import { LanguageService } from '../core/i18n/language.service';
import { CurrencyService } from '../core/currency/currency.service';
import { TranslatePipe } from '../core/i18n/translate.pipe';

/**
 * Authenticated shell: sidebar navigation + header.
 * Menu items are hidden when the user's role cannot use them,
 * mirroring the API's [Authorize(Roles=...)] rules (defense in depth:
 * the API still enforces them server-side).
 */
@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, TranslatePipe],
  template: `
    <div class="d-flex" style="min-height:100vh">
      <aside class="sidebar text-white p-3">
        <h4 class="mb-1">ERP System</h4>
        <p class="small text-white-50 mb-4">ASP.NET Core + Angular</p>
        <nav class="nav flex-column gap-1">
          <a class="nav-link" routerLink="/dashboard" routerLinkActive="active">{{ 'dashboard' | translate }}</a>
          <a class="nav-link" routerLink="/products" routerLinkActive="active">{{ 'products' | translate }}</a>
          <a class="nav-link" routerLink="/categories" routerLinkActive="active">{{ 'categories' | translate }}</a>
          <a class="nav-link" routerLink="/customers" routerLinkActive="active">{{ 'customers' | translate }}</a>
          <a class="nav-link" routerLink="/suppliers" routerLinkActive="active">{{ 'suppliers' | translate }}</a>
          <a class="nav-link" routerLink="/invoices" routerLinkActive="active">{{ 'salesInvoices' | translate }}</a>
          @if (auth.hasAnyRole(['Admin', 'Accountant'])) {
            <a class="nav-link" routerLink="/purchases" routerLinkActive="active">{{ 'purchases' | translate }}</a>
          }
          @if (auth.hasAnyRole(['Admin', 'HR'])) {
            <a class="nav-link" routerLink="/employees" routerLinkActive="active">{{ 'employees' | translate }}</a>
          }
        </nav>
      </aside>

      <div class="flex-grow-1">
        <header class="d-flex justify-content-between align-items-center bg-white border-bottom px-4 py-3">
          <div>
            <strong>{{ auth.currentUser()?.fullName }}</strong>
            <span class="text-muted ms-2">{{ auth.currentUser()?.email }}</span>
            @for (role of auth.currentUser()?.roles ?? []; track role) {
              <span class="badge bg-primary ms-1">{{ role }}</span>
            }
          </div>
          <div class="d-flex align-items-center gap-2">
            <div class="btn-group btn-group-sm" role="group" [attr.aria-label]="'language' | translate">
              <button class="btn" [class]="lang.lang() === 'en' ? 'btn-primary' : 'btn-outline-secondary'" (click)="lang.setLang('en')">EN</button>
              <button class="btn" [class]="lang.lang() === 'ar' ? 'btn-primary' : 'btn-outline-secondary'" (click)="lang.setLang('ar')">عربي</button>
            </div>
            <select class="form-select form-select-sm" style="width:auto" [value]="cur.selected()"
                    (change)="cur.setCurrency($any($event.target).value)" [attr.aria-label]="'currency' | translate">
              @for (c of cur.currencies; track c.code) { <option [value]="c.code">{{ c.code }}</option> }
            </select>
            <button class="btn btn-outline-danger btn-sm" (click)="logout()">{{ 'logout' | translate }}</button>
          </div>
        </header>
        <main class="p-4">
          <router-outlet />
        </main>
      </div>
    </div>
  `,
  styles: [`
    .sidebar { width: 230px; flex-shrink: 0; background: #14304d; }
    .sidebar .nav-link { color: #dbe7f3; border-radius: 6px; padding: 8px 12px; }
    .sidebar .nav-link:hover { background: rgba(255,255,255,.12); color: #fff; }
    .sidebar .nav-link.active { background: #0d6efd; color: #fff; }
  `]
})
export class MainLayoutComponent {
  readonly auth = inject(AuthService);
  readonly lang = inject(LanguageService);
  readonly cur = inject(CurrencyService);
  private readonly router = inject(Router);

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}
