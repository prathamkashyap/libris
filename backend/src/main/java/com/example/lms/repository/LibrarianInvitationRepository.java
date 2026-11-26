package com.example.lms.repository;

import com.example.lms.entity.LibrarianInvitation;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface LibrarianInvitationRepository extends JpaRepository<LibrarianInvitation, Long> {

  /** Used to expire older unaccepted invitations for the same username before issuing a new one. */
  List<LibrarianInvitation> findByUsernameAndAcceptedAtIsNull(String username);

  /**
   * Pessimistic write lock prevents two concurrent accept requests from both succeeding for the
   * same token.
   */
  @Lock(LockModeType.PESSIMISTIC_WRITE)
  @Query("SELECT i FROM LibrarianInvitation i WHERE i.tokenHash = :tokenHash")
  Optional<LibrarianInvitation> findByTokenHashForUpdate(String tokenHash);
}
