using System.Data;
using ExamSystem.Domain.Interfaces;
using ExamSystem.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using Oracle.ManagedDataAccess.Client;
using Oracle.ManagedDataAccess.Types;

namespace ExamSystem.Infrastructure.StoredProcedures;

public class OracleStoredProcedureExecutor : IExamStoredProcedureExecutor
{
    private readonly AppDbContext _context;
    public OracleStoredProcedureExecutor(AppDbContext context) => _context = context;

    private async Task<OracleConnection> GetOpenOracleConnectionAsync(CancellationToken ct)
    {
        var conn = (OracleConnection)_context.Database.GetDbConnection();
        if (conn.State != ConnectionState.Open) await conn.OpenAsync(ct);
        return conn;
    }

    private void AttachCurrentTransaction(OracleCommand cmd)
    {
        var currentTx = _context.Database.CurrentTransaction;
        if (currentTx != null) cmd.Transaction = (OracleTransaction)currentTx.GetDbTransaction();
    }

    public async Task<StoredProcResult> StartExamAttemptAsync(int examId, int studentId, CancellationToken ct = default)
    {
        var conn = await GetOpenOracleConnectionAsync(ct);
        await using var cmd = conn.CreateCommand();
        AttachCurrentTransaction(cmd);
        cmd.CommandType = CommandType.StoredProcedure;
        cmd.CommandText = "SP_START_EXAM_ATTEMPT";
        cmd.BindByName = true;

        cmd.Parameters.Add("p_exam_id", OracleDbType.Int32, examId, ParameterDirection.Input);
        cmd.Parameters.Add("p_student_id", OracleDbType.Int32, studentId, ParameterDirection.Input);
        var pAttemptId = cmd.Parameters.Add("p_attempt_id", OracleDbType.Int32, ParameterDirection.Output);
        var pAttemptNum = cmd.Parameters.Add("p_attempt_number", OracleDbType.Int32, ParameterDirection.Output);
        var pStatus = cmd.Parameters.Add("p_status_code", OracleDbType.Int32, ParameterDirection.Output);
        var pMsg = cmd.Parameters.Add("p_message", OracleDbType.Varchar2, 500, null, ParameterDirection.Output);

        await cmd.ExecuteNonQueryAsync(ct);
        int status = ToInt32(pStatus.Value);
        return new StoredProcResult(status, pMsg.Value?.ToString() ?? string.Empty, status == 0 ? ToInt32(pAttemptId.Value) : null, status == 0 ? ToInt32(pAttemptNum.Value) : null);
    }

    public async Task<StoredProcResult> SaveStudentAnswerAsync(int attemptId, int studentId, int questionId, string? selectedOption, CancellationToken ct = default)
    {
        var conn = await GetOpenOracleConnectionAsync(ct);
        await using var cmd = conn.CreateCommand();
        AttachCurrentTransaction(cmd);
        cmd.CommandType = CommandType.StoredProcedure;
        cmd.CommandText = "SP_SAVE_STUDENT_ANSWER";
        cmd.BindByName = true;

        cmd.Parameters.Add("p_attempt_id", OracleDbType.Int32, attemptId, ParameterDirection.Input);
        cmd.Parameters.Add("p_student_id", OracleDbType.Int32, studentId, ParameterDirection.Input);
        cmd.Parameters.Add("p_question_id", OracleDbType.Int32, questionId, ParameterDirection.Input);
        cmd.Parameters.Add("p_selected_option", OracleDbType.Varchar2, (object?)selectedOption ?? DBNull.Value, ParameterDirection.Input);
        var pStatus = cmd.Parameters.Add("p_status_code", OracleDbType.Int32, ParameterDirection.Output);
        var pMsg = cmd.Parameters.Add("p_message", OracleDbType.Varchar2, 500, null, ParameterDirection.Output);

        await cmd.ExecuteNonQueryAsync(ct);
        return new StoredProcResult(ToInt32(pStatus.Value), pMsg.Value?.ToString() ?? string.Empty);
    }

    public async Task SubmitAndGradeExamAsync(int attemptId, string submissionType, CancellationToken ct = default)
    {
        var conn = await GetOpenOracleConnectionAsync(ct);
        await using var cmd = conn.CreateCommand();
        AttachCurrentTransaction(cmd);
        cmd.CommandType = CommandType.StoredProcedure;
        cmd.CommandText = "SP_SUBMIT_AND_GRADE_EXAM";
        cmd.BindByName = true;

        cmd.Parameters.Add("p_attempt_id", OracleDbType.Int32, attemptId, ParameterDirection.Input);
        cmd.Parameters.Add("p_submission_type", OracleDbType.Varchar2, submissionType, ParameterDirection.Input);
        await cmd.ExecuteNonQueryAsync(ct);
    }

    public async Task<StoredProcResult> SetResultsReleasedAsync(int examId, int userId, string userRole, bool release, CancellationToken ct = default)
    {
        var conn = await GetOpenOracleConnectionAsync(ct);
        await using var cmd = conn.CreateCommand();
        AttachCurrentTransaction(cmd);
        cmd.CommandType = CommandType.StoredProcedure;
        cmd.CommandText = "SP_SET_RESULTS_RELEASED";
        cmd.BindByName = true;

        cmd.Parameters.Add("p_exam_id", OracleDbType.Int32, examId, ParameterDirection.Input);
        cmd.Parameters.Add("p_user_id", OracleDbType.Int32, userId, ParameterDirection.Input);
        cmd.Parameters.Add("p_user_role", OracleDbType.Varchar2, userRole, ParameterDirection.Input);
        cmd.Parameters.Add("p_release", OracleDbType.Int32, release ? 1 : 0, ParameterDirection.Input);
        var pStatus = cmd.Parameters.Add("p_status_code", OracleDbType.Int32, ParameterDirection.Output);
        var pMsg = cmd.Parameters.Add("p_message", OracleDbType.Varchar2, 500, null, ParameterDirection.Output);

        await cmd.ExecuteNonQueryAsync(ct);
        return new StoredProcResult(ToInt32(pStatus.Value), pMsg.Value?.ToString() ?? string.Empty);
    }

    private static int ToInt32(object? val)
    {
        if (val == null || val == DBNull.Value) return 0;
        if (val is OracleDecimal od) return od.IsNull ? 0 : od.ToInt32();
        return Convert.ToInt32(val);
    }
}
