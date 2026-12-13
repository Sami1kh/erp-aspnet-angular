namespace ERP.Domain.Common;

/// <summary>
/// Base class for every business entity.
/// Provides identity, audit fields and soft-delete flag so the
/// infrastructure layer can apply them consistently (see AppDbContext).
/// </summary>
public abstract class BaseEntity
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }
    public bool IsDeleted { get; set; }
}
