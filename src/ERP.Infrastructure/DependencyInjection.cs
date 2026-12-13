using ERP.Application.Interfaces.Repositories;
using ERP.Application.Interfaces.Services;
using ERP.Application.Settings;
using ERP.Infrastructure.Identity;
using ERP.Infrastructure.Persistence;
using ERP.Infrastructure.Services;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace ERP.Infrastructure;

/// <summary>
/// Infrastructure registration: pick the EF provider from configuration
/// ("Database:Provider" = Sqlite for zero-install demo, SqlServer for on-prem ERP,
/// PostgreSql for cloud deploys such as Render), register Identity, UnitOfWork
/// and the auth services.
/// </summary>
public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructureServices(this IServiceCollection services, IConfiguration configuration)
    {
        services.Configure<JwtSettings>(configuration.GetSection(JwtSettings.SectionName));

        var provider = configuration["Database:Provider"] ?? "Sqlite";

        if (string.Equals(provider, "SqlServer", StringComparison.OrdinalIgnoreCase))
        {
            services.AddDbContext<AppDbContext>(options =>
                options.UseSqlServer(configuration.GetConnectionString("SqlServerConnection")));
        }
        else if (string.Equals(provider, "PostgreSql", StringComparison.OrdinalIgnoreCase))
        {
            // Render issues the database connection string as a URI
            // (postgres://user:pass@host:port/db). EF/Npgsql's connection-string
            // builder only accepts key=value format, so normalize URIs first.
            services.AddDbContext<AppDbContext>(options =>
                options.UseNpgsql(NormalizePostgresConnectionString(
                    configuration.GetConnectionString("PostgresConnection"))));
        }
        else
        {
            services.AddDbContext<AppDbContext>(options =>
                options.UseSqlite(configuration.GetConnectionString("DefaultConnection")));
        }

        services.AddIdentity<AppUser, IdentityRole<Guid>>(options =>
            {
                // Demo-friendly password policy; tighten it for production.
                options.Password.RequireDigit = true;
                options.Password.RequireUppercase = true;
                options.Password.RequiredLength = 8;
            })
            .AddEntityFrameworkStores<AppDbContext>()
            .AddDefaultTokenProviders();

        services.AddScoped<IUnitOfWork, UnitOfWork>();
        services.AddScoped<IJwtTokenService, JwtTokenService>();
        services.AddScoped<IAuthService, AuthService>();

        return services;
    }

    /// <summary>
    /// Converts a postgres:// URI (as issued by Render) into the key=value
    /// format Npgsql's connection-string builder requires. Key=value inputs
    /// pass through unchanged.
    /// </summary>
    private static string NormalizePostgresConnectionString(string? connectionString)
    {
        if (string.IsNullOrWhiteSpace(connectionString))
            return connectionString ?? string.Empty;

        var cs = connectionString.Trim();
        var isUri = cs.StartsWith("postgres://", StringComparison.OrdinalIgnoreCase)
                    || cs.StartsWith("postgresql://", StringComparison.OrdinalIgnoreCase);
        if (!isUri)
            return cs;

        var uri = new Uri(cs);
        var userInfo = Uri.UnescapeDataString(uri.UserInfo ?? string.Empty);
        var parts = userInfo.Split(':', 2);
        var username = parts[0];
        var password = parts.Length > 1 ? parts[1] : string.Empty;
        var database = Uri.UnescapeDataString(uri.AbsolutePath.Trim('/'));
        var port = uri.Port > 0 ? uri.Port : 5432;

        return $"Host={uri.Host};Port={port};Database={database};Username={username};Password={password};SSL Mode=Prefer";
    }
}
