using ExamSystem.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace ExamSystem.Infrastructure.Persistence;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<User> Users => Set<User>();
    public DbSet<Course> Courses => Set<Course>();
    public DbSet<Enrollment> Enrollments => Set<Enrollment>();
    public DbSet<Question> Questions => Set<Question>();
    public DbSet<Exam> Exams => Set<Exam>();
    public DbSet<ExamQuestion> ExamQuestions => Set<ExamQuestion>();
    public DbSet<ExamAttempt> ExamAttempts => Set<ExamAttempt>();
    public DbSet<StudentAnswer> StudentAnswers => Set<StudentAnswer>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<User>(e =>
        {
            e.ToTable("USERS");
            e.HasKey(x => x.UserId);
            e.Property(x => x.UserId).HasColumnName("USER_ID").ValueGeneratedOnAdd();
            e.Property(x => x.FullName).HasColumnName("FULL_NAME").HasMaxLength(150).IsRequired();
            e.Property(x => x.Email).HasColumnName("EMAIL").HasMaxLength(150).IsRequired();
            e.Property(x => x.PasswordHash).HasColumnName("PASSWORD_HASH").HasMaxLength(255).IsRequired();
            e.Property(x => x.Role).HasColumnName("ROLE").HasMaxLength(20).IsRequired();
            e.Property(x => x.StudentNumber).HasColumnName("STUDENT_NUMBER").HasMaxLength(50);
            e.Property(x => x.IsActive).HasColumnName("IS_ACTIVE");
            e.Property(x => x.CreatedAt).HasColumnName("CREATED_AT");
            e.HasIndex(x => x.Email).IsUnique();
            e.HasIndex(x => new { x.UserId, x.Role }).IsUnique();
        });

        modelBuilder.Entity<Course>(e =>
        {
            e.ToTable("COURSES");
            e.HasKey(x => x.CourseId);
            e.Property(x => x.CourseId).HasColumnName("COURSE_ID").ValueGeneratedOnAdd();
            e.Property(x => x.CourseCode).HasColumnName("COURSE_CODE").HasMaxLength(30).IsRequired();
            e.Property(x => x.CourseName).HasColumnName("COURSE_NAME").HasMaxLength(150).IsRequired();
            e.Property(x => x.Description).HasColumnName("DESCRIPTION").HasMaxLength(1000);
            e.Property(x => x.InstructorId).HasColumnName("INSTRUCTOR_ID");
            e.Property(x => x.InstructorRole).HasColumnName("INSTRUCTOR_ROLE").ValueGeneratedOnAddOrUpdate();
            e.Property(x => x.CreatedAt).HasColumnName("CREATED_AT");
            e.HasIndex(x => x.CourseCode).IsUnique();
            e.HasOne(x => x.Instructor).WithMany(u => u.TaughtCourses).HasForeignKey(x => x.InstructorId);
        });

        modelBuilder.Entity<Enrollment>(e =>
        {
            e.ToTable("ENROLLMENTS");
            e.HasKey(x => x.EnrollmentId);
            e.Property(x => x.EnrollmentId).HasColumnName("ENROLLMENT_ID").ValueGeneratedOnAdd();
            e.Property(x => x.StudentId).HasColumnName("STUDENT_ID");
            e.Property(x => x.StudentRole).HasColumnName("STUDENT_ROLE").ValueGeneratedOnAddOrUpdate();
            e.Property(x => x.CourseId).HasColumnName("COURSE_ID");
            e.Property(x => x.Status).HasColumnName("STATUS").HasMaxLength(20).IsRequired();
            e.Property(x => x.EnrolledAt).HasColumnName("ENROLLED_AT");
            e.HasIndex(x => new { x.StudentId, x.CourseId }).IsUnique();
            e.HasOne(x => x.Student).WithMany(u => u.Enrollments).HasForeignKey(x => x.StudentId);
            e.HasOne(x => x.Course).WithMany(c => c.Enrollments).HasForeignKey(x => x.CourseId);
        });

        modelBuilder.Entity<Question>(e =>
        {
            e.ToTable("QUESTIONS");
            e.HasKey(x => x.QuestionId);
            e.Property(x => x.QuestionId).HasColumnName("QUESTION_ID").ValueGeneratedOnAdd();
            e.Property(x => x.CourseId).HasColumnName("COURSE_ID");
            e.Property(x => x.CreatedBy).HasColumnName("CREATED_BY");
            e.Property(x => x.CreatorRole).HasColumnName("CREATOR_ROLE").HasMaxLength(20).IsRequired();
            e.Property(x => x.QuestionText).HasColumnName("QUESTION_TEXT").HasMaxLength(2000).IsRequired();
            e.Property(x => x.QuestionType).HasColumnName("QUESTION_TYPE").HasMaxLength(20).IsRequired();
            e.Property(x => x.OptionA).HasColumnName("OPTION_A").HasMaxLength(500).IsRequired();
            e.Property(x => x.OptionB).HasColumnName("OPTION_B").HasMaxLength(500).IsRequired();
            e.Property(x => x.OptionC).HasColumnName("OPTION_C").HasMaxLength(500);
            e.Property(x => x.OptionD).HasColumnName("OPTION_D").HasMaxLength(500);
            e.Property(x => x.CorrectOption).HasColumnName("CORRECT_OPTION").HasMaxLength(10).IsRequired();
            e.Property(x => x.DefaultMarks).HasColumnName("DEFAULT_MARKS").HasPrecision(5, 2);
            e.Property(x => x.Difficulty).HasColumnName("DIFFICULTY").HasMaxLength(20).IsRequired();
            e.Property(x => x.CreatedAt).HasColumnName("CREATED_AT");
            e.HasOne(x => x.Course).WithMany(c => c.Questions).HasForeignKey(x => x.CourseId);
            e.HasOne(x => x.Creator).WithMany().HasForeignKey(x => x.CreatedBy);
        });

        modelBuilder.Entity<Exam>(e =>
        {
            e.ToTable("EXAMS");
            e.HasKey(x => x.ExamId);
            e.Property(x => x.ExamId).HasColumnName("EXAM_ID").ValueGeneratedOnAdd();
            e.Property(x => x.CourseId).HasColumnName("COURSE_ID");
            e.Property(x => x.CreatedBy).HasColumnName("CREATED_BY");
            e.Property(x => x.CreatorRole).HasColumnName("CREATOR_ROLE").HasMaxLength(20).IsRequired();
            e.Property(x => x.Title).HasColumnName("TITLE").HasMaxLength(200).IsRequired();
            e.Property(x => x.Instructions).HasColumnName("INSTRUCTIONS").HasMaxLength(2000);
            e.Property(x => x.StartTime).HasColumnName("START_TIME");
            e.Property(x => x.EndTime).HasColumnName("END_TIME");
            e.Property(x => x.DurationMinutes).HasColumnName("DURATION_MINUTES");
            e.Property(x => x.MaxMarks).HasColumnName("MAX_MARKS").HasPrecision(6, 2);
            e.Property(x => x.PassingMark).HasColumnName("PASSING_MARK").HasPrecision(6, 2);
            e.Property(x => x.MaxAttempts).HasColumnName("MAX_ATTEMPTS");
            e.Property(x => x.Status).HasColumnName("STATUS").HasMaxLength(20).IsRequired();
            e.Property(x => x.ResultsReleased).HasColumnName("RESULTS_RELEASED");
            e.Property(x => x.CreatedAt).HasColumnName("CREATED_AT");
            e.HasOne(x => x.Course).WithMany(c => c.Exams).HasForeignKey(x => x.CourseId);
            e.HasOne(x => x.Creator).WithMany().HasForeignKey(x => x.CreatedBy);
        });

        modelBuilder.Entity<ExamQuestion>(e =>
        {
            e.ToTable("EXAM_QUESTIONS");
            e.HasKey(x => x.ExamQuestionId);
            e.Property(x => x.ExamQuestionId).HasColumnName("EXAM_QUESTION_ID").ValueGeneratedOnAdd();
            e.Property(x => x.ExamId).HasColumnName("EXAM_ID");
            e.Property(x => x.QuestionId).HasColumnName("QUESTION_ID");
            e.Property(x => x.QuestionOrder).HasColumnName("QUESTION_ORDER");
            e.Property(x => x.Marks).HasColumnName("MARKS").HasPrecision(5, 2);
            e.HasIndex(x => new { x.ExamId, x.QuestionId }).IsUnique();
            e.HasIndex(x => new { x.ExamId, x.QuestionOrder }).IsUnique();
            e.HasOne(x => x.Exam).WithMany(ex => ex.ExamQuestions).HasForeignKey(x => x.ExamId);
            e.HasOne(x => x.Question).WithMany(q => q.ExamQuestions).HasForeignKey(x => x.QuestionId);
        });

        modelBuilder.Entity<ExamAttempt>(e =>
        {
            e.ToTable("EXAM_ATTEMPTS");
            e.HasKey(x => x.AttemptId);
            e.Property(x => x.AttemptId).HasColumnName("ATTEMPT_ID").ValueGeneratedOnAdd();
            e.Property(x => x.ExamId).HasColumnName("EXAM_ID");
            e.Property(x => x.StudentId).HasColumnName("STUDENT_ID");
            e.Property(x => x.StudentRole).HasColumnName("STUDENT_ROLE").ValueGeneratedOnAddOrUpdate();
            e.Property(x => x.AttemptNumber).HasColumnName("ATTEMPT_NUMBER");
            e.Property(x => x.StartedAt).HasColumnName("STARTED_AT");
            e.Property(x => x.SubmittedAt).HasColumnName("SUBMITTED_AT");
            e.Property(x => x.Status).HasColumnName("STATUS").HasMaxLength(20).IsRequired();
            e.Property(x => x.SubmissionType).HasColumnName("SUBMISSION_TYPE").HasMaxLength(20);
            e.Property(x => x.ObtainedMarks).HasColumnName("OBTAINED_MARKS").HasPrecision(6, 2);
            e.Property(x => x.Percentage).HasColumnName("PERCENTAGE").HasPrecision(5, 2);
            e.Property(x => x.IsPassed).HasColumnName("IS_PASSED");
            e.HasIndex(x => new { x.ExamId, x.StudentId, x.AttemptNumber }).IsUnique();
            e.HasOne(x => x.Exam).WithMany(ex => ex.ExamAttempts).HasForeignKey(x => x.ExamId);
            e.HasOne(x => x.Student).WithMany(u => u.ExamAttempts).HasForeignKey(x => x.StudentId);
        });

        modelBuilder.Entity<StudentAnswer>(e =>
        {
            e.ToTable("STUDENT_ANSWERS");
            e.HasKey(x => x.AnswerId);
            e.Property(x => x.AnswerId).HasColumnName("ANSWER_ID").ValueGeneratedOnAdd();
            e.Property(x => x.AttemptId).HasColumnName("ATTEMPT_ID");
            e.Property(x => x.ExamQuestionId).HasColumnName("EXAM_QUESTION_ID");
            e.Property(x => x.SelectedOption).HasColumnName("SELECTED_OPTION").HasMaxLength(10);
            e.Property(x => x.IsCorrect).HasColumnName("IS_CORRECT");
            e.Property(x => x.MarksAwarded).HasColumnName("MARKS_AWARDED").HasPrecision(5, 2);
            e.Property(x => x.UpdatedAt).HasColumnName("UPDATED_AT");
            e.HasIndex(x => new { x.AttemptId, x.ExamQuestionId }).IsUnique();
            e.HasOne(x => x.Attempt).WithMany(a => a.StudentAnswers).HasForeignKey(x => x.AttemptId);
            e.HasOne(x => x.ExamQuestion).WithMany(eq => eq.StudentAnswers).HasForeignKey(x => x.ExamQuestionId);
        });
    }
}
