using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace ExamSystem.Domain.Entities;

[Table("USERS")]
public class User
{
    [Key, Column("USER_ID")] public int UserId { get; set; }
    [Required, MaxLength(150), Column("FULL_NAME")] public string FullName { get; set; } = string.Empty;
    [Required, MaxLength(150), Column("EMAIL")] public string Email { get; set; } = string.Empty;
    [Required, MaxLength(255), Column("PASSWORD_HASH")] public string PasswordHash { get; set; } = string.Empty;
    [Required, MaxLength(20), Column("ROLE")] public string Role { get; set; } = "STUDENT";
    [MaxLength(50), Column("STUDENT_NUMBER")] public string? StudentNumber { get; set; }
    [Column("IS_ACTIVE")] public int IsActive { get; set; } = 1;
    [Column("CREATED_AT")] public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

[Table("COURSES")]
public class Course
{
    [Key, Column("COURSE_ID")] public int CourseId { get; set; }
    [Required, MaxLength(30), Column("COURSE_CODE")] public string CourseCode { get; set; } = string.Empty;
    [Required, MaxLength(150), Column("COURSE_NAME")] public string CourseName { get; set; } = string.Empty;
    [MaxLength(1000), Column("DESCRIPTION")] public string? Description { get; set; }
    [Column("INSTRUCTOR_ID")] public int InstructorId { get; set; }
    [ForeignKey(nameof(InstructorId))] public User? Instructor { get; set; }
    [Column("CREATED_AT")] public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

[Table("ENROLLMENTS")]
public class Enrollment
{
    [Key, Column("ENROLLMENT_ID")] public int EnrollmentId { get; set; }
    [Column("STUDENT_ID")] public int StudentId { get; set; }
    [ForeignKey(nameof(StudentId))] public User? Student { get; set; }
    [Column("COURSE_ID")] public int CourseId { get; set; }
    [ForeignKey(nameof(CourseId))] public Course? Course { get; set; }
    [Required, MaxLength(20), Column("STATUS")] public string Status { get; set; } = "ACTIVE";
    [Column("ENROLLED_AT")] public DateTime EnrolledAt { get; set; } = DateTime.UtcNow;
}

[Table("QUESTIONS")]
public class Question
{
    [Key, Column("QUESTION_ID")] public int QuestionId { get; set; }
    [Column("COURSE_ID")] public int CourseId { get; set; }
    [ForeignKey(nameof(CourseId))] public Course? Course { get; set; }
    [Column("CREATED_BY")] public int CreatedBy { get; set; }
    [Required, MaxLength(2000), Column("QUESTION_TEXT")] public string QuestionText { get; set; } = string.Empty;
    [Required, MaxLength(20), Column("QUESTION_TYPE")] public string QuestionType { get; set; } = "MCQ";
    [Required, MaxLength(500), Column("OPTION_A")] public string OptionA { get; set; } = string.Empty;
    [Required, MaxLength(500), Column("OPTION_B")] public string OptionB { get; set; } = string.Empty;
    [MaxLength(500), Column("OPTION_C")] public string? OptionC { get; set; }
    [MaxLength(500), Column("OPTION_D")] public string? OptionD { get; set; }
    [Required, MaxLength(10), Column("CORRECT_OPTION")] public string CorrectOption { get; set; } = string.Empty;
    [Column("DEFAULT_MARKS", TypeName = "NUMBER(5,2)")] public decimal DefaultMarks { get; set; } = 1.00m;
    [Required, MaxLength(20), Column("DIFFICULTY")] public string Difficulty { get; set; } = "MEDIUM";
    [Column("CREATED_AT")] public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

[Table("EXAMS")]
public class Exam
{
    [Key, Column("EXAM_ID")] public int ExamId { get; set; }
    [Column("COURSE_ID")] public int CourseId { get; set; }
    [ForeignKey(nameof(CourseId))] public Course? Course { get; set; }
    [Column("CREATED_BY")] public int CreatedBy { get; set; }
    [Required, MaxLength(200), Column("TITLE")] public string Title { get; set; } = string.Empty;
    [MaxLength(2000), Column("INSTRUCTIONS")] public string? Instructions { get; set; }
    [Column("START_TIME")] public DateTime StartTime { get; set; }
    [Column("END_TIME")] public DateTime EndTime { get; set; }
    [Column("DURATION_MINUTES")] public int DurationMinutes { get; set; }
    [Column("MAX_MARKS", TypeName = "NUMBER(6,2)")] public decimal MaxMarks { get; set; }
    [Column("PASSING_MARK", TypeName = "NUMBER(6,2)")] public decimal? PassingMark { get; set; }
    [Column("MAX_ATTEMPTS")] public int MaxAttempts { get; set; } = 1;
    [Required, MaxLength(20), Column("STATUS")] public string Status { get; set; } = "DRAFT";
    [Column("RESULTS_RELEASED")] public int ResultsReleased { get; set; } = 0;
    [Column("CREATED_AT")] public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public ICollection<ExamQuestion> ExamQuestions { get; set; } = new List<ExamQuestion>();
}

[Table("EXAM_QUESTIONS")]
public class ExamQuestion
{
    [Key, Column("EXAM_QUESTION_ID")] public int ExamQuestionId { get; set; }
    [Column("EXAM_ID")] public int ExamId { get; set; }
    [ForeignKey(nameof(ExamId))] public Exam? Exam { get; set; }
    [Column("QUESTION_ID")] public int QuestionId { get; set; }
    [ForeignKey(nameof(QuestionId))] public Question? Question { get; set; }
    [Column("QUESTION_ORDER")] public int QuestionOrder { get; set; }
    [Column("MARKS", TypeName = "NUMBER(5,2)")] public decimal Marks { get; set; }
}

[Table("EXAM_ATTEMPTS")]
public class ExamAttempt
{
    [Key, Column("ATTEMPT_ID")] public int AttemptId { get; set; }
    [Column("EXAM_ID")] public int ExamId { get; set; }
    [ForeignKey(nameof(ExamId))] public Exam? Exam { get; set; }
    [Column("STUDENT_ID")] public int StudentId { get; set; }
    [ForeignKey(nameof(StudentId))] public User? Student { get; set; }
    [Column("ATTEMPT_NUMBER")] public int AttemptNumber { get; set; } = 1;
    [Column("STARTED_AT")] public DateTime StartedAt { get; set; } = DateTime.UtcNow;
    [Column("SUBMITTED_AT")] public DateTime? SubmittedAt { get; set; }
    [Required, MaxLength(20), Column("STATUS")] public string Status { get; set; } = "IN_PROGRESS";
    [MaxLength(20), Column("SUBMISSION_TYPE")] public string? SubmissionType { get; set; }
    [Column("OBTAINED_MARKS", TypeName = "NUMBER(6,2)")] public decimal? ObtainedMarks { get; set; }
    [Column("PERCENTAGE", TypeName = "NUMBER(5,2)")] public decimal? Percentage { get; set; }
    [Column("IS_PASSED")] public int? IsPassed { get; set; }
    public ICollection<StudentAnswer> StudentAnswers { get; set; } = new List<StudentAnswer>();
}

[Table("STUDENT_ANSWERS")]
public class StudentAnswer
{
    [Key, Column("ANSWER_ID")] public int AnswerId { get; set; }
    [Column("ATTEMPT_ID")] public int AttemptId { get; set; }
    [ForeignKey(nameof(AttemptId))] public ExamAttempt? Attempt { get; set; }
    [Column("QUESTION_ID")] public int QuestionId { get; set; }
    [ForeignKey(nameof(QuestionId))] public Question? Question { get; set; }
    [MaxLength(10), Column("SELECTED_OPTION")] public string? SelectedOption { get; set; }
    [Column("IS_CORRECT")] public int? IsCorrect { get; set; }
    [Column("MARKS_AWARDED", TypeName = "NUMBER(5,2)")] public decimal MarksAwarded { get; set; } = 0;
    [Column("UPDATED_AT")] public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
