package com.example.lms.exception;

public class MailNotConfiguredException extends RuntimeException {
  public MailNotConfiguredException(String message) {
    super(message);
  }
}
