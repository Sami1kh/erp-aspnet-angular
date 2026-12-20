import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { ErpService } from '../../core/services/erp.service';
import { LanguageService } from '../../core/i18n/language.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { AuthService } from '../../core/services/auth.service';
import { Category, PagedResult } from '../../core/models/models';

@Component({
  selector: 'app-categories',
  standalone: true,
  imports: [ReactiveFormsModule, TranslatePipe],
  template: `
    <div class="d-flex justify-content-between align-items-center mb-3">
      <h2 class="mb-0">{{ 'categories' | translate }}</h2>
      @if (auth.hasAnyRole(['Admin', 'Accountant'])) {
        <button class="btn btn-primary" (click)="startCreate()">{{ 'newCategory' | translate }}</button>
      }
    </div>

    @if (error) { <div class="alert alert-danger">{{ error }}</div> }
    @if (success) { <div class="alert alert-success">{{ success }}</div> }

    @if (editing) {
      <div class="card mb-3 shadow-sm"><div class="card-body">
        <form [formGroup]="form" (ngSubmit)="save()" class="row g-2">
          <div class="col-md-4"><label class="form-label">{{ 'name' | translate }} *</label><input class="form-control" formControlName="name" /></div>
          <div class="col-md-5"><label class="form-label">{{ 'description' | translate }}</label><input class="form-control" formControlName="description" /></div>
          <div class="col-md-3 d-flex align-items-end gap-2">
            <button class="btn btn-success" [disabled]="form.invalid">{{ 'save' | translate }}</button>
            <button type="button" class="btn btn-secondary" (click)="editing = false">{{ 'cancel' | translate }}</button>
          </div>
        </form>
      </div></div>
    }

    <div class="card shadow-sm"><div class="card-body">
      <div class="table-responsive">
        <table class="table table-striped align-middle">
          <thead><tr><th>{{ 'name' | translate }}</th><th>{{ 'description' | translate }}</th><th></th></tr></thead>
          <tbody>
            @for (c of page?.items ?? []; track c.id) {
              <tr>
                <td>{{ c.name }}</td><td>{{ c.description }}</td>
                <td class="text-end">
                  @if (auth.hasAnyRole(['Admin', 'Accountant'])) {
                    <button class="btn btn-sm btn-outline-primary me-1" (click)="startEdit(c)">{{ 'edit' | translate }}</button>
                    @if (auth.hasRole('Admin')) { <button class="btn btn-sm btn-outline-danger" (click)="remove(c)">{{ 'delete' | translate }}</button> }
                  }
                </td>
              </tr>
            } @empty { <tr><td colspan="3" class="text-center text-muted py-3">{{ 'noCategories' | translate }}</td></tr> }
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
export class CategoriesComponent implements OnInit {
  private readonly erp = inject(ErpService);
  private readonly fb = inject(FormBuilder);
  readonly auth = inject(AuthService);
  readonly lang = inject(LanguageService);

  page: PagedResult<Category> | null = null;
  pageNum = 1;
  editing = false;
  error = '';
  success = '';

  form = this.fb.group({ id: [''], name: ['', Validators.required], description: [''] });

  ngOnInit(): void { this.load(); }

  load(): void {
    this.erp.getCategories({ pageNumber: this.pageNum, pageSize: 10 }).subscribe({
      next: (r) => (this.page = r.data),
      error: (e: HttpErrorResponse) => (this.error = e.error?.message ?? this.lang.t('errLoadCategories'))
    });
  }
  goTo(p: number): void { this.pageNum = p; this.load(); }

  startCreate(): void { this.error = ''; this.success = ''; this.form.reset({ id: '', name: '', description: '' }); this.editing = true; }
  startEdit(c: Category): void { this.error = ''; this.success = ''; this.form.reset({ id: c.id, name: c.name, description: c.description ?? '' }); this.editing = true; }

  save(): void {
    const v = this.form.getRawValue();
    const body = { name: v.name!, description: v.description || undefined };
    const req = v.id ? this.erp.updateCategory(v.id, body) : this.erp.createCategory(body);
    req.subscribe({
      next: () => { this.editing = false; this.error = ''; this.success = this.lang.t('saved'); this.load(); },
      error: (e: HttpErrorResponse) => (this.error = e.error?.message ?? this.lang.t('errSaveFailed'))
    });
  }

  remove(c: Category): void {
    if (!confirm(this.lang.t('confirmDelete', { name: c.name }))) return;
    this.erp.deleteCategory(c.id).subscribe({
      next: () => { this.error = ''; this.success = this.lang.t('deleted'); this.load(); },
      error: (e: HttpErrorResponse) => (this.error = e.error?.message ?? this.lang.t('errSaveFailed'))
    });
  }
}
