using ERP.Application.Common;
using ERP.Application.DTOs.Auth;
using ERP.Application.Interfaces.Services;
using ERP.Domain.Enums;
using ERP.Infrastructure.Identity;
using Microsoft.AspNetCore.Identity;

namespace ERP.Infrastructure.Services;

/// <summary>
/// Authentication backed by ASP.NET Identity (password hashing, lockout and
/// validation are handled by UserManager) + JWT issuing on login/register.
/// </summary>
public class AuthService : IAuthService
{
    private readonly UserManager<AppUser> _userManager;
    private readonly IJwtTokenService _jwtTokenService;

    public AuthService(UserManager<AppUser> userManager, IJwtTokenService jwtTokenService)
    {
        _userManager = userManager;
        _jwtTokenService = jwtTokenService;
    }

    public async Task<AuthResponse> RegisterAsync(RegisterRequest request, CancellationToken cancellationToken = default)
    {
        var existingByName = await _userManager.FindByNameAsync(request.UserName);
        if (existingByName is not null)
            throw new BusinessException($"Username '{request.UserName}' is already taken.");

        var existingByEmail = await _userManager.FindByEmailAsync(request.Email);
        if (existingByEmail is not null)
            throw new BusinessException($"Email '{request.Email}' is already registered.");

        var role = AppRoles.All.Contains(request.Role) ? request.Role : AppRoles.Sales;

        var user = new AppUser
        {
            FullName = request.FullName,
            UserName = request.UserName,
            Email = request.Email,
            EmailConfirmed = true
        };

        var result = await _userManager.CreateAsync(user, request.Password);
        if (!result.Succeeded)
        {
            var errors = result.Errors.Select(e => e.Description).ToList();
            throw new BusinessException("Could not create user: " + string.Join("; ", errors));
        }

        await _userManager.AddToRoleAsync(user, role);
        return await BuildAuthResponseAsync(user);
    }

    public async Task<AuthResponse> LoginAsync(LoginRequest request, CancellationToken cancellationToken = default)
    {
        var user = await _userManager.FindByNameAsync(request.UsernameOrEmail)
                   ?? await _userManager.FindByEmailAsync(request.UsernameOrEmail);

        if (user is null || !await _userManager.CheckPasswordAsync(user, request.Password))
            throw new UnauthorizedAppException("Invalid username/email or password.");

        return await BuildAuthResponseAsync(user);
    }

    private async Task<AuthResponse> BuildAuthResponseAsync(AppUser user)
    {
        var roles = (await _userManager.GetRolesAsync(user)).ToList();
        var (token, expires) = _jwtTokenService.GenerateToken(user, roles);

        return new AuthResponse
        {
            AccessToken = token,
            ExpiresAtUtc = expires,
            UserId = user.Id,
            FullName = user.FullName,
            UserName = user.UserName ?? string.Empty,
            Email = user.Email ?? string.Empty,
            Roles = roles
        };
    }
}
