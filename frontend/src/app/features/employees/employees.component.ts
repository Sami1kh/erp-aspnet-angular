import { Component, OnInit, inject } from '@angular/core';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { ErpService } from '../../core/services/erp.service';
import { Department, Employee, PagedResult } from '../../core/models/models';

@Component({
  selector: 'app-employees',
  standalone: true,
  imports: [ReactiveFormsModule, CurrencyPipe, DatePipe],
  template: `
    <div class="d-flex justify-content-between align-items-center mb-3">
      <h2 class="mb-0">Employees</h2>
      <button class="btn btn-primary" (click)="showForm = !showForm">+ New Employee</button>
    </div>

    @if (error) { <div class="alert alert-danger">{{ error }}</div> }
    @if (success) { <div class="alert alert-success">{{ success }}</div> }

    @if (showForm) {
      <div class="card mb-3 shadow-sm"><div class="card-body">
        <form [formGroup]="form" (ngSubmit)="save()" class="row g-2">
          <div class="col-md-3"><label class="form-label">Full Name *</label><input class="form-control" formControlName="fullName" /></div>
          <div class="col-md-3"><label class="form-label">Email *</label><input class="form-control" formControlName="email" /></div>
          <div class="col-md-2"><label class="form-label">Job Title *</label><input class="form-control" formControlName="jobTitle" /></div>
          <div class="col-md-2"><label class="form-label">Salary</label><input type="number" class="form-control" formControlName="salary" /></div>
          <div class="col-md-2">
            <label class="form-label">Department *</label>
            <select class="form-select" formControlName="departmentId">
              <option value="">-- select --</option>
              @for (d of departments; track d.id) { <option [value]="d.id">{{ d.name }}</option> }
            </select>
          </div>
          <div class="col-md-12 d-flex gap-2">
            <button class="btn btn-success" [disabled]="form.invalid">Save</button>
            <button type="button" class="btn btn-secondary" (click)="showForm = false">Cancel</button>
          </div>
        </form>
      </div></div>
    }

    <div class="card shadow-sm"><div class="card-body">
      <div class="table-responsive">
        <table class="table table-striped align-middle">
          <thead><tr><th>Name</th><th>Job Title</th><th>Department</th><th>Salary</th><th>Hire Date</th><th></th></tr></thead>
          <tbody>
            @for (e of page?.items ?? []; track e.id) {
              <tr>
                <td>{{ e.fullName }}</td><td>{{ e.jobTitle }}</td><td>{{ e.departmentName }}</td>
                <td>{{ e.salary | currency:'EGP' }}</td><td>{{ e.hireDate | date:'mediumDate' }}</td>
                <td class="text-end"><button class="btn btn-sm btn-outline-danger" (click)="remove(e)">Delete</button></td>
              </tr>
            } @empty { <tr><td colspan="6" class="text-center text-muted py-3">No employees</td></tr> }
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
export class EmployeesComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly erp = inject(ErpService);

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
      error: (e: HttpErrorResponse) => (this.error = e.error?.message ?? 'Failed to load employees')
    });
  }
  goTo(p: number): void { this.pageNum = p; this.load(); }

  save(): void {
    const v = this.form.getRawValue();
    this.erp.createEmployee({
      fullName: v.fullName!, email: v.email!, jobTitle: v.jobTitle!,
      salary: Number(v.salary) || 0, departmentId: v.departmentId!
    }).subscribe({
      next: () => { this.showForm = false; this.success = 'Employee created.'; this.load(); },
      error: (e: HttpErrorResponse) => (this.error = e.error?.message ?? 'Save failed')
    });
  }

  remove(e: Employee): void {
    if (!confirm(`Delete employee "${e.fullName}"?`)) return;
    this.erp.deleteEmployee(e.id).subscribe({ next: () => this.load() });
  }
}
