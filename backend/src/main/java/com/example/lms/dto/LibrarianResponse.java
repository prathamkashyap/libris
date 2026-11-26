package com.example.lms.dto;

public record LibrarianResponse(
    Long id,
    Long accountId,
    String username,
    String name,
    int age,
    String phone,
    String role,
    String email) {}
