import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ApiResponse, Category, CreatePurchaseOrder, CreateSalesInvoice, Customer,
  DashboardStats, Department, Employee, PagedResult, Product,
  PurchaseOrder, SalesInvoice, Supplier
} from '../models/models';

export interface PageQuery {
  pageNumber?: number;
  pageSize?: number;
  search?: string;
  sortBy?: string;
  sortDirection?: string;
}

/**
 * Single typed client for the ERP API. Every method returns the API's
 * ApiResponse<T> envelope; components unwrap `.data`.
 */
@Injectable({ providedIn: 'root' })
export class ErpService {
  private readonly http = inject(HttpClient);
  private readonly base = environment.apiUrl;

  private params(query: PageQuery, extra?: Record<string, string | number | undefined>): HttpParams {
    let p = new HttpParams()
      .set('pageNumber', query.pageNumber ?? 1)
      .set('pageSize', query.pageSize ?? 10);
    if (query.search) p = p.set('search', query.search);
    if (query.sortBy) p = p.set('sortBy', query.sortBy);
    if (query.sortDirection) p = p.set('sortDirection', query.sortDirection);
    for (const [k, v] of Object.entries(extra ?? {})) {
      if (v !== undefined && v !== '') p = p.set(k, v);
    }
    return p;
  }

  // ---- Dashboard ----
  getDashboardStats(): Observable<ApiResponse<DashboardStats>> {
    return this.http.get<ApiResponse<DashboardStats>>(`${this.base}/dashboard/stats`);
  }

  // ---- Products ----
  getProducts(query: PageQuery, categoryId?: string): Observable<ApiResponse<PagedResult<Product>>> {
    return this.http.get<ApiResponse<PagedResult<Product>>>(`${this.base}/products`, { params: this.params(query, { categoryId }) });
  }
  getAllProducts(): Observable<ApiResponse<PagedResult<Product>>> {
    return this.getProducts({ pageNumber: 1, pageSize: 100 });
  }
  createProduct(body: Partial<Product>): Observable<ApiResponse<Product>> {
    return this.http.post<ApiResponse<Product>>(`${this.base}/products`, body);
  }
  updateProduct(id: string, body: Partial<Product>): Observable<ApiResponse<Product>> {
    return this.http.put<ApiResponse<Product>>(`${this.base}/products/${id}`, body);
  }
  deleteProduct(id: string): Observable<ApiResponse<unknown>> {
    return this.http.delete<ApiResponse<unknown>>(`${this.base}/products/${id}`);
  }
  adjustStock(id: string, quantityDelta: number): Observable<ApiResponse<Product>> {
    return this.http.post<ApiResponse<Product>>(`${this.base}/products/${id}/stock`, { quantityDelta });
  }

  // ---- Categories ----
  getCategories(query: PageQuery): Observable<ApiResponse<PagedResult<Category>>> {
    return this.http.get<ApiResponse<PagedResult<Category>>>(`${this.base}/categories`, { params: this.params(query) });
  }
  getAllCategories(): Observable<ApiResponse<PagedResult<Category>>> {
    return this.getCategories({ pageNumber: 1, pageSize: 100 });
  }
  createCategory(body: Partial<Category>): Observable<ApiResponse<Category>> {
    return this.http.post<ApiResponse<Category>>(`${this.base}/categories`, body);
  }
  updateCategory(id: string, body: Partial<Category>): Observable<ApiResponse<Category>> {
    return this.http.put<ApiResponse<Category>>(`${this.base}/categories/${id}`, body);
  }
  deleteCategory(id: string): Observable<ApiResponse<unknown>> {
    return this.http.delete<ApiResponse<unknown>>(`${this.base}/categories/${id}`);
  }

  // ---- Customers ----
  getCustomers(query: PageQuery): Observable<ApiResponse<PagedResult<Customer>>> {
    return this.http.get<ApiResponse<PagedResult<Customer>>>(`${this.base}/customers`, { params: this.params(query) });
  }
  getAllCustomers(): Observable<ApiResponse<PagedResult<Customer>>> {
    return this.getCustomers({ pageNumber: 1, pageSize: 100 });
  }
  createCustomer(body: Partial<Customer>): Observable<ApiResponse<Customer>> {
    return this.http.post<ApiResponse<Customer>>(`${this.base}/customers`, body);
  }
  updateCustomer(id: string, body: Partial<Customer>): Observable<ApiResponse<Customer>> {
    return this.http.put<ApiResponse<Customer>>(`${this.base}/customers/${id}`, body);
  }
  deleteCustomer(id: string): Observable<ApiResponse<unknown>> {
    return this.http.delete<ApiResponse<unknown>>(`${this.base}/customers/${id}`);
  }

  // ---- Suppliers ----
  getSuppliers(query: PageQuery): Observable<ApiResponse<PagedResult<Supplier>>> {
    return this.http.get<ApiResponse<PagedResult<Supplier>>>(`${this.base}/suppliers`, { params: this.params(query) });
  }
  getAllSuppliers(): Observable<ApiResponse<PagedResult<Supplier>>> {
    return this.getSuppliers({ pageNumber: 1, pageSize: 100 });
  }
  createSupplier(body: Partial<Supplier>): Observable<ApiResponse<Supplier>> {
    return this.http.post<ApiResponse<Supplier>>(`${this.base}/suppliers`, body);
  }
  updateSupplier(id: string, body: Partial<Supplier>): Observable<ApiResponse<Supplier>> {
    return this.http.put<ApiResponse<Supplier>>(`${this.base}/suppliers/${id}`, body);
  }
  deleteSupplier(id: string): Observable<ApiResponse<unknown>> {
    return this.http.delete<ApiResponse<unknown>>(`${this.base}/suppliers/${id}`);
  }

  // ---- Sales invoices ----
  getInvoices(query: PageQuery, status?: number): Observable<ApiResponse<PagedResult<SalesInvoice>>> {
    return this.http.get<ApiResponse<PagedResult<SalesInvoice>>>(`${this.base}/salesinvoices`, { params: this.params(query, { status }) });
  }
  createInvoice(body: CreateSalesInvoice): Observable<ApiResponse<SalesInvoice>> {
    return this.http.post<ApiResponse<SalesInvoice>>(`${this.base}/salesinvoices`, body);
  }
  cancelInvoice(id: string): Observable<ApiResponse<SalesInvoice>> {
    return this.http.post<ApiResponse<SalesInvoice>>(`${this.base}/salesinvoices/${id}/cancel`, {});
  }

  // ---- Purchases ----
  getPurchases(query: PageQuery): Observable<ApiResponse<PagedResult<PurchaseOrder>>> {
    return this.http.get<ApiResponse<PagedResult<PurchaseOrder>>>(`${this.base}/purchases`, { params: this.params(query) });
  }
  createPurchase(body: CreatePurchaseOrder): Observable<ApiResponse<PurchaseOrder>> {
    return this.http.post<ApiResponse<PurchaseOrder>>(`${this.base}/purchases`, body);
  }
  receivePurchase(id: string): Observable<ApiResponse<PurchaseOrder>> {
    return this.http.post<ApiResponse<PurchaseOrder>>(`${this.base}/purchases/${id}/receive`, {});
  }

  // ---- HR ----
  getDepartments(): Observable<ApiResponse<Department[]>> {
    return this.http.get<ApiResponse<Department[]>>(`${this.base}/departments`);
  }
  createDepartment(body: Partial<Department>): Observable<ApiResponse<Department>> {
    return this.http.post<ApiResponse<Department>>(`${this.base}/departments`, body);
  }
  getEmployees(query: PageQuery): Observable<ApiResponse<PagedResult<Employee>>> {
    return this.http.get<ApiResponse<PagedResult<Employee>>>(`${this.base}/employees`, { params: this.params(query) });
  }
  createEmployee(body: Partial<Employee>): Observable<ApiResponse<Employee>> {
    return this.http.post<ApiResponse<Employee>>(`${this.base}/employees`, body);
  }
  deleteEmployee(id: string): Observable<ApiResponse<unknown>> {
    return this.http.delete<ApiResponse<unknown>>(`${this.base}/employees/${id}`);
  }
}
