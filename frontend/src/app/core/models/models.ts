// DTO interfaces mirroring the ASP.NET API contracts exactly
// (see ERP/src/ERP.Application/DTOs). Enums arrive as numbers.

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  errors?: string[] | null;
}

export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

export interface AuthResponse {
  accessToken: string;
  expiresAtUtc: string;
  userId: string;
  fullName: string;
  userName: string;
  email: string;
  roles: string[];
}

export interface Category {
  id: string;
  name: string;
  description?: string | null;
}

export interface Product {
  id: string;
  name: string;
  sku: string;
  description?: string | null;
  price: number;
  costPrice: number;
  stockQuantity: number;
  reorderLevel: number;
  isLowStock: boolean;
  isActive: boolean;
  categoryId: string;
  categoryName?: string | null;
  supplierId?: string | null;
  supplierName?: string | null;
}

export interface Customer {
  id: string;
  name: string;
  email?: string | null;
  phone: string;
  address?: string | null;
  city?: string | null;
  type: number; // 1 Individual, 2 Company
  isActive: boolean;
}

export interface Supplier {
  id: string;
  name: string;
  contactPerson?: string | null;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  isActive: boolean;
}

export interface InvoiceItem {
  productId: string;
  productName?: string | null;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface SalesInvoice {
  id: string;
  invoiceNumber: string;
  customerId: string;
  customerName?: string | null;
  invoiceDate: string;
  status: number; // 1 Draft, 2 Paid, 3 PartiallyPaid, 4 Cancelled
  subTotal: number;
  discountAmount: number;
  taxRate: number;
  taxAmount: number;
  total: number;
  notes?: string | null;
  items: InvoiceItem[];
}

export interface CreateInvoiceItem {
  productId: string;
  quantity: number;
  unitPrice: number;
}

export interface CreateSalesInvoice {
  customerId: string;
  discountAmount: number;
  status: number;
  notes?: string | null;
  items: CreateInvoiceItem[];
}

export interface PurchaseItem {
  productId: string;
  productName?: string | null;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface PurchaseOrder {
  id: string;
  orderNumber: string;
  supplierId: string;
  supplierName?: string | null;
  orderDate: string;
  status: number; // 1 Pending, 2 Received, 3 Cancelled
  total: number;
  notes?: string | null;
  items: PurchaseItem[];
}

export interface CreatePurchaseOrder {
  supplierId: string;
  status: number;
  notes?: string | null;
  items: CreateInvoiceItem[];
}

export interface Department {
  id: string;
  name: string;
  description?: string | null;
}

export interface Employee {
  id: string;
  fullName: string;
  email: string;
  phone?: string | null;
  jobTitle: string;
  salary: number;
  hireDate: string;
  isActive: boolean;
  departmentId: string;
  departmentName?: string | null;
}

export interface DashboardStats {
  totalCustomers: number;
  totalProducts: number;
  lowStockProducts: number;
  totalSuppliers: number;
  totalEmployees: number;
  invoicesThisMonth: number;
  revenueThisMonth: number;
  invoicesToday: number;
  revenueToday: number;
  pendingPurchases: number;
  recentInvoices: SalesInvoice[];
}
