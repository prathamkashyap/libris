-- V6__profile_and_librarian_invitations.sql
-- Add nullable email on librarian profiles and store hashed one-time staff invitation tokens.
ALTER TABLE librarian_profiles
    ADD COLUMN email VARCHAR(100) NULL AFTER name;

CREATE TABLE IF NOT EXISTS librarian_invitations (
    id                    BIGINT AUTO_INCREMENT PRIMARY KEY,
    created_at            DATETIME(6)  NOT NULL,
    updated_at            DATETIME(6)  NOT NULL,
    username              VARCHAR(50)  NOT NULL,
    email                 VARCHAR(100) NOT NULL,
    name                  VARCHAR(100) NOT NULL,
    age                   INT          NOT NULL,
    phone                 VARCHAR(20)  NOT NULL,
    token_hash            VARCHAR(64)  NOT NULL,
    expires_at            DATETIME(6)  NOT NULL,
    accepted_at           DATETIME(6)  NULL,
    invited_by_account_id BIGINT       NULL,
    CONSTRAINT uk_librarian_invitations_token_hash UNIQUE (token_hash),
    CONSTRAINT fk_librarian_invitations_inviter FOREIGN KEY (invited_by_account_id)
        REFERENCES accounts (id) ON DELETE SET NULL
);

CREATE INDEX idx_librarian_invitations_username ON librarian_invitations (username);
CREATE INDEX idx_librarian_invitations_expiry ON librarian_invitations (expires_at);
