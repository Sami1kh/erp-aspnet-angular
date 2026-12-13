using System.Linq.Expressions;
using ERP.Application.Mappings;
using ERP.Application.Common;
using ERP.Application.DTOs.Catalog;
using ERP.Application.Interfaces.Repositories;
using ERP.Application.Interfaces.Services;
using ERP.Domain.Entities;

namespace ERP.Application.Services;

public class CategoryService : ICategoryService
{
    private readonly IUnitOfWork _uow;

    public CategoryService(IUnitOfWork uow)
    {
        _uow = uow;
    }

    public async Task<PagedResult<CategoryDto>> GetPagedAsync(PaginationRequest request, CancellationToken cancellationToken = default)
    {
        Expression<Func<Category, bool>>? predicate = null;
        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var search = request.Search.Trim();
            predicate = c => c.Name.Contains(search);
        }

        var (items, total) = await _uow.Categories.GetPagedAsync(
            predicate, request.EffectivePageNumber, request.EffectivePageSize,
            q => request.IsDescending ? q.OrderByDescending(c => c.Name) : q.OrderBy(c => c.Name));

        return new PagedResult<CategoryDto>
        {
            Items = items.Select(x => x.ToDto()).ToList(),
            TotalCount = total,
            PageNumber = request.EffectivePageNumber,
            PageSize = request.EffectivePageSize
        };
    }

    public async Task<CategoryDto> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
    {
        var entity = await _uow.Categories.GetByIdAsync(id)
            ?? throw new NotFoundException(nameof(Category), id);
        return entity.ToDto();
    }

    public async Task<CategoryDto> CreateAsync(CreateCategoryDto dto, CancellationToken cancellationToken = default)
    {
        if (await _uow.Categories.AnyAsync(c => c.Name == dto.Name))
            throw new BusinessException($"Category '{dto.Name}' already exists.");

        var entity = dto.ToEntity();
        await _uow.Categories.AddAsync(entity);
        await _uow.SaveChangesAsync(cancellationToken);
        return entity.ToDto();
    }

    public async Task<CategoryDto> UpdateAsync(Guid id, UpdateCategoryDto dto, CancellationToken cancellationToken = default)
    {
        var entity = await _uow.Categories.GetByIdAsync(id)
            ?? throw new NotFoundException(nameof(Category), id);

        if (await _uow.Categories.AnyAsync(c => c.Name == dto.Name && c.Id != id))
            throw new BusinessException($"Category '{dto.Name}' already exists.");

        entity.UpdateFrom(dto);
        _uow.Categories.Update(entity);
        await _uow.SaveChangesAsync(cancellationToken);
        return entity.ToDto();
    }

    public async Task DeleteAsync(Guid id, CancellationToken cancellationToken = default)
    {
        var entity = await _uow.Categories.GetByIdAsync(id)
            ?? throw new NotFoundException(nameof(Category), id);

        _uow.Categories.Delete(entity); // soft delete
        await _uow.SaveChangesAsync(cancellationToken);
    }
}

public class ProductService : IProductService
{
    private readonly IUnitOfWork _uow;

    public ProductService(IUnitOfWork uow)
    {
        _uow = uow;
    }

    public async Task<PagedResult<ProductDto>> GetPagedAsync(PaginationRequest request, Guid? categoryId = null, CancellationToken cancellationToken = default)
    {
        Expression<Func<Product, bool>> predicate = p => categoryId == null || p.CategoryId == categoryId;
        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var search = request.Search.Trim();
            predicate = predicate.And(p => p.Name.Contains(search) || p.SKU.Contains(search));
        }

        var (items, total) = await _uow.Products.GetPagedAsync(
            predicate, request.EffectivePageNumber, request.EffectivePageSize,
            q => OrderProducts(q, request), "Category", "Supplier");

        return new PagedResult<ProductDto>
        {
            Items = items.Select(x => x.ToDto()).ToList(),
            TotalCount = total,
            PageNumber = request.EffectivePageNumber,
            PageSize = request.EffectivePageSize
        };
    }

    private static IOrderedQueryable<Product> OrderProducts(IQueryable<Product> query, PaginationRequest request)
    {
        var descending = request.IsDescending;
        return (request.SortBy?.ToLowerInvariant()) switch
        {
            "price" => descending ? query.OrderByDescending(p => p.Price) : query.OrderBy(p => p.Price),
            "stock" => descending ? query.OrderByDescending(p => p.StockQuantity) : query.OrderBy(p => p.StockQuantity),
            "name" => descending ? query.OrderByDescending(p => p.Name) : query.OrderBy(p => p.Name),
            _ => descending ? query.OrderByDescending(p => p.CreatedAt) : query.OrderBy(p => p.CreatedAt)
        };
    }

    public async Task<ProductDto> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
    {
        var entity = await _uow.Products.GetByIdAsync(id, "Category", "Supplier")
            ?? throw new NotFoundException(nameof(Product), id);
        return entity.ToDto();
    }

    public async Task<ProductDto> CreateAsync(CreateProductDto dto, CancellationToken cancellationToken = default)
    {
        if (await _uow.Products.AnyAsync(p => p.SKU == dto.SKU))
            throw new BusinessException($"Product with SKU '{dto.SKU}' already exists.");

        if (await _uow.Categories.GetByIdAsync(dto.CategoryId) is null)
            throw new NotFoundException(nameof(Category), dto.CategoryId);

        if (dto.SupplierId.HasValue && await _uow.Suppliers.GetByIdAsync(dto.SupplierId.Value) is null)
            throw new NotFoundException(nameof(Supplier), dto.SupplierId.Value);

        var entity = dto.ToEntity();
        await _uow.Products.AddAsync(entity);
        await _uow.SaveChangesAsync(cancellationToken);
        return await GetByIdAsync(entity.Id, cancellationToken);
    }

    public async Task<ProductDto> UpdateAsync(Guid id, UpdateProductDto dto, CancellationToken cancellationToken = default)
    {
        var entity = await _uow.Products.GetByIdAsync(id)
            ?? throw new NotFoundException(nameof(Product), id);

        if (await _uow.Products.AnyAsync(p => p.SKU == dto.SKU && p.Id != id))
            throw new BusinessException($"Product with SKU '{dto.SKU}' already exists.");

        if (await _uow.Categories.GetByIdAsync(dto.CategoryId) is null)
            throw new NotFoundException(nameof(Category), dto.CategoryId);

        entity.UpdateFrom(dto);
        _uow.Products.Update(entity);
        await _uow.SaveChangesAsync(cancellationToken);
        return await GetByIdAsync(entity.Id, cancellationToken);
    }

    public async Task DeleteAsync(Guid id, CancellationToken cancellationToken = default)
    {
        var entity = await _uow.Products.GetByIdAsync(id)
            ?? throw new NotFoundException(nameof(Product), id);

        _uow.Products.Delete(entity);
        await _uow.SaveChangesAsync(cancellationToken);
    }

    public async Task<ProductDto> AdjustStockAsync(Guid id, AdjustStockDto dto, CancellationToken cancellationToken = default)
    {
        var entity = await _uow.Products.GetByIdAsync(id)
            ?? throw new NotFoundException(nameof(Product), id);

        var newStock = entity.StockQuantity + dto.QuantityDelta;
        if (newStock < 0)
            throw new BusinessException($"Adjusting stock by {dto.QuantityDelta} would make it negative for '{entity.Name}'.");

        entity.StockQuantity = newStock;
        _uow.Products.Update(entity);
        await _uow.SaveChangesAsync(cancellationToken);
        return await GetByIdAsync(entity.Id, cancellationToken);
    }
}

internal static class PredicateExtensions
{
    // Tiny And-combiner so services can build predicates fluently.
    public static Expression<Func<T, bool>> And<T>(this Expression<Func<T, bool>> left, Expression<Func<T, bool>> right)
    {
        var parameter = Expression.Parameter(typeof(T), "p");
        var body = Expression.AndAlso(
            new ParameterReplaceVisitor(left.Parameters[0], parameter).Visit(left.Body)!,
            new ParameterReplaceVisitor(right.Parameters[0], parameter).Visit(right.Body)!);
        return Expression.Lambda<Func<T, bool>>(body, parameter);
    }

    private class ParameterReplaceVisitor : ExpressionVisitor
    {
        private readonly ParameterExpression _from;
        private readonly ParameterExpression _to;

        public ParameterReplaceVisitor(ParameterExpression from, ParameterExpression to)
        {
            _from = from;
            _to = to;
        }

        protected override Expression VisitParameter(ParameterExpression node) =>
            node == _from ? _to : base.VisitParameter(node);
    }
}
