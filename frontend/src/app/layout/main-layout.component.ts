import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/services/auth.service';

/**
 * Authenticated shell: sidebar navigation + header.
 * Menu items are hidden when the user's role cannot use them,
 * mirroring the API's [Authorize(Roles=...)] rules (defense in depth:
 * the API still enforces them server-side).
 */
@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="d-flex" style="min-height:100vh">
      <aside class="sidebar text-white p-3">
        <h4 class="mb-1">ERP System</h4>
        <p class="small text-white-50 mb-4">ASP.NET Core + Angular</p>
        <nav class="nav flex-column gap-1">
          <a class="nav-link" routerLink="/dashboard" routerLinkActive="active">Dashboard</a>
          <a class="nav-link" routerLink="/products" routerLinkActive="active">Products</a>
          <a class="nav-link" routerLink="/categories" routerLinkActive="active">Categories</a>
          <a class="nav-link" routerLink="/customers" routerLinkActive="active">Customers</a>
          <a class="nav-link" routerLink="/suppliers" routerLinkActive="active">Suppliers</a>
          <a class="nav-link" routerLink="/invoices" routerLinkActive="active">Sales Invoices</a>
          @if (auth.hasAnyRole(['Admin', 'Accountant'])) {
            <a class="nav-link" routerLink="/purchases" routerLinkActive="active">Purchases</a>
          }
          @if (auth.hasAnyRole(['Admin', 'HR'])) {
            <a class="nav-link" routerLink="/employees" routerLinkActive="active">Employees</a>
          }
        </nav>
      </aside>

      <div class="flex-grow-1">
        <header class="d-flex justify-content-between align-items-center bg-white border-bottom px-4 py-3">
          <div>
            <strong>{{ auth.currentUser()?.fullName }}</strong>
            <span class="text-muted ms-2">{{ auth.currentUser()?.email }}</span>
            @for (role of auth.currentUser()?.roles ?? []; track role) {
              <span class="badge bg-primary ms-1">{{ role }}</span>
            }
          </div>
          <button class="btn btn-outline-danger btn-sm" (click)="logout()">Logout</button>
        </header>
        <main class="p-4">
          <router-outlet />
        </main>
      </div>
    </div>
  `,
  styles: [`
    .sidebar { width: 230px; flex-shrink: 0; background: #14304d; }
    .sidebar .nav-link { color: #dbe7f3; border-radius: 6px; padding: 8px 12px; }
    .sidebar .nav-link:hover { background: rgba(255,255,255,.12); color: #fff; }
    .sidebar .nav-link.active { background: #0d6efd; color: #fff; }
  `]
})
export class MainLayoutComponent {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}
