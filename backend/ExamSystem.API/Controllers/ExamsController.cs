using ExamSystem.Application.DTOs;
using ExamSystem.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ExamSystem.API.Controllers;

[Authorize]
public class ExamsController : BaseApiController
{
    private readonly IExamService _svc;
    public ExamsController(IExamService svc) => _svc = svc;

    [HttpGet("student"), Authorize(Roles = "STUDENT")]
    public async Task<IActionResult> GetStudentExams()
        => Ok(await _svc.GetStudentExamsAsync(CurrentUserId));

    [HttpGet("manage"), Authorize(Roles = "INSTRUCTOR,ADMIN")]
    public async Task<IActionResult> GetManagedExams()
        => Ok(await _svc.GetManagedExamsAsync(CurrentUserId, CurrentUserRole));

    [HttpGet("{id:int}"), Authorize(Roles = "INSTRUCTOR,ADMIN")]
    public async Task<IActionResult> GetExamDetails(int id)
        => Ok(await _svc.GetExamDetailsAsync(id, CurrentUserId, CurrentUserRole));

    [HttpPost, Authorize(Roles = "INSTRUCTOR,ADMIN")]
    public async Task<IActionResult> CreateExam([FromBody] CreateUpdateExamDto dto)
        => Ok(await _svc.CreateExamAsync(CurrentUserId, CurrentUserRole, dto));

    [HttpPut("{id:int}"), Authorize(Roles = "INSTRUCTOR,ADMIN")]
    public async Task<IActionResult> UpdateExam(int id, [FromBody] CreateUpdateExamDto dto)
        => Ok(await _svc.UpdateExamAsync(id, CurrentUserId, CurrentUserRole, dto));

    [HttpPost("{id:int}/questions"), Authorize(Roles = "INSTRUCTOR,ADMIN")]
    public async Task<IActionResult> AssignQuestions(int id, [FromBody] AssignExamQuestionsDto dto)
        => Ok(await _svc.AssignQuestionsAsync(id, CurrentUserId, CurrentUserRole, dto));

    [HttpPatch("{id:int}/status"), Authorize(Roles = "INSTRUCTOR,ADMIN")]
    public async Task<IActionResult> UpdateStatus(int id, [FromQuery] string status)
        => Ok(await _svc.UpdateStatusAsync(id, CurrentUserId, CurrentUserRole, status));
}
