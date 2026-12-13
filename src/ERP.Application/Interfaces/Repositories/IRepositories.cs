using System.Linq.Expressions;
using ERP.Domain.Common;
using ERP.Domain.Entities;

namespace ERP.Application.Interfaces.Repositories;

/// <summary>
/// Generic repository contract. Include paths are EF navigation-path strings
/// ("Items.Product") so this layer stays free of EF-specific ThenInclude types.
/// </summary>
public interface IGenericRepository<T> where T : BaseEntity
{
    Task<T?> GetByIdAsync(Guid id, params string[] includes);
    Task<IReadOnlyList<T>> GetAllAsync(params string[] includes);
    Task<IReadOnlyList<T>> FindAsync(Expression<Func<T, bool>> predicate, params string[] includes);

    Task<(IReadOnlyList<T> Items, int TotalCount)> GetPagedAsync(
        Expression<Func<T, bool>>? predicate,
        int pageNumber,
        int pageSize,
        Func<IQueryable<T>, IOrderedQueryable<T>>? orderBy = null,
        params string[] includes);

    Task<bool> AnyAsync(Expression<Func<T, bool>> predicate);
    Task<int> CountAsync(Expression<Func<T, bool>>? predicate = null);

    Task AddAsync(T entity);
    Task AddRangeAsync(IEnumerable<T> entities);
    void Update(T entity);

    /// <summary>Soft delete: sets IsDeleted = true instead of removing the row.</summary>
    void Delete(T entity);
}

/// <summary>
/// Unit of Work: groups repositories + a single SaveChanges so a whole
/// use-case (e.g. create invoice + deduct stock) commits atomically.
/// </summary>
public interface IUnitOfWork
{
    IGenericRepository<Category> Categories { get; }
    IGenericRepository<Product> Products { get; }
    IGenericRepository<Customer> Customers { get; }
    IGenericRepository<Supplier> Suppliers { get; }
    IGenericRepository<SalesInvoice> SalesInvoices { get; }
    IGenericRepository<PurchaseOrder> PurchaseOrders { get; }
    IGenericRepository<Department> Departments { get; }
    IGenericRepository<Employee> Employees { get; }

    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);

    /// <summary>
    /// Starts a transaction without leaking EF Core types into this layer.
    /// Usage: await using var tx = await uow.BeginTransactionAsync();
    /// </summary>
    Task<IAppTransaction> BeginTransactionAsync(CancellationToken cancellationToken = default);
}

/// <summary>Provider-agnostic transaction handle (implemented over EF Core in Infrastructure).</summary>
public interface IAppTransaction : IAsyncDisposable
{
    Task CommitAsync(CancellationToken cancellationToken = default);
    Task RollbackAsync(CancellationToken cancellationToken = default);
}
