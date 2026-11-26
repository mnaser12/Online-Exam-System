namespace ExamSystem.Domain.Exceptions;

public class DomainValidationException : Exception { public DomainValidationException(string message) : base(message) { } }
public class NotFoundException : Exception { public NotFoundException(string message) : base(message) { } }
public class ForbiddenAccessException : Exception
{
    public ForbiddenAccessException(string message = "You do not have permission to access or modify this resource.") : base(message) { }
}
public class ConflictException : Exception { public ConflictException(string message) : base(message) { } }
