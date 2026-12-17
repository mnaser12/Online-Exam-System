using ExamSystem.Application.DTOs;
using ExamSystem.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ExamSystem.API.Controllers;

[Authorize(Roles = "STUDENT")]
public class AttemptsController : BaseApiController
{
    private readonly IAttemptService _svc;
    public AttemptsController(IAttemptService svc) => _svc = svc;

    [HttpPost("start/{examId:int}")]
    public async Task<IActionResult> StartOrResumeExam(int examId)
        => Ok(await _svc.StartOrResumeExamAsync(examId, CurrentUserId));

    [HttpPut("{attemptId:int}/answer")]
    public async Task<IActionResult> SaveAnswer(int attemptId, [FromBody] SaveAnswerRequestDto dto)
        => Ok(await _svc.SaveAnswerAsync(attemptId, CurrentUserId, dto));

    [HttpPost("{attemptId:int}/submit")]
    public async Task<IActionResult> SubmitExam(int attemptId, [FromBody] SubmitExamRequestDto dto)
        => Ok(await _svc.SubmitExamAsync(attemptId, CurrentUserId, dto));
}
