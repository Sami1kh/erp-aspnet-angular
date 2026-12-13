import { Routes } from '@angular/router';
import { authGuard, roleGuard } from './core/guards/auth.guard';
import { MainLayoutComponent } from './layout/main-layout.component';
import { LoginComponent } from './features/auth/login.component';
import { DashboardComponent } from './features/dashboard/dashboard.component';
import { ProductsComponent } from './features/products/products.component';
import { CategoriesComponent } from './features/categories/categories.component';
import { CustomersComponent } from './features/customers/customers.component';
import { SuppliersComponent } from './features/suppliers/suppliers.component';
import { InvoicesComponent } from './features/invoices/invoices.component';
import { InvoiceCreateComponent } from './features/invoices/invoice-create.component';
import { PurchasesComponent } from './features/purchases/purchases.component';
import { EmployeesComponent } from './features/employees/employees.component';

export const routes: Routes = [
  { path: 'login', component: LoginComponent },

  {
    path: '',
    component: MainLayoutComponent,
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', component: DashboardComponent },
      { path: 'products', component: ProductsComponent },
      { path: 'categories', component: CategoriesComponent },
      { path: 'customers', component: CustomersComponent },
      { path: 'suppliers', component: SuppliersComponent },
      { path: 'invoices', component: InvoicesComponent },
      {
        path: 'invoices/new',
        component: InvoiceCreateComponent,
        data: { roles: ['Admin', 'Sales'] },
        canActivate: [roleGuard]
      },
      {
        path: 'purchases',
        component: PurchasesComponent,
        data: { roles: ['Admin', 'Accountant'] },
        canActivate: [roleGuard]
      },
      {
        path: 'employees',
        component: EmployeesComponent,
        data: { roles: ['Admin', 'HR'] },
        canActivate: [roleGuard]
      }
    ]
  },

  { path: '**', redirectTo: '' }
];
