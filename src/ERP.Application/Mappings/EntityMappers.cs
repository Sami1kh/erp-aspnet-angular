using ERP.Application.DTOs.Catalog;
using ERP.Application.DTOs.Crm;
using ERP.Application.DTOs.Operations;
using ERP.Domain.Entities;

namespace ERP.Application.Mappings;

/// <summary>
/// Hand-written Entity &lt;-&gt; DTO mapping.
/// Deliberately no AutoMapper dependency: explicit mapping is compile-time
/// checked, has zero runtime reflection cost and no extra NuGet risk.
/// Each entity gets ToDto() / ToEntity() / UpdateFrom(dto) extensions.
/// </summary>
public static class CategoryMapper
{
    public static CategoryDto ToDto(this Category e) => new()
    {
        Id = e.Id, Name = e.Name, Description = e.Description
    };

    public static Category ToEntity(this CreateCategoryDto dto) => new()
    {
        Name = dto.Name, Description = dto.Description
    };

    public static void UpdateFrom(this Category e, UpdateCategoryDto dto)
    {
        e.Name = dto.Name;
        e.Description = dto.Description;
    }
}

public static class ProductMapper
{
    public static ProductDto ToDto(this Product e) => new()
    {
        Id = e.Id,
        Name = e.Name,
        SKU = e.SKU,
        Description = e.Description,
        Price = e.Price,
        CostPrice = e.CostPrice,
        StockQuantity = e.StockQuantity,
        ReorderLevel = e.ReorderLevel,
        IsLowStock = e.IsLowStock,
        IsActive = e.IsActive,
        CategoryId = e.CategoryId,
        CategoryName = e.Category?.Name,
        SupplierId = e.SupplierId,
        SupplierName = e.Supplier?.Name
    };

    public static Product ToEntity(this CreateProductDto dto) => new()
    {
        Name = dto.Name,
        SKU = dto.SKU,
        Description = dto.Description,
        Price = dto.Price,
        CostPrice = dto.CostPrice,
        StockQuantity = dto.StockQuantity,
        ReorderLevel = dto.ReorderLevel,
        CategoryId = dto.CategoryId,
        SupplierId = dto.SupplierId
    };

    public static void UpdateFrom(this Product e, UpdateProductDto dto)
    {
        e.Name = dto.Name;
        e.SKU = dto.SKU;
        e.Description = dto.Description;
        e.Price = dto.Price;
        e.CostPrice = dto.CostPrice;
        e.StockQuantity = dto.StockQuantity;
        e.ReorderLevel = dto.ReorderLevel;
        e.IsActive = dto.IsActive;
        e.CategoryId = dto.CategoryId;
        e.SupplierId = dto.SupplierId;
    }
}

public static class CustomerMapper
{
    public static CustomerDto ToDto(this Customer e) => new()
    {
        Id = e.Id, Name = e.Name, Email = e.Email, Phone = e.Phone,
        Address = e.Address, City = e.City, Type = e.Type, IsActive = e.IsActive
    };

    public static Customer ToEntity(this CreateCustomerDto dto) => new()
    {
        Name = dto.Name, Email = dto.Email, Phone = dto.Phone,
        Address = dto.Address, City = dto.City, Type = dto.Type
    };

    public static void UpdateFrom(this Customer e, UpdateCustomerDto dto)
    {
        e.Name = dto.Name; e.Email = dto.Email; e.Phone = dto.Phone;
        e.Address = dto.Address; e.City = dto.City; e.Type = dto.Type; e.IsActive = dto.IsActive;
    }
}

public static class SupplierMapper
{
    public static SupplierDto ToDto(this Supplier e) => new()
    {
        Id = e.Id, Name = e.Name, ContactPerson = e.ContactPerson,
        Email = e.Email, Phone = e.Phone, Address = e.Address, IsActive = e.IsActive
    };

    public static Supplier ToEntity(this CreateSupplierDto dto) => new()
    {
        Name = dto.Name, ContactPerson = dto.ContactPerson,
        Email = dto.Email, Phone = dto.Phone, Address = dto.Address
    };

    public static void UpdateFrom(this Supplier e, UpdateSupplierDto dto)
    {
        e.Name = dto.Name; e.ContactPerson = dto.ContactPerson;
        e.Email = dto.Email; e.Phone = dto.Phone; e.Address = dto.Address; e.IsActive = dto.IsActive;
    }
}

public static class SalesInvoiceMapper
{
    public static InvoiceItemDto ToDto(this InvoiceItem e) => new()
    {
        ProductId = e.ProductId,
        ProductName = e.Product?.Name,
        Quantity = e.Quantity,
        UnitPrice = e.UnitPrice,
        LineTotal = e.LineTotal
    };

    public static SalesInvoiceDto ToDto(this SalesInvoice e) => new()
    {
        Id = e.Id,
        InvoiceNumber = e.InvoiceNumber,
        CustomerId = e.CustomerId,
        CustomerName = e.Customer?.Name,
        InvoiceDate = e.InvoiceDate,
        Status = e.Status,
        SubTotal = e.SubTotal,
        DiscountAmount = e.DiscountAmount,
        TaxRate = e.TaxRate,
        TaxAmount = e.TaxAmount,
        Total = e.Total,
        Notes = e.Notes,
        Items = e.Items.Select(i => i.ToDto()).ToList()
    };
}

public static class PurchaseMapper
{
    public static PurchaseItemDto ToDto(this PurchaseItem e) => new()
    {
        ProductId = e.ProductId,
        ProductName = e.Product?.Name,
        Quantity = e.Quantity,
        UnitPrice = e.UnitPrice,
        LineTotal = e.LineTotal
    };

    public static PurchaseOrderDto ToDto(this PurchaseOrder e) => new()
    {
        Id = e.Id,
        OrderNumber = e.OrderNumber,
        SupplierId = e.SupplierId,
        SupplierName = e.Supplier?.Name,
        OrderDate = e.OrderDate,
        Status = e.Status,
        Total = e.Total,
        Notes = e.Notes,
        Items = e.Items.Select(i => i.ToDto()).ToList()
    };
}

public static class DepartmentMapper
{
    public static DepartmentDto ToDto(this Department e) => new()
    {
        Id = e.Id, Name = e.Name, Description = e.Description
    };

    public static Department ToEntity(this CreateDepartmentDto dto) => new()
    {
        Name = dto.Name, Description = dto.Description
    };
}

public static class EmployeeMapper
{
    public static EmployeeDto ToDto(this Employee e) => new()
    {
        Id = e.Id, FullName = e.FullName, Email = e.Email, Phone = e.Phone,
        JobTitle = e.JobTitle, Salary = e.Salary, HireDate = e.HireDate,
        IsActive = e.IsActive, DepartmentId = e.DepartmentId,
        DepartmentName = e.Department?.Name
    };

    public static Employee ToEntity(this CreateEmployeeDto dto) => new()
    {
        FullName = dto.FullName, Email = dto.Email, Phone = dto.Phone,
        JobTitle = dto.JobTitle, Salary = dto.Salary, HireDate = dto.HireDate,
        DepartmentId = dto.DepartmentId
    };

    public static void UpdateFrom(this Employee e, UpdateEmployeeDto dto)
    {
        e.FullName = dto.FullName; e.Email = dto.Email; e.Phone = dto.Phone;
        e.JobTitle = dto.JobTitle; e.Salary = dto.Salary; e.HireDate = dto.HireDate;
        e.IsActive = dto.IsActive; e.DepartmentId = dto.DepartmentId;
    }
}
