# Security Specification & Red-Team Payloads

## 1. Data Invariants
1. **Charter Integrity**: `/charters/{charterId}` is publicly readable (`get` only) so any incoming group visitor can read the rules, but `create`, `update`, and `delete` are strictly limited to verified administrators (`isAdmin()` with `email_verified == true`), with bounded field sizes and `rules.size() <= 25`.
2. **Immutable Acceptance Receipts**: `/acceptances/{acceptanceId}` allows visitors to create a single valid acceptance record when clicking "I Accepted" with `acknowledgedAll == true`, `acceptedAt == request.time`, valid string bounds, and no shadow fields. Updates are unconditionally forbidden (`allow update: if false;`), and `list`/`delete` are strictly locked to verified administrators so member rosters cannot be scraped publicly.
3. **Spoof & Privilege Prevention**: `isAdmin()` checks `request.auth != null && request.auth.token.email_verified == true` before evaluating email or `/admins/{uid}`. Visitors cannot spoof another user's `signerUid` or self-assign entries in `/admins/{adminId}`.

## 2. The "Dirty Dozen" Attack Payloads (Must Return PERMISSION_DENIED)
1. **Unverified Admin Email Spoof** on `/charters/main` (`email == 'abdelrahmansamerabdelhay@gmail.com'`, `email_verified: false`).
2. **Non-Admin Charter Write** on `/charters/main` by regular authenticated user.
3. **Charter Shadow Field** (`isOfficial: true`) added to `/charters/main`.
4. **Charter Oversized Rule Array** (`rules.size() == 26`) on `/charters/main`.
5. **Charter Client-Side Timestamp Spoof** (`updatedAt` set to arbitrary past/future date instead of `request.time`).
6. **Acceptance Without Consent** (`acknowledgedAll: false`) on `/acceptances/rec_1`.
7. **Acceptance Shadow Field** (`adminOverride: true`) on `/acceptances/rec_2`.
8. **Acceptance Oversized Name** (`memberName` > 80 chars) on `/acceptances/rec_3`.
9. **Acceptance Signer UID Spoof** (signed-in user setting `signerUid: "other-uid"` or `"visitor"`).
10. **Acceptance Public Scrape** (`list` query on `/acceptances` by unauthenticated visitor or non-admin user).
11. **Acceptance Tampering** (`update` on `/acceptances/rec_1` attempting to alter `memberName`).
12. **Self-Admin Escalation** (`create` on `/admins/<uid>` by non-admin user).
