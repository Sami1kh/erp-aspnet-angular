using ERP.Domain.Entities;
using ERP.Domain.Enums;
using ERP.Infrastructure.Identity;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace ERP.Infrastructure.Persistence;

/// <summary>
/// Idempotent seed: roles + demo admin + a small demo dataset.
/// Runs on every startup but only inserts anything when tables are empty,
/// so restarting the app never duplicates data.
/// Demo admin: admin@erp.local / Admin@123  (change it outside development!)
/// </summary>
public static class DbSeeder
{
    public static async Task SeedAsync(IServiceProvider services)
    {
        using var scope = services.CreateScope();
        var roleManager = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole<Guid>>>();
        var userManager = scope.ServiceProvider.GetRequiredService<UserManager<AppUser>>();
        var context = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        foreach (var role in AppRoles.All)
        {
            if (!await roleManager.RoleExistsAsync(role))
                await roleManager.CreateAsync(new IdentityRole<Guid>(role));
        }

        var admin = await userManager.FindByEmailAsync("admin@erp.local");
        if (admin is null)
        {
            admin = new AppUser
            {
                FullName = "System Admin",
                UserName = "admin",
                Email = "admin@erp.local",
                EmailConfirmed = true
            };
            await userManager.CreateAsync(admin, "Admin@123");
            await userManager.AddToRoleAsync(admin, AppRoles.Admin);
        }

        if (await context.Categories.AnyAsync())
            return; // demo data already seeded

        var electronics = new Category { Name = "Electronics", Description = "Laptops, phones and accessories" };
        var office = new Category { Name = "Office Supplies", Description = "Stationery and office material" };
        var furniture = new Category { Name = "Furniture", Description = "Desks, chairs and storage" };
        context.Categories.AddRange(electronics, office, furniture);

        var supplier = new Supplier
        {
            Name = "Tech World Supplies",
            ContactPerson = "Ahmed Samy",
            Email = "sales@techworld.local",
            Phone = "01000000000",
            Address = "Cairo, Egypt"
        };
        context.Suppliers.Add(supplier);
        await context.SaveChangesAsync();

        var laptop = new Product { Name = "Dell Laptop XPS 13", SKU = "LAP-001", Price = 45000m, CostPrice = 38000m, StockQuantity = 12, ReorderLevel = 3, Category = electronics, Supplier = supplier };
        var mouse = new Product { Name = "Wireless Mouse", SKU = "MOU-001", Price = 650m, CostPrice = 400m, StockQuantity = 3, ReorderLevel = 10, Category = electronics, Supplier = supplier };
        var notebook = new Product { Name = "A5 Notebook", SKU = "OFF-001", Price = 45m, CostPrice = 25m, StockQuantity = 200, ReorderLevel = 20, Category = office };
        var chair = new Product { Name = "Ergonomic Chair", SKU = "FUR-001", Price = 3500m, CostPrice = 2400m, StockQuantity = 8, ReorderLevel = 2, Category = furniture };
        context.Products.AddRange(laptop, mouse, notebook, chair);

        var customer = new Customer { Name = "Nile Consulting", Email = "info@nile.local", Phone = "01111111111", City = "Cairo", Type = CustomerType.Company };
        var customer2 = new Customer { Name = "Sara Mahmoud", Email = "sara@mail.local", Phone = "01222222222", City = "Giza", Type = CustomerType.Individual };
        context.Customers.AddRange(customer, customer2);

        var salesDept = new Department { Name = "Sales" };
        var itDept = new Department { Name = "IT" };
        context.Departments.AddRange(salesDept, itDept);
        await context.SaveChangesAsync();

        context.Employees.AddRange(
            new Employee { FullName = "Omar Khalil", Email = "omar@erp.local", JobTitle = "Sales Manager", Salary = 18000m, Department = salesDept },
            new Employee { FullName = "Mona Adel", Email = "mona@erp.local", JobTitle = "Backend Developer", Salary = 22000m, Department = itDept });
        await context.SaveChangesAsync();

        // One sample paid invoice (2 laptops): stock is deducted to stay consistent.
        laptop.StockQuantity -= 2;
        var subTotal = laptop.Price * 2;
        var tax = Math.Round(subTotal * 0.14m, 2);
        context.SalesInvoices.Add(new SalesInvoice
        {
            InvoiceNumber = "INV-SEED-0001",
            Customer = customer,
            Status = InvoiceStatus.Paid,
            SubTotal = subTotal,
            DiscountAmount = 0m,
            TaxRate = 0.14m,
            TaxAmount = tax,
            Total = subTotal + tax,
            Items = new List<InvoiceItem>
            {
                new() { Product = laptop, Quantity = 2, UnitPrice = laptop.Price, LineTotal = subTotal }
            }
        });
        await context.SaveChangesAsync();
    }
}
