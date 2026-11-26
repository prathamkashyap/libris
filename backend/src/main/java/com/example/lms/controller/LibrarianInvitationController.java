package com.example.lms.controller;

import com.example.lms.dto.AcceptLibrarianInvitationRequest;
import com.example.lms.dto.LibrarianInvitationRequest;
import com.example.lms.dto.MessageResponse;
import com.example.lms.service.LibrarianInvitationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.security.Principal;
import java.time.Instant;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/librarian-invitations")
@Tag(name = "Librarian Invitations", description = "Staff invitation flow (admin-initiated)")
public class LibrarianInvitationController {
  private final LibrarianInvitationService invitations;

  public LibrarianInvitationController(LibrarianInvitationService invitations) {
    this.invitations = invitations;
  }

  /** Admin-only: sends an invitation email; the token is never returned in the response body. */
  @PostMapping
  @Operation(summary = "Invite a librarian by email (admin only)")
  public ResponseEntity<MessageResponse> invite(
      @Valid @RequestBody LibrarianInvitationRequest request, Principal principal) {
    Instant expiresAt = invitations.invite(request, principal.getName());
    return ResponseEntity.status(HttpStatus.ACCEPTED)
        .body(
            new MessageResponse(
                "Invitation email sent to "
                    + request.email().trim()
                    + ". The setup link expires at "
                    + expiresAt
                    + " (UTC)."));
  }

  /** Public: an invited librarian submits the token and their chosen password. */
  @PostMapping("/accept")
  @Operation(summary = "Accept an invitation and set a password (public)")
  public ResponseEntity<MessageResponse> accept(
      @Valid @RequestBody AcceptLibrarianInvitationRequest request) {
    invitations.accept(request);
    return ResponseEntity.ok(new MessageResponse("Password set. You can now sign in to Libris."));
  }
}
