# ZPG Firestore Security Specification

## Data Invariants
1. Every document in `users`, `apiKeys`, and `subscriptions` is keyed by `request.auth.uid` and may only be read or written by that authenticated owner (or verified admin).
2. Every document in `paylinks`, `transactions`, and `liveLogs` must carry `userId == request.auth.uid` on creation and may only be listed, read, or updated by its owner (or verified admin).
3. `paylinks` and `transactions` enforce terminal state locking: once `status` transitions from `pending` to `success` or `failed`, standard users cannot mutate the outcome.
4. `liveLogs` are append-only (`update` and `delete` denied).
5. `admins/{uid}` is read-only for the owner/admin and never client-writable.
6. Gmail App Passwords are never stored in Firestore (only AES-256-GCM encrypted in the Express server).

## Dirty Dozen Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read on `/users/{uid}`.
2. Cross-user read on `/users/{otherUid}` or `/apiKeys/{otherUid}` or `/subscriptions/{otherUid}`.
3. Cross-user list query on `/transactions` without `where('userId', '==', uid)`.
4. Creating `/users/{uid}` with `uid` set to another user's UID (Identity Spoofing).
5. Creating `/users/{uid}` with a shadow field (`isAdmin: true`).
6. Creating `/users/{uid}` with `planId: "enterprise"` (invalid enum).
7. Creating `/paylinks/{id}` with `status: "success"` directly (skipping `pending`).
8. Updating `/transactions/{id}` after `status` is already `"success"` (Terminal State Bypass).
9. Updating `/transactions/{id}` `amountInr` after creation (Amount Tampering).
10. Creating `/paylinks/{id}` with a 2KB document ID (ID Poisoning).
11. Mutating `/liveLogs/{id}` via `update` or `delete`.
12. Writing to `/admins/{uid}` from a client SDK to self-assign admin privileges.
