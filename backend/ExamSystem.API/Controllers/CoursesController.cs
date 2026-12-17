using ExamSystem.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ExamSystem.API.Controllers;

public class CoursesController : BaseApiController
{
    private readonly ICourseService _svc;
    public CoursesController(ICourseService svc) => _svc = svc;

    [HttpGet("public"), AllowAnonymous]
    public async Task<IActionResult> GetPublicCourses()
        => Ok(await _svc.GetPublicCoursesAsync());

    [HttpGet("my"), Authorize]
    public async Task<IActionResult> GetMyCourses()
        => Ok(await _svc.GetMyCoursesAsync(CurrentUserId, CurrentUserRole));
}
