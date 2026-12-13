using ERP.Application.Common;
using ERP.Application.DTOs.Catalog;
using ERP.Application.Interfaces.Services;
using ERP.Domain.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ERP.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class ProductsController : ControllerBase
{
    private readonly IProductService _service;

    public ProductsController(IProductService service) => _service = service;

    /// <summary>Paged/filterable product list. Query: ?search=&amp;categoryId=&amp;sortBy=price&amp;sortDirection=asc</summary>
    [HttpGet]
    public async Task<ActionResult<ApiResponse<PagedResult<ProductDto>>>> GetPaged(
        [FromQuery] PaginationRequest request, [FromQuery] Guid? categoryId, CancellationToken cancellationToken)
    {
        var result = await _service.GetPagedAsync(request, categoryId, cancellationToken);
        return Ok(ApiResponse<PagedResult<ProductDto>>.Ok(result));
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<ApiResponse<ProductDto>>> GetById(Guid id, CancellationToken cancellationToken)
    {
        var result = await _service.GetByIdAsync(id, cancellationToken);
        return Ok(ApiResponse<ProductDto>.Ok(result));
    }

    [HttpPost]
    [Authorize(Roles = $"{AppRoles.Admin},{AppRoles.Accountant}")]
    public async Task<ActionResult<ApiResponse<ProductDto>>> Create(CreateProductDto dto, CancellationToken cancellationToken)
    {
        var result = await _service.CreateAsync(dto, cancellationToken);
        return CreatedAtAction(nameof(GetById), new { id = result.Id },
            ApiResponse<ProductDto>.Ok(result, "Product created successfully."));
    }

    [HttpPut("{id:guid}")]
    [Authorize(Roles = $"{AppRoles.Admin},{AppRoles.Accountant}")]
    public async Task<ActionResult<ApiResponse<ProductDto>>> Update(Guid id, UpdateProductDto dto, CancellationToken cancellationToken)
    {
        var result = await _service.UpdateAsync(id, dto, cancellationToken);
        return Ok(ApiResponse<ProductDto>.Ok(result, "Product updated successfully."));
    }

    [HttpDelete("{id:guid}")]
    [Authorize(Roles = AppRoles.Admin)]
    public async Task<ActionResult<ApiResponse<object>>> Delete(Guid id, CancellationToken cancellationToken)
    {
        await _service.DeleteAsync(id, cancellationToken);
        return Ok(ApiResponse<object>.Ok(null!, "Product deleted successfully."));
    }

    /// <summary>Manual stock correction (positive delta adds, negative removes).</summary>
    [HttpPost("{id:guid}/stock")]
    [Authorize(Roles = $"{AppRoles.Admin},{AppRoles.Accountant}")]
    public async Task<ActionResult<ApiResponse<ProductDto>>> AdjustStock(Guid id, AdjustStockDto dto, CancellationToken cancellationToken)
    {
        var result = await _service.AdjustStockAsync(id, dto, cancellationToken);
        return Ok(ApiResponse<ProductDto>.Ok(result, "Stock adjusted successfully."));
    }
}
