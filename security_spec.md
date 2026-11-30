# Security Specification — Portfolio 2026 Firestore Rules

## 1. Data Invariants
1. **Public Read-Only Portfolio Showcase**: Competition jury members and mobile QR visitors may read (`get`, `list`) only explicitly `visibility == 'public'` documents in `portfolioProfile`, `portfolioNotes`, `portfolioReviews`, `portfolioDocuments`, and `portfolioDocuments/{docId}/chunks`. No private user PII (`email`, `phone`, `address`) is stored in any public collection.
2. **Verified Admin-Only Writes**: Only the bootstrapped verified owner (`dakoasylbek2003@gmail.com` with `email_verified == true`) or a UID present in `/admins/{uid}` with `email_verified == true` can create, update, or delete portfolio data.
3. **Immutable Ownership & Timestamps**: `authorUid` must match `request.auth.uid` on create and remain unchanged on update. `createdAt` must equal `request.time` on create and remain immutable on update. `updatedAt` must equal `request.time` on create and update.
4. **Master Gate for Binary Chunks**: A chunk in `/portfolioDocuments/{docId}/chunks/{chunkId}` cannot be created unless parent `/portfolioDocuments/$(docId)` exists and its `authorUid` matches `request.auth.uid` (or caller is verified admin), and `index` is bounded `0..19`.
5. **Strict Schema & Volumetric Guards**: Every string field has an explicit `.size()` bound, arrays (`values`) are bounded to `<= 10` items with element type validation, every ID matches `^[a-zA-Z0-9_\-]+$` (<= 128 chars), and no shadow/ghost fields are accepted (`hasOnly`).

## 2. The "Dirty Dozen" Adversarial Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated Write**: Anonymous client attempts `create` on `/portfolioNotes/note1`.
2. **Spoofed Unverified Admin Email**: Auth token has `email: "dakoasylbek2003@gmail.com"` with `email_verified: false` attempting `create` on `/portfolioProfile/main`.
3. **Non-Admin Authenticated User Write**: Verified Google user `attacker@example.com` attempts `create` on `/portfolioReviews/rev1`.
4. **Shadow/Ghost Field Injection**: Admin sends valid `PortfolioNote` plus ghost field `isVerified: true` on `create`.
5. **Path ID Poisoning**: Admin creates `/portfolioNotes/..$invalid!id` or 200-character document ID.
6. **Author UID Spoofing**: Admin sets `authorUid: "other_uid"` instead of `request.auth.uid` on `create`.
7. **Client Timestamp Forgery**: Admin passes fake `createdAt` != `request.time` on `create`.
8. **Immutable Field Tampering**: Admin attempts to mutate `createdAt` or `authorUid` on `update` of `/portfolioNotes/note1`.
9. **Value Poisoning (Oversized String)**: Admin updates `title` with a 500-character string exceeding `maxLength: 200`.
10. **Unbounded Array Poisoning**: Admin updates `values` on `/portfolioProfile/main` with 25 entries (exceeds max 10) or non-string first item.
11. **Orphaned Chunk Write**: Admin attempts to write `/portfolioDocuments/nonexistentDoc/chunks/0` when parent document does not exist.
12. **Privilege Escalation**: Authenticated user attempts `create` on `/admins/{uid}` to grant themselves admin role.
