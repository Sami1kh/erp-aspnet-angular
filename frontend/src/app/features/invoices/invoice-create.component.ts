import { Component, OnInit, inject } from '@angular/core';
import { FormArray, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { ErpService } from '../../core/services/erp.service';
import { CurrencyService } from '../../core/currency/currency.service';
import { LanguageService } from '../../core/i18n/language.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { IconComponent } from '../../shared/icon.component';
import { Customer, Product } from '../../core/models/models';

/**
 * Create-invoice screen built with Reactive Forms + FormArray:
 * each row is a FormGroup { productId, quantity, unitPrice } and the
 * totals preview (subtotal / discount / 14% VAT / total) is recomputed
 * on every value change - the same math the API performs transactionally.
 */
@Component({
  selector: 'app-invoice-create',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, TranslatePipe, IconComponent],
  template: `
    <div class="d-flex justify-content-between align-items-center mb-3">
      <h2 class="mb-0">{{ 'newInvoice' | translate }}</h2>
      <a class="btn btn-outline-secondary" routerLink="/invoices">{{ 'backToList' | translate }}</a>
    </div>

    @if (error) { <div class="alert alert-danger">{{ error }}</div> }

    <form [formGroup]="form" (ngSubmit)="submit()">
      <div class="card shadow-sm mb-3"><div class="card-body row g-3">
        <div class="col-md-5">
          <label class="form-label">{{ 'customer' | translate }} *</label>
          <select class="form-select" formControlName="customerId">
            <option value="">{{ 'selectCustomer' | translate }}</option>
            @for (c of customers; track c.id) { <option [value]="c.id">{{ c.name }}</option> }
          </select>
        </div>
        <div class="col-md-3">
          <label class="form-label">{{ 'status' | translate }}</label>
          <select class="form-select" formControlName="status">
            <option [value]="2">{{ 'statusPaid' | translate }}</option>
            <option [value]="1">{{ 'statusDraft' | translate }}</option>
            <option [value]="3">{{ 'statusPartiallyPaid' | translate }}</option>
          </select>
        </div>
        <div class="col-md-4">
          <label class="form-label">{{ 'discount' | translate }} ({{ cur.baseCode }})</label>
          <input type="number" class="form-control" formControlName="discountAmount" min="0" />
        </div>
        <div class="col-12">
          <div class="form-hint d-flex align-items-center gap-2">
            <app-icon name="info" style="font-size:15px" />
            <span>{{ 'baseCurrencyNote' | translate }} ({{ cur.baseCode }}) — {{ 'amountsIn' | translate }}</span>
          </div>
        </div>
      </div></div>

      <div class="card shadow-sm mb-3"><div class="card-body">
        <div class="d-flex justify-content-between align-items-center mb-2">
          <h5 class="mb-0">{{ 'items' | translate }}</h5>
          <button type="button" class="btn btn-sm btn-primary" (click)="addItem()">{{ 'addItem' | translate }}</button>
        </div>

        <div formArrayName="items">
          @for (item of items.controls; track $index; let i = $index) {
            <div class="row g-2 mb-2 align-items-end" [formGroupName]="i">
              <div class="col-md-5">
                <label class="form-label">{{ 'product' | translate }}</label>
                <select class="form-select" formControlName="productId" (change)="onProductChange(i)">
                  <option value="">{{ 'selectProduct' | translate }}</option>
                  @for (p of products; track p.id) {
                    <option [value]="p.id">{{ p.name }} ({{ 'stock' | translate }}: {{ p.stockQuantity }})</option>
                  }
                </select>
              </div>
              <div class="col-md-2">
                <label class="form-label">{{ 'quantity' | translate }}</label>
                <input type="number" class="form-control" formControlName="quantity" />
              </div>
              <div class="col-md-2">
                <label class="form-label">{{ 'unitPrice' | translate }} ({{ cur.baseCode }})</label>
                <input type="number" class="form-control" formControlName="unitPrice" min="0" />
              </div>
              <div class="col-md-2">
                <label class="form-label">{{ 'lineTotal' | translate }}</label>
                <input class="form-control" [value]="cur.format(lineTotal(i))" disabled />
              </div>
              <div class="col-md-1">
                <button type="button" class="btn btn-outline-danger w-100" (click)="removeItem(i)" [disabled]="items.length === 1">✕</button>
              </div>
            </div>
          }
        </div>

        <hr />
        <div class="text-end">
          <div>{{ 'subTotal' | translate }}: <strong>{{ cur.format(totals.subTotal) }}</strong></div>
          <div>{{ 'discount' | translate }}: <strong>- {{ cur.format(totals.discount) }}</strong></div>
          <div>{{ 'vat' | translate }}: <strong>{{ cur.format(totals.tax) }}</strong></div>
          <div class="fs-5">{{ 'total' | translate }}: <strong>{{ cur.format(totals.total) }}</strong></div>
        </div>
      </div></div>

      <button class="btn btn-success btn-lg" [disabled]="form.invalid || submitting">
        {{ submitting ? ('creating' | translate) : ('createInvoice' | translate) }}
      </button>
    </form>
  `
})
export class InvoiceCreateComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly erp = inject(ErpService);
  readonly cur = inject(CurrencyService);
  private readonly lang = inject(LanguageService);
  private readonly router = inject(Router);

  customers: Customer[] = [];
  products: Product[] = [];
  error = '';
  submitting = false;
  totals = { subTotal: 0, discount: 0, tax: 0, total: 0 };

  form = this.fb.group({
    customerId: ['', Validators.required],
    status: [2],
    discountAmount: [0, Validators.min(0)],
    items: this.fb.array([]) // filled in ngOnInit
  });

  get items(): FormArray {
    return this.form.get('items') as FormArray;
  }

  ngOnInit(): void {
    this.addItem();
    this.erp.getAllCustomers().subscribe((r) => (this.customers = r.data.items));
    this.erp.getAllProducts().subscribe((r) => (this.products = r.data.items));
    this.form.valueChanges.subscribe(() => this.recalc());
    this.recalc();
  }

  addItem(): void {
    this.items.push(this.fb.group({
      productId: ['', Validators.required],
      quantity: [1, [Validators.required, Validators.min(1)]],
      unitPrice: [0]
    }));
  }

  removeItem(index: number): void {
    this.items.removeAt(index);
  }

  onProductChange(index: number): void {
    const group = this.items.at(index);
    const product = this.products.find((p) => p.id === group.get('productId')?.value);
    if (product) group.get('unitPrice')?.setValue(product.price);
  }

  lineTotal(index: number): number {
    const v = this.items.at(index).value;
    return (Number(v.quantity) || 0) * (Number(v.unitPrice) || 0);
  }

  private recalc(): void {
    const subTotal = this.items.controls.reduce((sum, c) => {
      const v = c.value;
      return sum + (Number(v.quantity) || 0) * (Number(v.unitPrice) || 0);
    }, 0);
    const discount = Number(this.form.get('discountAmount')?.value) || 0;
    const tax = Math.round(Math.max(subTotal - discount, 0) * 0.14 * 100) / 100;
    this.totals = { subTotal, discount, tax, total: Math.max(subTotal - discount, 0) + tax };
  }

  submit(): void {
    this.error = '';
    this.submitting = true;
    const v = this.form.getRawValue();
    this.erp.createInvoice({
      customerId: v.customerId!,
      discountAmount: Number(v.discountAmount) || 0,
      status: Number(v.status),
      items: v.items.map((i: any) => ({
        productId: i.productId!,
        quantity: Number(i.quantity),
        unitPrice: Number(i.unitPrice) || 0
      }))
    }).subscribe({
      next: () => this.router.navigate(['/invoices']),
      error: (e: HttpErrorResponse) => {
        this.submitting = false;
        this.error = e.error?.message ?? this.lang.t('errCreateInvoice');
      }
    });
  }
}
