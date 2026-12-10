namespace ExamSystem.Domain.Entities;

public class User
{
    public int UserId { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;
    public string Role { get; set; } = "STUDENT";
    public string? StudentNumber { get; set; }
    public int IsActive { get; set; } = 1;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public ICollection<Course> TaughtCourses { get; set; } = new List<Course>();
    public ICollection<Enrollment> Enrollments { get; set; } = new List<Enrollment>();
    public ICollection<ExamAttempt> ExamAttempts { get; set; } = new List<ExamAttempt>();
}

public class Course
{
    public int CourseId { get; set; }
    public string CourseCode { get; set; } = string.Empty;
    public string CourseName { get; set; } = string.Empty;
    public string? Description { get; set; }
    public int InstructorId { get; set; }
    public string InstructorRole { get; private set; } = "INSTRUCTOR";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public User? Instructor { get; set; }
    public ICollection<Enrollment> Enrollments { get; set; } = new List<Enrollment>();
    public ICollection<Question> Questions { get; set; } = new List<Question>();
    public ICollection<Exam> Exams { get; set; } = new List<Exam>();
}

public class Enrollment
{
    public int EnrollmentId { get; set; }
    public int StudentId { get; set; }
    public string StudentRole { get; private set; } = "STUDENT";
    public int CourseId { get; set; }
    public string Status { get; set; } = "ACTIVE";
    public DateTime EnrolledAt { get; set; } = DateTime.UtcNow;

    public User? Student { get; set; }
    public Course? Course { get; set; }
}

public class Question
{
    public int QuestionId { get; set; }
    public int CourseId { get; set; }
    public int CreatedBy { get; set; }
    public string CreatorRole { get; set; } = "INSTRUCTOR";
    public string QuestionText { get; set; } = string.Empty;
    public string QuestionType { get; set; } = "MCQ";
    public string OptionA { get; set; } = string.Empty;
    public string OptionB { get; set; } = string.Empty;
    public string? OptionC { get; set; }
    public string? OptionD { get; set; }
    public string CorrectOption { get; set; } = string.Empty;
    public decimal DefaultMarks { get; set; } = 1.00m;
    public string Difficulty { get; set; } = "MEDIUM";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public Course? Course { get; set; }
    public User? Creator { get; set; }
    public ICollection<ExamQuestion> ExamQuestions { get; set; } = new List<ExamQuestion>();
}

public class Exam
{
    public int ExamId { get; set; }
    public int CourseId { get; set; }
    public int CreatedBy { get; set; }
    public string CreatorRole { get; set; } = "INSTRUCTOR";
    public string Title { get; set; } = string.Empty;
    public string? Instructions { get; set; }
    public DateTime StartTime { get; set; }
    public DateTime EndTime { get; set; }
    public int DurationMinutes { get; set; }
    public decimal MaxMarks { get; set; }
    public decimal? PassingMark { get; set; }
    public int MaxAttempts { get; set; } = 1;
    public string Status { get; set; } = "DRAFT";
    public int ResultsReleased { get; set; } = 0;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public Course? Course { get; set; }
    public User? Creator { get; set; }
    public ICollection<ExamQuestion> ExamQuestions { get; set; } = new List<ExamQuestion>();
    public ICollection<ExamAttempt> ExamAttempts { get; set; } = new List<ExamAttempt>();
}

public class ExamQuestion
{
    public int ExamQuestionId { get; set; }
    public int ExamId { get; set; }
    public int QuestionId { get; set; }
    public int QuestionOrder { get; set; }
    public decimal Marks { get; set; }

    public Exam? Exam { get; set; }
    public Question? Question { get; set; }
    public ICollection<StudentAnswer> StudentAnswers { get; set; } = new List<StudentAnswer>();
}

public class ExamAttempt
{
    public int AttemptId { get; set; }
    public int ExamId { get; set; }
    public int StudentId { get; set; }
    public string StudentRole { get; private set; } = "STUDENT";
    public int AttemptNumber { get; set; } = 1;
    public DateTime StartedAt { get; set; } = DateTime.UtcNow;
    public DateTime? SubmittedAt { get; set; }
    public string Status { get; set; } = "IN_PROGRESS";
    public string? SubmissionType { get; set; }
    public decimal? ObtainedMarks { get; set; }
    public decimal? Percentage { get; set; }
    public int? IsPassed { get; set; }

    public Exam? Exam { get; set; }
    public User? Student { get; set; }
    public ICollection<StudentAnswer> StudentAnswers { get; set; } = new List<StudentAnswer>();
}

public class StudentAnswer
{
    public int AnswerId { get; set; }
    public int AttemptId { get; set; }
    public int ExamQuestionId { get; set; }
    public string? SelectedOption { get; set; }
    public int? IsCorrect { get; set; }
    public decimal MarksAwarded { get; set; } = 0;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public ExamAttempt? Attempt { get; set; }
    public ExamQuestion? ExamQuestion { get; set; }
}
