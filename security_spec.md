# TYPEVERSE Security Specification (Phase 0)

## Data Invariants
1. **No Self-Assigned Privilege Escalation**: A user creating or updating `/users/{userId}` can never set `role` to `'admin'` or `'moderator'`, nor clear `isSuspended` if suspended.
2. **PII Isolation**: User email addresses and private preferences reside strictly in `/users/{userId}/private/info`, readable and writable only by the owner or an admin.
3. **Owner-Scoped Records**: Typing results, lesson progress, game results, race results, achievements, XP transactions, and challenge progress must have `uid == request.auth.uid` on create and cannot be forged for another user.
4. **Tournament Integrity**: Only admins may create, edit, or finalize `/tournaments/{tournamentId}` metadata; participants may only write their own `/tournaments/{tournamentId}/participants/{uid}` document when `uid == request.auth.uid`.
5. **Audit Log & Report Protection**: Only verified admins can read `/reports` or read/write `/adminAuditLogs` and `/adminContent`.
6. **Temporal & ID Integrity**: All document IDs match `^[a-zA-Z0-9_\-]+$` (<= 128 chars), and `createdAt`/`updatedAt` timestamps must match `request.time`.

## Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Shadow Role Escalation**: Create `/users/u1` with `{ role: "admin", ...validFields }` by non-admin `u1`.
2. **Shadow Field Injection**: Create `/typingResults/r1` with extra ghost key `{ isVerified: true }`.
3. **Identity Spoofing**: Create `/typingResults/r1` as `u1` with `{ uid: "u2" }`.
4. **PII Read Leak**: Read `/users/u2/private/info` as `u1`.
5. **Unverified Email Bypass**: Write `/users/u1` when `request.auth.token.email_verified == false`.
6. **Admin Impersonation**: Write `/adminAuditLogs/log1` as `u1` with `email_verified: false` or non-admin email.
7. **ID Poisoning**: Create `/typingResults/bad..id!!` or 500-char document ID.
8. **Score Tampering Post-Create**: Update `/typingResults/r1` after creation by owner `u1`.
9. **Report Snooping**: List `/reports` as non-admin `u1`.
10. **Friend Request Forgery**: Create `/friendRequests/fr1` as `u1` with `{ fromUid: "u2" }`.
11. **Tournament Hijack**: Update `/tournaments/t1` `winnerUid` as non-admin `u1`.
12. **Blanket User List Scrape**: List `/users` where `isPublic == false` as non-owner `u1`.
