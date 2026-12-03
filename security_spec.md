# CritterSitter Firestore Security Specification

## 1. Data Invariants
1. **Zero-Login Capability Model**: Neither owners nor sitters sign in. Write authorization for updating or revoking an existing `sitterCodes/{code}` document is enforced cryptographically via an unreadable companion document `sitterCodeLocks/{code}` using a rotating 256-bit hex `secretToken`.
2. **No Enumeration / Scraping**: `allow list` is strictly `false` on both `/sitterCodes` and `/sitterCodeLocks`. Single-document `get` on `/sitterCodes/{code}` requires a valid 6-character Critter Code (`^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{6}$`). All reads (`get` and `list`) on `/sitterCodeLocks/{code}` are strictly `false`.
3. **Atomic Pairing (Pillar 7)**:
   - Creating `/sitterCodes/{code}` requires `existsAfter(/databases/$(database)/documents/sitterCodeLocks/$(code))` in the same batch, and vice versa.
   - Updating `/sitterCodes/{code}` requires `getAfter(/databases/$(database)/documents/sitterCodeLocks/$(code)).data.updatedAt == request.time` in the same batch.
4. **Partial-Update Merge Attack Immunity**: Updating `/sitterCodeLocks/{code}` requires `incoming().prevSecretToken == existing().secretToken` AND `incoming().secretToken != existing().secretToken`, ensuring a caller who does not know the unreadable `secretToken` cannot update the lock even by omitting fields.
5. **Terminal State Locking**: Once `/sitterCodes/{code}` has `revoked == true`, no further updates are permitted (`existing().revoked == false`), and a revoked document must wipe `snapshot.pets` to `[]`.
6. **Strict Schema & Size Guards**: Every document key is strictly allowlisted via `hasAll` + `hasOnly` on create and `affectedKeys().hasOnly(...)` on update; all strings and arrays enforce explicit `.size()` bounds and server `request.time` timestamps.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Be Rejected)
1. **List Scraping on `sitterCodes`**: `list /sitterCodes` -> `PERMISSION_DENIED`.
2. **Read Lock Secret**: `get /sitterCodeLocks/7K4M9P` -> `PERMISSION_DENIED`.
3. **List Locks**: `list /sitterCodeLocks` -> `PERMISSION_DENIED`.
4. **Shadow Ghost Field on Create**: Create `sitterCodes/7K4M9P` with extra field `isAdmin: true` -> `PERMISSION_DENIED`.
5. **Orphan Card Create Without Lock**: Create `sitterCodes/7K4M9P` without atomic `sitterCodeLocks/7K4M9P` -> `PERMISSION_DENIED`.
6. **Unauthorized Card Update Without Lock Update**: Update `sitterCodes/7K4M9P` without matching atomic lock update -> `PERMISSION_DENIED`.
7. **Merge-Bypass Lock Update (Omitted Secret)**: Update `sitterCodeLocks/7K4M9P` with `{ updatedAt: request.time }` -> `PERMISSION_DENIED`.
8. **Wrong `prevSecretToken` Guess**: Update `sitterCodeLocks/7K4M9P` with wrong 64-hex `prevSecretToken` -> `PERMISSION_DENIED`.
9. **ID Poisoning**: Create or get `sitterCodes/INVALID_LONG_ID_123456789` -> `PERMISSION_DENIED`.
10. **Client Timestamp Forgery**: Create `sitterCodes/7K4M9P` with client-supplied past/future `createdAt` != `request.time` -> `PERMISSION_DENIED`.
11. **Re-activating a Revoked Code**: Update `sitterCodes/7K4M9P` when `existing().revoked == true` -> `PERMISSION_DENIED`.
12. **Value / Resource Poisoning**: Create `sitterCodes/7K4M9P` with `snapshot.pets` containing 11 items or a `name` > 100 chars or `code != docId` -> `PERMISSION_DENIED`.
