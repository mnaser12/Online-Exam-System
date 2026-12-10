using ExamSystem.Application.DTOs;
using ExamSystem.Domain.Entities;

namespace ExamSystem.Application.Interfaces;

public interface IPasswordHasher { string Hash(string plainText); bool Verify(string plainText, string hash); }
public interface IJwtTokenGenerator { (string Token, DateTime ExpiresAt) GenerateToken(User user); }
public interface IAuthService { Task<object> RegisterStudentAsync(RegisterStudentRequestDto dto); Task<AuthResponseDto> LoginAsync(LoginRequestDto dto); }
public interface ICourseService { Task<object> GetPublicCoursesAsync(); Task<object> GetMyCoursesAsync(int userId, string role); }
public interface IQuestionBankService
{
    Task<object> GetQuestionsAsync(int userId, string role, int? courseId);
    Task<object> CreateQuestionAsync(int userId, string role, QuestionDto dto);
    Task<object> UpdateQuestionAsync(int id, int userId, string role, QuestionDto dto);
    Task<object> DeleteQuestionAsync(int id, int userId, string role);
}
public interface IExamService
{
    Task<object> GetStudentExamsAsync(int studentId);
    Task<object> GetManagedExamsAsync(int userId, string role);
    Task<object> GetExamDetailsAsync(int id, int userId, string role);
    Task<object> CreateExamAsync(int userId, string role, CreateUpdateExamDto dto);
    Task<object> UpdateExamAsync(int id, int userId, string role, CreateUpdateExamDto dto);
    Task<object> AssignQuestionsAsync(int id, int userId, string role, AssignExamQuestionsDto dto);
    Task<object> UpdateStatusAsync(int id, int userId, string role, string status);
}
public interface IAttemptService
{
    Task<object> StartOrResumeExamAsync(int examId, int studentId);
    Task<object> SaveAnswerAsync(int attemptId, int studentId, SaveAnswerRequestDto dto);
    Task<object> SubmitExamAsync(int attemptId, int studentId, SubmitExamRequestDto dto);
}
public interface IResultService
{
    Task<object> GetStudentResultsAsync(int studentId);
    Task<object> GetAttemptBreakdownAsync(int attemptId, int studentId);
    Task<object> GetExamReportAsync(int examId, int userId, string role);
    Task<object> ToggleResultReleaseAsync(int examId, int userId, string role, bool release);
    Task<object> GetManagementDashboardAsync(int userId, string role);
    Task<object> GetAttemptDetailsForManagementAsync(int attemptId, int userId, string role);
}
public interface IUserManagementService
{
    Task<object> SearchUsersAsync(string? search, string? role);
    Task<object> EnrollStudentAsync(int studentId, int courseId, int callerUserId = 0, string callerRole = "ADMIN");
    Task<object> UnenrollStudentAsync(int studentId, int courseId, int callerUserId = 0, string callerRole = "ADMIN");
    Task<object> SetAccountStatusAsync(int userId, bool isActive);
    Task<object> GetStudentHistoryAsync(int studentId, int callerId, string role);
}



