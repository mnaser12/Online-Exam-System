using ExamSystem.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ExamSystem.API.Controllers;

[Authorize(Roles = "INSTRUCTOR,ADMIN")]
public class AdminUsersController : BaseApiController
{
    private readonly IUserManagementService _svc;
    public AdminUsersController(IUserManagementService svc) => _svc = svc;

    [HttpGet]
    public async Task<IActionResult> SearchUsers([FromQuery] string? search, [FromQuery] string? role)
        => Ok(await _svc.SearchUsersAsync(search, CurrentUserRole == "INSTRUCTOR" ? "STUDENT" : role));

    [HttpGet("{studentId:int}/history")]
    public async Task<IActionResult> GetStudentHistory(int studentId)
        => Ok(await _svc.GetStudentHistoryAsync(studentId, CurrentUserId, CurrentUserRole));

    [HttpPost("enroll")]
    public async Task<IActionResult> EnrollStudent([FromQuery] int studentId, [FromQuery] int courseId)
        => Ok(await _svc.EnrollStudentAsync(studentId, courseId, CurrentUserId, CurrentUserRole));

    [HttpDelete("enroll")]
    public async Task<IActionResult> UnenrollStudent([FromQuery] int studentId, [FromQuery] int courseId)
        => Ok(await _svc.UnenrollStudentAsync(studentId, courseId, CurrentUserId, CurrentUserRole));

    [HttpPatch("{userId:int}/status"), Authorize(Roles = "ADMIN")]
    public async Task<IActionResult> SetAccountStatus(int userId, [FromQuery] bool isActive)
        => Ok(await _svc.SetAccountStatusAsync(userId, isActive));
}
