# PennyUp Firestore Security Specification

## Data Invariants
1. **Strict Ownership & PII Isolation**: `/users/{userId}` holds private PII (`email`, `phone`, `city`, `monthlyIncomeInr`). Only the authenticated, email-verified user whose `request.auth.uid == userId` may read, create, update, or delete their document.
2. **Master Gate Relational Sync**: Every transaction under `/users/{userId}/transactions/{transactionId}` and every goal under `/users/{userId}/goals/{goalId}` requires the parent `/users/{userId}` document to exist via `exists(...)`.
3. **Zero Shadow Fields & Strict Types**: Every create enforces `keys().hasAll(...) && keys().hasOnly(...)`; every update validates the full entity blueprint AND enforces an explicit `affectedKeys().hasOnly(...)` action allowlist.
4. **Immutability & Temporal Integrity**: `uid`, `userId`, `id`, and `createdAt` cannot be modified after creation. `createdAt == request.time` on create; `updatedAt == request.time` on update.
5. **Terminal State Locking**: Once a `SavingsGoal` reaches `status == 'completed'`, no further updates are permitted.
6. **Financial Simulation Integrity**: All transactions created via client SDK must have `isSimulated == true`, `amountInr > 0`, `savedInr >= 0`, and `roundedToInr == amountInr + savedInr`.

## Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Cross-user profile read**: User B attempts `get(/users/userA)` -> DENIED (PII isolation).
2. **Unverified email write**: Unverified token (`email_verified: false`) writes `/users/userA` -> DENIED.
3. **Identity spoofing on transaction**: User A creates `/users/userA/transactions/tx1` with `userId: "userB"` -> DENIED.
4. **Shadow field injection**: User A creates `/users/userA` with extra field `isAdmin: true` -> DENIED (`hasOnly` check).
5. **ID poisoning**: User A creates `/users/userA/transactions/../../evil$id` or 200-char ID -> DENIED (`isValidId`).
6. **Oversized merchant string**: User A writes transaction with 500-char `merchant` -> DENIED (`size() <= 80`).
7. **Fake live bank transaction**: User A creates transaction with `isSimulated: false` -> DENIED.
8. **Invalid round-up math**: User A creates transaction with `amountInr: 100, savedInr: 50, roundedToInr: 999` -> DENIED.
9. **Client timestamp forgery**: User A creates goal with backdated `createdAt` (`!= request.time`) -> DENIED.
10. **Immutable field tampering**: User A updates `createdAt` or `uid` on `/users/userA` -> DENIED.
11. **Terminal goal tampering**: User A updates a goal whose existing `status == 'completed'` -> DENIED.
12. **Blanket list scraping**: User B lists `/users/userA/transactions` -> DENIED (`isOwner(userId) && resource.data.userId == request.auth.uid`).
