using System.Net;
using System.Text.Json;
using ERP.Application.Common;
using FluentValidation;

namespace ERP.API.Middleware;

/// <summary>
/// Global exception handler: services throw domain exceptions
/// (BusinessException / NotFoundException / ...) and this middleware
/// translates them into the uniform ApiResponse JSON with the right status code.
/// </summary>
public class ExceptionMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<ExceptionMiddleware> _logger;
    private readonly IWebHostEnvironment _env;

    public ExceptionMiddleware(RequestDelegate next, ILogger<ExceptionMiddleware> logger, IWebHostEnvironment env)
    {
        _next = next;
        _logger = logger;
        _env = env;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (Exception ex)
        {
            await HandleExceptionAsync(context, ex);
        }
    }

    private async Task HandleExceptionAsync(HttpContext context, Exception exception)
    {
        _logger.LogError(exception, "Unhandled exception: {Message}", exception.Message);

        var (statusCode, message, errors) = exception switch
        {
            NotFoundException => (HttpStatusCode.NotFound, exception.Message, (List<string>?)null),
            UnauthorizedAppException => (HttpStatusCode.Unauthorized, exception.Message, (List<string>?)null),
            BusinessException => (HttpStatusCode.BadRequest, exception.Message, (List<string>?)null),
            ValidationException v => (HttpStatusCode.BadRequest, "Validation failed.",
                v.Errors.Select(e => e.ErrorMessage).ToList()),
            _ => (HttpStatusCode.InternalServerError,
                _env.IsDevelopment() ? exception.Message : "An unexpected error occurred.",
                (List<string>?)null)
        };

        context.Response.ContentType = "application/json";
        context.Response.StatusCode = (int)statusCode;

        var payload = JsonSerializer.Serialize(ApiResponse.Fail(message, errors),
            new JsonSerializerOptions { PropertyNamingPolicy = JsonNamingPolicy.CamelCase });
        await context.Response.WriteAsync(payload);
    }
}
