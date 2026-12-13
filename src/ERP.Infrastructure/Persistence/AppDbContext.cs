using ERP.Domain.Common;
using ERP.Infrastructure.Identity;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace ERP.Infrastructure.Persistence;

/// <summary>
/// Single DbContext for the whole ERP. Identity tables (AspNetUsers, ...)
/// come from IdentityDbContext; ERP tables are added via IEntityTypeConfiguration
/// classes discovered with ApplyConfigurationsFromAssembly.
/// </summary>
public class AppDbContext : IdentityDbContext<AppUser, IdentityRole<Guid>, Guid>
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
    {
    }

    public DbSet<ERP.Domain.Entities.Category> Categories => Set<ERP.Domain.Entities.Category>();
    public DbSet<ERP.Domain.Entities.Product> Products => Set<ERP.Domain.Entities.Product>();
    public DbSet<ERP.Domain.Entities.Customer> Customers => Set<ERP.Domain.Entities.Customer>();
    public DbSet<ERP.Domain.Entities.Supplier> Suppliers => Set<ERP.Domain.Entities.Supplier>();
    public DbSet<ERP.Domain.Entities.SalesInvoice> SalesInvoices => Set<ERP.Domain.Entities.SalesInvoice>();
    public DbSet<ERP.Domain.Entities.InvoiceItem> InvoiceItems => Set<ERP.Domain.Entities.InvoiceItem>();
    public DbSet<ERP.Domain.Entities.PurchaseOrder> PurchaseOrders => Set<ERP.Domain.Entities.PurchaseOrder>();
    public DbSet<ERP.Domain.Entities.PurchaseItem> PurchaseItems => Set<ERP.Domain.Entities.PurchaseItem>();
    public DbSet<ERP.Domain.Entities.Department> Departments => Set<ERP.Domain.Entities.Department>();
    public DbSet<ERP.Domain.Entities.Employee> Employees => Set<ERP.Domain.Entities.Employee>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(AppDbContext).Assembly);
    }

    public override async Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        ApplyAuditInformation();
        return await base.SaveChangesAsync(cancellationToken);
    }

    public override int SaveChanges()
    {
        ApplyAuditInformation();
        return base.SaveChanges();
    }

    private void ApplyAuditInformation()
    {
        foreach (var entry in ChangeTracker.Entries<BaseEntity>())
        {
            if (entry.State == EntityState.Added)
                entry.Entity.CreatedAt = DateTime.UtcNow;
            else if (entry.State == EntityState.Modified)
                entry.Entity.UpdatedAt = DateTime.UtcNow;
        }
    }
}
