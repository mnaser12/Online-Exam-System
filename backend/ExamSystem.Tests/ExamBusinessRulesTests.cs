using ExamSystem.Application.DTOs;
using ExamSystem.Application.Interfaces;
using ExamSystem.Application.Services;
using ExamSystem.Domain.Entities;
using ExamSystem.Domain.Exceptions;
using ExamSystem.Domain.Interfaces;
using Moq;

namespace ExamSystem.Tests;

public class ExamBusinessRulesTests
{
    private readonly Mock<IExamRepository> _repoMock = new();
    private readonly Mock<IExamStoredProcedureExecutor> _spMock = new();

    private static TProp GetProp<TProp>(object obj, string name)
    {
        var prop = obj.GetType().GetProperty(name)
            ?? throw new InvalidOperationException($"Property '{name}' not found on {obj.GetType().Name}.");
        return (TProp)prop.GetValue(obj)!;
    }

    // =========================================================================
    // 1. EXAM WINDOW & SCHEDULE VALIDATION TESTS
    // =========================================================================

    [Fact]
    public async Task CreateExamAsync_EndTimeBeforeStartTime_ThrowsDomainValidationException()
    {
        var service = new ExamService(_repoMock.Object);
        var now = DateTime.UtcNow;
        var dto = new CreateUpdateExamDto
        {
            CourseId = 1,
            Title = "Midterm Exam",
            Instructions = "Read carefully",
            StartTime = now.AddHours(2),
            EndTime = now.AddHours(1),
            DurationMinutes = 60,
            MaxMarks = 100m,
            PassingMark = 50m,
            MaxAttempts = 1
        };

        await Assert.ThrowsAsync<DomainValidationException>(() =>
            service.CreateExamAsync(userId: 10, role: "INSTRUCTOR", dto));
    }

    [Fact]
    public async Task GetStudentExamsAsync_EvaluatesExamWindowsAccurately()
    {
        var now = DateTime.UtcNow;
        var studentId = 101;
        var course = new Course { CourseId = 1, CourseCode = "CS301", CourseName = "Database Systems" };

        var upcomingExam = new Exam
        {
            ExamId = 1, CourseId = 1, Course = course, Title = "Future Quiz",
            StartTime = now.AddHours(3), EndTime = now.AddHours(5),
            DurationMinutes = 30, MaxMarks = 20, MaxAttempts = 1, Status = "PUBLISHED"
        };
        var activeExam = new Exam
        {
            ExamId = 2, CourseId = 1, Course = course, Title = "Active Midterm",
            StartTime = now.AddHours(-1), EndTime = now.AddHours(2),
            DurationMinutes = 60, MaxMarks = 50, MaxAttempts = 2, Status = "PUBLISHED"
        };
        var expiredExam = new Exam
        {
            ExamId = 3, CourseId = 1, Course = course, Title = "Expired Quiz",
            StartTime = now.AddHours(-5), EndTime = now.AddHours(-1),
            DurationMinutes = 30, MaxMarks = 20, MaxAttempts = 1, Status = "PUBLISHED"
        };

        _repoMock.Setup(r => r.GetEnrolledCourseIdsAsync(studentId)).ReturnsAsync(new List<int> { 1 });
        _repoMock.Setup(r => r.GetExamsByCourseIdsAsync(It.IsAny<IEnumerable<int>>(), true))
            .ReturnsAsync(new List<Exam> { upcomingExam, activeExam, expiredExam });
        _repoMock.Setup(r => r.GetStudentAttemptsByExamIdsAsync(It.IsAny<IEnumerable<int>>(), studentId)).ReturnsAsync(new List<ExamAttempt>());

        var service = new ExamService(_repoMock.Object);
        var items = ((IEnumerable<object>)await service.GetStudentExamsAsync(studentId)).ToList();

        Assert.Equal(3, items.Count);

        var activeItem = items.First(i => GetProp<int>(i, "ExamId") == 2);
        Assert.Equal("AVAILABLE", GetProp<string>(activeItem, "Availability"));
        Assert.True(GetProp<bool>(activeItem, "CanStart"));

        var upcomingItem = items.First(i => GetProp<int>(i, "ExamId") == 1);
        Assert.Equal("UPCOMING", GetProp<string>(upcomingItem, "Availability"));
        Assert.False(GetProp<bool>(upcomingItem, "CanStart"));

        var missedItem = items.First(i => GetProp<int>(i, "ExamId") == 3);
        Assert.Equal("MISSED", GetProp<string>(missedItem, "Availability"));
        Assert.False(GetProp<bool>(missedItem, "CanStart"));
    }

    // =========================================================================
    // 2. ATTEMPT CAP & ELIGIBILITY ENFORCEMENT TESTS
    // =========================================================================

    [Fact]
    public async Task GetStudentExamsAsync_MaxAttemptsReached_MarksCompletedAndBlocksStart()
    {
        var now = DateTime.UtcNow;
        var studentId = 101;
        var exam = new Exam
        {
            ExamId = 10, CourseId = 1, Title = "Final Exam",
            StartTime = now.AddHours(-1), EndTime = now.AddHours(3),
            DurationMinutes = 90, MaxMarks = 100, MaxAttempts = 2, Status = "PUBLISHED"
        };

        _repoMock.Setup(r => r.GetEnrolledCourseIdsAsync(studentId)).ReturnsAsync(new List<int> { 1 });
        _repoMock.Setup(r => r.GetExamsByCourseIdsAsync(It.IsAny<IEnumerable<int>>(), true))
            .ReturnsAsync(new List<Exam> { exam });
        _repoMock.Setup(r => r.GetStudentAttemptsByExamIdsAsync(It.IsAny<IEnumerable<int>>(), studentId))
            .ReturnsAsync(new List<ExamAttempt>
            {
                new() { AttemptId = 1, ExamId = 10, StudentId = studentId, Status = "GRADED" },
                new() { AttemptId = 2, ExamId = 10, StudentId = studentId, Status = "SUBMITTED" }
            });

        var service = new ExamService(_repoMock.Object);
        var item = ((IEnumerable<object>)await service.GetStudentExamsAsync(studentId)).Single();

        Assert.Equal("COMPLETED", GetProp<string>(item, "Availability"));
        Assert.Equal(2, GetProp<int>(item, "AttemptsUsed"));
        Assert.False(GetProp<bool>(item, "CanStart"));
    }

    [Fact]
    public async Task StartOrResumeExamAsync_WhenStoredProcRejectsAttemptCapOrWindow_ThrowsDomainValidationException()
    {
        var exam = new Exam { ExamId = 10, Title = "Final Exam", DurationMinutes = 60 };
        _repoMock.Setup(r => r.GetExamWithQuestionsAsync(10)).ReturnsAsync(exam);
        _repoMock.Setup(r => r.ExecuteInTransactionAsync(It.IsAny<Func<Task>>()))
            .Returns<Func<Task>>(fn => fn());
        _spMock.Setup(s => s.StartExamAttemptAsync(10, 101, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new StoredProcResult(StatusCode: 2, Message: "Maximum allowed attempts reached for this examination.", OutputId: null));

        var service = new AttemptService(_repoMock.Object, _spMock.Object);

        var ex = await Assert.ThrowsAsync<DomainValidationException>(() =>
            service.StartOrResumeExamAsync(examId: 10, studentId: 101));
        Assert.Contains("Maximum allowed attempts", ex.Message);
    }

    [Fact]
    public async Task SubmitExamAsync_AlreadySubmittedAttempt_ThrowsDomainValidationException()
    {
        var attempt = new ExamAttempt { AttemptId = 55, StudentId = 101, Status = "GRADED" };
        _repoMock.Setup(r => r.GetAttemptFullDetailsAsync(55)).ReturnsAsync(attempt);

        var service = new AttemptService(_repoMock.Object, _spMock.Object);

        await Assert.ThrowsAsync<DomainValidationException>(() =>
            service.SubmitExamAsync(55, 101, new SubmitExamRequestDto { SubmissionType = "MANUAL" }));
    }

    // =========================================================================
    // 3. AUTOMATED GRADING & RESULT RELEASE TESTS
    // =========================================================================

    [Fact]
    public async Task SubmitExamAsync_GradesAndHidesMarksUntilResultsReleased()
    {
        var exam = new Exam { ExamId = 20, Title = "SE402 Quiz", MaxMarks = 20m, PassingMark = 10m, ResultsReleased = 0 };
        var inProgress = new ExamAttempt { AttemptId = 77, ExamId = 20, StudentId = 101, Status = "IN_PROGRESS", Exam = exam };
        var graded = new ExamAttempt
        {
            AttemptId = 77, ExamId = 20, StudentId = 101, AttemptNumber = 1,
            Status = "GRADED", SubmissionType = "MANUAL",
            ObtainedMarks = 16m, Percentage = 80m, IsPassed = 1, Exam = exam
        };

        _repoMock.SetupSequence(r => r.GetAttemptFullDetailsAsync(77))
            .ReturnsAsync(inProgress)
            .ReturnsAsync(graded);
        _repoMock.Setup(r => r.ExecuteInTransactionAsync(It.IsAny<Func<Task>>()))
            .Returns<Func<Task>>(fn => fn());
        _spMock.Setup(s => s.SubmitAndGradeExamAsync(77, "MANUAL", It.IsAny<CancellationToken>()))
            .Returns(Task.CompletedTask);

        var service = new AttemptService(_repoMock.Object, _spMock.Object);
        var response = await service.SubmitExamAsync(77, 101, new SubmitExamRequestDto { SubmissionType = "MANUAL" });

        _spMock.Verify(s => s.SubmitAndGradeExamAsync(77, "MANUAL", It.IsAny<CancellationToken>()), Times.Once);
        Assert.False(GetProp<bool>(response, "ResultsReleased"));
        Assert.Null(response.GetType().GetProperty("ObtainedMarks")!.GetValue(response));
        Assert.Null(response.GetType().GetProperty("IsPassed")!.GetValue(response));
    }

    [Fact]
    public async Task GetStudentResultsAsync_ClassifiesPassFailAndPendingReleaseCorrectly()
    {
        var releasedExam = new Exam { ExamId = 1, Title = "Midterm", MaxMarks = 100m, ResultsReleased = 1 };
        var unreleasedExam = new Exam { ExamId = 2, Title = "Final", MaxMarks = 100m, ResultsReleased = 0 };

        var attempts = new List<ExamAttempt>
        {
            new() { AttemptId = 1, ExamId = 1, Exam = releasedExam, ObtainedMarks = 85m, Percentage = 85m, IsPassed = 1 },
            new() { AttemptId = 2, ExamId = 1, Exam = releasedExam, ObtainedMarks = 40m, Percentage = 40m, IsPassed = 0 },
            new() { AttemptId = 3, ExamId = 2, Exam = unreleasedExam, ObtainedMarks = 92m, Percentage = 92m, IsPassed = 1 }
        };

        _repoMock.Setup(r => r.GetCompletedAttemptsByStudentAsync(101)).ReturnsAsync(attempts);

        var service = new ResultService(_repoMock.Object, _spMock.Object);
        var results = ((IEnumerable<object>)await service.GetStudentResultsAsync(101)).ToList();

        Assert.Equal("PASS", GetProp<string>(results[0], "ResultStatus"));
        Assert.Equal(85m, GetProp<decimal>(results[0], "ObtainedMarks"));

        Assert.Equal("FAIL", GetProp<string>(results[1], "ResultStatus"));
        Assert.Equal(40m, GetProp<decimal>(results[1], "ObtainedMarks"));

        Assert.Equal("PENDING_RELEASE", GetProp<string>(results[2], "ResultStatus"));
        Assert.Null(results[2].GetType().GetProperty("ObtainedMarks")!.GetValue(results[2]));
    }

    [Fact]
    public async Task GetExamReportAsync_ComputesCohortAveragesAndPassRateAccurately()
    {
        var exam = new Exam { ExamId = 30, Title = "Cloud Architecture", CreatedBy = 5, MaxMarks = 100m, PassingMark = 60m, ResultsReleased = 1 };
        var cohort = new List<ExamAttempt>
        {
            new() { AttemptId = 1, StudentId = 1, ObtainedMarks = 80m, Percentage = 80m, IsPassed = 1 },
            new() { AttemptId = 2, StudentId = 2, ObtainedMarks = 70m, Percentage = 70m, IsPassed = 1 },
            new() { AttemptId = 3, StudentId = 3, ObtainedMarks = 50m, Percentage = 50m, IsPassed = 0 },
            new() { AttemptId = 4, StudentId = 4, ObtainedMarks = 100m, Percentage = 100m, IsPassed = 1 }
        };

        _repoMock.Setup(r => r.GetExamWithQuestionsAsync(30)).ReturnsAsync(exam);
        _repoMock.Setup(r => r.GetCompletedAttemptsByExamAsync(30)).ReturnsAsync(cohort);

        var service = new ResultService(_repoMock.Object, _spMock.Object);
        var report = await service.GetExamReportAsync(30, userId: 5, role: "INSTRUCTOR");
        var summary = GetProp<object>(report, "Summary");

        Assert.Equal(4, GetProp<int>(summary, "TotalSubmissions"));
        Assert.Equal(75m, GetProp<decimal>(summary, "AverageMarks"));
        Assert.Equal(3, GetProp<int>(summary, "PassedCount"));
        Assert.Equal(75m, GetProp<decimal>(summary, "PassRate"));
    }

    [Fact]
    public async Task UpdateStatusAsync_ClosePublishedExam_Succeeds()
    {
        var exam = new Exam
        {
            ExamId = 40, CreatedBy = 5, Status = "PUBLISHED",
            ExamQuestions = new List<ExamQuestion> { new() { QuestionId = 1, Marks = 10m } }
        };
        _repoMock.Setup(r => r.GetExamWithQuestionsAsync(40)).ReturnsAsync(exam);
        _repoMock.Setup(r => r.SaveChangesAsync()).Returns(Task.CompletedTask);

        var service = new ExamService(_repoMock.Object);
        await service.UpdateStatusAsync(40, userId: 5, role: "INSTRUCTOR", status: "CLOSED");

        Assert.Equal("CLOSED", exam.Status);
        _repoMock.Verify(r => r.SaveChangesAsync(), Times.Once);
    }

    [Fact]
    public async Task UpdateStatusAsync_OtherInstructor_ThrowsForbiddenAccessException()
    {
        var exam = new Exam
        {
            ExamId = 41, CreatedBy = 5, Status = "DRAFT",
            Course = new Course { InstructorId = 5 }
        };
        _repoMock.Setup(r => r.GetExamWithQuestionsAsync(41)).ReturnsAsync(exam);

        var service = new ExamService(_repoMock.Object);
        await Assert.ThrowsAsync<ForbiddenAccessException>(() =>
            service.UpdateStatusAsync(41, userId: 99, role: "INSTRUCTOR", status: "PUBLISHED"));
    }
}