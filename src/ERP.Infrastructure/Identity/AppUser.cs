using Microsoft.AspNetCore.Identity;

namespace ERP.Infrastructure.Identity;

/// <summary>
/// Application user for ASP.NET Identity. Kept in Infrastructure so the
/// Domain layer stays free of Identity/EF dependencies; business code only
/// sees DTOs and interfaces.
/// </summary>
public class AppUser : IdentityUser<Guid>
{
    public string FullName { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
