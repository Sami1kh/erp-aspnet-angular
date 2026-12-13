using ERP.Domain.Common;

namespace ERP.Domain.Entities;

public class Product : BaseEntity
{
    public string Name { get; set; } = string.Empty;

    /// <summary>Stock-keeping unit, unique in the system (e.g. LAP-001).</summary>
    public string SKU { get; set; } = string.Empty;

    public string? Description { get; set; }

    /// <summary>Selling price.</summary>
    public decimal Price { get; set; }

    public decimal CostPrice { get; set; }

    public int StockQuantity { get; set; }

    public int ReorderLevel { get; set; } = 5;

    public bool IsActive { get; set; } = true;

    public Guid CategoryId { get; set; }
    public Category Category { get; set; } = null!;

    public Guid? SupplierId { get; set; }
    public Supplier? Supplier { get; set; }

    // Not mapped to the database (no column) - handy for DTOs / dashboard.
    public bool IsLowStock => StockQuantity <= ReorderLevel;
}
