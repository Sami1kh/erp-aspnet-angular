import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { ErpService } from '../../core/services/erp.service';
import { LanguageService } from '../../core/i18n/language.service';
import { CurrencyService } from '../../core/currency/currency.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { Department, Employee, PagedResult } from '../../core/models/models';

@Component({
  selector: 'app-employees',
  standalone: true,
  imports: [ReactiveFormsModule, TranslatePipe],
  template: `
    <div class="d-flex justify-content-between align-items-center mb-3">
      <h2 class="mb-0">{{ 'employees' | translate }}</h2>
      <button class="btn btn-primary" (click)="showForm = !showForm; error = ''; success = ''">{{ 'newEmployee' | translate }}</button>
    </div>

    @if (error) { <div class="alert alert-danger">{{ error }}</div> }
    @if (success) { <div class="alert alert-success">{{ success }}</div> }

    @if (showForm) {
      <div class="card mb-3 shadow-sm"><div class="card-body">
        <form [formGroup]="form" (ngSubmit)="save()" class="row g-2">
          <div class="col-md-3"><label class="form-label">{{ 'fullName' | translate }} *</label><input class="form-control" formControlName="fullName" /></div>
          <div class="col-md-3"><label class="form-label">{{ 'email' | translate }} *</label><input class="form-control" formControlName="email" /></div>
          <div class="col-md-2"><label class="form-label">{{ 'jobTitle' | translate }} *</label><input class="form-control" formControlName="jobTitle" /></div>
          <div class="col-md-2"><label class="form-label">{{ 'salary' | translate }} ({{ cur.baseCode }})</label><input type="number" class="form-control" formControlName="salary" /></div>
          <div class="col-md-2">
            <label class="form-label">{{ 'department' | translate }} *</label>
            <select class="form-select" formControlName="departmentId">
              <option value="">{{ 'select' | translate }}</option>
              @for (d of departments; track d.id) { <option [value]="d.id">{{ d.name }}</option> }
            </select>
          </div>
          <div class="col-md-12 d-flex gap-2">
            <button class="btn btn-success" [disabled]="form.invalid">{{ 'save' | translate }}</button>
            <button type="button" class="btn btn-secondary" (click)="showForm = false">{{ 'cancel' | translate }}</button>
          </div>
        </form>
      </div></div>
    }

    <div class="card shadow-sm"><div class="card-body">
      <div class="table-responsive">
        <table class="table table-striped align-middle">
          <thead><tr><th>{{ 'name' | translate }}</th><th>{{ 'jobTitle' | translate }}</th><th>{{ 'department' | translate }}</th><th>{{ 'salary' | translate }}</th><th>{{ 'hireDate' | translate }}</th><th></th></tr></thead>
          <tbody>
            @for (e of page?.items ?? []; track e.id) {
              <tr>
                <td>{{ e.fullName }}</td><td>{{ e.jobTitle }}</td><td>{{ e.departmentName }}</td>
                <td>{{ cur.format(e.salary) }}</td><td class="text-muted">{{ lang.date(e.hireDate, 'mediumDate') }}</td>
                <td class="text-end"><button class="btn btn-sm btn-outline-danger" (click)="remove(e)">{{ 'delete' | translate }}</button></td>
              </tr>
            } @empty { <tr><td colspan="6" class="text-center text-muted py-3">{{ 'noEmployees' | translate }}</td></tr> }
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
export class EmployeesComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly erp = inject(ErpService);
  readonly lang = inject(LanguageService);
  readonly cur = inject(CurrencyService);

  page: PagedResult<Employee> | null = null;
  departments: Department[] = [];
  pageNum = 1;
  showForm = false;
  error = '';
  success = '';

  form = this.fb.group({
    fullName: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    jobTitle: ['', Validators.required],
    salary: [0],
    departmentId: ['', Validators.required]
  });

  ngOnInit(): void {
    this.erp.getDepartments().subscribe((r) => (this.departments = r.data));
    this.load();
  }

  load(): void {
    this.erp.getEmployees({ pageNumber: this.pageNum, pageSize: 10 }).subscribe({
      next: (r) => (this.page = r.data),
      error: (e: HttpErrorResponse) => (this.error = e.error?.message ?? this.lang.t('errLoadEmployees'))
    });
  }
  goTo(p: number): void { this.pageNum = p; this.load(); }

  save(): void {
    this.error = '';
    const v = this.form.getRawValue();
    this.erp.createEmployee({
      fullName: v.fullName!, email: v.email!, jobTitle: v.jobTitle!,
      salary: Number(v.salary) || 0, departmentId: v.departmentId!
    }).subscribe({
      next: () => { this.showForm = false; this.success = this.lang.t('saved'); this.form.reset({ fullName: '', email: '', jobTitle: '', salary: 0, departmentId: '' }); this.load(); },
      error: (e: HttpErrorResponse) => (this.error = e.error?.message ?? this.lang.t('errSaveFailed'))
    });
  }

  remove(e: Employee): void {
    if (!confirm(this.lang.t('confirmDelete', { name: e.fullName }))) return;
    this.erp.deleteEmployee(e.id).subscribe({
      next: () => { this.error = ''; this.success = this.lang.t('deleted'); this.load(); },
      error: (err: HttpErrorResponse) => (this.error = err.error?.message ?? this.lang.t('errSaveFailed'))
    });
  }
}
