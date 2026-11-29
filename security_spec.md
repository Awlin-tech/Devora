# DEVORA Firestore Security Specification (Phase 0)

## 1. Data Invariants & Master Source of Truth

1. **Identity Isolation**: Every Firestore document under `/users/{userId}/...` belongs strictly to the authenticated, email-verified user whose `request.auth.uid == userId` and `incoming().uid == request.auth.uid`.
2. **PII Split Collection Strategy**: Personally identifiable fields (`email`, `displayName`) are isolated into `/users/{userId}/private/profile` with `allow list: if false` and `allow get: if isVerifiedOwner(userId)`. Workspace preferences (`preferredTheme`, `selectedCareerSlug`) live separately at `/users/{userId}/preferences/workspace`.
3. **Immutable Audit & Ownership Fields**: `uid` and `createdAt` can never change after document creation. All server timestamps (`createdAt`, `updatedAt`) MUST equal `request.time`.
4. **Strict Field Allowlisting (Anti-Shadow-Field)**: Every `create` checks `data.keys().hasAll(...) && data.keys().hasOnly(...)` and every `update` constrains changed keys via `incoming().diff(existing()).affectedKeys().hasOnly(...)` wrapped by `isValid[Entity](incoming())`.
5. **Terminal State Locking**: Once a `ProjectBuildNote` transitions to `status == 'archived'`, no further updates are permitted.
6. **Bounded Arrays & Strings**: Every string checks `size()` boundaries aligned with `firebase-blueprint.json`; `sourceUrls` and `sourceTitles` are bounded (`<= 8` items, validated element types).

## 2. The "Dirty Dozen" Adversarial Payloads

All 12 payloads below MUST be rejected (`PERMISSION_DENIED`) by `firestore.rules`:

1. **Unauthenticated Write**: Create `/users/alice/preferences/workspace` with `request.auth == null`.
2. **Unverified Email Spoofing**: Authenticated user (`uid == 'alice'`) with `token.email_verified == false` attempting to create `/users/alice/private/profile`.
3. **Cross-Tenant Ownership Spoof (Path vs Body)**: Authenticated user `bob` creating `/users/alice/preferences/workspace` or setting `uid: "alice"` inside `/users/bob/preferences/workspace`.
4. **ID Poisoning (Oversized Path ID)**: Creating `/users/alice/buildNotes/<150-char-invalid-id!@#>` violating `isValidId()`.
5. **Shadow Ghost Field Injection on Create**: Creating `/users/alice/preferences/workspace` with extra `{ isAdmin: true, role: "admin" }`.
6. **Shadow Ghost Field Injection on Update**: Updating `/users/alice/buildNotes/n1` with `{ content: "ok", updatedAt: request.time, isVerified: true }`.
7. **Timestamp Forgery**: Creating `/users/alice/marketInsights/m1` with a client-backdated `createdAt` not equal to `request.time`.
8. **Immutable Field Mutation**: Updating `/users/alice/buildNotes/n1` to alter `uid` or `createdAt`.
9. **Terminal State Bypass**: Updating a `ProjectBuildNote` whose existing `status == 'archived'` back to `'active'` or editing its `content`.
10. **PII Cross-User Read / List Scraping**: Authenticated user `bob` attempting `get` or `list` on `/users/alice/private/profile`.
11. **Unbounded Array / Denial-of-Wallet Payload**: Creating `/users/alice/marketInsights/m2` with `sourceUrls` containing 25 entries (`> 8`) or non-string items `[123]`.
12. **Type / Size Poisoning on Update**: Updating `ProjectBuildNote.content` with a `5000`-character string (`> 2000`) or a boolean `true`.
