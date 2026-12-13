import { Component, OnInit, inject } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ErpService } from '../../core/services/erp.service';
import { DashboardStats } from '../../core/models/models';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CurrencyPipe, DatePipe],
  template: `
    <h2 class="mb-4">Dashboard</h2>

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
        <div class="card-header bg-white fw-bold">Recent Invoices</div>
        <div class="table-responsive">
          <table class="table table-striped mb-0">
            <thead>
              <tr>
                <th>Invoice #</th><th>Customer</th><th>Date</th><th>Status</th><th class="text-end">Total</th>
              </tr>
            </thead>
            <tbody>
              @for (inv of stats.recentInvoices; track inv.id) {
                <tr>
                  <td>{{ inv.invoiceNumber }}</td>
                  <td>{{ inv.customerName }}</td>
                  <td>{{ inv.invoiceDate | date:'short' }}</td>
                  <td><span class="badge" [class]="statusClass(inv.status)">{{ statusText(inv.status) }}</span></td>
                  <td class="text-end">{{ inv.total | currency:'EGP' }}</td>
                </tr>
              } @empty {
                <tr><td colspan="5" class="text-center text-muted py-3">No invoices yet</td></tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    } @else if (!error) {
      <p class="text-muted">Loading statistics...</p>
    }
  `
})
export class DashboardComponent implements OnInit {
  private readonly erp = inject(ErpService);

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
      { label: 'Customers', value: String(s.totalCustomers) },
      { label: 'Products', value: String(s.totalProducts) },
      { label: 'Low Stock Alerts', value: String(s.lowStockProducts) },
      { label: 'Suppliers', value: String(s.totalSuppliers) },
      { label: 'Employees', value: String(s.totalEmployees) },
      { label: 'Invoices This Month', value: String(s.invoicesThisMonth) },
      { label: 'Revenue This Month', value: s.revenueThisMonth.toLocaleString() + ' EGP' },
      { label: 'Pending Purchases', value: String(s.pendingPurchases) }
    ];
  }

  statusText(status: number): string {
    return { 1: 'Draft', 2: 'Paid', 3: 'Partially Paid', 4: 'Cancelled' }[status] ?? '-';
  }

  statusClass(status: number): string {
    return { 1: 'bg-secondary', 2: 'bg-success', 3: 'bg-warning text-dark', 4: 'bg-danger' }[status] ?? 'bg-secondary';
  }
}
