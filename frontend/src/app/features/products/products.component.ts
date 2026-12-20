import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { ErpService } from '../../core/services/erp.service';
import { LanguageService } from '../../core/i18n/language.service';
import { CurrencyService } from '../../core/currency/currency.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { AuthService } from '../../core/services/auth.service';
import { Category, PagedResult, Product, Supplier } from '../../core/models/models';

@Component({
  selector: 'app-products',
  standalone: true,
  imports: [ReactiveFormsModule, TranslatePipe],
  template: `
    <div class="d-flex justify-content-between align-items-center mb-3">
      <h2 class="mb-0">{{ 'products' | translate }}</h2>
      @if (auth.hasAnyRole(['Admin', 'Accountant'])) {
        <button class="btn btn-primary" (click)="startCreate()">{{ 'newProduct' | translate }}</button>
      }
    </div>

    @if (error) { <div class="alert alert-danger">{{ error }}</div> }
    @if (success) { <div class="alert alert-success">{{ success }}</div> }

    @if (editing) {
      <div class="card mb-3 shadow-sm">
        <div class="card-body">
          <h5>{{ form.value.id ? ('editProduct' | translate) : ('newProduct' | translate) }}</h5>
          <form [formGroup]="form" (ngSubmit)="save()" class="row g-2">
            <div class="col-md-3"><label class="form-label">{{ 'name' | translate }} *</label><input class="form-control" formControlName="name" /></div>
            <div class="col-md-2"><label class="form-label">{{ 'sku' | translate }} *</label><input class="form-control" formControlName="sku" /></div>
            <div class="col-md-2"><label class="form-label">{{ 'price' | translate }} ({{ cur.baseCode }}) *</label><input type="number" class="form-control" formControlName="price" /></div>
            <div class="col-md-2"><label class="form-label">{{ 'costPrice' | translate }} ({{ cur.baseCode }})</label><input type="number" class="form-control" formControlName="costPrice" /></div>
            <div class="col-md-1"><label class="form-label">{{ 'stock' | translate }}</label><input type="number" class="form-control" formControlName="stockQuantity" /></div>
            <div class="col-md-2">
              <label class="form-label">{{ 'category' | translate }} *</label>
              <select class="form-select" formControlName="categoryId">
                <option value="">{{ 'select' | translate }}</option>
                @for (c of categories; track c.id) { <option [value]="c.id">{{ c.name }}</option> }
              </select>
            </div>
            <div class="col-md-3">
              <label class="form-label">{{ 'supplier' | translate }}</label>
              <select class="form-select" formControlName="supplierId">
                <option [ngValue]="null">{{ 'none' | translate }}</option>
                @for (s of suppliers; track s.id) { <option [value]="s.id">{{ s.name }}</option> }
              </select>
            </div>
            <div class="col-md-9 d-flex align-items-end gap-2">
              <button class="btn btn-success" [disabled]="form.invalid">{{ 'save' | translate }}</button>
              <button type="button" class="btn btn-secondary" (click)="editing = false">{{ 'cancel' | translate }}</button>
            </div>
          </form>
        </div>
      </div>
    }

    <div class="card shadow-sm">
      <div class="card-body">
        <div class="input-group mb-3" style="max-width:380px">
          <input class="form-control" placeholder="{{ 'searchProducts' | translate }}" [value]="search" (input)="search = $any($event.target).value" (keyup.enter)="load()" />
          <button class="btn btn-outline-primary" (click)="load()">{{ 'search' | translate }}</button>
        </div>

        <div class="table-responsive">
          <table class="table table-striped align-middle">
            <thead>
              <tr><th>{{ 'name' | translate }}</th><th>{{ 'sku' | translate }}</th><th>{{ 'category' | translate }}</th><th>{{ 'price' | translate }}</th><th>{{ 'stock' | translate }}</th><th></th></tr>
            </thead>
            <tbody>
              @for (p of page?.items ?? []; track p.id) {
                <tr>
                  <td>{{ p.name }}</td>
                  <td>{{ p.sku }}</td>
                  <td>{{ p.categoryName }}</td>
                  <td>{{ cur.format(p.price) }}</td>
                  <td>
                    {{ p.stockQuantity }}
                    @if (p.isLowStock) { <span class="badge bg-warning text-dark ms-1">{{ 'low' | translate }}</span> }
                  </td>
                  <td class="text-end text-nowrap">
                    @if (auth.hasAnyRole(['Admin', 'Accountant'])) {
                      <button class="btn btn-sm btn-outline-secondary me-1" (click)="adjustStock(p)">{{ 'adjustStock' | translate }}</button>
                      <button class="btn btn-sm btn-outline-primary me-1" (click)="startEdit(p)">{{ 'edit' | translate }}</button>
                      @if (auth.hasRole('Admin')) {
                        <button class="btn btn-sm btn-outline-danger" (click)="remove(p)">{{ 'delete' | translate }}</button>
                      }
                    }
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="6" class="text-center text-muted py-3">{{ 'noProducts' | translate }}</td></tr>
              }
            </tbody>
          </table>
        </div>

        <div class="d-flex justify-content-between align-items-center">
          <span class="text-muted small">{{ 'page' | translate }} {{ page?.pageNumber ?? 1 }} {{ 'of' | translate }} {{ page?.totalPages ?? 1 }} ({{ page?.totalCount ?? 0 }} {{ 'itemsWord' | translate }})</span>
          <div>
            <button class="btn btn-sm btn-outline-secondary me-1" [disabled]="!page?.hasPreviousPage" (click)="goTo(pageNum - 1)">{{ 'previous' | translate }}</button>
            <button class="btn btn-sm btn-outline-secondary" [disabled]="!page?.hasNextPage" (click)="goTo(pageNum + 1)">{{ 'next' | translate }}</button>
          </div>
        </div>
      </div>
    </div>
  `
})
export class ProductsComponent implements OnInit {
  private readonly erp = inject(ErpService);
  private readonly fb = inject(FormBuilder);
  readonly auth = inject(AuthService);
  readonly lang = inject(LanguageService);
  readonly cur = inject(CurrencyService);

  page: PagedResult<Product> | null = null;
  categories: Category[] = [];
  suppliers: Supplier[] = [];
  search = '';
  pageNum = 1;
  editing = false;
  error = '';
  success = '';

  form = this.fb.group({
    id: [''],
    name: ['', Validators.required],
    sku: ['', Validators.required],
    price: [0, [Validators.required, Validators.min(0.01)]],
    costPrice: [0],
    stockQuantity: [0],
    categoryId: ['', Validators.required],
    supplierId: [<string | null>null]
  });

  ngOnInit(): void {
    this.erp.getAllCategories().subscribe((r) => (this.categories = r.data.items));
    this.erp.getAllSuppliers().subscribe((r) => (this.suppliers = r.data.items));
    this.load();
  }

  load(): void {
    this.error = '';
    this.erp.getProducts({ pageNumber: this.pageNum, pageSize: 10, search: this.search || undefined }).subscribe({
      next: (r) => (this.page = r.data),
      error: (e: HttpErrorResponse) => (this.error = e.error?.message ?? this.lang.t('errLoadProducts'))
    });
  }

  goTo(page: number): void {
    this.pageNum = page;
    this.load();
  }

  startCreate(): void {
    this.success = '';
    this.error = '';
    this.form.reset({ id: '', name: '', sku: '', price: 0, costPrice: 0, stockQuantity: 0, categoryId: '', supplierId: null });
    this.editing = true;
  }

  startEdit(p: Product): void {
    this.success = '';
    this.error = '';
    this.form.reset({
      id: p.id, name: p.name, sku: p.sku, price: p.price, costPrice: p.costPrice,
      stockQuantity: p.stockQuantity, categoryId: p.categoryId, supplierId: p.supplierId ?? null
    });
    this.editing = true;
  }

  save(): void {
    const v = this.form.getRawValue();
    const body = { name: v.name!, sku: v.sku!, price: Number(v.price), costPrice: Number(v.costPrice), stockQuantity: Number(v.stockQuantity), categoryId: v.categoryId!, supplierId: v.supplierId || undefined };
    const req = v.id ? this.erp.updateProduct(v.id, { ...body, isActive: true }) : this.erp.createProduct(body);
    req.subscribe({
      next: () => { this.editing = false; this.error = ''; this.success = this.lang.t('saved'); this.load(); },
      error: (e: HttpErrorResponse) => (this.error = e.error?.message ?? this.lang.t('errSaveFailed'))
    });
  }

  remove(p: Product): void {
    if (!confirm(this.lang.t('confirmDelete', { name: p.name }))) return;
    this.erp.deleteProduct(p.id).subscribe({
      next: () => { this.error = ''; this.success = this.lang.t('deleted'); this.load(); },
      error: (e: HttpErrorResponse) => (this.error = e.error?.message ?? this.lang.t('errSaveFailed'))
    });
  }

  adjustStock(p: Product): void {
    const raw = prompt(this.lang.t('promptAdjustStock', { name: p.name, stock: p.stockQuantity }), '0');
    const delta = parseInt(raw ?? '', 10);
    if (Number.isNaN(delta) || delta === 0) return;
    this.erp.adjustStock(p.id, delta).subscribe({
      next: () => { this.error = ''; this.success = this.lang.t('saved'); this.load(); },
      error: (e: HttpErrorResponse) => (this.error = e.error?.message ?? this.lang.t('errStockAdjust'))
    });
  }
}
