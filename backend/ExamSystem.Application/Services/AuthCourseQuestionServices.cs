using ExamSystem.Application.DTOs;
using ExamSystem.Application.Interfaces;
using ExamSystem.Domain.Entities;
using ExamSystem.Domain.Exceptions;
using ExamSystem.Domain.Interfaces;

namespace ExamSystem.Application.Services;

public class AuthService : IAuthService
{
    private readonly IExamRepository _repo;
    private readonly IPasswordHasher _hasher;
    private readonly IJwtTokenGenerator _jwt;
    public AuthService(IExamRepository repo, IPasswordHasher hasher, IJwtTokenGenerator jwt) { _repo = repo; _hasher = hasher; _jwt = jwt; }

    public async Task<object> RegisterStudentAsync(RegisterStudentRequestDto dto)
    {
        var email = dto.Email.Trim().ToLowerInvariant();
        var sNum = dto.StudentNumber.Trim().ToUpperInvariant();
        if (await _repo.EmailExistsAsync(email)) throw new ConflictException("An account with this email address already exists.");
        if (await _repo.StudentNumberExistsAsync(sNum)) throw new ConflictException("This student number is already registered.");

        var student = new User { FullName = dto.FullName.Trim(), Email = email, StudentNumber = sNum, PasswordHash = _hasher.Hash(dto.Password), Role = "STUDENT", IsActive = 1, CreatedAt = DateTime.UtcNow };
        await _repo.ExecuteInTransactionAsync(async () =>
        {
            await _repo.AddUserAsync(student);
            await _repo.SaveChangesAsync();
            if (dto.CourseIds is { Count: > 0 })
            {
                foreach (var cid in (await _repo.GetValidCourseIdsAsync(dto.CourseIds)).Distinct())
                    await _repo.AddEnrollmentAsync(new Enrollment { StudentId = student.UserId, CourseId = cid, Status = "ACTIVE", EnrolledAt = DateTime.UtcNow });
                await _repo.SaveChangesAsync();
            }
        });
        return new { message = "Registration successful! You can now log in with your email and password.", userId = student.UserId };
    }

    public async Task<AuthResponseDto> LoginAsync(LoginRequestDto dto)
    {
        var user = await _repo.GetUserByEmailAsync(dto.Email.Trim().ToLowerInvariant());
        if (user == null || !_hasher.Verify(dto.Password, user.PasswordHash)) throw new UnauthorizedAccessException("Invalid email or password.");
        if (user.IsActive == 0) throw new ForbiddenAccessException("Your account has been deactivated. Contact an administrator.");
        var (token, expiresAt) = _jwt.GenerateToken(user);
        return new AuthResponseDto { UserId = user.UserId, FullName = user.FullName, Email = user.Email, Role = user.Role, StudentNumber = user.StudentNumber, Token = token, ExpiresAt = expiresAt };
    }
}

public class CourseService : ICourseService
{
    private readonly IExamRepository _repo;
    public CourseService(IExamRepository repo) => _repo = repo;

    public async Task<object> GetPublicCoursesAsync() =>
        (await _repo.GetAllCoursesWithInstructorAsync()).Select(c => new { c.CourseId, c.CourseCode, c.CourseName, c.Description, InstructorName = c.Instructor != null ? c.Instructor.FullName : "TBA" });

    public async Task<object> GetMyCoursesAsync(int userId, string role)
    {
        var all = await _repo.GetAllCoursesWithInstructorAsync();
        List<Course> filtered;
        if (role == "STUDENT")
        {
            var enrolledIds = await _repo.GetEnrolledCourseIdsAsync(userId);
            filtered = all.Where(c => enrolledIds.Contains(c.CourseId)).ToList();
        }
        else if (role == "INSTRUCTOR")
        {
            filtered = all.Where(c => c.InstructorId == userId).ToList();
        }
        else
        {
            filtered = all;
        }

        var exams = await _repo.GetExamsByCourseIdsAsync(filtered.Select(c => c.CourseId), excludeDrafts: role == "STUDENT");
        return filtered.Select(c => new
        {
            c.CourseId, c.CourseCode, c.CourseName, c.Description,
            InstructorName = c.Instructor != null ? c.Instructor.FullName : "TBA",
            InstructorEmail = c.Instructor?.Email,
            Exams = exams.Where(ex => ex.CourseId == c.CourseId).Select(ex => new
            {
                ex.ExamId, ex.Title, ex.Instructions, ex.StartTime, ex.EndTime,
                ex.DurationMinutes, ex.MaxMarks, ex.PassingMark, ex.Status
            }).ToList()
        });
    }
}

public class QuestionBankService : IQuestionBankService
{
    private readonly IExamRepository _repo;
    public QuestionBankService(IExamRepository repo) => _repo = repo;

    public async Task<object> GetQuestionsAsync(int userId, string role, int? courseId) =>
        (await _repo.GetQuestionsAsync(role == "INSTRUCTOR" ? userId : null, courseId)).Select(q => new
        {
            q.QuestionId, q.CourseId, CourseCode = q.Course?.CourseCode ?? "", CourseName = q.Course?.CourseName ?? "",
            q.QuestionText, q.QuestionType, q.OptionA, q.OptionB, q.OptionC, q.OptionD, q.CorrectOption, q.DefaultMarks, q.Difficulty
        });

    public async Task<object> CreateQuestionAsync(int userId, string role, QuestionDto dto)
    {
        if (dto.CourseId <= 0) throw new DomainValidationException("Please select a valid course.");
        var course = await _repo.GetCourseByIdAsync(dto.CourseId) ?? throw new NotFoundException("Course not found.");
        if (role == "INSTRUCTOR" && course.InstructorId != userId) throw new ForbiddenAccessException("Instructors can only add questions to their own courses.");
        var (qType, optA, optB, optC, optD, correctOpt, diff) = Validate(dto);
        var q = new Question { CourseId = dto.CourseId, CreatedBy = userId, CreatorRole = role.Trim().ToUpperInvariant(), QuestionText = dto.QuestionText.Trim(), QuestionType = qType, OptionA = optA, OptionB = optB, OptionC = optC, OptionD = optD, CorrectOption = correctOpt, DefaultMarks = dto.DefaultMarks > 0 ? dto.DefaultMarks : 1m, Difficulty = diff, CreatedAt = DateTime.UtcNow };
        await _repo.AddQuestionAsync(q);
        await _repo.SaveChangesAsync();
        return new { message = "Question added to bank.", questionId = q.QuestionId };
    }

    public async Task<object> UpdateQuestionAsync(int id, int userId, string role, QuestionDto dto)
    {
        var q = await _repo.GetQuestionByIdAsync(id) ?? throw new NotFoundException("Question not found.");
        if (role == "INSTRUCTOR" && q.CreatedBy != userId && q.Course?.InstructorId != userId) throw new ForbiddenAccessException("Instructors can only edit their own questions.");
        var (qType, optA, optB, optC, optD, correctOpt, diff) = Validate(dto);
        q.CourseId = dto.CourseId > 0 ? dto.CourseId : q.CourseId; q.QuestionText = dto.QuestionText.Trim(); q.QuestionType = qType;
        q.OptionA = optA; q.OptionB = optB; q.OptionC = optC; q.OptionD = optD; q.CorrectOption = correctOpt;
        q.DefaultMarks = dto.DefaultMarks > 0 ? dto.DefaultMarks : q.DefaultMarks; q.Difficulty = diff;
        await _repo.SaveChangesAsync();
        return new { message = "Question updated." };
    }

    public async Task<object> DeleteQuestionAsync(int id, int userId, string role)
    {
        var q = await _repo.GetQuestionByIdAsync(id) ?? throw new NotFoundException("Question not found.");
        if (role == "INSTRUCTOR" && q.CreatedBy != userId && q.Course?.InstructorId != userId) throw new ForbiddenAccessException("Instructors can only delete their own questions.");
        if (await _repo.IsQuestionAssignedToAnyExamAsync(id)) throw new DomainValidationException("Cannot delete a question already assigned to an exam.");
        _repo.RemoveQuestion(q);
        await _repo.SaveChangesAsync();
        return new { message = "Question deleted." };
    }

    private static (string, string, string, string?, string?, string, string) Validate(QuestionDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.QuestionText)) throw new DomainValidationException("Question text is required.");
        var qType = (dto.QuestionType ?? "MCQ").Trim().ToUpperInvariant();
        if (qType != "MCQ" && qType != "TRUE_FALSE") throw new DomainValidationException("Question type must be MCQ or TRUE_FALSE.");
        var correct = (dto.CorrectOption ?? "").Trim().ToUpperInvariant();
        var diff = string.IsNullOrWhiteSpace(dto.Difficulty) ? "MEDIUM" : dto.Difficulty.Trim().ToUpperInvariant();
        if (diff != "EASY" && diff != "MEDIUM" && diff != "HARD") throw new DomainValidationException("Difficulty must be EASY, MEDIUM, or HARD.");
        if (qType == "TRUE_FALSE")
        {
            if (correct != "A" && correct != "B") throw new DomainValidationException("True/False questions must have CorrectOption A or B.");
            return (qType, string.IsNullOrWhiteSpace(dto.OptionA) ? "True" : dto.OptionA.Trim(), string.IsNullOrWhiteSpace(dto.OptionB) ? "False" : dto.OptionB.Trim(), null, null, correct, diff);
        }
        if (string.IsNullOrWhiteSpace(dto.OptionA) || string.IsNullOrWhiteSpace(dto.OptionB) || string.IsNullOrWhiteSpace(dto.OptionC) || string.IsNullOrWhiteSpace(dto.OptionD))
            throw new DomainValidationException("MCQ questions require all four options (A, B, C, and D).");
        if (correct != "A" && correct != "B" && correct != "C" && correct != "D")
            throw new DomainValidationException("MCQ questions must have CorrectOption A, B, C, or D.");
        return (qType, dto.OptionA.Trim(), dto.OptionB.Trim(), dto.OptionC.Trim(), dto.OptionD.Trim(), correct, diff);
    }
}



