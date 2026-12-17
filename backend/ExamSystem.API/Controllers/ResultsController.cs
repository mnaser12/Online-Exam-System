using ExamSystem.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ExamSystem.API.Controllers;

[Authorize]
public class ResultsController : BaseApiController
{
    private readonly IResultService _svc;
    public ResultsController(IResultService svc) => _svc = svc;

    [HttpGet("student"), Authorize(Roles = "STUDENT")]
    public async Task<IActionResult> GetMyResults()
        => Ok(await _svc.GetStudentResultsAsync(CurrentUserId));

    [HttpGet("student/{attemptId:int}"), Authorize(Roles = "STUDENT")]
    public async Task<IActionResult> GetAttemptBreakdown(int attemptId)
        => Ok(await _svc.GetAttemptBreakdownAsync(attemptId, CurrentUserId));

    [HttpGet("dashboard"), Authorize(Roles = "INSTRUCTOR,ADMIN")]
    public async Task<IActionResult> GetManagementDashboard()
        => Ok(await _svc.GetManagementDashboardAsync(CurrentUserId, CurrentUserRole));

    [HttpGet("attempt/{attemptId:int}"), Authorize(Roles = "INSTRUCTOR,ADMIN")]
    public async Task<IActionResult> GetAttemptDetailsForManagement(int attemptId)
        => Ok(await _svc.GetAttemptDetailsForManagementAsync(attemptId, CurrentUserId, CurrentUserRole));

    [HttpGet("exam/{examId:int}"), Authorize(Roles = "INSTRUCTOR,ADMIN")]
    public async Task<IActionResult> GetExamReport(int examId)
        => Ok(await _svc.GetExamReportAsync(examId, CurrentUserId, CurrentUserRole));

    [HttpPatch("exam/{examId:int}/release"), Authorize(Roles = "INSTRUCTOR,ADMIN")]
    public async Task<IActionResult> ToggleResultRelease(int examId, [FromQuery] bool release)
        => Ok(await _svc.ToggleResultReleaseAsync(examId, CurrentUserId, CurrentUserRole, release));
}
