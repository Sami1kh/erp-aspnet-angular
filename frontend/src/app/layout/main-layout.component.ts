import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/services/auth.service';
import { LanguageService } from '../core/i18n/language.service';
import { CurrencyService } from '../core/currency/currency.service';
import { TranslatePipe } from '../core/i18n/translate.pipe';
import { IconComponent, IconName } from '../shared/icon.component';

interface NavItem {
  path: string;
  labelKey: string;
  icon: IconName;
  roles?: string[];
}

/**
 * Authenticated shell: sidebar navigation + sticky header.
 * Menu items are hidden when the user's role cannot use them,
 * mirroring the API's [Authorize(Roles=...)] rules (defense in depth:
 * the API still enforces them server-side).
 * On small screens the sidebar becomes an off-canvas drawer.
 */
@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, TranslatePipe, IconComponent],
  template: `
    <div class="app-shell" [class.sidebar-open]="sidebarOpen()">
      @if (sidebarOpen()) {
        <div class="app-backdrop" (click)="sidebarOpen.set(false)" aria-hidden="true"></div>
      }

      <aside class="app-sidebar" id="app-sidebar">
        <div class="brand">
          <span class="brand-mark"><app-icon name="box" /></span>
          <div class="min-w-0">
            <div class="fw-bold lh-sm">{{ 'appName' | translate }}</div>
            <small class="text-white-50 d-block" style="font-size:.7rem;line-height:1.3">{{ 'appTagline' | translate }}</small>
          </div>
          <button type="button" class="btn btn-sm text-white-50 ms-auto d-lg-none border-0"
                  (click)="sidebarOpen.set(false)" [attr.aria-label]="'closeMenu' | translate">
            <app-icon name="close" style="font-size:20px" />
          </button>
        </div>

        <nav class="nav flex-column gap-1 px-2 pb-3" [attr.aria-label]="'menu' | translate">
          @for (item of visibleNav(); track item.path) {
            <a class="nav-link" [routerLink]="item.path" routerLinkActive="active"
               (click)="sidebarOpen.set(false)">
              <app-icon [name]="item.icon" />
              <span>{{ item.labelKey | translate }}</span>
            </a>
          }
        </nav>

        <div class="mt-auto px-3 py-3 small text-white-50 border-top border-light border-opacity-10">
          <div class="d-flex align-items-center gap-2">
            <app-icon name="check" style="font-size:15px;color:#4ade80" />
            <span>ASP.NET Core 8 · Angular 20</span>
          </div>
        </div>
      </aside>

      <div class="app-main">
        <header class="app-header">
          <div class="d-flex align-items-center gap-2 min-w-0">
            <button type="button" class="btn btn-outline-secondary btn-sm d-lg-none"
                    (click)="sidebarOpen.set(true)" [attr.aria-label]="'openMenu' | translate"
                    [attr.aria-expanded]="sidebarOpen()" aria-controls="app-sidebar">
              <app-icon name="menu" style="font-size:19px" />
            </button>
            <span class="avatar" aria-hidden="true">{{ initials() }}</span>
            <div class="min-w-0">
              <div class="fw-semibold text-truncate">{{ auth.currentUser()?.fullName }}</div>
              <div class="d-flex align-items-center gap-1 flex-wrap">
                <small class="text-muted d-none d-xl-inline">{{ auth.currentUser()?.email }}</small>
                @for (role of auth.currentUser()?.roles ?? []; track role) {
                  <span class="badge bg-primary-subtle text-primary-emphasis">{{ roleLabel(role) }}</span>
                }
              </div>
            </div>
          </div>

          <div class="header-actions">
            <div class="btn-group btn-group-sm lang-switch" role="group" [attr.aria-label]="'language' | translate">
              <button type="button" class="btn" [class]="lang.lang() === 'en' ? 'btn-primary' : 'btn-outline-secondary'"
                      [attr.aria-pressed]="lang.lang() === 'en'" (click)="lang.setLang('en')">EN</button>
              <button type="button" class="btn" [class]="lang.lang() === 'ar' ? 'btn-primary' : 'btn-outline-secondary'"
                      [attr.aria-pressed]="lang.lang() === 'ar'" (click)="lang.setLang('ar')">عربي</button>
            </div>
            <select class="form-select form-select-sm currency-select" [value]="cur.selected()"
                    (change)="cur.setCurrency($any($event.target).value)"
                    [attr.aria-label]="'currency' | translate"
                    [title]="'amountsIn' | translate">
              @for (c of cur.currencies; track c.code) {
                <option [value]="c.code" [selected]="c.code === cur.selected()">{{ cur.label(c) }}</option>
              }
            </select>
            <button type="button" class="btn btn-outline-danger btn-sm d-inline-flex align-items-center gap-1" (click)="logout()">
              <app-icon name="logout" style="font-size:16px" />
              <span class="d-none d-sm-inline">{{ 'logout' | translate }}</span>
            </button>
          </div>
        </header>

        <main class="app-content">
          <router-outlet />
        </main>

        <footer class="app-footer">
          <app-icon name="info" style="font-size:14px" />
          <span>{{ 'amountsIn' | translate }} <strong class="text-body">{{ cur.selected() }}</strong></span>
        </footer>
      </div>
    </div>
  `
})
export class MainLayoutComponent {
  readonly auth = inject(AuthService);
  readonly lang = inject(LanguageService);
  readonly cur = inject(CurrencyService);
  private readonly router = inject(Router);
  readonly sidebarOpen = signal(false);

  private readonly nav: NavItem[] = [
    { path: '/dashboard', labelKey: 'dashboard', icon: 'dashboard' },
    { path: '/products', labelKey: 'products', icon: 'box' },
    { path: '/categories', labelKey: 'categories', icon: 'tag' },
    { path: '/customers', labelKey: 'customers', icon: 'users' },
    { path: '/suppliers', labelKey: 'suppliers', icon: 'truck' },
    { path: '/invoices', labelKey: 'salesInvoices', icon: 'file' },
    { path: '/purchases', labelKey: 'purchases', icon: 'cart', roles: ['Admin', 'Accountant'] },
    { path: '/employees', labelKey: 'employees', icon: 'id', roles: ['Admin', 'HR'] }
  ];

  visibleNav(): NavItem[] {
    return this.nav.filter((item) => !item.roles || this.auth.hasAnyRole(item.roles));
  }

  roleLabel(role: string): string {
    const keys: Record<string, string> = {
      Admin: 'roleAdmin',
      Sales: 'roleSales',
      Accountant: 'roleAccountant',
      HR: 'roleHR'
    };
    const key = keys[role];
    return key ? this.lang.t(key) : role;
  }

  initials(): string {
    const user = this.auth.currentUser();
    const source = (user?.fullName?.trim() || user?.email || '?').trim();
    const parts = source.split(/\s+/).filter(Boolean);
    return (parts.length > 1 ? parts[0][0] + parts[1][0] : source.slice(0, 2)).toUpperCase();
  }

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}
