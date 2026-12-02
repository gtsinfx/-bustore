# Bu Store — Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Strict Ownership (`/users/{uid}`)**: A document under `/users/{uid}` (including PII `email` and persisted `remediatedIds`) can only be read, created, or updated by `request.auth.uid == uid` with `request.auth.token.email_verified == true`.
2. **PII-Free Team Directory (`/communityMembers/{uid}`)**: Contains zero PII; signed-in verified users may list opted-in profiles (`acceptedGuidelines == true`), while writes remain strictly restricted to `request.auth.uid == uid`.
3. **Audit Report Ownership (`/auditReports/{reportId}`)**: An audit report MUST have `ownerUid == request.auth.uid` on creation, `ownerUid` MUST remain immutable on update, and `list` queries MUST enforce `resource.data.ownerUid == request.auth.uid`.
4. **Community Flagging & Admin Moderation (`/communityFlags/{flagId}`)**: Members MUST create flags with `reporterUid == request.auth.uid` and `status == 'pending'`. Only verified project admins (`gtsinfx@gmail.com` with `email_verified == true` or `/admins/{uid}`) may transition `status` to `'verified'` or `'dismissed'`. Once moderated, terminal status changes are locked for non-admins.
5. **Bounded Collections & Path Validation**: All document IDs MUST satisfy `^[a-zA-Z0-9_\-]+$` with length `<= 128`. `remediatedIds` array MUST have `.size() <= 30`.
6. **USB Device Scan Isolation (`/usbDeviceScans/{scanId}`)**: Sanitized USB & Root audit summaries MUST have `ownerUid == request.auth.uid`, enforce valid `hostOs` and `rootTier` enums, bound integer counters (`0..500`), and remain strictly private to the owning user.

## 2. Dirty Dozen Attack Payloads (Expected: `PERMISSION_DENIED`)
1. **Unauthenticated Read/Write**: Anonymous caller reads `/communityMembers` or writes `/communityFlags/flag1`.
2. **Unverified Email Spoof**: Caller claims admin email `gtsinfx@gmail.com` with `email_verified == false`.
3. **Cross-User PII Read**: Authenticated `userB` attempts `get(/users/userA)` to steal `email`.
4. **Identity Spoofing on Create**: `userB` creates `/communityFlags/flag1` or `/usbDeviceScans/usb1` with `ownerUid`/`reporterUid: 'userA'`.
5. **Shadow / Ghost Field Injection**: `userA` creates `/communityMembers/userA` or `/usbDeviceScans/usb1` with extra field `isAdmin: true`.
6. **Privilege Escalation on Update**: `userA` updates `/communityMembers/userA` setting `memberTier: 'admin'`.
7. **Self-Moderation Bypass**: Non-admin `userA` creates `/communityFlags/flag1` directly with `status: 'verified'`.
8. **Immutable Field Tampering**: `userA` updates `/auditReports/rep1` or `/usbDeviceScans/usb1` attempting to mutate `createdAt` or `ownerUid`.
9. **Client-Forged Timestamp**: `userA` creates `/communityFlags/flag1` or `/usbDeviceScans/usb1` with a past timestamp instead of `request.time`.
10. **ID Poisoning / Denial of Wallet**: Caller writes to `/communityFlags/bad$id*with!chars`.
11. **Unbounded Array Exhaustion**: `userA` writes `remediatedIds` with 31+ items or oversized strings (`> 64` chars).
12. **Pending Queue Scraping**: Non-admin `userB` attempts to `get` or `list` pending flags owned by `userA` (`status == 'pending'`).
