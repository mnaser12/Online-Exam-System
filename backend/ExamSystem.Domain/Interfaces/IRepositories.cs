using ExamSystem.Domain.Entities;

namespace ExamSystem.Domain.Interfaces;

public record StoredProcResult(int StatusCode, string Message, int? OutputId = null, int? OutputNumber = null);

public interface IExamStoredProcedureExecutor
{
    Task<StoredProcResult> StartExamAttemptAsync(int examId, int studentId, CancellationToken ct = default);
    Task<StoredProcResult> SaveStudentAnswerAsync(int attemptId, int studentId, int questionId, string? selectedOption, CancellationToken ct = default);
    Task SubmitAndGradeExamAsync(int attemptId, string submissionType, CancellationToken ct = default);
    Task<StoredProcResult> SetResultsReleasedAsync(int examId, int userId, string userRole, bool release, CancellationToken ct = default);
}

public interface IExamRepository
{
    Task<User?> GetUserByIdAsync(int userId);
    Task<User?> GetUserByEmailAsync(string normalizedEmail);
    Task<bool> EmailExistsAsync(string normalizedEmail);
    Task<bool> StudentNumberExistsAsync(string normalizedStudentNumber);
    Task AddUserAsync(User user);
    Task<List<User>> SearchUsersAsync(string? search, string? role);
    Task<Dictionary<int, List<Enrollment>>> GetEnrollmentsForUsersAsync(IEnumerable<int> userIds);

    Task<List<Course>> GetAllCoursesWithInstructorAsync();
    Task<Course?> GetCourseByIdAsync(int courseId);
    Task<List<int>> GetValidCourseIdsAsync(IEnumerable<int> courseIds);
    Task<List<int>> GetEnrolledCourseIdsAsync(int studentId);
    Task<bool> IsStudentEnrolledAsync(int studentId, int courseId);
    Task<Enrollment?> GetEnrollmentAsync(int studentId, int courseId);
    Task AddEnrollmentAsync(Enrollment enrollment);
    void RemoveEnrollment(Enrollment enrollment);

    Task<List<Question>> GetQuestionsAsync(int? instructorIdFilter, int? courseId);
    Task<Question?> GetQuestionByIdAsync(int questionId);
    Task<List<Question>> GetQuestionsByIdsAsync(IEnumerable<int> questionIds);
    Task<bool> IsQuestionAssignedToAnyExamAsync(int questionId);
    Task AddQuestionAsync(Question question);
    void RemoveQuestion(Question question);

    Task<List<Exam>> GetExamsByCourseIdsAsync(IEnumerable<int> courseIds, bool excludeDrafts);
    Task<List<Exam>> GetManagedExamsAsync(int? instructorIdFilter);
    Task<Exam?> GetExamWithQuestionsAsync(int examId);
    Task<Exam?> GetExamByIdAsync(int examId);
    Task AddExamAsync(Exam exam);
    void ReplaceExamQuestions(Exam exam, IEnumerable<ExamQuestion> newQuestions);

    Task<List<ExamAttempt>> GetStudentAttemptsForExamAsync(int examId, int studentId);
    Task<List<ExamAttempt>> GetStudentAttemptsByExamIdsAsync(IEnumerable<int> examIds, int studentId);
    Task<List<ExamAttempt>> GetCompletedAttemptsByStudentAsync(int studentId);
    Task<List<ExamAttempt>> GetCompletedAttemptsByExamAsync(int examId);
    Task<ExamAttempt?> GetAttemptFullDetailsAsync(int attemptId);
    Task<Dictionary<int, int>> GetCompletedSubmissionCountsByExamIdsAsync(IEnumerable<int> examIds);
    Task<int> GetActiveEnrollmentCountByCourseIdsAsync(IEnumerable<int> courseIds);
    Task<List<ExamAttempt>> GetCompletedAttemptsByExamIdsAsync(IEnumerable<int> examIds);

    Task ExecuteInTransactionAsync(Func<Task> action);
    Task SaveChangesAsync();
}

