using ExamSystem.Application.DTOs;
using ExamSystem.Application.Interfaces;
using ExamSystem.Domain.Entities;
using ExamSystem.Domain.Exceptions;
using ExamSystem.Domain.Interfaces;

namespace ExamSystem.Application.Services;

public class ExamService : IExamService
{
    private readonly IExamRepository _repo;
    public ExamService(IExamRepository repo) => _repo = repo;

    public async Task<object> GetStudentExamsAsync(int studentId)
    {
        var now = DateTime.UtcNow;
        var courseIds = await _repo.GetEnrolledCourseIdsAsync(studentId);
        var exams = await _repo.GetExamsByCourseIdsAsync(courseIds, excludeDrafts: true);
        var result = new List<object>();

        foreach (var e in exams.OrderBy(x => x.StartTime))
        {
            var attempts = await _repo.GetStudentAttemptsForExamAsync(e.ExamId, studentId);
            var inProgress = attempts.FirstOrDefault(a => a.Status == "IN_PROGRESS");
            var completedCount = attempts.Count(a => a.Status != "IN_PROGRESS");

            string availability;
            if (inProgress != null) availability = "IN_PROGRESS";
            else if (completedCount >= e.MaxAttempts) availability = "COMPLETED";
            else if (e.Status == "CLOSED" || now > e.EndTime) availability = completedCount > 0 ? "COMPLETED" : "MISSED";
            else if (now < e.StartTime) availability = "UPCOMING";
            else availability = "AVAILABLE";

            bool canStart = availability is "AVAILABLE" or "IN_PROGRESS";

            result.Add(new
            {
                e.ExamId, e.CourseId, CourseCode = e.Course?.CourseCode, CourseName = e.Course?.CourseName,
                e.Title, e.Instructions, e.StartTime, e.EndTime, e.DurationMinutes,
                e.MaxMarks, e.PassingMark, e.MaxAttempts,
                AttemptsUsed = completedCount, InProgressAttemptId = inProgress?.AttemptId,
                Availability = availability, ComputedStatus = availability, CanStart = canStart
            });
        }
        return result;
    }

    public async Task<object> GetManagedExamsAsync(int userId, string role)
    {
        var exams = await _repo.GetManagedExamsAsync(role == "INSTRUCTOR" ? userId : null);
        var subCounts = await _repo.GetCompletedSubmissionCountsByExamIdsAsync(exams.Select(e => e.ExamId));
        return exams.Select(e => new
        {
            e.ExamId, e.CourseId, CourseCode = e.Course?.CourseCode, CourseName = e.Course?.CourseName,
            e.Title, e.Instructions, e.StartTime, e.EndTime, e.DurationMinutes,
            e.MaxMarks, e.PassingMark, e.MaxAttempts, e.Status, e.ResultsReleased,
            QuestionCount = e.ExamQuestions.Count, AssignedMarksSum = e.ExamQuestions.Sum(q => q.Marks),
            SubmissionsCount = subCounts.TryGetValue(e.ExamId, out var c) ? c : 0
        });
    }

    public async Task<object> GetExamDetailsAsync(int id, int userId, string role)
    {
        var exam = await _repo.GetExamWithQuestionsAsync(id) ?? throw new NotFoundException("Examination not found.");
        EnsureOwnership(exam, userId, role);
        if (exam.Status != "DRAFT")
            throw new ConflictException("Only examinations in DRAFT status can have their questions modified.");
        return new
        {
            exam.ExamId, exam.CourseId, CourseName = exam.Course?.CourseName,
            exam.Title, exam.Instructions, exam.StartTime, exam.EndTime, exam.DurationMinutes,
            exam.MaxMarks, exam.PassingMark, exam.MaxAttempts, exam.Status, exam.ResultsReleased,
            Questions = exam.ExamQuestions.OrderBy(eq => eq.QuestionOrder).Select(eq => new
            {
                eq.QuestionId, eq.QuestionOrder, eq.Marks, eq.Question?.QuestionText, eq.Question?.QuestionType, eq.Question?.Difficulty
            })
        };
    }

    public async Task<object> CreateExamAsync(int userId, string role, CreateUpdateExamDto dto)
    {
        ValidateExam(dto);
        var course = await _repo.GetCourseByIdAsync(dto.CourseId) ?? throw new NotFoundException("Course not found.");
        if (role == "INSTRUCTOR" && course.InstructorId != userId)
            throw new ForbiddenAccessException("Instructors can only create examinations for their own courses.");

        var exam = new Exam
        {
            CourseId = dto.CourseId, CreatedBy = userId, Title = dto.Title.Trim(), Instructions = dto.Instructions?.Trim(),
            StartTime = dto.StartTime, EndTime = dto.EndTime, DurationMinutes = dto.DurationMinutes,
            MaxMarks = dto.MaxMarks, PassingMark = dto.PassingMark, MaxAttempts = dto.MaxAttempts,
            CreatorRole = role.Trim().ToUpperInvariant(), Status = "DRAFT", ResultsReleased = 0, CreatedAt = DateTime.UtcNow
        };
        await _repo.AddExamAsync(exam);
        await _repo.SaveChangesAsync();
        return new { message = "Draft examination created.", examId = exam.ExamId };
    }

    public async Task<object> UpdateExamAsync(int id, int userId, string role, CreateUpdateExamDto dto)
    {
        ValidateExam(dto);
        var exam = await _repo.GetExamByIdAsync(id) ?? throw new NotFoundException("Examination not found.");
        EnsureOwnership(exam, userId, role);
        if (exam.Status != "DRAFT")
            throw new ConflictException("Only examinations in DRAFT status can be modified.");
        exam.CourseId = dto.CourseId; exam.Title = dto.Title.Trim(); exam.Instructions = dto.Instructions?.Trim();
        exam.StartTime = dto.StartTime; exam.EndTime = dto.EndTime; exam.DurationMinutes = dto.DurationMinutes;
        exam.MaxMarks = dto.MaxMarks; exam.PassingMark = dto.PassingMark; exam.MaxAttempts = dto.MaxAttempts;
        await _repo.SaveChangesAsync();
        return new { message = "Examination updated." };
    }

    public async Task<object> AssignQuestionsAsync(int id, int userId, string role, AssignExamQuestionsDto dto)
    {
        var exam = await _repo.GetExamWithQuestionsAsync(id) ?? throw new NotFoundException("Examination not found.");
        EnsureOwnership(exam, userId, role);
        if (exam.Status != "DRAFT")
            throw new ConflictException("Only examinations in DRAFT status can have their questions modified.");
        if (dto.Questions.Any(q => q.Marks <= 0)) throw new DomainValidationException("Every assigned question must have marks greater than 0.");

        var qIds = dto.Questions.Select(q => q.QuestionId).Distinct().ToList();
        var dbQuestions = await _repo.GetQuestionsByIdsAsync(qIds);
        if (dbQuestions.Count != qIds.Count) throw new NotFoundException("One or more selected questions were not found.");
        if (dbQuestions.Any(q => q.CourseId != exam.CourseId))
            throw new DomainValidationException("All assigned questions must belong to the same course as the examination.");

        await _repo.ExecuteInTransactionAsync(async () =>
        {
            var items = dto.Questions.Select(i => new ExamQuestion { ExamId = id, QuestionId = i.QuestionId, QuestionOrder = i.QuestionOrder, Marks = i.Marks }).ToList();
            _repo.ReplaceExamQuestions(exam, items);
            if (items.Count > 0) exam.MaxMarks = items.Sum(q => q.Marks);
            await _repo.SaveChangesAsync();
        });
        return new { message = "Exam questions updated.", maxMarks = exam.MaxMarks };
    }

    public async Task<object> UpdateStatusAsync(int id, int userId, string role, string status)
    {
        var exam = await _repo.GetExamWithQuestionsAsync(id) ?? throw new NotFoundException("Examination not found.");
        EnsureOwnership(exam, userId, role);
        if (exam.Status != "DRAFT")
            throw new ConflictException("Only examinations in DRAFT status can have their questions modified.");
        var norm = status.Trim().ToUpperInvariant();
        if (norm != "DRAFT" && norm != "PUBLISHED" && norm != "CLOSED") throw new DomainValidationException("Status must be DRAFT, PUBLISHED, or CLOSED.");
        if (norm == "PUBLISHED" && exam.ExamQuestions.Count == 0) throw new DomainValidationException("Assign at least one question before publishing this examination.");
        exam.Status = norm;
        await _repo.SaveChangesAsync();
        return new { message = $"Examination status changed to {norm}." };
    }

    private static void EnsureOwnership(Exam exam, int userId, string role)
    {
        if (role == "INSTRUCTOR" && exam.CreatedBy != userId && exam.Course?.InstructorId != userId)
            throw new ForbiddenAccessException("Instructors can only manage their own examinations.");
    }

    private static void ValidateExam(CreateUpdateExamDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Title)) throw new DomainValidationException("Examination title is required.");
        if (dto.DurationMinutes <= 0) throw new DomainValidationException("Duration must be greater than 0 minutes.");
        if (dto.MaxAttempts <= 0) throw new DomainValidationException("Permitted attempts must be at least 1.");
        if (dto.EndTime <= dto.StartTime) throw new DomainValidationException("End time must be after start time.");
        if (dto.PassingMark.HasValue && (dto.PassingMark.Value < 0 || dto.PassingMark.Value > dto.MaxMarks))
            throw new DomainValidationException("Passing mark must be between 0 and MaxMarks.");
    }
}

public class AttemptService : IAttemptService
{
    private readonly IExamRepository _repo;
    private readonly IExamStoredProcedureExecutor _sp;
    public AttemptService(IExamRepository repo, IExamStoredProcedureExecutor sp) { _repo = repo; _sp = sp; }

    public async Task<object> StartOrResumeExamAsync(int examId, int studentId)
    {
        var exam = await _repo.GetExamWithQuestionsAsync(examId) ?? throw new NotFoundException("Examination not found.");
        StoredProcResult sp = null!;
        await _repo.ExecuteInTransactionAsync(async () => { sp = await _sp.StartExamAttemptAsync(examId, studentId); });
        if (sp.StatusCode == 1) throw new ForbiddenAccessException(sp.Message);
        if (sp.StatusCode != 0) throw new DomainValidationException(sp.Message);

        var attempt = await _repo.GetAttemptFullDetailsAsync(sp.OutputId!.Value) ?? throw new NotFoundException("Attempt record not found.");
        var expiresAt = attempt.StartedAt.AddMinutes(exam.DurationMinutes);
        if (exam.EndTime < expiresAt) expiresAt = exam.EndTime;
        var saved = attempt.StudentAnswers.ToDictionary(sa => sa.ExamQuestionId, sa => sa.SelectedOption);

        return new
        {
            attempt.AttemptId, attempt.AttemptNumber, exam.ExamId, exam.Title, CourseName = exam.Course?.CourseName,
            exam.Instructions, exam.DurationMinutes, exam.MaxMarks, ExpiresAt = expiresAt,
            RemainingSeconds = Math.Max(0, (int)(expiresAt - DateTime.UtcNow).TotalSeconds),
            Questions = exam.ExamQuestions.OrderBy(eq => eq.QuestionOrder).Select(eq => new
            {
                eq.QuestionId, eq.QuestionOrder, eq.Marks, eq.Question!.QuestionText, eq.Question.QuestionType,
                eq.Question.OptionA, eq.Question.OptionB, eq.Question.OptionC, eq.Question.OptionD,
                SelectedOption = saved.TryGetValue(eq.ExamQuestionId, out var opt) ? opt : null
            })
        };
    }

    public async Task<object> SaveAnswerAsync(int attemptId, int studentId, SaveAnswerRequestDto dto)
    {
        StoredProcResult sp = null!;
        await _repo.ExecuteInTransactionAsync(async () => { sp = await _sp.SaveStudentAnswerAsync(attemptId, studentId, dto.QuestionId, dto.SelectedOption); });
        if (sp.StatusCode == 1) throw new NotFoundException(sp.Message);
        if (sp.StatusCode != 0) throw new DomainValidationException(sp.Message);
        return new { saved = true };
    }

    public async Task<object> SubmitExamAsync(int attemptId, int studentId, SubmitExamRequestDto dto)
    {
        var attempt = await _repo.GetAttemptFullDetailsAsync(attemptId);
        if (attempt == null || attempt.StudentId != studentId) throw new NotFoundException("Attempt not found.");
        if (attempt.Status != "IN_PROGRESS") throw new DomainValidationException("This attempt has already been submitted.");

        var subType = dto.SubmissionType?.ToUpperInvariant() == "AUTO" ? "AUTO" : "MANUAL";
        await _repo.ExecuteInTransactionAsync(async () =>
        {
            if (dto.FinalAnswers is { Count: > 0 })
                foreach (var ans in dto.FinalAnswers)
                    await _sp.SaveStudentAnswerAsync(attemptId, studentId, ans.QuestionId, ans.SelectedOption);
            await _sp.SubmitAndGradeExamAsync(attemptId, subType);
        });

        var graded = await _repo.GetAttemptFullDetailsAsync(attemptId) ?? throw new NotFoundException("Graded attempt not found.");
        return new
        {
            message = subType == "AUTO" ? "Time expired. Your examination was automatically submitted." : "Your examination has been submitted successfully.",
            graded.AttemptId, graded.AttemptNumber, ExamTitle = graded.Exam!.Title,
            CourseCode = graded.Exam.Course?.CourseCode, CourseName = graded.Exam.Course?.CourseName,
            graded.SubmittedAt, graded.Status, SubmissionType = graded.SubmissionType ?? subType,
            ResultsReleased = graded.Exam.ResultsReleased == 1,
            ObtainedMarks = graded.Exam.ResultsReleased == 1 ? graded.ObtainedMarks : null, MaxMarks = graded.Exam.MaxMarks,
            Percentage = graded.Exam.ResultsReleased == 1 ? graded.Percentage : null,
            IsPassed = graded.Exam.ResultsReleased == 1 ? graded.IsPassed : null
        };
    }
}

public class ResultService : IResultService
{
    private readonly IExamRepository _repo;
    private readonly IExamStoredProcedureExecutor _sp;
    public ResultService(IExamRepository repo, IExamStoredProcedureExecutor sp) { _repo = repo; _sp = sp; }

    public async Task<object> GetStudentResultsAsync(int studentId) =>
        (await _repo.GetCompletedAttemptsByStudentAsync(studentId)).Select(a => new
        {
            a.AttemptId, a.ExamId, ExamTitle = a.Exam!.Title, CourseCode = a.Exam.Course?.CourseCode, CourseName = a.Exam.Course?.CourseName,
            a.AttemptNumber, a.SubmittedAt, a.SubmissionType, ResultsReleased = a.Exam.ResultsReleased == 1,
            ObtainedMarks = a.Exam.ResultsReleased == 1 ? a.ObtainedMarks : null, MaxMarks = a.Exam.MaxMarks,
            Percentage = a.Exam.ResultsReleased == 1 ? a.Percentage : null,
            IsPassed = a.Exam.ResultsReleased == 1 ? a.IsPassed : null,
            ResultStatus = a.Exam.ResultsReleased == 0 ? "PENDING_RELEASE" : (a.IsPassed == 1 ? "PASS" : (a.IsPassed == 0 ? "FAIL" : "GRADED"))
        });

    public async Task<object> GetAttemptBreakdownAsync(int attemptId, int studentId)
    {
        var attempt = await _repo.GetAttemptFullDetailsAsync(attemptId);
        if (attempt == null || attempt.StudentId != studentId) throw new NotFoundException("Attempt not found.");
        if (attempt.Exam!.ResultsReleased == 0) throw new DomainValidationException("Results have not been released by the instructor yet.");

        var ansMap = attempt.StudentAnswers.ToDictionary(sa => sa.ExamQuestionId);
        return new
        {
            attempt.AttemptId, ExamTitle = attempt.Exam.Title, attempt.ObtainedMarks, attempt.Exam.MaxMarks, attempt.Percentage, attempt.IsPassed,
            Questions = attempt.Exam.ExamQuestions.OrderBy(eq => eq.QuestionOrder).Select(eq =>
            {
                ansMap.TryGetValue(eq.ExamQuestionId, out var ans);
                return new
                {
                    eq.QuestionOrder, eq.Question!.QuestionText, eq.Question.OptionA, eq.Question.OptionB, eq.Question.OptionC, eq.Question.OptionD,
                    SelectedOption = ans?.SelectedOption, CorrectOption = eq.Question.CorrectOption,
                    IsCorrect = ans?.IsCorrect == 1, MarksAwarded = ans?.MarksAwarded ?? 0m, MaxMarks = eq.Marks
                };
            })
        };
    }

    public async Task<object> GetExamReportAsync(int examId, int userId, string role)
    {
        var exam = await _repo.GetExamWithQuestionsAsync(examId) ?? throw new NotFoundException("Examination not found.");
        if (role == "INSTRUCTOR" && exam.CreatedBy != userId && exam.Course?.InstructorId != userId)
            throw new ForbiddenAccessException("Instructors can only view reports for their own examinations.");

        var attempts = await _repo.GetCompletedAttemptsByExamAsync(examId);
        var total = attempts.Count;
        int passed = attempts.Count(a => a.IsPassed == 1);
        return new
        {
            exam.ExamId, exam.Title, CourseCode = exam.Course?.CourseCode, CourseName = exam.Course?.CourseName,
            exam.MaxMarks, exam.PassingMark, ResultsReleased = exam.ResultsReleased == 1,
            Summary = new
            {
                TotalSubmissions = total,
                AverageMarks = total > 0 ? Math.Round(attempts.Average(a => a.ObtainedMarks ?? 0m), 2) : 0m,
                AveragePercentage = total > 0 ? Math.Round(attempts.Average(a => a.Percentage ?? 0m), 2) : 0m,
                PassedCount = passed,
                PassRate = total > 0 ? Math.Round((decimal)passed / total * 100m, 2) : 0m
            },
            StudentScores = attempts.Select(a => new
            {
                a.AttemptId, a.StudentId, StudentName = a.Student?.FullName, StudentNumber = a.Student?.StudentNumber, Email = a.Student?.Email,
                a.AttemptNumber, a.SubmittedAt, a.SubmissionType, a.ObtainedMarks, a.Percentage, a.IsPassed
            })
        };
    }

    public async Task<object> GetManagementDashboardAsync(int userId, string role)
    {
        var allCourses = await _repo.GetAllCoursesWithInstructorAsync();
        var courses = role == "INSTRUCTOR"
            ? allCourses.Where(c => c.InstructorId == userId).ToList()
            : allCourses;

        var exams = await _repo.GetManagedExamsAsync(role == "INSTRUCTOR" ? userId : null);
        var courseIds = courses.Select(c => c.CourseId).Union(exams.Select(e => e.CourseId)).Distinct().ToList();
        var enrolledStudents = await _repo.GetActiveEnrollmentCountByCourseIdsAsync(courseIds);

        var examIds = exams.Select(e => e.ExamId).ToList();
        var attempts = await _repo.GetCompletedAttemptsByExamIdsAsync(examIds);

        var totalAttempts = attempts.Count;
        var passedCount = attempts.Count(a => a.IsPassed == 1);
        var avgMarks = totalAttempts > 0 ? Math.Round(attempts.Average(a => a.ObtainedMarks ?? 0m), 2) : 0m;
        var avgPercentage = totalAttempts > 0 ? Math.Round(attempts.Average(a => a.Percentage ?? 0m), 2) : 0m;
        var passRate = totalAttempts > 0 ? Math.Round((decimal)passedCount / totalAttempts * 100m, 2) : 0m;

        var now = DateTime.UtcNow;
        var upcomingExams = exams
            .Where(e => e.StartTime > now)
            .OrderBy(e => e.StartTime)
            .Take(5)
            .Select(e => new
            {
                e.ExamId, e.Title, CourseCode = e.Course?.CourseCode, CourseName = e.Course?.CourseName,
                e.StartTime, e.EndTime, e.DurationMinutes, e.MaxMarks, e.Status
            });

        var recentSubmissions = attempts
            .Take(6)
            .Select(a => new
            {
                a.AttemptId, a.ExamId, ExamTitle = a.Exam?.Title, CourseCode = a.Exam?.Course?.CourseCode,
                StudentName = a.Student?.FullName, StudentNumber = a.Student?.StudentNumber,
                a.AttemptNumber, a.SubmittedAt, a.ObtainedMarks, MaxMarks = a.Exam?.MaxMarks,
                a.Percentage, a.IsPassed
            });

        return new
        {
            AssignedCoursesCount = courses.Count,
            TotalExamsCount = exams.Count,
            PublishedExamsCount = exams.Count(e => e.Status == "PUBLISHED"),
            EnrolledStudentsCount = enrolledStudents,
            SubmittedAttemptsCount = totalAttempts,
            AverageMarks = avgMarks,
            AveragePercentage = avgPercentage,
            PassRate = passRate,
            UpcomingExams = upcomingExams,
            RecentSubmissions = recentSubmissions
        };
    }

    public async Task<object> GetAttemptDetailsForManagementAsync(int attemptId, int userId, string role)
    {
        var attempt = await _repo.GetAttemptFullDetailsAsync(attemptId) ?? throw new NotFoundException("Attempt not found.");
        if (role == "INSTRUCTOR" && attempt.Exam!.CreatedBy != userId && attempt.Exam.Course?.InstructorId != userId)
            throw new ForbiddenAccessException("Instructors can only review attempts for their own examinations.");

        var student = await _repo.GetUserByIdAsync(attempt.StudentId);
        var ansMap = attempt.StudentAnswers.ToDictionary(sa => sa.ExamQuestionId);
        return new
        {
            attempt.AttemptId, attempt.AttemptNumber,
            StudentName = student?.FullName, StudentNumber = student?.StudentNumber,
            ExamTitle = attempt.Exam!.Title, CourseCode = attempt.Exam.Course?.CourseCode,
            attempt.SubmittedAt, attempt.SubmissionType, attempt.ObtainedMarks, attempt.Exam.MaxMarks, attempt.Percentage, attempt.IsPassed,
            Questions = attempt.Exam.ExamQuestions.OrderBy(eq => eq.QuestionOrder).Select(eq =>
            {
                ansMap.TryGetValue(eq.ExamQuestionId, out var ans);
                return new
                {
                    eq.QuestionOrder, eq.Question!.QuestionText, eq.Question.QuestionType,
                    eq.Question.OptionA, eq.Question.OptionB, eq.Question.OptionC, eq.Question.OptionD,
                    SelectedOption = ans?.SelectedOption, CorrectOption = eq.Question.CorrectOption,
                    IsCorrect = ans?.IsCorrect == 1, MarksAwarded = ans?.MarksAwarded ?? 0m, MaxMarks = eq.Marks
                };
            })
        };
    }

    public async Task<object> ToggleResultReleaseAsync(int examId, int userId, string role, bool release)
    {
        StoredProcResult sp = null!;
        await _repo.ExecuteInTransactionAsync(async () => { sp = await _sp.SetResultsReleasedAsync(examId, userId, role, release); });
        if (sp.StatusCode == 1) throw new NotFoundException(sp.Message);
        if (sp.StatusCode == 2) throw new ForbiddenAccessException(sp.Message);
        return new { message = sp.Message, resultsReleased = release };
    }
}

public class UserManagementService : IUserManagementService
{
    private readonly IExamRepository _repo;
    public UserManagementService(IExamRepository repo) => _repo = repo;

    public async Task<object> SearchUsersAsync(string? search, string? role)
    {
        var users = await _repo.SearchUsersAsync(search, role);
        var map = await _repo.GetEnrollmentsForUsersAsync(users.Select(u => u.UserId));
        return users.Select(u => new
        {
            u.UserId, u.FullName, u.Email, u.Role, u.StudentNumber, IsActive = u.IsActive == 1, u.CreatedAt,
            EnrolledCourses = map.TryGetValue(u.UserId, out var list) ? list.Select(e => new { e.CourseId, e.Course!.CourseCode, e.Course.CourseName }).ToList() : []
        });
    }

    public async Task<object> EnrollStudentAsync(int studentId, int courseId, int callerUserId = 0, string callerRole = "ADMIN")
    {
        if (string.Equals(callerRole, "INSTRUCTOR", StringComparison.OrdinalIgnoreCase))
        {
            var ownedCourse = await _repo.GetCourseByIdAsync(courseId) ?? throw new NotFoundException("Course not found.");
            if (callerUserId <= 0 || ownedCourse.InstructorId != callerUserId)
                throw new ForbiddenAccessException("Instructors can only enroll students into their own assigned courses.");
        }
        var s = await _repo.GetUserByIdAsync(studentId);
        if (s == null || s.Role != "STUDENT") throw new NotFoundException("Student not found.");
        if (await _repo.GetCourseByIdAsync(courseId) == null) throw new NotFoundException("Course not found.");
        if (await _repo.GetEnrollmentAsync(studentId, courseId) != null) throw new ConflictException("Student is already enrolled in this course.");
        await _repo.AddEnrollmentAsync(new Enrollment { StudentId = studentId, CourseId = courseId, Status = "ACTIVE", EnrolledAt = DateTime.UtcNow });
        await _repo.SaveChangesAsync();
        return new { message = "Student enrolled in course successfully." };
    }

    public async Task<object> UnenrollStudentAsync(int studentId, int courseId, int callerUserId = 0, string callerRole = "ADMIN")
    {
        if (string.Equals(callerRole, "INSTRUCTOR", StringComparison.OrdinalIgnoreCase))
        {
            var ownedCourse = await _repo.GetCourseByIdAsync(courseId) ?? throw new NotFoundException("Course not found.");
            if (callerUserId <= 0 || ownedCourse.InstructorId != callerUserId)
                throw new ForbiddenAccessException("Instructors can only unenroll students from their own assigned courses.");
        }
        var e = await _repo.GetEnrollmentAsync(studentId, courseId) ?? throw new NotFoundException("Enrollment record not found.");
        _repo.RemoveEnrollment(e);
        await _repo.SaveChangesAsync();
        return new { message = "Student removed from course." };
    }

    public async Task<object> GetStudentHistoryAsync(int studentId, int callerId, string role)
    {
        var s = await _repo.GetUserByIdAsync(studentId);
        if (s == null || s.Role != "STUDENT") throw new NotFoundException("Student not found.");
        var enrollMap = await _repo.GetEnrollmentsForUsersAsync(new[] { studentId });
        var enrollments = enrollMap.TryGetValue(studentId, out var eList) ? eList : new List<Enrollment>();
        var attempts = await _repo.GetCompletedAttemptsByStudentAsync(studentId);
        if (role == "INSTRUCTOR")
        {
            enrollments = enrollments.Where(e => e.Course?.InstructorId == callerId).ToList();
            attempts = attempts.Where(a => a.Exam?.CreatedBy == callerId || a.Exam?.Course?.InstructorId == callerId).ToList();
        }
        return new
        {
            s.UserId, s.FullName, s.Email, s.StudentNumber, IsActive = s.IsActive == 1,
            Enrollments = enrollments.Select(e => new { e.CourseId, e.Course?.CourseCode, e.Course?.CourseName, e.Status, e.EnrolledAt }),
            ExamHistory = attempts.Select(a => new
            {
                a.AttemptId, a.ExamId, ExamTitle = a.Exam?.Title, CourseCode = a.Exam?.Course?.CourseCode,
                a.AttemptNumber, a.SubmittedAt, a.SubmissionType, a.ObtainedMarks, MaxMarks = a.Exam?.MaxMarks,
                a.Percentage, a.IsPassed, ResultsReleased = a.Exam?.ResultsReleased == 1
            })
        };
    }

    public async Task<object> SetAccountStatusAsync(int userId, bool isActive)
    {
        var u = await _repo.GetUserByIdAsync(userId) ?? throw new NotFoundException("User not found.");
        u.IsActive = isActive ? 1 : 0;
        await _repo.SaveChangesAsync();
        return new { message = isActive ? "Account activated." : "Account deactivated.", isActive };
    }
}









