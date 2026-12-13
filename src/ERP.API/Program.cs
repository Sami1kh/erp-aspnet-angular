using System.Text;
using ERP.API.Middleware;
using ERP.Application;
using ERP.Application.Settings;
using ERP.Infrastructure;
using ERP.Infrastructure.Persistence;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using FluentValidation.AspNetCore;
using Microsoft.OpenApi.Models;

var builder = WebApplication.CreateBuilder(args);

// PaaS hosts (Render, Railway, ...) inject PORT and expect the app to bind it.
var port = Environment.GetEnvironmentVariable("PORT");
if (!string.IsNullOrEmpty(port))
    builder.WebHost.UseUrls($"http://*:{port}");

// ---------- Services (composition root) ----------
builder.Services.AddApplicationServices();
builder.Services.AddInfrastructureServices(builder.Configuration);
builder.Services.AddControllers();
builder.Services.AddFluentValidationAutoValidation();
builder.Services.AddEndpointsApiExplorer();

// JWT authentication: validate signature, issuer, audience and lifetime.
var jwtSettings = builder.Configuration.GetSection(JwtSettings.SectionName).Get<JwtSettings>()!;
builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidateLifetime = true,
        ValidateIssuerSigningKey = true,
        ValidIssuer = jwtSettings.Issuer,
        ValidAudience = jwtSettings.Audience,
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSettings.SecretKey)),
        ClockSkew = TimeSpan.Zero
    };
});
builder.Services.AddAuthorization();

// Allow a future frontend (Angular/React dev servers) to call the API.
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
    {
        var origins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>()
                      ?? new[] { "http://localhost:4200", "http://localhost:5173", "http://localhost:3000" };
        policy.WithOrigins(origins).AllowAnyHeader().AllowAnyMethod();
    });
});

// Swagger UI with a JWT "Authorize" lock button.
builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "ERP API",
        Version = "v1",
        Description = "ASP.NET Core ERP: auth (Identity + JWT), catalog, CRM, sales/purchases with stock, HR and dashboard."
    });

    options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Name = "Authorization",
        Type = SecuritySchemeType.Http,
        Scheme = "bearer",
        BearerFormat = "JWT",
        In = ParameterLocation.Header,
        Description = "Paste the access token returned from POST /api/auth/login"
    });
    options.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = "Bearer" }
            },
            Array.Empty<string>()
        }
    });
});

var app = builder.Build();

// ---------- Database initialisation (development convenience) ----------
// Sqlite demo: EnsureCreated builds the schema from the model.
// SqlServer: apply EF migrations (see README: dotnet ef migrations add Initial ...).
using (var scope = app.Services.CreateScope())
{
    var context = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    var provider = app.Configuration["Database:Provider"] ?? "Sqlite";
    if (string.Equals(provider, "SqlServer", StringComparison.OrdinalIgnoreCase))
    {
        try { await context.Database.MigrateAsync(); }
        catch (Exception ex)
        {
            app.Logger.LogWarning(ex, "Migrations failed - falling back to EnsureCreated. Generate migrations first (see README).");
            await context.Database.EnsureCreatedAsync();
        }
    }
    else
    {
        await context.Database.EnsureCreatedAsync();
    }
}
await DbSeeder.SeedAsync(app.Services);

// ---------- Pipeline ----------
app.UseMiddleware<ExceptionMiddleware>();

// Swagger stays enabled in this demo/portfolio deployment so reviewers can
// explore the API live. Gate it by environment in a real production system.
app.UseSwagger();
app.UseSwaggerUI();

app.UseCors("AllowFrontend");
app.UseStaticFiles();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

// Single-service deployment: in Docker the Angular production build is copied
// into wwwroot, so serve the SPA for client-side routes (API routes win first).
app.MapFallbackToFile("index.html");

app.Run();
