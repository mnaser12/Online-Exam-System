using ExamSystem.Application.Interfaces;
using ExamSystem.Application.Services;
using Microsoft.Extensions.DependencyInjection;

namespace ExamSystem.Application;

public static class ApplicationServiceExtensions
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddScoped<IAuthService, AuthService>();
        services.AddScoped<ICourseService, CourseService>();
        services.AddScoped<IQuestionBankService, QuestionBankService>();
        services.AddScoped<IExamService, ExamService>();
        services.AddScoped<IAttemptService, AttemptService>();
        services.AddScoped<IResultService, ResultService>();
        services.AddScoped<IUserManagementService, UserManagementService>();
        return services;
    }
}
