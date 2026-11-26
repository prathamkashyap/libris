package com.example.lms.dto;

import jakarta.validation.constraints.*;

public record AcceptLibrarianInvitationRequest(
    @NotBlank String token, @NotBlank @Size(min = 8, max = 100) String password) {}
