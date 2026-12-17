using ExamSystem.Application.DTOs;
using ExamSystem.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ExamSystem.API.Controllers;

[Authorize(Roles = "INSTRUCTOR,ADMIN")]
public class QuestionBankController : BaseApiController
{
    private readonly IQuestionBankService _svc;
    public QuestionBankController(IQuestionBankService svc) => _svc = svc;

    [HttpGet]
    public async Task<IActionResult> GetQuestions([FromQuery] int? courseId)
        => Ok(await _svc.GetQuestionsAsync(CurrentUserId, CurrentUserRole, courseId));

    [HttpPost]
    public async Task<IActionResult> CreateQuestion([FromBody] QuestionDto dto)
        => Ok(await _svc.CreateQuestionAsync(CurrentUserId, CurrentUserRole, dto));

    [HttpPut("{id:int}")]
    public async Task<IActionResult> UpdateQuestion(int id, [FromBody] QuestionDto dto)
        => Ok(await _svc.UpdateQuestionAsync(id, CurrentUserId, CurrentUserRole, dto));

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteQuestion(int id)
        => Ok(await _svc.DeleteQuestionAsync(id, CurrentUserId, CurrentUserRole));
}
