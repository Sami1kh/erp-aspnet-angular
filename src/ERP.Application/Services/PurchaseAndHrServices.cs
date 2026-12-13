using System.Linq.Expressions;
using ERP.Application.Mappings;
using ERP.Application.Common;
using ERP.Application.DTOs.Operations;
using ERP.Application.Interfaces.Repositories;
using ERP.Application.Interfaces.Services;
using ERP.Domain.Entities;
using ERP.Domain.Enums;

namespace ERP.Application.Services;

public class PurchaseService : IPurchaseService
{
    private readonly IUnitOfWork _uow;

    public PurchaseService(IUnitOfWork uow)
    {
        _uow = uow;
    }

    public async Task<PagedResult<PurchaseOrderDto>> GetPagedAsync(
        PaginationRequest request, Guid? supplierId = null, CancellationToken cancellationToken = default)
    {
        Expression<Func<PurchaseOrder, bool>> predicate =
            p => supplierId == null || p.SupplierId == supplierId;

        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var search = request.Search.Trim();
            predicate = predicate.And(p => p.OrderNumber.Contains(search) || p.Supplier.Name.Contains(search));
        }

        var (items, total) = await _uow.PurchaseOrders.GetPagedAsync(
            predicate, request.EffectivePageNumber, request.EffectivePageSize,
            q => request.IsDescending ? q.OrderByDescending(p => p.OrderDate) : q.OrderBy(p => p.OrderDate),
            "Supplier", "Items.Product");

        return new PagedResult<PurchaseOrderDto>
        {
            Items = items.Select(x => x.ToDto()).ToList(),
            TotalCount = total,
            PageNumber = request.EffectivePageNumber,
            PageSize = request.EffectivePageSize
        };
    }

    public async Task<PurchaseOrderDto> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
    {
        var entity = await _uow.PurchaseOrders.GetByIdAsync(id, "Supplier", "Items.Product")
            ?? throw new NotFoundException(nameof(PurchaseOrder), id);
        return entity.ToDto();
    }

    public async Task<PurchaseOrderDto> CreateAsync(CreatePurchaseOrderDto dto, CancellationToken cancellationToken = default)
    {
        if (dto.Items is null || dto.Items.Count == 0)
            throw new BusinessException("Purchase order must contain at least one item.");

        if (await _uow.Suppliers.GetByIdAsync(dto.SupplierId) is null)
            throw new NotFoundException(nameof(Supplier), dto.SupplierId);

        await using var transaction = await _uow.BeginTransactionAsync(cancellationToken);
        try
        {
            var items = new List<PurchaseItem>();
            decimal total = 0m;

            foreach (var item in dto.Items)
            {
                if (item.Quantity <= 0)
                    throw new BusinessException("Item quantity must be greater than zero.");

                var product = await _uow.Products.GetByIdAsync(item.ProductId)
                    ?? throw new NotFoundException(nameof(Product), item.ProductId);

                var unitPrice = item.UnitPrice > 0 ? item.UnitPrice : product.CostPrice;
                var lineTotal = unitPrice * item.Quantity;
                total += lineTotal;

                items.Add(new PurchaseItem
                {
                    ProductId = product.Id,
                    Quantity = item.Quantity,
                    UnitPrice = unitPrice,
                    LineTotal = lineTotal
                });

                // Goods received immediately with the order -> raise stock now.
                if (dto.Status == PurchaseStatus.Received)
                {
                    product.StockQuantity += item.Quantity;
                    _uow.Products.Update(product);
                }
            }

            var order = new PurchaseOrder
            {
                OrderNumber = $"PO-{DateTime.UtcNow:yyyyMMdd}-{(await _uow.PurchaseOrders.CountAsync() + 1):D4}",
                SupplierId = dto.SupplierId,
                OrderDate = DateTime.UtcNow,
                Status = dto.Status,
                Total = total,
                Notes = dto.Notes,
                Items = items
            };

            await _uow.PurchaseOrders.AddAsync(order);
            await _uow.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);
            return await GetByIdAsync(order.Id, cancellationToken);
        }
        catch
        {
            await transaction.RollbackAsync(cancellationToken);
            throw;
        }
    }

    public async Task<PurchaseOrderDto> ReceiveAsync(Guid id, CancellationToken cancellationToken = default)
    {
        var order = await _uow.PurchaseOrders.GetByIdAsync(id, "Items")
            ?? throw new NotFoundException(nameof(PurchaseOrder), id);

        if (order.Status == PurchaseStatus.Received)
            throw new BusinessException("Purchase order is already received.");
        if (order.Status == PurchaseStatus.Cancelled)
            throw new BusinessException("Cannot receive a cancelled purchase order.");

        await using var transaction = await _uow.BeginTransactionAsync(cancellationToken);
        try
        {
            foreach (var item in order.Items)
            {
                var product = await _uow.Products.GetByIdAsync(item.ProductId);
                if (product is not null)
                {
                    product.StockQuantity += item.Quantity;
                    _uow.Products.Update(product);
                }
            }

            order.Status = PurchaseStatus.Received;
            _uow.PurchaseOrders.Update(order);
            await _uow.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);
            return await GetByIdAsync(order.Id, cancellationToken);
        }
        catch
        {
            await transaction.RollbackAsync(cancellationToken);
            throw;
        }
    }
}

public class DepartmentService : IDepartmentService
{
    private readonly IUnitOfWork _uow;

    public DepartmentService(IUnitOfWork uow)
    {
        _uow = uow;
    }

    public async Task<IReadOnlyList<DepartmentDto>> GetAllAsync(CancellationToken cancellationToken = default)
    {
        var items = await _uow.Departments.GetAllAsync();
        return items.Select(x => x.ToDto()).ToList();
    }

    public async Task<DepartmentDto> CreateAsync(CreateDepartmentDto dto, CancellationToken cancellationToken = default)
    {
        if (await _uow.Departments.AnyAsync(d => d.Name == dto.Name))
            throw new BusinessException($"Department '{dto.Name}' already exists.");

        var entity = dto.ToEntity();
        await _uow.Departments.AddAsync(entity);
        await _uow.SaveChangesAsync(cancellationToken);
        return entity.ToDto();
    }
}

public class EmployeeService : IEmployeeService
{
    private readonly IUnitOfWork _uow;

    public EmployeeService(IUnitOfWork uow)
    {
        _uow = uow;
    }

    public async Task<PagedResult<EmployeeDto>> GetPagedAsync(
        PaginationRequest request, Guid? departmentId = null, CancellationToken cancellationToken = default)
    {
        Expression<Func<Employee, bool>> predicate =
            e => departmentId == null || e.DepartmentId == departmentId;

        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var search = request.Search.Trim();
            predicate = predicate.And(e => e.FullName.Contains(search) || e.JobTitle.Contains(search));
        }

        var (items, total) = await _uow.Employees.GetPagedAsync(
            predicate, request.EffectivePageNumber, request.EffectivePageSize,
            q => request.IsDescending ? q.OrderByDescending(e => e.CreatedAt) : q.OrderBy(e => e.CreatedAt),
            "Department");

        return new PagedResult<EmployeeDto>
        {
            Items = items.Select(x => x.ToDto()).ToList(),
            TotalCount = total,
            PageNumber = request.EffectivePageNumber,
            PageSize = request.EffectivePageSize
        };
    }

    public async Task<EmployeeDto> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
    {
        var entity = await _uow.Employees.GetByIdAsync(id, "Department")
            ?? throw new NotFoundException(nameof(Employee), id);
        return entity.ToDto();
    }

    public async Task<EmployeeDto> CreateAsync(CreateEmployeeDto dto, CancellationToken cancellationToken = default)
    {
        if (await _uow.Departments.GetByIdAsync(dto.DepartmentId) is null)
            throw new NotFoundException(nameof(Department), dto.DepartmentId);

        var entity = dto.ToEntity();
        await _uow.Employees.AddAsync(entity);
        await _uow.SaveChangesAsync(cancellationToken);
        return await GetByIdAsync(entity.Id, cancellationToken);
    }

    public async Task<EmployeeDto> UpdateAsync(Guid id, UpdateEmployeeDto dto, CancellationToken cancellationToken = default)
    {
        var entity = await _uow.Employees.GetByIdAsync(id)
            ?? throw new NotFoundException(nameof(Employee), id);

        if (await _uow.Departments.GetByIdAsync(dto.DepartmentId) is null)
            throw new NotFoundException(nameof(Department), dto.DepartmentId);

        entity.UpdateFrom(dto);
        _uow.Employees.Update(entity);
        await _uow.SaveChangesAsync(cancellationToken);
        return await GetByIdAsync(entity.Id, cancellationToken);
    }

    public async Task DeleteAsync(Guid id, CancellationToken cancellationToken = default)
    {
        var entity = await _uow.Employees.GetByIdAsync(id)
            ?? throw new NotFoundException(nameof(Employee), id);

        _uow.Employees.Delete(entity);
        await _uow.SaveChangesAsync(cancellationToken);
    }
}

public class DashboardService : IDashboardService
{
    private readonly IUnitOfWork _uow;

    public DashboardService(IUnitOfWork uow)
    {
        _uow = uow;
    }

    public async Task<DashboardStatsDto> GetStatsAsync(CancellationToken cancellationToken = default)
    {
        var now = DateTime.UtcNow;
        var monthStart = new DateTime(now.Year, now.Month, 1, 0, 0, 0, DateTimeKind.Utc);
        var nextMonth = monthStart.AddMonths(1);
        var todayStart = now.Date;
        var tomorrowStart = todayStart.AddDays(1);

        var monthInvoices = await _uow.SalesInvoices.FindAsync(
            i => i.Status != InvoiceStatus.Cancelled && i.InvoiceDate >= monthStart && i.InvoiceDate < nextMonth);
        var todayInvoices = monthInvoices.Where(i => i.InvoiceDate >= todayStart && i.InvoiceDate < tomorrowStart).ToList();

        var (recent, _) = await _uow.SalesInvoices.GetPagedAsync(
            null, 1, 5,
            q => q.OrderByDescending(i => i.InvoiceDate),
            "Customer", "Items.Product");

        return new DashboardStatsDto
        {
            TotalCustomers = await _uow.Customers.CountAsync(),
            TotalProducts = await _uow.Products.CountAsync(),
            LowStockProducts = await _uow.Products.CountAsync(p => p.StockQuantity <= p.ReorderLevel),
            TotalSuppliers = await _uow.Suppliers.CountAsync(),
            TotalEmployees = await _uow.Employees.CountAsync(),
            InvoicesThisMonth = monthInvoices.Count,
            RevenueThisMonth = monthInvoices.Sum(i => i.Total),
            InvoicesToday = todayInvoices.Count,
            RevenueToday = todayInvoices.Sum(i => i.Total),
            PendingPurchases = await _uow.PurchaseOrders.CountAsync(p => p.Status == PurchaseStatus.Pending),
            RecentInvoices = recent.Select(x => x.ToDto()).ToList()
        };
    }
}
