using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using ExamSystem.Application.Interfaces;
using ExamSystem.Domain.Entities;
using ExamSystem.Domain.Interfaces;
using ExamSystem.Infrastructure.Persistence;
using ExamSystem.Infrastructure.Repositories;
using ExamSystem.Infrastructure.StoredProcedures;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.IdentityModel.Tokens;

namespace ExamSystem.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        var connStr = configuration.GetConnectionString("OracleConnection")
            ?? throw new InvalidOperationException("OracleConnection string is not configured.");

        services.AddDbContext<AppDbContext>(options => options.UseOracle(connStr, o => o.UseOracleSQLCompatibility(OracleSQLCompatibility.DatabaseVersion19)));

        services.AddScoped<ExamRepository>();
        services.AddScoped<IExamRepository>(sp => sp.GetRequiredService<ExamRepository>());
        services.AddScoped<IUserRepository>(sp => sp.GetRequiredService<ExamRepository>());
        services.AddScoped<ICourseRepository>(sp => sp.GetRequiredService<ExamRepository>());
        services.AddScoped<IQuestionRepository>(sp => sp.GetRequiredService<ExamRepository>());
        services.AddScoped<IExamManagementRepository>(sp => sp.GetRequiredService<ExamRepository>());
        services.AddScoped<IAttemptRepository>(sp => sp.GetRequiredService<ExamRepository>());
        services.AddScoped<IUnitOfWork>(sp => sp.GetRequiredService<ExamRepository>());

        services.AddScoped<IExamStoredProcedureExecutor, OracleStoredProcedureExecutor>();
        services.AddScoped<IPasswordHasher, BcryptPasswordHasher>();
        services.AddScoped<IJwtTokenGenerator, JwtTokenGenerator>();
        services.AddScoped<IDatabaseSeeder, DatabaseSeeder>();

        return services;
    }
}

public class BcryptPasswordHasher : IPasswordHasher
{
    public string Hash(string plainText) => BCrypt.Net.BCrypt.HashPassword(plainText);
    public bool Verify(string plainText, string hash) => BCrypt.Net.BCrypt.Verify(plainText, hash);
}

public class DatabaseSeeder : IDatabaseSeeder
{
    private readonly AppDbContext _db;
    public DatabaseSeeder(AppDbContext db) => _db = db;

    public void SeedDemoPasswords()
    {
        var demoEmails = new[] { "sara.haddad@student.edu", "tariq.mansoor@galaxyexam.edu", "admin@galaxyexam.edu" };
        var validHash = BCrypt.Net.BCrypt.HashPassword("Password123!");
        var demoUsers = _db.Users.Where(u => demoEmails.Contains(u.Email)).ToList();
        foreach (var u in demoUsers) u.PasswordHash = validHash;
        if (demoUsers.Count > 0) _db.SaveChanges();
    }
}

public class JwtTokenGenerator : IJwtTokenGenerator
{
    private readonly IConfiguration _config;
    public JwtTokenGenerator(IConfiguration config) => _config = config;

    public (string Token, DateTime ExpiresAt) GenerateToken(User user)
    {
        var jwtKey = _config["Jwt:Key"] ?? throw new InvalidOperationException("Jwt:Key must be configured via User Secrets or environment variables.");
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);
        var expiresAt = DateTime.UtcNow.AddHours(8);

        var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, user.UserId.ToString()),
            new(ClaimTypes.Email, user.Email),
            new(ClaimTypes.Name, user.FullName),
            new(ClaimTypes.Role, user.Role)
        };

        var token = new JwtSecurityToken(
            issuer: _config["Jwt:Issuer"] ?? "GalaxyExamAPI",
            audience: _config["Jwt:Audience"] ?? "GalaxyExamClient",
            claims: claims,
            expires: expiresAt,
            signingCredentials: creds
        );

        return (new JwtSecurityTokenHandler().WriteToken(token), expiresAt);
    }
}


