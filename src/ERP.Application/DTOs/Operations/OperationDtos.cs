using ERP.Domain.Enums;

namespace ERP.Application.DTOs.Operations;

// ---------- Sales invoice ----------
public class CreateSalesInvoiceDto
{
    public Guid CustomerId { get; set; }
    public decimal DiscountAmount { get; set; }
    public InvoiceStatus Status { get; set; } = InvoiceStatus.Paid;
    public string? Notes { get; set; }
    public List<CreateInvoiceItemDto> Items { get; set; } = new();
}

public class CreateInvoiceItemDto
{
    public Guid ProductId { get; set; }
    public int Quantity { get; set; }

    /// <summary>Leave 0 to use the product's current selling price.</summary>
    public decimal UnitPrice { get; set; }
}

public class InvoiceItemDto
{
    public Guid ProductId { get; set; }
    public string? ProductName { get; set; }
    public int Quantity { get; set; }
    public decimal UnitPrice { get; set; }
    public decimal LineTotal { get; set; }
}

public class SalesInvoiceDto
{
    public Guid Id { get; set; }
    public string InvoiceNumber { get; set; } = string.Empty;
    public Guid CustomerId { get; set; }
    public string? CustomerName { get; set; }
    public DateTime InvoiceDate { get; set; }
    public InvoiceStatus Status { get; set; }
    public decimal SubTotal { get; set; }
    public decimal DiscountAmount { get; set; }
    public decimal TaxRate { get; set; }
    public decimal TaxAmount { get; set; }
    public decimal Total { get; set; }
    public string? Notes { get; set; }
    public List<InvoiceItemDto> Items { get; set; } = new();
}

// ---------- Purchase order ----------
public class CreatePurchaseOrderDto
{
    public Guid SupplierId { get; set; }
    public PurchaseStatus Status { get; set; } = PurchaseStatus.Pending;
    public string? Notes { get; set; }
    public List<CreateInvoiceItemDto> Items { get; set; } = new();
}

public class PurchaseItemDto
{
    public Guid ProductId { get; set; }
    public string? ProductName { get; set; }
    public int Quantity { get; set; }
    public decimal UnitPrice { get; set; }
    public decimal LineTotal { get; set; }
}

public class PurchaseOrderDto
{
    public Guid Id { get; set; }
    public string OrderNumber { get; set; } = string.Empty;
    public Guid SupplierId { get; set; }
    public string? SupplierName { get; set; }
    public DateTime OrderDate { get; set; }
    public PurchaseStatus Status { get; set; }
    public decimal Total { get; set; }
    public string? Notes { get; set; }
    public List<PurchaseItemDto> Items { get; set; } = new();
}

// ---------- HR ----------
public class DepartmentDto
{
    public Guid Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
}

public class CreateDepartmentDto
{
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
}

public class EmployeeDto
{
    public Guid Id { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string? Phone { get; set; }
    public string JobTitle { get; set; } = string.Empty;
    public decimal Salary { get; set; }
    public DateTime HireDate { get; set; }
    public bool IsActive { get; set; }
    public Guid DepartmentId { get; set; }
    public string? DepartmentName { get; set; }
}

public class CreateEmployeeDto
{
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string? Phone { get; set; }
    public string JobTitle { get; set; } = string.Empty;
    public decimal Salary { get; set; }
    public DateTime HireDate { get; set; } = DateTime.UtcNow;
    public Guid DepartmentId { get; set; }
}

public class UpdateEmployeeDto
{
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string? Phone { get; set; }
    public string JobTitle { get; set; } = string.Empty;
    public decimal Salary { get; set; }
    public DateTime HireDate { get; set; }
    public bool IsActive { get; set; } = true;
    public Guid DepartmentId { get; set; }
}

// ---------- Dashboard ----------
public class DashboardStatsDto
{
    public int TotalCustomers { get; set; }
    public int TotalProducts { get; set; }
    public int LowStockProducts { get; set; }
    public int TotalSuppliers { get; set; }
    public int TotalEmployees { get; set; }
    public int InvoicesThisMonth { get; set; }
    public decimal RevenueThisMonth { get; set; }
    public int InvoicesToday { get; set; }
    public decimal RevenueToday { get; set; }
    public int PendingPurchases { get; set; }
    public List<SalesInvoiceDto> RecentInvoices { get; set; } = new();
}
