import { Component, OnInit, inject } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { ErpService } from '../../core/services/erp.service';
import { AuthService } from '../../core/services/auth.service';
import { PagedResult, SalesInvoice } from '../../core/models/models';

@Component({
  selector: 'app-invoices',
  standalone: true,
  imports: [CurrencyPipe, DatePipe, RouterLink],
  template: `
    <div class="d-flex justify-content-between align-items-center mb-3">
      <h2 class="mb-0">Sales Invoices</h2>
      @if (auth.hasAnyRole(['Admin', 'Sales'])) {
        <a class="btn btn-primary" routerLink="/invoices/new">+ New Invoice</a>
      }
    </div>

    @if (error) { <div class="alert alert-danger">{{ error }}</div> }
    @if (success) { <div class="alert alert-success">{{ success }}</div> }

    <div class="card shadow-sm"><div class="card-body">
      <div class="mb-3" style="max-width:260px">
        <label class="form-label">Filter by status</label>
        <select class="form-select" [value]="statusFilter ?? ''" (change)="statusFilter = $any($event.target).value ? +$any($event.target).value : undefined; pageNum = 1; load()">
          <option value="">All</option>
          <option value="1">Draft</option>
          <option value="2">Paid</option>
          <option value="3">Partially Paid</option>
          <option value="4">Cancelled</option>
        </select>
      </div>

      <div class="table-responsive">
        <table class="table table-striped align-middle">
          <thead><tr><th>Invoice #</th><th>Customer</th><th>Date</th><th>Status</th><th class="text-end">Total</th><th></th></tr></thead>
          <tbody>
            @for (inv of page?.items ?? []; track inv.id) {
              <tr>
                <td>{{ inv.invoiceNumber }}</td>
                <td>{{ inv.customerName }}</td>
                <td>{{ inv.invoiceDate | date:'short' }}</td>
                <td><span class="badge" [class]="statusClass(inv.status)">{{ statusText(inv.status) }}</span></td>
                <td class="text-end">{{ inv.total | currency:'EGP' }}</td>
                <td class="text-end">
                  @if (inv.status !== 4 && auth.hasAnyRole(['Admin', 'Sales'])) {
                    <button class="btn btn-sm btn-outline-danger" (click)="cancel(inv)">Cancel</button>
                  }
                </td>
              </tr>
            } @empty { <tr><td colspan="6" class="text-center text-muted py-3">No invoices found</td></tr> }
          </tbody>
        </table>
      </div>

      <div class="d-flex justify-content-between align-items-center">
        <span class="text-muted small">Page {{ page?.pageNumber ?? 1 }} of {{ page?.totalPages ?? 1 }}</span>
        <div>
          <button class="btn btn-sm btn-outline-secondary me-1" [disabled]="!page?.hasPreviousPage" (click)="goTo(pageNum - 1)">Previous</button>
          <button class="btn btn-sm btn-outline-secondary" [disabled]="!page?.hasNextPage" (click)="goTo(pageNum + 1)">Next</button>
        </div>
      </div>
    </div></div>
  `
})
export class InvoicesComponent implements OnInit {
  private readonly erp = inject(ErpService);
  readonly auth = inject(AuthService);

  page: PagedResult<SalesInvoice> | null = null;
  pageNum = 1;
  statusFilter: number | undefined = undefined;
  error = '';
  success = '';

  ngOnInit(): void { this.load(); }

  load(): void {
    this.erp.getInvoices({ pageNumber: this.pageNum, pageSize: 10 }, this.statusFilter).subscribe({
      next: (r) => (this.page = r.data),
      error: (e: HttpErrorResponse) => (this.error = e.error?.message ?? 'Failed to load invoices')
    });
  }
  goTo(p: number): void { this.pageNum = p; this.load(); }

  cancel(inv: SalesInvoice): void {
    if (!confirm(`Cancel invoice ${inv.invoiceNumber}? Its items will return to stock.`)) return;
    this.erp.cancelInvoice(inv.id).subscribe({
      next: () => { this.success = 'Invoice cancelled and stock restored.'; this.load(); },
      error: (e: HttpErrorResponse) => (this.error = e.error?.message ?? 'Cancel failed')
    });
  }

  statusText(s: number): string {
    return { 1: 'Draft', 2: 'Paid', 3: 'Partially Paid', 4: 'Cancelled' }[s] ?? '-';
  }
  statusClass(s: number): string {
    return { 1: 'bg-secondary', 2: 'bg-success', 3: 'bg-warning text-dark', 4: 'bg-danger' }[s] ?? 'bg-secondary';
  }
}
