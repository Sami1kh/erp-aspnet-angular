using System.Linq.Expressions;
using ERP.Application.Interfaces.Repositories;
using ERP.Domain.Common;
using ERP.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;

namespace ERP.Infrastructure.Persistence;

public class GenericRepository<T> : IGenericRepository<T> where T : BaseEntity
{
    protected readonly AppDbContext _context;
    protected readonly DbSet<T> _dbSet;

    public GenericRepository(AppDbContext context)
    {
        _context = context;
        _dbSet = context.Set<T>();
    }

    public async Task<T?> GetByIdAsync(Guid id, params string[] includes)
    {
        IQueryable<T> query = _dbSet;
        foreach (var include in includes)
            query = query.Include(include);

        // FindAsync via the query keeps tracked instance + respects query filters.
        return await query.FirstOrDefaultAsync(e => e.Id == id);
    }

    public async Task<IReadOnlyList<T>> GetAllAsync(params string[] includes)
    {
        IQueryable<T> query = _dbSet;
        foreach (var include in includes)
            query = query.Include(include);
        return await query.AsNoTracking().ToListAsync();
    }

    public async Task<IReadOnlyList<T>> FindAsync(Expression<Func<T, bool>> predicate, params string[] includes)
    {
        IQueryable<T> query = _dbSet;
        foreach (var include in includes)
            query = query.Include(include);
        return await query.AsNoTracking().Where(predicate).ToListAsync();
    }

    public async Task<(IReadOnlyList<T> Items, int TotalCount)> GetPagedAsync(
        Expression<Func<T, bool>>? predicate,
        int pageNumber,
        int pageSize,
        Func<IQueryable<T>, IOrderedQueryable<T>>? orderBy = null,
        params string[] includes)
    {
        IQueryable<T> query = _dbSet;
        foreach (var include in includes)
            query = query.Include(include);

        if (predicate is not null)
            query = query.Where(predicate);

        var totalCount = await query.CountAsync();

        query = orderBy is not null
            ? orderBy(query)
            : query.OrderByDescending(e => e.CreatedAt);

        var items = await query
            .AsNoTracking()
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync();

        return (items, totalCount);
    }

    public Task<bool> AnyAsync(Expression<Func<T, bool>> predicate) =>
        _dbSet.AnyAsync(predicate);

    public Task<int> CountAsync(Expression<Func<T, bool>>? predicate = null) =>
        predicate is null ? _dbSet.CountAsync() : _dbSet.CountAsync(predicate);

    public async Task AddAsync(T entity) => await _dbSet.AddAsync(entity);

    public async Task AddRangeAsync(IEnumerable<T> entities) => await _dbSet.AddRangeAsync(entities);

    public void Update(T entity) => _dbSet.Update(entity);

    public void Delete(T entity)
    {
        // Soft delete: the row stays (invoice history / reports keep working),
        // a global query filter hides it from normal queries.
        entity.IsDeleted = true;
        _dbSet.Update(entity);
    }
}

public class UnitOfWork : IUnitOfWork
{
    private readonly AppDbContext _context;

    private IGenericRepository<Category>? _categories;
    private IGenericRepository<Product>? _products;
    private IGenericRepository<Customer>? _customers;
    private IGenericRepository<Supplier>? _suppliers;
    private IGenericRepository<SalesInvoice>? _salesInvoices;
    private IGenericRepository<PurchaseOrder>? _purchaseOrders;
    private IGenericRepository<Department>? _departments;
    private IGenericRepository<Employee>? _employees;

    public UnitOfWork(AppDbContext context) => _context = context;

    public IGenericRepository<Category> Categories => _categories ??= new GenericRepository<Category>(_context);
    public IGenericRepository<Product> Products => _products ??= new GenericRepository<Product>(_context);
    public IGenericRepository<Customer> Customers => _customers ??= new GenericRepository<Customer>(_context);
    public IGenericRepository<Supplier> Suppliers => _suppliers ??= new GenericRepository<Supplier>(_context);
    public IGenericRepository<SalesInvoice> SalesInvoices => _salesInvoices ??= new GenericRepository<SalesInvoice>(_context);
    public IGenericRepository<PurchaseOrder> PurchaseOrders => _purchaseOrders ??= new GenericRepository<PurchaseOrder>(_context);
    public IGenericRepository<Department> Departments => _departments ??= new GenericRepository<Department>(_context);
    public IGenericRepository<Employee> Employees => _employees ??= new GenericRepository<Employee>(_context);

    public Task<int> SaveChangesAsync(CancellationToken cancellationToken = default) =>
        _context.SaveChangesAsync(cancellationToken);

    public async Task<IAppTransaction> BeginTransactionAsync(CancellationToken cancellationToken = default)
    {
        var transaction = await _context.Database.BeginTransactionAsync(cancellationToken);
        return new EfAppTransaction(transaction);
    }

    private sealed class EfAppTransaction : IAppTransaction
    {
        private readonly IDbContextTransaction _transaction;
        public EfAppTransaction(IDbContextTransaction transaction) => _transaction = transaction;
        public Task CommitAsync(CancellationToken cancellationToken = default) => _transaction.CommitAsync(cancellationToken);
        public Task RollbackAsync(CancellationToken cancellationToken = default) => _transaction.RollbackAsync(cancellationToken);
        public ValueTask DisposeAsync() => _transaction.DisposeAsync();
    }
}
