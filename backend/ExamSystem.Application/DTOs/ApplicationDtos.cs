using System.ComponentModel.DataAnnotations;

namespace ExamSystem.Application.DTOs;

public class LoginRequestDto
{
    [Required, EmailAddress] public string Email { get; set; } = string.Empty;
    [Required] public string Password { get; set; } = string.Empty;
}

public class RegisterStudentRequestDto
{
    [Required, MaxLength(150)] public string FullName { get; set; } = string.Empty;
    [Required, EmailAddress, MaxLength(150)] public string Email { get; set; } = string.Empty;
    [Required, MaxLength(50)] public string StudentNumber { get; set; } = string.Empty;
    [Required, MinLength(6)] public string Password { get; set; } = string.Empty;
    public List<int>? CourseIds { get; set; }
}

public class AuthResponseDto
{
    public int UserId { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Role { get; set; } = string.Empty;
    public string? StudentNumber { get; set; }
    public string Token { get; set; } = string.Empty;
    public DateTime ExpiresAt { get; set; }
}

public class QuestionDto
{
    public int CourseId { get; set; }
    [Required] public string QuestionText { get; set; } = string.Empty;
    public string QuestionType { get; set; } = "MCQ";
    public string? OptionA { get; set; }
    public string? OptionB { get; set; }
    public string? OptionC { get; set; }
    public string? OptionD { get; set; }
    [Required] public string CorrectOption { get; set; } = string.Empty;
    public decimal DefaultMarks { get; set; } = 5;
    public string Difficulty { get; set; } = "MEDIUM";
}

public class CreateUpdateExamDto
{
    [Required] public int CourseId { get; set; }
    [Required, MaxLength(200)] public string Title { get; set; } = string.Empty;
    [MaxLength(2000)] public string? Instructions { get; set; }
    [Required] public DateTime StartTime { get; set; }
    [Required] public DateTime EndTime { get; set; }
    [Range(1, 360)] public int DurationMinutes { get; set; }
    [Range(1, 1000)] public decimal MaxMarks { get; set; }
    public decimal? PassingMark { get; set; }
    [Range(1, 10)] public int MaxAttempts { get; set; } = 1;
}

public class AssignExamQuestionsDto { [Required] public List<ExamQuestionItemDto> Questions { get; set; } = new(); }
public class ExamQuestionItemDto { public int QuestionId { get; set; } public int QuestionOrder { get; set; } public decimal Marks { get; set; } }
public class SaveAnswerRequestDto { [Required] public int QuestionId { get; set; } public string? SelectedOption { get; set; } }
public class SubmitExamRequestDto { public string SubmissionType { get; set; } = "MANUAL"; public List<SaveAnswerRequestDto>? FinalAnswers { get; set; } }
