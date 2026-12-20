import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { ErpService } from '../../core/services/erp.service';
import { LanguageService } from '../../core/i18n/language.service';
import { CurrencyService } from '../../core/currency/currency.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { AuthService } from '../../core/services/auth.service';
import { PagedResult, SalesInvoice } from '../../core/models/models';

@Component({
  selector: 'app-invoices',
  standalone: true,
  imports: [RouterLink, TranslatePipe],
  template: `
    <div class="d-flex justify-content-between align-items-center mb-3">
      <h2 class="mb-0">{{ 'salesInvoices' | translate }}</h2>
      @if (auth.hasAnyRole(['Admin', 'Sales'])) {
        <a class="btn btn-primary" routerLink="/invoices/new">{{ 'newInvoice' | translate }}</a>
      }
    </div>

    @if (error) { <div class="alert alert-danger">{{ error }}</div> }
    @if (success) { <div class="alert alert-success">{{ success }}</div> }

    <div class="card shadow-sm"><div class="card-body">
      <div class="mb-3" style="max-width:260px">
        <label class="form-label">{{ 'filterByStatus' | translate }}</label>
        <select class="form-select" [value]="statusFilter ?? ''" (change)="statusFilter = $any($event.target).value ? +$any($event.target).value : undefined; pageNum = 1; load()">
          <option value="">{{ 'all' | translate }}</option>
          <option value="1">{{ 'statusDraft' | translate }}</option>
          <option value="2">{{ 'statusPaid' | translate }}</option>
          <option value="3">{{ 'statusPartiallyPaid' | translate }}</option>
          <option value="4">{{ 'statusCancelled' | translate }}</option>
        </select>
      </div>

      <div class="table-responsive">
        <table class="table table-striped align-middle">
          <thead><tr><th>{{ 'invoiceNo' | translate }}</th><th>{{ 'customer' | translate }}</th><th>{{ 'date' | translate }}</th><th>{{ 'status' | translate }}</th><th class="text-end">{{ 'total' | translate }}</th><th></th></tr></thead>
          <tbody>
            @for (inv of page?.items ?? []; track inv.id) {
              <tr>
                <td>{{ inv.invoiceNumber }}</td>
                <td>{{ inv.customerName }}</td>
                <td class="text-muted">{{ lang.date(inv.invoiceDate, 'short') }}</td>
                <td><span class="badge" [class]="statusClass(inv.status)">{{ statusText(inv.status) }}</span></td>
                <td class="text-end">{{ cur.format(inv.total) }}</td>
                <td class="text-end">
                  @if (inv.status !== 4 && auth.hasAnyRole(['Admin', 'Sales'])) {
                    <button class="btn btn-sm btn-outline-danger" (click)="cancel(inv)">{{ 'cancelInvoice' | translate }}</button>
                  }
                </td>
              </tr>
            } @empty { <tr><td colspan="6" class="text-center text-muted py-3">{{ 'noInvoicesFound' | translate }}</td></tr> }
          </tbody>
        </table>
      </div>

      <div class="d-flex justify-content-between align-items-center">
        <span class="text-muted small">{{ 'page' | translate }} {{ page?.pageNumber ?? 1 }} {{ 'of' | translate }} {{ page?.totalPages ?? 1 }}</span>
        <div>
          <button class="btn btn-sm btn-outline-secondary me-1" [disabled]="!page?.hasPreviousPage" (click)="goTo(pageNum - 1)">{{ 'previous' | translate }}</button>
          <button class="btn btn-sm btn-outline-secondary" [disabled]="!page?.hasNextPage" (click)="goTo(pageNum + 1)">{{ 'next' | translate }}</button>
        </div>
      </div>
    </div></div>
  `
})
export class InvoicesComponent implements OnInit {
  private readonly erp = inject(ErpService);
  readonly auth = inject(AuthService);
  readonly lang = inject(LanguageService);
  readonly cur = inject(CurrencyService);

  page: PagedResult<SalesInvoice> | null = null;
  pageNum = 1;
  statusFilter: number | undefined = undefined;
  error = '';
  success = '';

  ngOnInit(): void { this.load(); }

  load(): void {
    this.error = '';
    this.erp.getInvoices({ pageNumber: this.pageNum, pageSize: 10 }, this.statusFilter).subscribe({
      next: (r) => (this.page = r.data),
      error: (e: HttpErrorResponse) => (this.error = e.error?.message ?? this.lang.t('errLoadInvoices'))
    });
  }
  goTo(p: number): void { this.pageNum = p; this.load(); }

  cancel(inv: SalesInvoice): void {
    if (!confirm(this.lang.t('confirmCancelInvoice', { number: inv.invoiceNumber }))) return;
    this.error = '';
    this.success = '';
    this.erp.cancelInvoice(inv.id).subscribe({
      next: () => { this.success = this.lang.t('invoiceCancelled'); this.load(); },
      error: (e: HttpErrorResponse) => (this.error = e.error?.message ?? this.lang.t('errCancelFailed'))
    });
  }

  statusText(s: number): string {
    return { 1: this.lang.t('statusDraft'), 2: this.lang.t('statusPaid'), 3: this.lang.t('statusPartiallyPaid'), 4: this.lang.t('statusCancelled') }[s] ?? '-';
  }
  statusClass(s: number): string {
    return { 1: 'bg-secondary', 2: 'bg-success', 3: 'bg-warning text-dark', 4: 'bg-danger' }[s] ?? 'bg-secondary';
  }
}
