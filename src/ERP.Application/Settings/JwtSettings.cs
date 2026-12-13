namespace ERP.Application.Settings;

/// <summary>Bound from the "Jwt" section of appsettings.json (Options pattern).</summary>
public class JwtSettings
{
    public const string SectionName = "Jwt";

    public string SecretKey { get; set; } = string.Empty;
    public string Issuer { get; set; } = "ERP.API";
    public string Audience { get; set; } = "ERP.Client";
    public int ExpiryMinutes { get; set; } = 120;
}
