import { Component, OnInit, inject } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { ErpService } from '../../core/services/erp.service';
import { LanguageService } from '../../core/i18n/language.service';
import { CurrencyService } from '../../core/currency/currency.service';
import { AuthService } from '../../core/services/auth.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { IconComponent, IconName } from '../../shared/icon.component';
import { DashboardStats } from '../../core/models/models';

interface StatCard {
  key: string;
  label: string;
  value: string;
  tone: string;
  icon: IconName;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [TranslatePipe, IconComponent],
  template: `
    <div class="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-4">
      <div>
        <h2 class="page-title mb-1">{{ 'dashboard' | translate }}</h2>
        <p class="text-muted mb-0">{{ 'dashboardSubtitle' | translate }}</p>
      </div>
      @if (auth.currentUser()?.fullName) {
        <span class="welcome-pill">{{ lang.t('welcomeBack', { name: displayName() }) }}</span>
      }
    </div>

    @if (error) {
      <div class="alert alert-danger">{{ error }}</div>
    }

    @if (stats) {
      <div class="row g-3 mb-4">
        @for (card of cards(); track card.key) {
          <div class="col-12 col-sm-6 col-xl-3">
            <div class="stat-card">
              <span class="stat-icon tone-{{ card.tone }}"><app-icon [name]="card.icon" /></span>
              <div class="min-w-0">
                <div class="stat-label">{{ card.label }}</div>
                <div class="stat-value" [title]="card.value">{{ card.value }}</div>
              </div>
            </div>
          </div>
        }
      </div>

      <div class="card shadow-sm">
        <div class="card-header bg-white d-flex align-items-center gap-2 py-3">
          <app-icon name="file" style="font-size:18px;color:#2563eb" />
          <span class="fw-semibold">{{ 'recentInvoices' | translate }}</span>
        </div>
        <div class="table-responsive">
          <table class="table table-hover mb-0">
            <thead>
              <tr>
                <th>{{ 'invoiceNo' | translate }}</th>
                <th>{{ 'customer' | translate }}</th>
                <th>{{ 'date' | translate }}</th>
                <th>{{ 'status' | translate }}</th>
                <th class="text-end">{{ 'total' | translate }}</th>
              </tr>
            </thead>
            <tbody>
              @for (inv of stats.recentInvoices; track inv.id) {
                <tr>
                  <td class="fw-semibold">{{ inv.invoiceNumber }}</td>
                  <td>{{ inv.customerName }}</td>
                  <td class="text-muted">{{ lang.date(inv.invoiceDate, 'short') }}</td>
                  <td><span class="badge" [class]="statusClass(inv.status)">{{ statusText(inv.status) }}</span></td>
                  <td class="text-end fw-semibold">{{ cur.format(inv.total) }}</td>
                </tr>
              } @empty {
                <tr><td colspan="5" class="text-center text-muted py-4">{{ 'noInvoices' | translate }}</td></tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    } @else if (!error) {
      <div class="d-flex align-items-center gap-2 text-muted py-4">
        <span class="spinner-border spinner-border-sm" aria-hidden="true"></span>
        {{ 'loadingStats' | translate }}
      </div>
    }
  `
})
export class DashboardComponent implements OnInit {
  private readonly erp = inject(ErpService);
  readonly auth = inject(AuthService);
  readonly lang = inject(LanguageService);
  readonly cur = inject(CurrencyService);

  stats: DashboardStats | null = null;
  error = '';

  ngOnInit(): void {
    this.erp.getDashboardStats().subscribe({
      next: (res) => (this.stats = res.data),
      error: (err: HttpErrorResponse) =>
        (this.error = err.error?.message ?? this.lang.t('errLoadDashboard'))
    });
  }

  displayName(): string {
    const user = this.auth.currentUser();
    return user?.fullName?.trim() || user?.email || '';
  }

  cards(): StatCard[] {
    const s = this.stats!;
    return [
      { key: 'customers', label: this.lang.t('totalCustomers'), value: this.lang.number(s.totalCustomers), tone: 'blue', icon: 'users' },
      { key: 'products', label: this.lang.t('totalProducts'), value: this.lang.number(s.totalProducts), tone: 'purple', icon: 'box' },
      { key: 'lowStock', label: this.lang.t('lowStockAlerts'), value: this.lang.number(s.lowStockProducts), tone: s.lowStockProducts > 0 ? 'rose' : 'green', icon: 'alert' },
      { key: 'suppliers', label: this.lang.t('totalSuppliers'), value: this.lang.number(s.totalSuppliers), tone: 'sky', icon: 'truck' },
      { key: 'employees', label: this.lang.t('totalEmployees'), value: this.lang.number(s.totalEmployees), tone: 'teal', icon: 'id' },
      { key: 'invoicesMonth', label: this.lang.t('invoicesThisMonth'), value: this.lang.number(s.invoicesThisMonth), tone: 'slate', icon: 'file' },
      { key: 'revenueMonth', label: this.lang.t('revenueThisMonth'), value: this.cur.format(s.revenueThisMonth), tone: 'green', icon: 'cash' },
      { key: 'pendingPurchases', label: this.lang.t('pendingPurchases'), value: this.lang.number(s.pendingPurchases), tone: 'amber', icon: 'cart' }
    ];
  }

  statusText(status: number): string {
    return { 1: this.lang.t('statusDraft'), 2: this.lang.t('statusPaid'), 3: this.lang.t('statusPartiallyPaid'), 4: this.lang.t('statusCancelled') }[status] ?? '-';
  }

  statusClass(status: number): string {
    return { 1: 'bg-secondary', 2: 'bg-success', 3: 'bg-warning text-dark', 4: 'bg-danger' }[status] ?? 'bg-secondary';
  }
}
