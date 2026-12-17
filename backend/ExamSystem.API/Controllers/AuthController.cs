using ExamSystem.Application.DTOs;
using ExamSystem.Application.Interfaces;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace ExamSystem.API.Controllers;

public class AuthController : BaseApiController
{
    private readonly IAuthService _auth;
    public AuthController(IAuthService auth) => _auth = auth;

    [HttpPost("register"), EnableRateLimiting("LoginPolicy")]
    public async Task<IActionResult> RegisterStudent([FromBody] RegisterStudentRequestDto dto)
        => Ok(await _auth.RegisterStudentAsync(dto));

    [HttpPost("login"), EnableRateLimiting("LoginPolicy")]
    public async Task<ActionResult<AuthResponseDto>> Login([FromBody] LoginRequestDto dto)
        => Ok(await _auth.LoginAsync(dto));
}
