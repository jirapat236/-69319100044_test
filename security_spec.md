# Warehouse Inventory Security Specification

## 1. Data Invariants
1. **Verified Identity**: Only authenticated users with `request.auth.token.email_verified == true` and an active `/users/{uid}` registration may access warehouse collections.
2. **PII Isolation**: User email addresses reside exclusively in `/users/{userId}` and are readable only by the document owner (`request.auth.uid == userId`) or a verified admin. Non-PII team visibility uses `/staffDirectory/{userId}`.
3. **Self-Assigned Role Prevention**: A non-admin user creating `/users/{userId}` or `/staffDirectory/{userId}` can only assign `role == 'staff'`. Only the bootstrapped admin email (`jirapat.sarapant@intrachai.ac.th` with `email_verified == true`) or an existing verified admin can hold or assign `role == 'admin'`.
4. **Immutable Ownership & Timestamps**: `createdAt`, `createdByUid`, and `id` cannot be mutated after creation. Every `create` requires `createdAt == request.time`; every `update` requires `updatedAt == request.time`.
5. **Atomic Stock Integrity**: Every `/movements/{movementId}` creation must reference an existing or atomically created `/products/{productId}` and verify `getAfter(/databases/$(database)/documents/products/$(incoming().productId)).data.quantity == incoming().afterQty` with `afterQty == beforeQty + delta` and `afterQty >= 0`.
6. **Append-Only Ledger**: `/movements/{movementId}` documents cannot be updated or deleted by regular staff (only admins may delete if necessary; updates are universally forbidden).

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Self-Elevation on Sign-Up**: Non-admin user tries to create `/users/{uid}` with `role: "admin"`. Expected: `PERMISSION_DENIED`.
2. **PII Cross-Read**: Staff user A tries to `get` or `list` `/users/{userB}` containing email PII. Expected: `PERMISSION_DENIED`.
3. **Unverified Email Bypass**: Attacker with `email == "jirapat.sarapant@intrachai.ac.th"` and `email_verified == false` attempts admin write. Expected: `PERMISSION_DENIED`.
4. **Shadow Field Injection on Product**: Staff sends valid product payload plus extra `"isFeatured": true` key. Expected: `PERMISSION_DENIED`.
5. **ID Poisoning**: Staff attempts to create `/products/bad$id!` or 1.5KB ID string. Expected: `PERMISSION_DENIED`.
6. **Timestamp Spoofing**: Staff sends `createdAt: Timestamp(2020-01-01)` instead of `request.time`. Expected: `PERMISSION_DENIED`.
7. **Negative Stock Creation/Update**: Staff attempts to set `quantity: -5` on `/products/{productId}`. Expected: `PERMISSION_DENIED`.
8. **Orphan Movement Log**: Staff creates `/movements/{id}` pointing to non-existent `productId`. Expected: `PERMISSION_DENIED`.
9. **Desynced Movement Log**: Staff creates `/movements/{id}` claiming `afterQty: 50` without atomically updating `/products/{productId}.quantity` to `50`. Expected: `PERMISSION_DENIED`.
10. **Ledger Tampering**: Staff attempts to `update` or `delete` an existing `/movements/{id}` record. Expected: `PERMISSION_DENIED`.
11. **Identity Spoofing on Movement**: Staff A creates `/movements/{id}` with `staffUid: "staff_B_uid"`. Expected: `PERMISSION_DENIED`.
12. **Blanket Unscoped List Query**: Client queries `/products` without `workspaceId == 'main'` filter or unauthenticated list on `/staffDirectory`. Expected: `PERMISSION_DENIED`.
