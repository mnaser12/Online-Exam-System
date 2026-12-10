using ExamSystem.Domain.Exceptions;

namespace ExamSystem.API.Middleware;

public class DomainExceptionMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<DomainExceptionMiddleware> _logger;
    private readonly IHostEnvironment _env;

    public DomainExceptionMiddleware(RequestDelegate next, ILogger<DomainExceptionMiddleware> logger, IHostEnvironment env)
    {
        _next = next;
        _logger = logger;
        _env = env;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try { await _next(context); }
        catch (DomainValidationException ex) { context.Response.StatusCode = StatusCodes.Status400BadRequest; await context.Response.WriteAsJsonAsync(new { message = ex.Message }); }
        catch (UnauthorizedAccessException ex) { context.Response.StatusCode = StatusCodes.Status401Unauthorized; await context.Response.WriteAsJsonAsync(new { message = ex.Message }); }
        catch (ForbiddenAccessException ex) { context.Response.StatusCode = StatusCodes.Status403Forbidden; await context.Response.WriteAsJsonAsync(new { message = ex.Message }); }
        catch (NotFoundException ex) { context.Response.StatusCode = StatusCodes.Status404NotFound; await context.Response.WriteAsJsonAsync(new { message = ex.Message }); }
        catch (ConflictException ex) { context.Response.StatusCode = StatusCodes.Status409Conflict; await context.Response.WriteAsJsonAsync(new { message = ex.Message }); }
        catch (Exception ex)
        {
            var traceId = context.TraceIdentifier;
            _logger.LogError(ex, "Unhandled server exception (TraceId: {TraceId})", traceId);
            context.Response.StatusCode = StatusCodes.Status500InternalServerError;
            var msg = _env.IsDevelopment() ? (ex.InnerException?.Message ?? ex.Message) : "An unexpected server error occurred. Please contact support.";
            await context.Response.WriteAsJsonAsync(new { message = msg, traceId });
        }
    }
}
