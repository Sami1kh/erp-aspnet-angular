import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { ErpService } from '../../core/services/erp.service';
import { LanguageService } from '../../core/i18n/language.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { AuthService } from '../../core/services/auth.service';
import { Customer, PagedResult } from '../../core/models/models';

@Component({
  selector: 'app-customers',
  standalone: true,
  imports: [ReactiveFormsModule, TranslatePipe],
  template: `
    <div class="d-flex justify-content-between align-items-center mb-3">
      <h2 class="mb-0">{{ 'customers' | translate }}</h2>
      @if (auth.hasAnyRole(['Admin', 'Sales'])) {
        <button class="btn btn-primary" (click)="startCreate()">{{ 'newCustomer' | translate }}</button>
      }
    </div>

    @if (error) { <div class="alert alert-danger">{{ error }}</div> }
    @if (success) { <div class="alert alert-success">{{ success }}</div> }

    @if (editing) {
      <div class="card mb-3 shadow-sm"><div class="card-body">
        <form [formGroup]="form" (ngSubmit)="save()" class="row g-2">
          <div class="col-md-3"><label class="form-label">{{ 'name' | translate }} *</label><input class="form-control" formControlName="name" /></div>
          <div class="col-md-3"><label class="form-label">{{ 'email' | translate }}</label><input class="form-control" formControlName="email" /></div>
          <div class="col-md-2"><label class="form-label">{{ 'phone' | translate }} *</label><input class="form-control" formControlName="phone" /></div>
          <div class="col-md-2"><label class="form-label">{{ 'city' | translate }}</label><input class="form-control" formControlName="city" /></div>
          <div class="col-md-2">
            <label class="form-label">{{ 'type' | translate }}</label>
            <select class="form-select" formControlName="type">
              <option [value]="1">{{ 'individual' | translate }}</option>
              <option [value]="2">{{ 'company' | translate }}</option>
            </select>
          </div>
          <div class="col-md-12 d-flex gap-2">
            <button class="btn btn-success" [disabled]="form.invalid">{{ 'save' | translate }}</button>
            <button type="button" class="btn btn-secondary" (click)="editing = false">{{ 'cancel' | translate }}</button>
          </div>
        </form>
      </div></div>
    }

    <div class="card shadow-sm"><div class="card-body">
      <div class="input-group mb-3" style="max-width:380px">
        <input class="form-control" placeholder="{{ 'searchCustomers' | translate }}" [value]="search" (input)="search = $any($event.target).value" (keyup.enter)="load()" />
        <button class="btn btn-outline-primary" (click)="load()">{{ 'search' | translate }}</button>
      </div>
      <div class="table-responsive">
        <table class="table table-striped align-middle">
          <thead><tr><th>{{ 'name' | translate }}</th><th>{{ 'email' | translate }}</th><th>{{ 'phone' | translate }}</th><th>{{ 'city' | translate }}</th><th>{{ 'type' | translate }}</th><th></th></tr></thead>
          <tbody>
            @for (c of page?.items ?? []; track c.id) {
              <tr>
                <td>{{ c.name }}</td><td>{{ c.email }}</td><td>{{ c.phone }}</td><td>{{ c.city }}</td>
                <td>{{ c.type === 2 ? ('company' | translate) : ('individual' | translate) }}</td>
                <td class="text-end">
                  @if (auth.hasAnyRole(['Admin', 'Sales'])) {
                    <button class="btn btn-sm btn-outline-primary me-1" (click)="startEdit(c)">{{ 'edit' | translate }}</button>
                    @if (auth.hasRole('Admin')) { <button class="btn btn-sm btn-outline-danger" (click)="remove(c)">{{ 'delete' | translate }}</button> }
                  }
                </td>
              </tr>
            } @empty { <tr><td colspan="6" class="text-center text-muted py-3">{{ 'noCustomers' | translate }}</td></tr> }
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
export class CustomersComponent implements OnInit {
  private readonly erp = inject(ErpService);
  private readonly fb = inject(FormBuilder);
  readonly auth = inject(AuthService);
  readonly lang = inject(LanguageService);

  page: PagedResult<Customer> | null = null;
  pageNum = 1;
  search = '';
  editing = false;
  error = '';
  success = '';

  form = this.fb.group({
    id: [''], name: ['', Validators.required], email: [''], phone: ['', Validators.required],
    city: [''], type: [1]
  });

  ngOnInit(): void { this.load(); }

  load(): void {
    this.erp.getCustomers({ pageNumber: this.pageNum, pageSize: 10, search: this.search || undefined }).subscribe({
      next: (r) => (this.page = r.data),
      error: (e: HttpErrorResponse) => (this.error = e.error?.message ?? this.lang.t('errLoadCustomers'))
    });
  }
  goTo(p: number): void { this.pageNum = p; this.load(); }

  startCreate(): void { this.error = ''; this.success = ''; this.form.reset({ id: '', name: '', email: '', phone: '', city: '', type: 1 }); this.editing = true; }
  startEdit(c: Customer): void {
    this.error = ''; this.success = '';
    this.form.reset({ id: c.id, name: c.name, email: c.email ?? '', phone: c.phone, city: c.city ?? '', type: c.type });
    this.editing = true;
  }

  save(): void {
    const v = this.form.getRawValue();
    const body = { name: v.name!, email: v.email || undefined, phone: v.phone!, city: v.city || undefined, type: Number(v.type) };
    const req = v.id ? this.erp.updateCustomer(v.id, { ...body, isActive: true }) : this.erp.createCustomer(body);
    req.subscribe({
      next: () => { this.editing = false; this.error = ''; this.success = this.lang.t('saved'); this.load(); },
      error: (e: HttpErrorResponse) => (this.error = e.error?.message ?? this.lang.t('errSaveFailed'))
    });
  }

  remove(c: Customer): void {
    if (!confirm(this.lang.t('confirmDelete', { name: c.name }))) return;
    this.erp.deleteCustomer(c.id).subscribe({
      next: () => { this.error = ''; this.success = this.lang.t('deleted'); this.load(); },
      error: (e: HttpErrorResponse) => (this.error = e.error?.message ?? this.lang.t('errSaveFailed'))
    });
  }
}
