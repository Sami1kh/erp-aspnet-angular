import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { ErpService } from '../../core/services/erp.service';
import { LanguageService } from '../../core/i18n/language.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { AuthService } from '../../core/services/auth.service';
import { PagedResult, Supplier } from '../../core/models/models';

@Component({
  selector: 'app-suppliers',
  standalone: true,
  imports: [ReactiveFormsModule, TranslatePipe],
  template: `
    <div class="d-flex justify-content-between align-items-center mb-3">
      <h2 class="mb-0">{{ 'suppliers' | translate }}</h2>
      @if (auth.hasAnyRole(['Admin', 'Accountant'])) {
        <button class="btn btn-primary" (click)="startCreate()">{{ 'newSupplier' | translate }}</button>
      }
    </div>

    @if (error) { <div class="alert alert-danger">{{ error }}</div> }
    @if (success) { <div class="alert alert-success">{{ success }}</div> }

    @if (editing) {
      <div class="card mb-3 shadow-sm"><div class="card-body">
        <form [formGroup]="form" (ngSubmit)="save()" class="row g-2">
          <div class="col-md-3"><label class="form-label">{{ 'name' | translate }} *</label><input class="form-control" formControlName="name" /></div>
          <div class="col-md-3"><label class="form-label">{{ 'contactPerson' | translate }}</label><input class="form-control" formControlName="contactPerson" /></div>
          <div class="col-md-3"><label class="form-label">{{ 'email' | translate }}</label><input class="form-control" formControlName="email" /></div>
          <div class="col-md-3"><label class="form-label">{{ 'phone' | translate }}</label><input class="form-control" formControlName="phone" /></div>
          <div class="col-md-12 d-flex gap-2">
            <button class="btn btn-success" [disabled]="form.invalid">{{ 'save' | translate }}</button>
            <button type="button" class="btn btn-secondary" (click)="editing = false">{{ 'cancel' | translate }}</button>
          </div>
        </form>
      </div></div>
    }

    <div class="card shadow-sm"><div class="card-body">
      <div class="table-responsive">
        <table class="table table-striped align-middle">
          <thead><tr><th>{{ 'name' | translate }}</th><th>{{ 'contactPerson' | translate }}</th><th>{{ 'email' | translate }}</th><th>{{ 'phone' | translate }}</th><th></th></tr></thead>
          <tbody>
            @for (s of page?.items ?? []; track s.id) {
              <tr>
                <td>{{ s.name }}</td><td>{{ s.contactPerson }}</td><td>{{ s.email }}</td><td>{{ s.phone }}</td>
                <td class="text-end">
                  @if (auth.hasAnyRole(['Admin', 'Accountant'])) {
                    <button class="btn btn-sm btn-outline-primary me-1" (click)="startEdit(s)">{{ 'edit' | translate }}</button>
                    @if (auth.hasRole('Admin')) { <button class="btn btn-sm btn-outline-danger" (click)="remove(s)">{{ 'delete' | translate }}</button> }
                  }
                </td>
              </tr>
            } @empty { <tr><td colspan="5" class="text-center text-muted py-3">{{ 'noSuppliers' | translate }}</td></tr> }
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
export class SuppliersComponent implements OnInit {
  private readonly erp = inject(ErpService);
  private readonly fb = inject(FormBuilder);
  readonly auth = inject(AuthService);
  readonly lang = inject(LanguageService);

  page: PagedResult<Supplier> | null = null;
  pageNum = 1;
  editing = false;
  error = '';
  success = '';

  form = this.fb.group({
    id: [''], name: ['', Validators.required], contactPerson: [''], email: [''], phone: ['']
  });

  ngOnInit(): void { this.load(); }

  load(): void {
    this.erp.getSuppliers({ pageNumber: this.pageNum, pageSize: 10 }).subscribe({
      next: (r) => (this.page = r.data),
      error: (e: HttpErrorResponse) => (this.error = e.error?.message ?? this.lang.t('errLoadSuppliers'))
    });
  }
  goTo(p: number): void { this.pageNum = p; this.load(); }

  startCreate(): void { this.error = ''; this.success = ''; this.form.reset({ id: '', name: '', contactPerson: '', email: '', phone: '' }); this.editing = true; }
  startEdit(s: Supplier): void {
    this.error = ''; this.success = '';
    this.form.reset({ id: s.id, name: s.name, contactPerson: s.contactPerson ?? '', email: s.email ?? '', phone: s.phone ?? '' });
    this.editing = true;
  }

  save(): void {
    const v = this.form.getRawValue();
    const body = { name: v.name!, contactPerson: v.contactPerson || undefined, email: v.email || undefined, phone: v.phone || undefined };
    const req = v.id ? this.erp.updateSupplier(v.id, { ...body, isActive: true }) : this.erp.createSupplier(body);
    req.subscribe({
      next: () => { this.editing = false; this.error = ''; this.success = this.lang.t('saved'); this.load(); },
      error: (e: HttpErrorResponse) => (this.error = e.error?.message ?? this.lang.t('errSaveFailed'))
    });
  }

  remove(s: Supplier): void {
    if (!confirm(this.lang.t('confirmDelete', { name: s.name }))) return;
    this.erp.deleteSupplier(s.id).subscribe({
      next: () => { this.error = ''; this.success = this.lang.t('deleted'); this.load(); },
      error: (e: HttpErrorResponse) => (this.error = e.error?.message ?? this.lang.t('errSaveFailed'))
    });
  }
}
