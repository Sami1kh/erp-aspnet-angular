using ERP.Application.Common;
using ERP.Application.DTOs.Auth;
using ERP.Application.DTOs.Catalog;
using ERP.Application.DTOs.Crm;
using ERP.Application.DTOs.Operations;
using ERP.Domain.Enums;

namespace ERP.Application.Interfaces.Services;

public interface IAuthService
{
    Task<AuthResponse> RegisterAsync(RegisterRequest request, CancellationToken cancellationToken = default);
    Task<AuthResponse> LoginAsync(LoginRequest request, CancellationToken cancellationToken = default);
}

public interface ICategoryService
{
    Task<PagedResult<CategoryDto>> GetPagedAsync(PaginationRequest request, CancellationToken cancellationToken = default);
    Task<CategoryDto> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task<CategoryDto> CreateAsync(CreateCategoryDto dto, CancellationToken cancellationToken = default);
    Task<CategoryDto> UpdateAsync(Guid id, UpdateCategoryDto dto, CancellationToken cancellationToken = default);
    Task DeleteAsync(Guid id, CancellationToken cancellationToken = default);
}

public interface IProductService
{
    Task<PagedResult<ProductDto>> GetPagedAsync(PaginationRequest request, Guid? categoryId = null, CancellationToken cancellationToken = default);
    Task<ProductDto> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task<ProductDto> CreateAsync(CreateProductDto dto, CancellationToken cancellationToken = default);
    Task<ProductDto> UpdateAsync(Guid id, UpdateProductDto dto, CancellationToken cancellationToken = default);
    Task DeleteAsync(Guid id, CancellationToken cancellationToken = default);
    Task<ProductDto> AdjustStockAsync(Guid id, AdjustStockDto dto, CancellationToken cancellationToken = default);
}

public interface ICustomerService
{
    Task<PagedResult<CustomerDto>> GetPagedAsync(PaginationRequest request, CancellationToken cancellationToken = default);
    Task<CustomerDto> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task<CustomerDto> CreateAsync(CreateCustomerDto dto, CancellationToken cancellationToken = default);
    Task<CustomerDto> UpdateAsync(Guid id, UpdateCustomerDto dto, CancellationToken cancellationToken = default);
    Task DeleteAsync(Guid id, CancellationToken cancellationToken = default);
}

public interface ISupplierService
{
    Task<PagedResult<SupplierDto>> GetPagedAsync(PaginationRequest request, CancellationToken cancellationToken = default);
    Task<SupplierDto> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task<SupplierDto> CreateAsync(CreateSupplierDto dto, CancellationToken cancellationToken = default);
    Task<SupplierDto> UpdateAsync(Guid id, UpdateSupplierDto dto, CancellationToken cancellationToken = default);
    Task DeleteAsync(Guid id, CancellationToken cancellationToken = default);
}

public interface ISalesInvoiceService
{
    Task<PagedResult<SalesInvoiceDto>> GetPagedAsync(PaginationRequest request, Guid? customerId = null, InvoiceStatus? status = null, CancellationToken cancellationToken = default);
    Task<SalesInvoiceDto> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task<SalesInvoiceDto> CreateAsync(CreateSalesInvoiceDto dto, CancellationToken cancellationToken = default);
    Task<SalesInvoiceDto> CancelAsync(Guid id, CancellationToken cancellationToken = default);
}

public interface IPurchaseService
{
    Task<PagedResult<PurchaseOrderDto>> GetPagedAsync(PaginationRequest request, Guid? supplierId = null, CancellationToken cancellationToken = default);
    Task<PurchaseOrderDto> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task<PurchaseOrderDto> CreateAsync(CreatePurchaseOrderDto dto, CancellationToken cancellationToken = default);
    Task<PurchaseOrderDto> ReceiveAsync(Guid id, CancellationToken cancellationToken = default);
}

public interface IDepartmentService
{
    Task<IReadOnlyList<DepartmentDto>> GetAllAsync(CancellationToken cancellationToken = default);
    Task<DepartmentDto> CreateAsync(CreateDepartmentDto dto, CancellationToken cancellationToken = default);
}

public interface IEmployeeService
{
    Task<PagedResult<EmployeeDto>> GetPagedAsync(PaginationRequest request, Guid? departmentId = null, CancellationToken cancellationToken = default);
    Task<EmployeeDto> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task<EmployeeDto> CreateAsync(CreateEmployeeDto dto, CancellationToken cancellationToken = default);
    Task<EmployeeDto> UpdateAsync(Guid id, UpdateEmployeeDto dto, CancellationToken cancellationToken = default);
    Task DeleteAsync(Guid id, CancellationToken cancellationToken = default);
}

public interface IDashboardService
{
    Task<DashboardStatsDto> GetStatsAsync(CancellationToken cancellationToken = default);
}
