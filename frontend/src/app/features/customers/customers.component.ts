import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { ErpService } from '../../core/services/erp.service';
import { AuthService } from '../../core/services/auth.service';
import { Customer, PagedResult } from '../../core/models/models';

@Component({
  selector: 'app-customers',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <div class="d-flex justify-content-between align-items-center mb-3">
      <h2 class="mb-0">Customers</h2>
      @if (auth.hasAnyRole(['Admin', 'Sales'])) {
        <button class="btn btn-primary" (click)="startCreate()">+ New Customer</button>
      }
    </div>

    @if (error) { <div class="alert alert-danger">{{ error }}</div> }
    @if (success) { <div class="alert alert-success">{{ success }}</div> }

    @if (editing) {
      <div class="card mb-3 shadow-sm"><div class="card-body">
        <form [formGroup]="form" (ngSubmit)="save()" class="row g-2">
          <div class="col-md-3"><label class="form-label">Name *</label><input class="form-control" formControlName="name" /></div>
          <div class="col-md-3"><label class="form-label">Email</label><input class="form-control" formControlName="email" /></div>
          <div class="col-md-2"><label class="form-label">Phone *</label><input class="form-control" formControlName="phone" /></div>
          <div class="col-md-2"><label class="form-label">City</label><input class="form-control" formControlName="city" /></div>
          <div class="col-md-2">
            <label class="form-label">Type</label>
            <select class="form-select" formControlName="type">
              <option [value]="1">Individual</option>
              <option [value]="2">Company</option>
            </select>
          </div>
          <div class="col-md-12 d-flex gap-2">
            <button class="btn btn-success" [disabled]="form.invalid">Save</button>
            <button type="button" class="btn btn-secondary" (click)="editing = false">Cancel</button>
          </div>
        </form>
      </div></div>
    }

    <div class="card shadow-sm"><div class="card-body">
      <div class="input-group mb-3" style="max-width:380px">
        <input class="form-control" placeholder="Search by name or phone..." [value]="search" (input)="search = $any($event.target).value" (keyup.enter)="load()" />
        <button class="btn btn-outline-primary" (click)="load()">Search</button>
      </div>
      <div class="table-responsive">
        <table class="table table-striped align-middle">
          <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>City</th><th>Type</th><th></th></tr></thead>
          <tbody>
            @for (c of page?.items ?? []; track c.id) {
              <tr>
                <td>{{ c.name }}</td><td>{{ c.email }}</td><td>{{ c.phone }}</td><td>{{ c.city }}</td>
                <td>{{ c.type === 2 ? 'Company' : 'Individual' }}</td>
                <td class="text-end">
                  @if (auth.hasAnyRole(['Admin', 'Sales'])) {
                    <button class="btn btn-sm btn-outline-primary me-1" (click)="startEdit(c)">Edit</button>
                    @if (auth.hasRole('Admin')) { <button class="btn btn-sm btn-outline-danger" (click)="remove(c)">Delete</button> }
                  }
                </td>
              </tr>
            } @empty { <tr><td colspan="6" class="text-center text-muted py-3">No customers found</td></tr> }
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
export class CustomersComponent implements OnInit {
  private readonly erp = inject(ErpService);
  private readonly fb = inject(FormBuilder);
  readonly auth = inject(AuthService);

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
      error: (e: HttpErrorResponse) => (this.error = e.error?.message ?? 'Failed to load customers')
    });
  }
  goTo(p: number): void { this.pageNum = p; this.load(); }

  startCreate(): void { this.form.reset({ id: '', name: '', email: '', phone: '', city: '', type: 1 }); this.editing = true; }
  startEdit(c: Customer): void {
    this.form.reset({ id: c.id, name: c.name, email: c.email ?? '', phone: c.phone, city: c.city ?? '', type: c.type });
    this.editing = true;
  }

  save(): void {
    const v = this.form.getRawValue();
    const body = { name: v.name!, email: v.email || undefined, phone: v.phone!, city: v.city || undefined, type: Number(v.type) };
    const req = v.id ? this.erp.updateCustomer(v.id, { ...body, isActive: true }) : this.erp.createCustomer(body);
    req.subscribe({
      next: () => { this.editing = false; this.success = 'Customer saved.'; this.load(); },
      error: (e: HttpErrorResponse) => (this.error = e.error?.message ?? 'Save failed')
    });
  }

  remove(c: Customer): void {
    if (!confirm(`Delete customer "${c.name}"?`)) return;
    this.erp.deleteCustomer(c.id).subscribe({ next: () => this.load() });
  }
}
