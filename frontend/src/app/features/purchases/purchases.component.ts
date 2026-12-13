import { Component, OnInit, inject } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormArray, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { ErpService } from '../../core/services/erp.service';
import { PagedResult, Product, PurchaseOrder, Supplier } from '../../core/models/models';

@Component({
  selector: 'app-purchases',
  standalone: true,
  imports: [ReactiveFormsModule, CurrencyPipe, DatePipe],
  template: `
    <h2 class="mb-3">Purchases</h2>

    @if (error) { <div class="alert alert-danger">{{ error }}</div> }
    @if (success) { <div class="alert alert-success">{{ success }}</div> }

    <div class="card shadow-sm mb-3"><div class="card-body">
      <h5>New Purchase Order</h5>
      <form [formGroup]="form" (ngSubmit)="submit()">
        <div class="row g-2 mb-2">
          <div class="col-md-5">
            <label class="form-label">Supplier *</label>
            <select class="form-select" formControlName="supplierId">
              <option value="">-- select supplier --</option>
              @for (s of suppliers; track s.id) { <option [value]="s.id">{{ s.name }}</option> }
            </select>
          </div>
          <div class="col-md-3">
            <label class="form-label">Status</label>
            <select class="form-select" formControlName="status">
              <option [value]="1">Pending</option>
              <option [value]="2">Received (add to stock)</option>
            </select>
          </div>
          <div class="col-md-4 d-flex align-items-end">
            <button type="button" class="btn btn-outline-primary btn-sm" (click)="addItem()">+ Add Item</button>
          </div>
        </div>

        <div formArrayName="items">
          @for (item of items.controls; track $index; let i = $index) {
            <div class="row g-2 mb-2 align-items-end" [formGroupName]="i">
              <div class="col-md-5">
                <label class="form-label">Product</label>
                <select class="form-select" formControlName="productId" (change)="onProductChange(i)">
                  <option value="">-- select product --</option>
                  @for (p of products; track p.id) { <option [value]="p.id">{{ p.name }}</option> }
                </select>
              </div>
              <div class="col-md-3"><label class="form-label">Quantity</label><input type="number" class="form-control" formControlName="quantity" /></div>
              <div class="col-md-3"><label class="form-label">Unit Cost</label><input type="number" class="form-control" formControlName="unitPrice" /></div>
              <div class="col-md-1"><button type="button" class="btn btn-outline-danger w-100" (click)="items.removeAt(i)" [disabled]="items.length === 1">✕</button></div>
            </div>
          }
        </div>

        <button class="btn btn-success" [disabled]="form.invalid">Create Order</button>
      </form>
    </div></div>

    <div class="card shadow-sm"><div class="card-body">
      <div class="table-responsive">
        <table class="table table-striped align-middle">
          <thead><tr><th>Order #</th><th>Supplier</th><th>Date</th><th>Status</th><th class="text-end">Total</th><th></th></tr></thead>
          <tbody>
            @for (po of page?.items ?? []; track po.id) {
              <tr>
                <td>{{ po.orderNumber }}</td><td>{{ po.supplierName }}</td>
                <td>{{ po.orderDate | date:'short' }}</td>
                <td><span class="badge" [class]="po.status === 2 ? 'bg-success' : 'bg-warning text-dark'">{{ po.status === 2 ? 'Received' : 'Pending' }}</span></td>
                <td class="text-end">{{ po.total | currency:'EGP' }}</td>
                <td class="text-end">
                  @if (po.status === 1) { <button class="btn btn-sm btn-success" (click)="receive(po)">Receive</button> }
                </td>
              </tr>
            } @empty { <tr><td colspan="6" class="text-center text-muted py-3">No purchase orders</td></tr> }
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
export class PurchasesComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly erp = inject(ErpService);

  page: PagedResult<PurchaseOrder> | null = null;
  suppliers: Supplier[] = [];
  products: Product[] = [];
  pageNum = 1;
  error = '';
  success = '';

  form = this.fb.group({
    supplierId: ['', Validators.required],
    status: [1],
    items: this.fb.array([])
  });

  get items(): FormArray { return this.form.get('items') as FormArray; }

  ngOnInit(): void {
    this.addItem();
    this.erp.getAllSuppliers().subscribe((r) => (this.suppliers = r.data.items));
    this.erp.getAllProducts().subscribe((r) => (this.products = r.data.items));
    this.load();
  }

  addItem(): void {
    this.items.push(this.fb.group({
      productId: ['', Validators.required],
      quantity: [1, [Validators.required, Validators.min(1)]],
      unitPrice: [0]
    }));
  }

  onProductChange(index: number): void {
    const group = this.items.at(index);
    const product = this.products.find((p) => p.id === group.get('productId')?.value);
    if (product) group.get('unitPrice')?.setValue(product.costPrice);
  }

  load(): void {
    this.erp.getPurchases({ pageNumber: this.pageNum, pageSize: 10 }).subscribe({
      next: (r) => (this.page = r.data),
      error: (e: HttpErrorResponse) => (this.error = e.error?.message ?? 'Failed to load purchases')
    });
  }
  goTo(p: number): void { this.pageNum = p; this.load(); }

  submit(): void {
    const v = this.form.getRawValue();
    this.erp.createPurchase({
      supplierId: v.supplierId!,
      status: Number(v.status),
      items: v.items.map((i: any) => ({ productId: i.productId!, quantity: Number(i.quantity), unitPrice: Number(i.unitPrice) || 0 }))
    }).subscribe({
      next: () => { this.success = 'Purchase order created.'; this.load(); },
      error: (e: HttpErrorResponse) => (this.error = e.error?.message ?? 'Could not create purchase order')
    });
  }

  receive(po: PurchaseOrder): void {
    if (!confirm(`Receive order ${po.orderNumber}? Quantities will be added to stock.`)) return;
    this.erp.receivePurchase(po.id).subscribe({
      next: () => { this.success = 'Order received, stock updated.'; this.load(); },
      error: (e: HttpErrorResponse) => (this.error = e.error?.message ?? 'Receive failed')
    });
  }
}
