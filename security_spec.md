# Security Specification — Les Enseignantes Silencieuses (Step 2)

## 1. Data Invariants
1. **Sole Administrator by UID**: No client can ever create, update, or delete a document in `/admins/{adminId}`. An authenticated user may only `get` their own `/admins/{request.auth.uid}` document to verify authorization.
2. **Draft Isolation**: Unauthenticated visitors and non-admin authenticated users can strictly `get` or `list` `/articles/{articleId}` documents where `status == 'published'`.
3. **Immutable Ownership & Creation Time**: Every article requires `authorUid == request.auth.uid` on `create`, `createdAt == request.time`, and `updatedAt == request.time`. On `update`, `authorUid` and `createdAt` cannot change and `updatedAt == request.time`.
4. **Strict Field & Boundary Validation**: Every write passes `isValidArticle()` with `hasAll`/`hasOnly` keys on create, `affectedKeys().hasOnly(...)` on update, enum allowlists for `rubrique`, `primaryTag`, and `status`, bounded string sizes, and bounded array sizes.
5. **Default Deny**: Catch-all rule denies all other paths including `/test/{docId}` and `list` on `/admins`.

## 2. Adversarial Payloads ("Dirty Dozen")
1. Anonymous visitor attempting `create` on `/articles/hack` → DENIED.
2. Non-admin authenticated user attempting `create` on `/admins/{ownUid}` (self-promotion) → DENIED.
3. Non-admin authenticated user attempting `list` on `/admins` (admin enumeration) → DENIED.
4. Anonymous visitor attempting `get` on draft article (`status == 'draft'`) → DENIED.
5. Anonymous visitor attempting unbounded `list` on `/articles` without `where('status', '==', 'published')` → DENIED.
6. Admin attempting `create` on `/articles/bad` with spoofed `authorUid != request.auth.uid` → DENIED.
7. Admin attempting `create` on `/articles/bad` with shadow field `isSuperAdmin: true` → DENIED.
8. Admin attempting `create` on `/articles/bad` with oversized `title` (> 240 chars) or `slug` containing spaces/special chars → DENIED.
9. Admin attempting `create` on `/articles/bad` with client-forged `createdAt` (`!= request.time`) → DENIED.
10. Admin attempting `update` on `/articles/ex-1` mutating `authorUid` or `createdAt` → DENIED.
11. Admin attempting `update` on `/articles/ex-1` with invalid `status: 'archived'` or non-string `title` → DENIED.
12. Any user attempting `create` with a malformed document ID (`a/b`, spaces, or > 128 chars) → DENIED.

## 3. Rules Verification Plan
Rules are validated statically via `@firebase/eslint-plugin-security-rules` (if available) and carefully audited against every invariant above before finalizing `firestore.rules` and deploying via `fax.DeployRules`.
