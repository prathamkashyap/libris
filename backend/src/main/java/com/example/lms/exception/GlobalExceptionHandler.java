package com.example.lms.exception;

import com.example.lms.dto.ApiErrorResponse;
import jakarta.servlet.http.HttpServletRequest;
import java.time.Instant;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.*;
import org.springframework.mail.MailException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;

@RestControllerAdvice
public class GlobalExceptionHandler {
  private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

  @ExceptionHandler(ResourceNotFoundException.class)
  @ResponseStatus(HttpStatus.NOT_FOUND)
  ApiErrorResponse notFound(ResourceNotFoundException e, HttpServletRequest r) {
    log.warn("Resource not found: uri={}", r.getRequestURI());
    return error(404, "NOT_FOUND", e.getMessage(), r, List.of());
  }

  @ExceptionHandler(org.springframework.web.servlet.resource.NoResourceFoundException.class)
  @ResponseStatus(HttpStatus.NOT_FOUND)
  ApiErrorResponse noResourceFound(
      org.springframework.web.servlet.resource.NoResourceFoundException e, HttpServletRequest r) {
    log.warn("Static resource not found: uri={}", r.getRequestURI());
    return error(404, "NOT_FOUND", "The requested resource was not found.", r, List.of());
  }

  @ExceptionHandler(ConflictException.class)
  @ResponseStatus(HttpStatus.CONFLICT)
  ApiErrorResponse conflict(ConflictException e, HttpServletRequest r) {
    log.warn("Conflict: uri={}, message={}", r.getRequestURI(), e.getMessage());
    return error(409, "CONFLICT", e.getMessage(), r, List.of());
  }

  @ExceptionHandler(BusinessRuleException.class)
  @ResponseStatus(HttpStatus.BAD_REQUEST)
  ApiErrorResponse business(BusinessRuleException e, HttpServletRequest r) {
    log.warn(
        "Business rule violation: uri={}, code={}, message={}",
        r.getRequestURI(),
        e.getCode(),
        e.getMessage());
    return error(400, e.getCode(), e.getMessage(), r, List.of());
  }

  @ExceptionHandler(org.springframework.dao.PessimisticLockingFailureException.class)
  @ResponseStatus(HttpStatus.CONFLICT)
  ApiErrorResponse pessimisticLock(
      org.springframework.dao.PessimisticLockingFailureException e, HttpServletRequest r) {
    log.warn("Pessimistic lock contention: uri={}", r.getRequestURI());
    return error(
        409,
        "CONCURRENT_MODIFY",
        "The item is being modified by another request. Please retry.",
        r,
        List.of());
  }

  @ExceptionHandler(MethodArgumentNotValidException.class)
  @ResponseStatus(HttpStatus.BAD_REQUEST)
  ApiErrorResponse invalid(MethodArgumentNotValidException e, HttpServletRequest r) {
    var fields =
        e.getBindingResult().getFieldErrors().stream()
            .map(f -> new ApiErrorResponse.FieldError(f.getField(), f.getDefaultMessage()))
            .toList();
    log.warn("Validation error: uri={}, fields={}", r.getRequestURI(), fields.size());
    return error(400, "VALIDATION_ERROR", "Request validation failed.", r, fields);
  }

  @ExceptionHandler(org.springframework.web.HttpRequestMethodNotSupportedException.class)
  @ResponseStatus(HttpStatus.METHOD_NOT_ALLOWED)
  ApiErrorResponse methodNotAllowed(
      org.springframework.web.HttpRequestMethodNotSupportedException e, HttpServletRequest r) {
    log.warn("Method not allowed: uri={}, method={}", r.getRequestURI(), e.getMethod());
    return error(405, "METHOD_NOT_ALLOWED", e.getMessage(), r, List.of());
  }

  @ExceptionHandler(MailNotConfiguredException.class)
  @ResponseStatus(HttpStatus.SERVICE_UNAVAILABLE)
  ApiErrorResponse mailNotConfigured(MailNotConfiguredException e, HttpServletRequest r) {
    log.warn("Mail not configured: uri={}, message={}", r.getRequestURI(), e.getMessage());
    return error(503, "INVITATION_EMAIL_NOT_CONFIGURED", e.getMessage(), r, List.of());
  }

  @ExceptionHandler(MailException.class)
  @ResponseStatus(HttpStatus.SERVICE_UNAVAILABLE)
  ApiErrorResponse mailFailed(MailException e, HttpServletRequest r) {
    log.warn("Mail delivery failed: uri={}", r.getRequestURI(), e);
    return error(
        503,
        "INVITATION_EMAIL_FAILED",
        "The invitation email could not be sent. Check the configured email provider and sender"
            + " settings, then try again.",
        r,
        List.of());
  }

  @ExceptionHandler(Exception.class)
  @ResponseStatus(HttpStatus.INTERNAL_SERVER_ERROR)
  ApiErrorResponse handleAll(Exception e, HttpServletRequest r) {
    if (e instanceof org.springframework.security.core.AuthenticationException
        || e instanceof org.springframework.security.access.AccessDeniedException) {
      throw (RuntimeException) e;
    }
    log.error("Unhandled exception: uri={}", r.getRequestURI(), e);
    return error(500, "INTERNAL_ERROR", "An unexpected error occurred.", r, List.of());
  }

  private ApiErrorResponse error(
      int status,
      String code,
      String message,
      HttpServletRequest r,
      List<ApiErrorResponse.FieldError> fields) {
    return new ApiErrorResponse(Instant.now(), status, code, message, r.getRequestURI(), fields);
  }
}
