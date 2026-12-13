using System.Linq.Expressions;
using ERP.Application.Mappings;
using ERP.Application.Common;
using ERP.Application.DTOs.Crm;
using ERP.Application.Interfaces.Repositories;
using ERP.Application.Interfaces.Services;
using ERP.Domain.Entities;

namespace ERP.Application.Services;

public class CustomerService : ICustomerService
{
    private readonly IUnitOfWork _uow;

    public CustomerService(IUnitOfWork uow)
    {
        _uow = uow;
    }

    public async Task<PagedResult<CustomerDto>> GetPagedAsync(PaginationRequest request, CancellationToken cancellationToken = default)
    {
        Expression<Func<Customer, bool>>? predicate = null;
        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var search = request.Search.Trim();
            predicate = c => c.Name.Contains(search) || c.Phone.Contains(search);
        }

        var (items, total) = await _uow.Customers.GetPagedAsync(
            predicate, request.EffectivePageNumber, request.EffectivePageSize,
            q => request.IsDescending ? q.OrderByDescending(c => c.CreatedAt) : q.OrderBy(c => c.CreatedAt));

        return new PagedResult<CustomerDto>
        {
            Items = items.Select(x => x.ToDto()).ToList(),
            TotalCount = total,
            PageNumber = request.EffectivePageNumber,
            PageSize = request.EffectivePageSize
        };
    }

    public async Task<CustomerDto> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
    {
        var entity = await _uow.Customers.GetByIdAsync(id)
            ?? throw new NotFoundException(nameof(Customer), id);
        return entity.ToDto();
    }

    public async Task<CustomerDto> CreateAsync(CreateCustomerDto dto, CancellationToken cancellationToken = default)
    {
        var entity = dto.ToEntity();
        await _uow.Customers.AddAsync(entity);
        await _uow.SaveChangesAsync(cancellationToken);
        return entity.ToDto();
    }

    public async Task<CustomerDto> UpdateAsync(Guid id, UpdateCustomerDto dto, CancellationToken cancellationToken = default)
    {
        var entity = await _uow.Customers.GetByIdAsync(id)
            ?? throw new NotFoundException(nameof(Customer), id);

        entity.UpdateFrom(dto);
        _uow.Customers.Update(entity);
        await _uow.SaveChangesAsync(cancellationToken);
        return entity.ToDto();
    }

    public async Task DeleteAsync(Guid id, CancellationToken cancellationToken = default)
    {
        var entity = await _uow.Customers.GetByIdAsync(id)
            ?? throw new NotFoundException(nameof(Customer), id);

        _uow.Customers.Delete(entity);
        await _uow.SaveChangesAsync(cancellationToken);
    }
}

public class SupplierService : ISupplierService
{
    private readonly IUnitOfWork _uow;

    public SupplierService(IUnitOfWork uow)
    {
        _uow = uow;
    }

    public async Task<PagedResult<SupplierDto>> GetPagedAsync(PaginationRequest request, CancellationToken cancellationToken = default)
    {
        Expression<Func<Supplier, bool>>? predicate = null;
        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var search = request.Search.Trim();
            predicate = s => s.Name.Contains(search) || (s.ContactPerson != null && s.ContactPerson.Contains(search));
        }

        var (items, total) = await _uow.Suppliers.GetPagedAsync(
            predicate, request.EffectivePageNumber, request.EffectivePageSize,
            q => request.IsDescending ? q.OrderByDescending(s => s.CreatedAt) : q.OrderBy(s => s.CreatedAt));

        return new PagedResult<SupplierDto>
        {
            Items = items.Select(x => x.ToDto()).ToList(),
            TotalCount = total,
            PageNumber = request.EffectivePageNumber,
            PageSize = request.EffectivePageSize
        };
    }

    public async Task<SupplierDto> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
    {
        var entity = await _uow.Suppliers.GetByIdAsync(id)
            ?? throw new NotFoundException(nameof(Supplier), id);
        return entity.ToDto();
    }

    public async Task<SupplierDto> CreateAsync(CreateSupplierDto dto, CancellationToken cancellationToken = default)
    {
        var entity = dto.ToEntity();
        await _uow.Suppliers.AddAsync(entity);
        await _uow.SaveChangesAsync(cancellationToken);
        return entity.ToDto();
    }

    public async Task<SupplierDto> UpdateAsync(Guid id, UpdateSupplierDto dto, CancellationToken cancellationToken = default)
    {
        var entity = await _uow.Suppliers.GetByIdAsync(id)
            ?? throw new NotFoundException(nameof(Supplier), id);

        entity.UpdateFrom(dto);
        _uow.Suppliers.Update(entity);
        await _uow.SaveChangesAsync(cancellationToken);
        return entity.ToDto();
    }

    public async Task DeleteAsync(Guid id, CancellationToken cancellationToken = default)
    {
        var entity = await _uow.Suppliers.GetByIdAsync(id)
            ?? throw new NotFoundException(nameof(Supplier), id);

        _uow.Suppliers.Delete(entity);
        await _uow.SaveChangesAsync(cancellationToken);
    }
}
