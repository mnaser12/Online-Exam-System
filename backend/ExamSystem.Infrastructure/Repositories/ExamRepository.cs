using ExamSystem.Domain.Entities;
using ExamSystem.Application.Interfaces;
using ExamSystem.Domain.Interfaces;
using ExamSystem.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace ExamSystem.Infrastructure.Repositories;

public class ExamRepository : IExamRepository, IUserRepository, ICourseRepository, IQuestionRepository, IExamManagementRepository, IAttemptRepository, IUnitOfWork
{
    private readonly AppDbContext _context;
    public ExamRepository(AppDbContext context) => _context = context;

    public Task<User?> GetUserByIdAsync(int userId) => _context.Users.FindAsync(userId).AsTask();
    public Task<User?> GetUserByEmailAsync(string normalizedEmail) => _context.Users.FirstOrDefaultAsync(u => u.Email.ToLower() == normalizedEmail);
    public async Task<bool> EmailExistsAsync(string normalizedEmail) => await _context.Users.CountAsync(u => u.Email.ToLower() == normalizedEmail) > 0;
    public async Task<bool> StudentNumberExistsAsync(string normalizedStudentNumber) => await _context.Users.CountAsync(u => u.StudentNumber != null && u.StudentNumber.ToUpper() == normalizedStudentNumber) > 0;
    public async Task AddUserAsync(User user) => await _context.Users.AddAsync(user);

    public async Task<List<User>> SearchUsersAsync(string? search, string? role)
    {
        var query = _context.Users.AsQueryable();
        if (!string.IsNullOrWhiteSpace(role)) query = query.Where(u => u.Role == role.Trim().ToUpperInvariant());
        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim().ToLowerInvariant();
            query = query.Where(u => u.FullName.ToLower().Contains(term) || u.Email.ToLower().Contains(term) || (u.StudentNumber != null && u.StudentNumber.ToLower().Contains(term)));
        }
        return await query.OrderBy(u => u.UserId).ToListAsync();
    }

    public async Task<Dictionary<int, List<Enrollment>>> GetEnrollmentsForUsersAsync(IEnumerable<int> userIds)
    {
        var ids = userIds.ToList();
        var enrollments = await _context.Enrollments.Include(e => e.Course).Where(e => ids.Contains(e.StudentId)).ToListAsync();
        return enrollments.GroupBy(e => e.StudentId).ToDictionary(g => g.Key, g => g.ToList());
    }

    public Task<List<Course>> GetAllCoursesWithInstructorAsync() => _context.Courses.Include(c => c.Instructor).OrderBy(c => c.CourseCode).ToListAsync();
    public Task<Course?> GetCourseByIdAsync(int courseId) => _context.Courses.FindAsync(courseId).AsTask();
    public Task<List<int>> GetValidCourseIdsAsync(IEnumerable<int> courseIds) => _context.Courses.Where(c => courseIds.Contains(c.CourseId)).Select(c => c.CourseId).ToListAsync();
    public Task<List<int>> GetEnrolledCourseIdsAsync(int studentId) => _context.Enrollments.Where(e => e.StudentId == studentId && e.Status == "ACTIVE").Select(e => e.CourseId).Distinct().ToListAsync();
    public async Task<bool> IsStudentEnrolledAsync(int studentId, int courseId) => await _context.Enrollments.CountAsync(e => e.StudentId == studentId && e.CourseId == courseId && e.Status == "ACTIVE") > 0;
    public Task<Enrollment?> GetEnrollmentAsync(int studentId, int courseId) => _context.Enrollments.FirstOrDefaultAsync(e => e.StudentId == studentId && e.CourseId == courseId && e.Status == "ACTIVE");
    public async Task AddEnrollmentAsync(Enrollment enrollment) => await _context.Enrollments.AddAsync(enrollment);
    public void RemoveEnrollment(Enrollment enrollment) => _context.Enrollments.Remove(enrollment);

    public async Task<List<Question>> GetQuestionsAsync(int? instructorIdFilter, int? courseId)
    {
        var query = _context.Questions.Include(q => q.Course).AsQueryable();
        if (instructorIdFilter.HasValue) query = query.Where(q => q.Course!.InstructorId == instructorIdFilter.Value || q.CreatedBy == instructorIdFilter.Value);
        if (courseId.HasValue && courseId.Value > 0) query = query.Where(q => q.CourseId == courseId.Value);
        return await query.OrderByDescending(q => q.QuestionId).ToListAsync();
    }

    public Task<Question?> GetQuestionByIdAsync(int questionId) => _context.Questions.Include(q => q.Course).FirstOrDefaultAsync(q => q.QuestionId == questionId);
    public Task<List<Question>> GetQuestionsByIdsAsync(IEnumerable<int> questionIds) => _context.Questions.Where(q => questionIds.Contains(q.QuestionId)).ToListAsync();
    public async Task<bool> IsQuestionAssignedToAnyExamAsync(int questionId) => await _context.ExamQuestions.CountAsync(eq => eq.QuestionId == questionId) > 0;
    public async Task AddQuestionAsync(Question question) => await _context.Questions.AddAsync(question);
    public void RemoveQuestion(Question question) => _context.Questions.Remove(question);

    public async Task<List<Exam>> GetExamsByCourseIdsAsync(IEnumerable<int> courseIds, bool excludeDrafts)
    {
        var ids = courseIds.ToList();
        var query = _context.Exams.Include(e => e.Course).Where(e => ids.Contains(e.CourseId));
        if (excludeDrafts) query = query.Where(e => e.Status != "DRAFT");
        return await query.ToListAsync();
    }

    public async Task<List<Exam>> GetManagedExamsAsync(int? instructorIdFilter)
    {
        var query = _context.Exams.Include(e => e.Course).Include(e => e.ExamQuestions).AsQueryable();
        if (instructorIdFilter.HasValue) query = query.Where(e => e.CreatedBy == instructorIdFilter.Value || e.Course!.InstructorId == instructorIdFilter.Value);
        return await query.OrderByDescending(e => e.ExamId).ToListAsync();
    }

    public Task<Exam?> GetExamWithQuestionsAsync(int examId) =>
        _context.Exams.Include(e => e.Course).Include(e => e.ExamQuestions).ThenInclude(eq => eq.Question).FirstOrDefaultAsync(e => e.ExamId == examId);
    public Task<Exam?> GetExamByIdAsync(int examId) => _context.Exams.Include(e => e.Course).FirstOrDefaultAsync(e => e.ExamId == examId);
    public async Task AddExamAsync(Exam exam) => await _context.Exams.AddAsync(exam);

    public void ReplaceExamQuestions(Exam exam, IEnumerable<ExamQuestion> newQuestions)
    {
        _context.ExamQuestions.RemoveRange(exam.ExamQuestions);
        _context.ExamQuestions.AddRange(newQuestions);
    }

    public Task<List<ExamAttempt>> GetStudentAttemptsForExamAsync(int examId, int studentId) =>
        _context.ExamAttempts.Include(a => a.StudentAnswers).Where(a => a.ExamId == examId && a.StudentId == studentId).OrderByDescending(a => a.AttemptNumber).ToListAsync();
    public async Task<List<ExamAttempt>> GetStudentAttemptsByExamIdsAsync(IEnumerable<int> examIds, int studentId)
    {
        var ids = examIds.Distinct().ToList();
        if (ids.Count == 0) return new List<ExamAttempt>();
        return await _context.ExamAttempts
            .AsNoTracking()
            .Where(a => ids.Contains(a.ExamId) && a.StudentId == studentId)
            .OrderByDescending(a => a.AttemptNumber)
            .ToListAsync();
    }
    public Task<List<ExamAttempt>> GetCompletedAttemptsByStudentAsync(int studentId) =>
        _context.ExamAttempts.AsNoTracking().Include(a => a.Exam!).ThenInclude(e => e.Course).Where(a => a.StudentId == studentId && a.Status != "IN_PROGRESS").OrderByDescending(a => a.SubmittedAt).ToListAsync();
    public Task<List<ExamAttempt>> GetCompletedAttemptsByExamAsync(int examId) =>
        _context.ExamAttempts.Include(a => a.Student).Where(a => a.ExamId == examId && a.Status != "IN_PROGRESS").OrderByDescending(a => a.ObtainedMarks).ToListAsync();
    public Task<ExamAttempt?> GetAttemptFullDetailsAsync(int attemptId) =>
        _context.ExamAttempts.AsNoTracking().Include(a => a.Exam!).ThenInclude(e => e.Course).Include(a => a.Exam!).ThenInclude(e => e.ExamQuestions).ThenInclude(eq => eq.Question).Include(a => a.StudentAnswers).FirstOrDefaultAsync(a => a.AttemptId == attemptId);

    public async Task<Dictionary<int, int>> GetCompletedSubmissionCountsByExamIdsAsync(IEnumerable<int> examIds)
    {
        var ids = examIds.ToList();
        return await _context.ExamAttempts.Where(a => ids.Contains(a.ExamId) && a.Status != "IN_PROGRESS")
            .GroupBy(a => a.ExamId).Select(g => new { ExamId = g.Key, Count = g.Count() }).ToDictionaryAsync(x => x.ExamId, x => x.Count);
    }

    public async Task<int> GetActiveEnrollmentCountByCourseIdsAsync(IEnumerable<int> courseIds)
    {
        var ids = courseIds.Distinct().ToList();
        if (ids.Count == 0) return 0;
        return await _context.Enrollments
            .Where(e => ids.Contains(e.CourseId) && e.Status == "ACTIVE")
            .Select(e => e.StudentId)
            .Distinct()
            .CountAsync();
    }

    public async Task<List<ExamAttempt>> GetCompletedAttemptsByExamIdsAsync(IEnumerable<int> examIds)
    {
        var ids = examIds.Distinct().ToList();
        if (ids.Count == 0) return new List<ExamAttempt>();
        return await _context.ExamAttempts
            .Include(a => a.Student)
            .Include(a => a.Exam!).ThenInclude(e => e.Course)
            .Where(a => ids.Contains(a.ExamId) && a.Status != "IN_PROGRESS")
            .OrderByDescending(a => a.SubmittedAt)
            .ToListAsync();
    }

    public async Task ExecuteInTransactionAsync(Func<Task> action)
    {
        if (_context.Database.CurrentTransaction != null) { await action(); return; }
        await using var tx = await _context.Database.BeginTransactionAsync();
        try { await action(); await tx.CommitAsync(); }
        catch { await tx.RollbackAsync(); throw; }
    }

    public Task SaveChangesAsync() => _context.SaveChangesAsync();
}





