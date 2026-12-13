import { Component, OnInit, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ErpService } from '../../core/services/erp.service';
import { LanguageService } from '../../core/i18n/language.service';
import { CurrencyService } from '../../core/currency/currency.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { DashboardStats } from '../../core/models/models';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [DatePipe, TranslatePipe],
  template: `
    <h2 class="mb-4">{{ 'dashboard' | translate }}</h2>

    @if (error) {
      <div class="alert alert-danger">{{ error }}</div>
    }

    @if (stats) {
      <div class="row g-3 mb-4">
        @for (card of cards(); track card.label) {
          <div class="col-md-3 col-sm-6">
            <div class="card shadow-sm h-100">
              <div class="card-body">
                <div class="text-muted small">{{ card.label }}</div>
                <div class="fs-3 fw-bold">{{ card.value }}</div>
              </div>
            </div>
          </div>
        }
      </div>

      <div class="card shadow-sm">
        <div class="card-header bg-white fw-bold">{{ 'recentInvoices' | translate }}</div>
        <div class="table-responsive">
          <table class="table table-striped mb-0">
            <thead>
              <tr>
                <th>{{ 'invoiceNo' | translate }}</th><th>{{ 'customer' | translate }}</th><th>{{ 'date' | translate }}</th><th>{{ 'status' | translate }}</th><th class="text-end">{{ 'total' | translate }}</th>
              </tr>
            </thead>
            <tbody>
              @for (inv of stats.recentInvoices; track inv.id) {
                <tr>
                  <td>{{ inv.invoiceNumber }}</td>
                  <td>{{ inv.customerName }}</td>
                  <td>{{ inv.invoiceDate | date:'short' }}</td>
                  <td><span class="badge" [class]="statusClass(inv.status)">{{ statusText(inv.status) }}</span></td>
                  <td class="text-end">{{ cur.format(inv.total) }}</td>
                </tr>
              } @empty {
                <tr><td colspan="5" class="text-center text-muted py-3">{{ 'noInvoices' | translate }}</td></tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    } @else if (!error) {
      <p class="text-muted">{{ 'loadingStats' | translate }}</p>
    }
  `
})
export class DashboardComponent implements OnInit {
  private readonly erp = inject(ErpService);
  readonly lang = inject(LanguageService);
  readonly cur = inject(CurrencyService);

  stats: DashboardStats | null = null;
  error = '';

  ngOnInit(): void {
    this.erp.getDashboardStats().subscribe({
      next: (res) => (this.stats = res.data),
      error: (err: HttpErrorResponse) =>
        (this.error = err.error?.message ?? 'Could not load dashboard. Is the API running?')
    });
  }

  cards(): { label: string; value: string }[] {
    const s = this.stats!;
    return [
      { label: this.lang.t('totalCustomers'), value: String(s.totalCustomers) },
      { label: this.lang.t('totalProducts'), value: String(s.totalProducts) },
      { label: this.lang.t('lowStockAlerts'), value: String(s.lowStockProducts) },
      { label: this.lang.t('totalSuppliers'), value: String(s.totalSuppliers) },
      { label: this.lang.t('totalEmployees'), value: String(s.totalEmployees) },
      { label: this.lang.t('invoicesThisMonth'), value: String(s.invoicesThisMonth) },
      { label: this.lang.t('revenueThisMonth'), value: this.cur.format(s.revenueThisMonth) },
      { label: this.lang.t('pendingPurchases'), value: String(s.pendingPurchases) }
    ];
  }

  statusText(status: number): string {
    return { 1: this.lang.t('statusDraft'), 2: this.lang.t('statusPaid'), 3: this.lang.t('statusPartiallyPaid'), 4: this.lang.t('statusCancelled') }[status] ?? '-';
  }

  statusClass(status: number): string {
    return { 1: 'bg-secondary', 2: 'bg-success', 3: 'bg-warning text-dark', 4: 'bg-danger' }[status] ?? 'bg-secondary';
  }
}
