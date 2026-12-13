using System.Linq.Expressions;
using ERP.Application.Mappings;
using ERP.Application.Common;
using ERP.Application.DTOs.Operations;
using ERP.Application.Interfaces.Repositories;
using ERP.Application.Interfaces.Services;
using ERP.Domain.Entities;
using ERP.Domain.Enums;

namespace ERP.Application.Services;

/// <summary>
/// The most important ERP use-case: creating a sales invoice must
/// (1) validate stock, (2) calculate totals + VAT, (3) deduct stock and
/// (4) persist everything atomically - so it runs inside a transaction.
/// </summary>
public class SalesInvoiceService : ISalesInvoiceService
{
    private const decimal TaxRate = 0.14m; // Egypt VAT

    private readonly IUnitOfWork _uow;

    public SalesInvoiceService(IUnitOfWork uow)
    {
        _uow = uow;
    }

    public async Task<PagedResult<SalesInvoiceDto>> GetPagedAsync(
        PaginationRequest request, Guid? customerId = null, InvoiceStatus? status = null,
        CancellationToken cancellationToken = default)
    {
        Expression<Func<SalesInvoice, bool>> predicate =
            i => (customerId == null || i.CustomerId == customerId)
              && (status == null || i.Status == status);

        if (!string.IsNullOrWhiteSpace(request.Search))
        {
            var search = request.Search.Trim();
            predicate = predicate.And(i => i.InvoiceNumber.Contains(search) || i.Customer.Name.Contains(search));
        }

        var (items, total) = await _uow.SalesInvoices.GetPagedAsync(
            predicate, request.EffectivePageNumber, request.EffectivePageSize,
            q => request.IsDescending ? q.OrderByDescending(i => i.InvoiceDate) : q.OrderBy(i => i.InvoiceDate),
            "Customer", "Items.Product");

        return new PagedResult<SalesInvoiceDto>
        {
            Items = items.Select(x => x.ToDto()).ToList(),
            TotalCount = total,
            PageNumber = request.EffectivePageNumber,
            PageSize = request.EffectivePageSize
        };
    }

    public async Task<SalesInvoiceDto> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
    {
        var entity = await _uow.SalesInvoices.GetByIdAsync(id, "Customer", "Items.Product")
            ?? throw new NotFoundException(nameof(SalesInvoice), id);
        return entity.ToDto();
    }

    public async Task<SalesInvoiceDto> CreateAsync(CreateSalesInvoiceDto dto, CancellationToken cancellationToken = default)
    {
        if (dto.Items is null || dto.Items.Count == 0)
            throw new BusinessException("Invoice must contain at least one item.");

        if (await _uow.Customers.GetByIdAsync(dto.CustomerId) is null)
            throw new NotFoundException(nameof(Customer), dto.CustomerId);

        // Aggregate quantities per product in case the same product appears twice.
        var quantities = dto.Items
            .GroupBy(i => i.ProductId)
            .ToDictionary(g => g.Key, g => g.Sum(i => i.Quantity));

        await using var transaction = await _uow.BeginTransactionAsync(cancellationToken);
        try
        {
            var invoiceItems = new List<InvoiceItem>();
            decimal subTotal = 0m;

            foreach (var item in dto.Items)
            {
                if (item.Quantity <= 0)
                    throw new BusinessException("Item quantity must be greater than zero.");

                var product = await _uow.Products.GetByIdAsync(item.ProductId)
                    ?? throw new NotFoundException(nameof(Product), item.ProductId);

                if (!product.IsActive)
                    throw new BusinessException($"Product '{product.Name}' is not active.");

                if (product.StockQuantity < quantities[item.ProductId])
                    throw new BusinessException(
                        $"Insufficient stock for '{product.Name}'. Available: {product.StockQuantity}, requested: {quantities[item.ProductId]}.");

                var unitPrice = item.UnitPrice > 0 ? item.UnitPrice : product.Price;
                var lineTotal = unitPrice * item.Quantity;
                subTotal += lineTotal;

                invoiceItems.Add(new InvoiceItem
                {
                    ProductId = product.Id,
                    Quantity = item.Quantity,
                    UnitPrice = unitPrice,
                    LineTotal = lineTotal
                });
            }

            // Deduct stock once per distinct product.
            foreach (var (productId, totalQuantity) in quantities)
            {
                var product = await _uow.Products.GetByIdAsync(productId)!;
                product!.StockQuantity -= totalQuantity;
                _uow.Products.Update(product);
            }

            if (dto.DiscountAmount < 0 || dto.DiscountAmount > subTotal)
                throw new BusinessException("Discount must be between 0 and the subtotal.");

            var taxable = subTotal - dto.DiscountAmount;
            var taxAmount = Math.Round(taxable * TaxRate, 2);
            var invoiceCount = await _uow.SalesInvoices.CountAsync();

            var invoice = new SalesInvoice
            {
                InvoiceNumber = $"INV-{DateTime.UtcNow:yyyyMMdd}-{(invoiceCount + 1):D4}",
                CustomerId = dto.CustomerId,
                InvoiceDate = DateTime.UtcNow,
                Status = dto.Status,
                SubTotal = subTotal,
                DiscountAmount = dto.DiscountAmount,
                TaxRate = TaxRate,
                TaxAmount = taxAmount,
                Total = taxable + taxAmount,
                Notes = dto.Notes,
                Items = invoiceItems
            };

            await _uow.SalesInvoices.AddAsync(invoice);
            await _uow.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);

            return await GetByIdAsync(invoice.Id, cancellationToken);
        }
        catch
        {
            await transaction.RollbackAsync(cancellationToken);
            throw;
        }
    }

    public async Task<SalesInvoiceDto> CancelAsync(Guid id, CancellationToken cancellationToken = default)
    {
        var invoice = await _uow.SalesInvoices.GetByIdAsync(id, "Items")
            ?? throw new NotFoundException(nameof(SalesInvoice), id);

        if (invoice.Status == InvoiceStatus.Cancelled)
            throw new BusinessException("Invoice is already cancelled.");

        await using var transaction = await _uow.BeginTransactionAsync(cancellationToken);
        try
        {
            // Return every sold unit back to stock.
            foreach (var item in invoice.Items)
            {
                var product = await _uow.Products.GetByIdAsync(item.ProductId);
                if (product is not null)
                {
                    product.StockQuantity += item.Quantity;
                    _uow.Products.Update(product);
                }
            }

            invoice.Status = InvoiceStatus.Cancelled;
            _uow.SalesInvoices.Update(invoice);
            await _uow.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);

            return await GetByIdAsync(invoice.Id, cancellationToken);
        }
        catch
        {
            await transaction.RollbackAsync(cancellationToken);
            throw;
        }
    }
}
