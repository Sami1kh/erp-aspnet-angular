using ERP.Application.Common;
using ERP.Application.DTOs.Operations;
using ERP.Application.Services;
using ERP.Domain.Entities;
using ERP.Infrastructure.Persistence;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace ERP.Tests;

/// <summary>
/// Integration-style unit tests: a real EF Core context over an in-memory
/// SQLite database, so the sales-invoice transaction logic is tested
/// against actual persistence - not mocks.
/// </summary>
public class SalesInvoiceServiceTests : IDisposable
{
    private readonly SqliteConnection _connection;
    private readonly AppDbContext _context;
    private readonly SalesInvoiceService _service;
    private readonly ProductService _productService;
    private readonly Product _product;
    private readonly Customer _customer;

    public SalesInvoiceServiceTests()
    {
        _connection = new SqliteConnection("DataSource=:memory:");
        _connection.Open();

        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseSqlite(_connection)
            .Options;
        _context = new AppDbContext(options);
        _context.Database.EnsureCreated();

        var category = new Category { Name = "Electronics" };
        _product = new Product
        {
            Name = "Test Laptop",
            SKU = "LAP-TEST",
            Price = 100m,
            CostPrice = 70m,
            StockQuantity = 10,
            Category = category
        };
        _customer = new Customer { Name = "Test Customer", Phone = "01000000000" };
        _context.Products.Add(_product);
        _context.Customers.Add(_customer);
        _context.SaveChanges();

        var uow = new UnitOfWork(_context);
        _service = new SalesInvoiceService(uow);
        _productService = new ProductService(uow);
    }

    [Fact]
    public async Task CreateInvoice_CalculatesTotalWithVat_AndDeductsStock()
    {
        var dto = new CreateSalesInvoiceDto
        {
            CustomerId = _customer.Id,
            Items = new List<CreateInvoiceItemDto>
            {
                new() { ProductId = _product.Id, Quantity = 2 }
            }
        };

        var invoice = await _service.CreateAsync(dto);

        // SubTotal 2*100=200, VAT 14% = 28, Total = 228
        Assert.Equal(200m, invoice.SubTotal);
        Assert.Equal(28m, invoice.TaxAmount);
        Assert.Equal(228m, invoice.Total);
        Assert.Equal(8, _product.StockQuantity);
    }

    [Fact]
    public async Task CreateInvoice_Throws_WhenStockIsInsufficient()
    {
        var dto = new CreateSalesInvoiceDto
        {
            CustomerId = _customer.Id,
            Items = new List<CreateInvoiceItemDto>
            {
                new() { ProductId = _product.Id, Quantity = 999 }
            }
        };

        await Assert.ThrowsAsync<BusinessException>(() => _service.CreateAsync(dto));
        Assert.Equal(10, _product.StockQuantity); // transaction rolled back
    }

    [Fact]
    public async Task AdjustStock_PreventsNegativeStock()
    {
        var dto = new ERP.Application.DTOs.Catalog.AdjustStockDto { QuantityDelta = -999 };

        await Assert.ThrowsAsync<BusinessException>(
            () => _productService.AdjustStockAsync(_product.Id, dto));
    }

    public void Dispose()
    {
        _context.Dispose();
        _connection.Dispose();
    }
}
