using System.Security.Claims;
using ExamSystem.Application.DTOs;
using ExamSystem.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace ExamSystem.API.Controllers;

[ApiController, Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly IAuthService _auth;
    public AuthController(IAuthService auth) => _auth = auth;
    [HttpPost("register"), EnableRateLimiting("LoginPolicy")] public async Task<IActionResult> RegisterStudent([FromBody] RegisterStudentRequestDto dto) => !ModelState.IsValid ? BadRequest(ModelState) : Ok(await _auth.RegisterStudentAsync(dto));
    [HttpPost("login"), EnableRateLimiting("LoginPolicy")] public async Task<ActionResult<AuthResponseDto>> Login([FromBody] LoginRequestDto dto) => !ModelState.IsValid ? BadRequest(ModelState) : Ok(await _auth.LoginAsync(dto));
}

[ApiController, Route("api/[controller]")]
public class CoursesController : ControllerBase
{
    private readonly ICourseService _svc;
    public CoursesController(ICourseService svc) => _svc = svc;
    [HttpGet("public"), AllowAnonymous] public async Task<IActionResult> GetPublicCourses() => Ok(await _svc.GetPublicCoursesAsync());
    [HttpGet("my"), Authorize] public async Task<IActionResult> GetMyCourses() => Ok(await _svc.GetMyCoursesAsync(int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!), User.FindFirstValue(ClaimTypes.Role) ?? ""));
}

[ApiController, Route("api/[controller]"), Authorize(Roles = "INSTRUCTOR,ADMIN")]
public class QuestionBankController : ControllerBase
{
    private readonly IQuestionBankService _svc;
    public QuestionBankController(IQuestionBankService svc) => _svc = svc;
    private int Uid => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    private string Role => User.FindFirstValue(ClaimTypes.Role) ?? "";
    [HttpGet] public async Task<IActionResult> GetQuestions([FromQuery] int? courseId) => Ok(await _svc.GetQuestionsAsync(Uid, Role, courseId));
    [HttpPost] public async Task<IActionResult> CreateQuestion([FromBody] QuestionDto dto) => Ok(await _svc.CreateQuestionAsync(Uid, Role, dto));
    [HttpPut("{id:int}")] public async Task<IActionResult> UpdateQuestion(int id, [FromBody] QuestionDto dto) => Ok(await _svc.UpdateQuestionAsync(id, Uid, Role, dto));
    [HttpDelete("{id:int}")] public async Task<IActionResult> DeleteQuestion(int id) => Ok(await _svc.DeleteQuestionAsync(id, Uid, Role));
}

[ApiController, Route("api/[controller]"), Authorize]
public class ExamsController : ControllerBase
{
    private readonly IExamService _svc;
    public ExamsController(IExamService svc) => _svc = svc;
    private int Uid => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    private string Role => User.FindFirstValue(ClaimTypes.Role) ?? "";
    [HttpGet("student"), Authorize(Roles = "STUDENT")] public async Task<IActionResult> GetStudentExams() => Ok(await _svc.GetStudentExamsAsync(Uid));
    [HttpGet("manage"), Authorize(Roles = "INSTRUCTOR,ADMIN")] public async Task<IActionResult> GetManagedExams() => Ok(await _svc.GetManagedExamsAsync(Uid, Role));
    [HttpGet("{id:int}"), Authorize(Roles = "INSTRUCTOR,ADMIN")] public async Task<IActionResult> GetExamDetails(int id) => Ok(await _svc.GetExamDetailsAsync(id, Uid, Role));
    [HttpPost, Authorize(Roles = "INSTRUCTOR,ADMIN")] public async Task<IActionResult> CreateExam([FromBody] CreateUpdateExamDto dto) => Ok(await _svc.CreateExamAsync(Uid, Role, dto));
    [HttpPut("{id:int}"), Authorize(Roles = "INSTRUCTOR,ADMIN")] public async Task<IActionResult> UpdateExam(int id, [FromBody] CreateUpdateExamDto dto) => Ok(await _svc.UpdateExamAsync(id, Uid, Role, dto));
    [HttpPost("{id:int}/questions"), Authorize(Roles = "INSTRUCTOR,ADMIN")] public async Task<IActionResult> AssignQuestions(int id, [FromBody] AssignExamQuestionsDto dto) => Ok(await _svc.AssignQuestionsAsync(id, Uid, Role, dto));
    [HttpPatch("{id:int}/status"), Authorize(Roles = "INSTRUCTOR,ADMIN")] public async Task<IActionResult> UpdateStatus(int id, [FromQuery] string status) => Ok(await _svc.UpdateStatusAsync(id, Uid, Role, status));
}

[ApiController, Route("api/[controller]"), Authorize(Roles = "STUDENT")]
public class AttemptsController : ControllerBase
{
    private readonly IAttemptService _svc;
    public AttemptsController(IAttemptService svc) => _svc = svc;
    private int Sid => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    [HttpPost("start/{examId:int}")] public async Task<IActionResult> StartOrResumeExam(int examId) => Ok(await _svc.StartOrResumeExamAsync(examId, Sid));
    [HttpPut("{attemptId:int}/answer")] public async Task<IActionResult> SaveAnswer(int attemptId, [FromBody] SaveAnswerRequestDto dto) => Ok(await _svc.SaveAnswerAsync(attemptId, Sid, dto));
    [HttpPost("{attemptId:int}/submit")] public async Task<IActionResult> SubmitExam(int attemptId, [FromBody] SubmitExamRequestDto dto) => Ok(await _svc.SubmitExamAsync(attemptId, Sid, dto));
}

[ApiController, Route("api/[controller]"), Authorize]
public class ResultsController : ControllerBase
{
    private readonly IResultService _svc;
    public ResultsController(IResultService svc) => _svc = svc;
    private int Uid => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    private string Role => User.FindFirstValue(ClaimTypes.Role) ?? "";
    [HttpGet("student"), Authorize(Roles = "STUDENT")] public async Task<IActionResult> GetMyResults() => Ok(await _svc.GetStudentResultsAsync(Uid));
    [HttpGet("student/{attemptId:int}"), Authorize(Roles = "STUDENT")] public async Task<IActionResult> GetAttemptBreakdown(int attemptId) => Ok(await _svc.GetAttemptBreakdownAsync(attemptId, Uid));
    [HttpGet("dashboard"), Authorize(Roles = "INSTRUCTOR,ADMIN")] public async Task<IActionResult> GetManagementDashboard() => Ok(await _svc.GetManagementDashboardAsync(Uid, Role));
    [HttpGet("attempt/{attemptId:int}"), Authorize(Roles = "INSTRUCTOR,ADMIN")] public async Task<IActionResult> GetAttemptDetailsForManagement(int attemptId) => Ok(await _svc.GetAttemptDetailsForManagementAsync(attemptId, Uid, Role));
    [HttpGet("exam/{examId:int}"), Authorize(Roles = "INSTRUCTOR,ADMIN")] public async Task<IActionResult> GetExamReport(int examId) => Ok(await _svc.GetExamReportAsync(examId, Uid, Role));
    [HttpPatch("exam/{examId:int}/release"), Authorize(Roles = "INSTRUCTOR,ADMIN")] public async Task<IActionResult> ToggleResultRelease(int examId, [FromQuery] bool release) => Ok(await _svc.ToggleResultReleaseAsync(examId, Uid, Role, release));
}

[ApiController, Route("api/[controller]"), Authorize(Roles = "INSTRUCTOR,ADMIN")]
public class AdminUsersController : ControllerBase
{
    private readonly IUserManagementService _svc;
    public AdminUsersController(IUserManagementService svc) => _svc = svc;
    private int Uid => int.Parse(User.FindFirstValue(System.Security.Claims.ClaimTypes.NameIdentifier)!);
    private string Role => User.FindFirstValue(System.Security.Claims.ClaimTypes.Role) ?? "";
    [HttpGet] public async Task<IActionResult> SearchUsers([FromQuery] string? search, [FromQuery] string? role) => Ok(await _svc.SearchUsersAsync(search, Role == "INSTRUCTOR" ? "STUDENT" : role));
    [HttpGet("{studentId:int}/history")] public async Task<IActionResult> GetStudentHistory(int studentId) => Ok(await _svc.GetStudentHistoryAsync(studentId, Uid, Role));
    [HttpPost("enroll")] public async Task<IActionResult> EnrollStudent([FromQuery] int studentId, [FromQuery] int courseId) => Ok(await _svc.EnrollStudentAsync(studentId, courseId, Uid, Role));
    [HttpDelete("enroll")] public async Task<IActionResult> UnenrollStudent([FromQuery] int studentId, [FromQuery] int courseId) => Ok(await _svc.UnenrollStudentAsync(studentId, courseId, Uid, Role));
    [HttpPatch("{userId:int}/status"), Authorize(Roles = "ADMIN")] public async Task<IActionResult> SetAccountStatus(int userId, [FromQuery] bool isActive) => Ok(await _svc.SetAccountStatusAsync(userId, isActive));
}




