using ERP.Application.Interfaces.Services;
using ERP.Application.Services;
using FluentValidation;
using Microsoft.Extensions.DependencyInjection;

namespace ERP.Application;

/// <summary>
/// Registration point for the Application layer. Program.cs calls
/// AddApplicationServices() instead of registering every service manually.
/// </summary>
public static class DependencyInjection
{
    public static IServiceCollection AddApplicationServices(this IServiceCollection services)
    {
        services.AddValidatorsFromAssembly(typeof(DependencyInjection).Assembly);

        services.AddScoped<ICategoryService, CategoryService>();
        services.AddScoped<IProductService, ProductService>();
        services.AddScoped<ICustomerService, CustomerService>();
        services.AddScoped<ISupplierService, SupplierService>();
        services.AddScoped<ISalesInvoiceService, SalesInvoiceService>();
        services.AddScoped<IPurchaseService, PurchaseService>();
        services.AddScoped<IDepartmentService, DepartmentService>();
        services.AddScoped<IEmployeeService, EmployeeService>();
        services.AddScoped<IDashboardService, DashboardService>();

        return services;
    }
}
