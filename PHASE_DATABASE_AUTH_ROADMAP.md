# Phase Roadmap: Database, Auth, Authorization, Security

This file defines the next major implementation phase for MediaAI Studio. In a future session, read this file first and implement the phase in order.

## Goal

Evolve the current local AI media app into a more complete web platform with database-backed entities, authentication, authorization, and safer file ownership/security rules.

## Required Order

Implement the phase in this order:

1. Database foundation
2. Auth
3. Authorization
4. Security cleanup

Do not jump directly into login UI before the database foundation is planned and implemented.

## 1. Database Foundation

Add a clear database layer first.

Recommended stack:

- SQLAlchemy
- Alembic
- SQLite for local development initially
- Keep the structure ready for PostgreSQL later

Core entities:

- `User`
- `Role`
- `Permission`
- `TtsJob`
- `TranscriptionJob`
- `VoiceProfile`
- `Donation`
- `UploadedFile`

Important requirements:

- Define ownership relationships from the beginning.
- User-owned resources should reference `user_id`.
- Generated files and uploads should be associated with an `UploadedFile` or job record.
- Voice clone profiles should become database-backed instead of only JSON-backed.
- Alembic migrations should be created for schema changes.

## 2. Auth

After database foundation exists, add authentication.

Required features:

- Register
- Login
- Logout
- Password hashing with bcrypt/passlib
- JWT access token
- JWT refresh token
- Current-user dependency or middleware for FastAPI

Important requirements:

- Never store plain-text passwords.
- Access tokens should be short-lived.
- Refresh tokens should be stored or tracked safely enough to support logout/revocation later.
- Frontend should store/use tokens carefully and consistently.

## 3. Authorization

After auth identifies the current user, add role/permission checks.

Initial roles:

- `admin`
- `user`

Possible future roles:

- `vip`
- `donor`

Required features:

- Protect APIs based on authenticated user.
- Add permission checks where needed.
- Prepare the backend structure for a future admin dashboard.
- Admin-only APIs should be clearly separated or clearly guarded.

Important requirements:

- Do not rely only on frontend hiding buttons.
- Backend must enforce authorization.
- User-owned APIs must check ownership, not just authentication.

## 4. Security Cleanup

After database/auth/authorization are in place, harden the app.

Required cleanup:

- Stronger upload validation.
- Per-user file limits.
- Rate limiting.
- Safer generated-file access.
- Do not expose generated files broadly without ownership checks.
- Database-backed ownership: users should only see and download their own files unless they are admin.

Important requirements:

- Avoid public direct access to sensitive user-generated files.
- Keep file paths server-side; expose controlled download/stream endpoints.
- Validate file extension, MIME/type where practical, size limits, and expected media formats.

## Suggested Implementation Flow

When starting this phase, first create a detailed implementation plan before editing code.

Recommended implementation sequence:

1. Inspect current backend structure and runtime storage folders.
2. Add database configuration and SQLAlchemy session setup.
3. Add Alembic configuration.
4. Create initial database models and migration.
5. Migrate existing voice profile concept into `VoiceProfile` model.
6. Add `User`, `Role`, `Permission` seed data.
7. Add auth endpoints and password hashing.
8. Add JWT access/refresh flow.
9. Add current-user dependency.
10. Protect APIs progressively.
11. Add ownership checks for jobs/files/profiles.
12. Update React frontend for register/login/logout.
13. Add admin/user role behavior.
14. Harden upload and generated-file access.
15. Update README and verification commands.

## Success Criteria

The phase is successful when:

- The app has database-backed users and core entities.
- Users can register, login, logout, and access protected APIs.
- JWT access and refresh token flow works.
- User-owned resources are tied to database records.
- Users cannot access another user's generated files or profiles.
- Admin role can be introduced without rewriting the auth system.
- Existing TTS, STT, Voice Clone, and Donate flows still work.

## Reminder for Future Sessions

If the user says:

```text
bắt đầu phase database/auth
```

Read this file first, then build a detailed plan following this order:

```text
Database foundation → Auth → Authorization → Security cleanup
```
