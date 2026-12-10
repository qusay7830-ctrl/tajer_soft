# Security Specification & Hardened Rules Audit (Tajer Soft ERP)

## 1. Data Invariants
1. **Owner-Scoped Workspace**: Every document in `/users/{userId}` and its subcollections (`invoices`, `items`, `transactions`, `chartOfAccounts`) MUST contain `userId == request.auth.uid` and only be accessible to the verified owner (`request.auth.token.email_verified == true` for writes).
2. **Double-Modification Prevention (Invoice Immutability)**: Posted/approved invoices (`isLocked == true`) CANNOT be modified or deleted via `update` or `delete`. Any corrections must be appended as an `adjustment` transaction in `/users/{userId}/transactions/{transactionId}`.
3. **Immutable Accounting Ledger**: Transactions (`receipt`, `payment`, `journal`, `adjustment`) are append-only (`allow update, delete: if false`).
4. **Strict Inbound/Outbound Item Tracking**: Inventory items enforce numeric bounds on `quantity`, `inboundQty`, `outboundQty`, `costPrice`, `salePrice`, and `minAlertQuantity`.
5. **Temporal Integrity**: `createdAt` and `updatedAt` timestamps MUST equal `request.time` on writes, and `createdAt` is immutable on updates.

## 2. "Dirty Dozen" Adversarial Payloads
1. **Cross-Tenant Read/List**: User B attempts `list` on `/users/UserA/invoices`. -> `PERMISSION_DENIED` (`request.auth.uid == userId` & `resource.data.userId == request.auth.uid` fail).
2. **Unverified Email Write**: User with `email_verified: false` attempts `create` invoice. -> `PERMISSION_DENIED`.
3. **Locked Invoice Tampering**: Owner attempts `update` on `/users/{uid}/invoices/inv1` where `existing().isLocked == true` to change `netAmount`. -> `PERMISSION_DENIED` (`existing().isLocked == false` check fails + `netAmount` not in `affectedKeys().hasOnly`).
4. **Locked Invoice Deletion**: Owner attempts `delete` on a posted/locked invoice. -> `PERMISSION_DENIED` (`existing().isLocked == false`).
5. **Transaction Mutation / Deletion**: Owner attempts `update` or `delete` on `/users/{uid}/transactions/tx1`. -> `PERMISSION_DENIED` (append-only ledger).
6. **Shadow Field Injection**: Payload includes `{ ..., isAdmin: true }` or `{ ..., ghostField: 123 }`. -> `PERMISSION_DENIED` (`keys().hasOnly(...)`).
7. **Identity Spoofing**: User A sends `userId: "UserB"` in document body under `/users/UserA/...`. -> `PERMISSION_DENIED`.
8. **ID Poisoning**: Document ID contains `/` or >128 chars or spaces (`"inv 1; DROP"`). -> `PERMISSION_DENIED` (`isValidId` regex fails).
9. **String Exhaustion (Denial of Wallet)**: `partyName` is 10,000 characters long. -> `PERMISSION_DENIED` (`.size() <= 120`).
10. **Client Timestamp Spoofing**: `createdAt` set to backdated timestamp instead of `request.time`. -> `PERMISSION_DENIED`.
11. **Invalid Enum Value**: Invoice `type: "hacked"` or `currencyCode: "BTC"`. -> `PERMISSION_DENIED`.
12. **Type Poisoning on Update**: Item update sets `quantity: "unlimited"` (string instead of number). -> `PERMISSION_DENIED` (`isValidItem(incoming())`).
13. **Cross-Tenant Device / Subscription Access**: Merchant B attempts to read or modify `/users/MerchantA/devices` or `/users/MerchantA/subscription/current` -> `PERMISSION_DENIED` (`request.auth.uid == userId` & `resource.data.userId == request.auth.uid`).
14. **Subscription Plan / Status Tampering**: Payload passes unsupported `planType: "lifetime_free"` or `maxDevices: 99999` -> `PERMISSION_DENIED` (`planType in ['trial','monthly','annual','enterprise']`, `maxDevices <= 100`).
15. **Sub-User Staff Role Tampering**: Payload injects invalid role in `/users/{userId}/staff/{staffId}` or attempts cross-tenant read -> `PERMISSION_DENIED` (`roleKey in ['admin','cashier','warehouse_keeper','accountant']` & `isVerifiedOwner(userId)`).
16. **Workspace Cloud Sync Payload Exhaustion / Cross-Tenant Read**: Attacker reads `/users/MerchantA/workspaceSync/latest` or writes oversized blob (`> 850KB`) -> `PERMISSION_DENIED`.
