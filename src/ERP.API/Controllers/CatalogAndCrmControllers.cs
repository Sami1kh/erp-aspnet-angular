using ERP.Application.Common;
using ERP.Application.DTOs.Catalog;
using ERP.Application.DTOs.Crm;
using ERP.Application.DTOs.Operations;
using ERP.Application.Interfaces.Services;
using ERP.Domain.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ERP.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class CategoriesController : ControllerBase
{
    private readonly ICategoryService _service;
    public CategoriesController(ICategoryService service) => _service = service;

    [HttpGet]
    public async Task<ActionResult<ApiResponse<PagedResult<CategoryDto>>>> GetPaged([FromQuery] PaginationRequest request, CancellationToken ct)
        => Ok(ApiResponse<PagedResult<CategoryDto>>.Ok(await _service.GetPagedAsync(request, ct)));

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<ApiResponse<CategoryDto>>> GetById(Guid id, CancellationToken ct)
        => Ok(ApiResponse<CategoryDto>.Ok(await _service.GetByIdAsync(id, ct)));

    [HttpPost]
    [Authorize(Roles = $"{AppRoles.Admin},{AppRoles.Accountant}")]
    public async Task<ActionResult<ApiResponse<CategoryDto>>> Create(CreateCategoryDto dto, CancellationToken ct)
    {
        var result = await _service.CreateAsync(dto, ct);
        return CreatedAtAction(nameof(GetById), new { id = result.Id }, ApiResponse<CategoryDto>.Ok(result, "Category created."));
    }

    [HttpPut("{id:guid}")]
    [Authorize(Roles = $"{AppRoles.Admin},{AppRoles.Accountant}")]
    public async Task<ActionResult<ApiResponse<CategoryDto>>> Update(Guid id, UpdateCategoryDto dto, CancellationToken ct)
        => Ok(ApiResponse<CategoryDto>.Ok(await _service.UpdateAsync(id, dto, ct), "Category updated."));

    [HttpDelete("{id:guid}")]
    [Authorize(Roles = AppRoles.Admin)]
    public async Task<ActionResult<ApiResponse<object>>> Delete(Guid id, CancellationToken ct)
    {
        await _service.DeleteAsync(id, ct);
        return Ok(ApiResponse<object>.Ok(null!, "Category deleted."));
    }
}

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class CustomersController : ControllerBase
{
    private readonly ICustomerService _service;
    public CustomersController(ICustomerService service) => _service = service;

    [HttpGet]
    public async Task<ActionResult<ApiResponse<PagedResult<CustomerDto>>>> GetPaged([FromQuery] PaginationRequest request, CancellationToken ct)
        => Ok(ApiResponse<PagedResult<CustomerDto>>.Ok(await _service.GetPagedAsync(request, ct)));

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<ApiResponse<CustomerDto>>> GetById(Guid id, CancellationToken ct)
        => Ok(ApiResponse<CustomerDto>.Ok(await _service.GetByIdAsync(id, ct)));

    [HttpPost]
    [Authorize(Roles = $"{AppRoles.Admin},{AppRoles.Sales}")]
    public async Task<ActionResult<ApiResponse<CustomerDto>>> Create(CreateCustomerDto dto, CancellationToken ct)
    {
        var result = await _service.CreateAsync(dto, ct);
        return CreatedAtAction(nameof(GetById), new { id = result.Id }, ApiResponse<CustomerDto>.Ok(result, "Customer created."));
    }

    [HttpPut("{id:guid}")]
    [Authorize(Roles = $"{AppRoles.Admin},{AppRoles.Sales}")]
    public async Task<ActionResult<ApiResponse<CustomerDto>>> Update(Guid id, UpdateCustomerDto dto, CancellationToken ct)
        => Ok(ApiResponse<CustomerDto>.Ok(await _service.UpdateAsync(id, dto, ct), "Customer updated."));

    [HttpDelete("{id:guid}")]
    [Authorize(Roles = AppRoles.Admin)]
    public async Task<ActionResult<ApiResponse<object>>> Delete(Guid id, CancellationToken ct)
    {
        await _service.DeleteAsync(id, ct);
        return Ok(ApiResponse<object>.Ok(null!, "Customer deleted."));
    }
}

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class SuppliersController : ControllerBase
{
    private readonly ISupplierService _service;
    public SuppliersController(ISupplierService service) => _service = service;

    [HttpGet]
    public async Task<ActionResult<ApiResponse<PagedResult<SupplierDto>>>> GetPaged([FromQuery] PaginationRequest request, CancellationToken ct)
        => Ok(ApiResponse<PagedResult<SupplierDto>>.Ok(await _service.GetPagedAsync(request, ct)));

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<ApiResponse<SupplierDto>>> GetById(Guid id, CancellationToken ct)
        => Ok(ApiResponse<SupplierDto>.Ok(await _service.GetByIdAsync(id, ct)));

    [HttpPost]
    [Authorize(Roles = $"{AppRoles.Admin},{AppRoles.Accountant}")]
    public async Task<ActionResult<ApiResponse<SupplierDto>>> Create(CreateSupplierDto dto, CancellationToken ct)
    {
        var result = await _service.CreateAsync(dto, ct);
        return CreatedAtAction(nameof(GetById), new { id = result.Id }, ApiResponse<SupplierDto>.Ok(result, "Supplier created."));
    }

    [HttpPut("{id:guid}")]
    [Authorize(Roles = $"{AppRoles.Admin},{AppRoles.Accountant}")]
    public async Task<ActionResult<ApiResponse<SupplierDto>>> Update(Guid id, UpdateSupplierDto dto, CancellationToken ct)
        => Ok(ApiResponse<SupplierDto>.Ok(await _service.UpdateAsync(id, dto, ct), "Supplier updated."));

    [HttpDelete("{id:guid}")]
    [Authorize(Roles = AppRoles.Admin)]
    public async Task<ActionResult<ApiResponse<object>>> Delete(Guid id, CancellationToken ct)
    {
        await _service.DeleteAsync(id, ct);
        return Ok(ApiResponse<object>.Ok(null!, "Supplier deleted."));
    }
}

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class SalesInvoicesController : ControllerBase
{
    private readonly ISalesInvoiceService _service;
    public SalesInvoicesController(ISalesInvoiceService service) => _service = service;

    [HttpGet]
    public async Task<ActionResult<ApiResponse<PagedResult<SalesInvoiceDto>>>> GetPaged(
        [FromQuery] PaginationRequest request, [FromQuery] Guid? customerId, [FromQuery] InvoiceStatus? status, CancellationToken ct)
        => Ok(ApiResponse<PagedResult<SalesInvoiceDto>>.Ok(await _service.GetPagedAsync(request, customerId, status, ct)));

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<ApiResponse<SalesInvoiceDto>>> GetById(Guid id, CancellationToken ct)
        => Ok(ApiResponse<SalesInvoiceDto>.Ok(await _service.GetByIdAsync(id, ct)));

    /// <summary>Creates an invoice, deducts stock and applies 14% VAT - all in one transaction.</summary>
    [HttpPost]
    [Authorize(Roles = $"{AppRoles.Admin},{AppRoles.Sales}")]
    public async Task<ActionResult<ApiResponse<SalesInvoiceDto>>> Create(CreateSalesInvoiceDto dto, CancellationToken ct)
    {
        var result = await _service.CreateAsync(dto, ct);
        return CreatedAtAction(nameof(GetById), new { id = result.Id }, ApiResponse<SalesInvoiceDto>.Ok(result, "Invoice created."));
    }

    /// <summary>Cancels the invoice and returns its items to stock.</summary>
    [HttpPost("{id:guid}/cancel")]
    [Authorize(Roles = $"{AppRoles.Admin},{AppRoles.Sales}")]
    public async Task<ActionResult<ApiResponse<SalesInvoiceDto>>> Cancel(Guid id, CancellationToken ct)
        => Ok(ApiResponse<SalesInvoiceDto>.Ok(await _service.CancelAsync(id, ct), "Invoice cancelled."));
}

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class PurchasesController : ControllerBase
{
    private readonly IPurchaseService _service;
    public PurchasesController(IPurchaseService service) => _service = service;

    [HttpGet]
    public async Task<ActionResult<ApiResponse<PagedResult<PurchaseOrderDto>>>> GetPaged(
        [FromQuery] PaginationRequest request, [FromQuery] Guid? supplierId, CancellationToken ct)
        => Ok(ApiResponse<PagedResult<PurchaseOrderDto>>.Ok(await _service.GetPagedAsync(request, supplierId, ct)));

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<ApiResponse<PurchaseOrderDto>>> GetById(Guid id, CancellationToken ct)
        => Ok(ApiResponse<PurchaseOrderDto>.Ok(await _service.GetByIdAsync(id, ct)));

    [HttpPost]
    [Authorize(Roles = $"{AppRoles.Admin},{AppRoles.Accountant}")]
    public async Task<ActionResult<ApiResponse<PurchaseOrderDto>>> Create(CreatePurchaseOrderDto dto, CancellationToken ct)
    {
        var result = await _service.CreateAsync(dto, ct);
        return CreatedAtAction(nameof(GetById), new { id = result.Id }, ApiResponse<PurchaseOrderDto>.Ok(result, "Purchase order created."));
    }

    /// <summary>Marks a pending order as received and adds its items to stock.</summary>
    [HttpPost("{id:guid}/receive")]
    [Authorize(Roles = $"{AppRoles.Admin},{AppRoles.Accountant}")]
    public async Task<ActionResult<ApiResponse<PurchaseOrderDto>>> Receive(Guid id, CancellationToken ct)
        => Ok(ApiResponse<PurchaseOrderDto>.Ok(await _service.ReceiveAsync(id, ct), "Purchase received."));
}

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class DepartmentsController : ControllerBase
{
    private readonly IDepartmentService _service;
    public DepartmentsController(IDepartmentService service) => _service = service;

    [HttpGet]
    public async Task<ActionResult<ApiResponse<IReadOnlyList<DepartmentDto>>>> GetAll(CancellationToken ct)
        => Ok(ApiResponse<IReadOnlyList<DepartmentDto>>.Ok(await _service.GetAllAsync(ct)));

    [HttpPost]
    [Authorize(Roles = $"{AppRoles.Admin},{AppRoles.HR}")]
    public async Task<ActionResult<ApiResponse<DepartmentDto>>> Create(CreateDepartmentDto dto, CancellationToken ct)
        => Ok(ApiResponse<DepartmentDto>.Ok(await _service.CreateAsync(dto, ct), "Department created."));
}

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class EmployeesController : ControllerBase
{
    private readonly IEmployeeService _service;
    public EmployeesController(IEmployeeService service) => _service = service;

    [HttpGet]
    public async Task<ActionResult<ApiResponse<PagedResult<EmployeeDto>>>> GetPaged(
        [FromQuery] PaginationRequest request, [FromQuery] Guid? departmentId, CancellationToken ct)
        => Ok(ApiResponse<PagedResult<EmployeeDto>>.Ok(await _service.GetPagedAsync(request, departmentId, ct)));

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<ApiResponse<EmployeeDto>>> GetById(Guid id, CancellationToken ct)
        => Ok(ApiResponse<EmployeeDto>.Ok(await _service.GetByIdAsync(id, ct)));

    [HttpPost]
    [Authorize(Roles = $"{AppRoles.Admin},{AppRoles.HR}")]
    public async Task<ActionResult<ApiResponse<EmployeeDto>>> Create(CreateEmployeeDto dto, CancellationToken ct)
    {
        var result = await _service.CreateAsync(dto, ct);
        return CreatedAtAction(nameof(GetById), new { id = result.Id }, ApiResponse<EmployeeDto>.Ok(result, "Employee created."));
    }

    [HttpPut("{id:guid}")]
    [Authorize(Roles = $"{AppRoles.Admin},{AppRoles.HR}")]
    public async Task<ActionResult<ApiResponse<EmployeeDto>>> Update(Guid id, UpdateEmployeeDto dto, CancellationToken ct)
        => Ok(ApiResponse<EmployeeDto>.Ok(await _service.UpdateAsync(id, dto, ct), "Employee updated."));

    [HttpDelete("{id:guid}")]
    [Authorize(Roles = $"{AppRoles.Admin},{AppRoles.HR}")]
    public async Task<ActionResult<ApiResponse<object>>> Delete(Guid id, CancellationToken ct)
    {
        await _service.DeleteAsync(id, ct);
        return Ok(ApiResponse<object>.Ok(null!, "Employee deleted."));
    }
}

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class DashboardController : ControllerBase
{
    private readonly IDashboardService _service;
    public DashboardController(IDashboardService service) => _service = service;

    [HttpGet("stats")]
    public async Task<ActionResult<ApiResponse<DashboardStatsDto>>> GetStats(CancellationToken ct)
        => Ok(ApiResponse<DashboardStatsDto>.Ok(await _service.GetStatsAsync(ct)));
}
