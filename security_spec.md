# Security Specification — Cabot Fire Alarms Portal

## 1. Data Invariants & Relationship Mapping
- **Users & PII Isolation**: `/users/{userId}` stores non-PII profile attributes (`displayName`, `companyName`, `role`). Sensitive PII (`email`, `phone`) is isolated in `/users/{userId}/private/contact`, readable and writable only by the owner or an authorized Cabot Fire Alarms admin/engineer.
- **Role Integrity**: Non-admin users can only register with `role: 'customer'` and cannot escalate their `role` to `'engineer'` on update. Admin/engineer privileges are verified via `request.auth.token.email == 'jackstackai@gmail.com'` (with `email_verified == true`) or membership in `/admins/{uid}`.
- **Alarm Sites (`/sites/{siteId}`)**: Every site has an immutable `ownerId` matching `request.auth.uid` on creation (or assigned by an admin). Customers can list and read only sites where `resource.data.ownerId == request.auth.uid`.
- **Service Visits (`/sites/{siteId}/visits/{visitId}`)**: Master Gate enforces parent site existence via `get(/databases/$(database)/documents/sites/$(siteId))`. `visit.siteId` must match `{siteId}` and `visit.ownerId` must match parent `site.ownerId`. Completed or cancelled visits are terminally locked against customer modification; only engineers/admins may mark visits `Completed` and issue certificate numbers.
- **Fault Reports (`/sites/{siteId}/faults/{faultId}`)**: Master Gate enforces parent site existence and ownership. Resolved faults are terminally locked against customer updates.
- **Service Inquiries (`/serviceInquiries/{inquiryId}`)**: `requesterUid` must equal `request.auth.uid` on create and remain immutable. Initial status must be `'New'`. Only admins/engineers can progress inquiry status (`Survey Booked`, `Quoted`, `Converted`).

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unverified Email Write**: Authenticated user with `email_verified: false` attempts to create a site in `/sites/site_1`. -> `PERMISSION_DENIED`
2. **Self-Assigned Engineer Role**: Customer attempts `setDoc('/users/cust_1', { ..., role: 'engineer' })`. -> `PERMISSION_DENIED`
3. **Role Escalation Update**: Customer updates `/users/cust_1` changing `role` from `'customer'` to `'engineer'`. -> `PERMISSION_DENIED`
4. **Shadow Field Injection ("Ghost Field")**: Customer creates `/sites/site_1` with extra field `isApproved: true`. -> `PERMISSION_DENIED`
5. **Cross-Tenant Site Read/List**: Customer A runs `getDocs(collection(db, 'sites'))` without `where('ownerId', '==', uid)` or attempts `getDoc('/sites/customer_b_site')`. -> `PERMISSION_DENIED`
6. **Identity Spoofing on Site Creation**: Customer A creates `/sites/site_x` with `ownerId: 'customer_b_uid'`. -> `PERMISSION_DENIED`
7. **Orphaned Visit Write**: User attempts to write `/sites/nonexistent_site/visits/visit_1`. -> `PERMISSION_DENIED`
8. **Visit Terminal State Tampering**: Customer attempts to edit `findingsSummary` or `status` after visit status is `'Completed'`. -> `PERMISSION_DENIED`
9. **Customer Self-Certifying Visit**: Customer attempts to create or update a visit with `status: 'Completed'` and `certificateRef: 'FAKE-001'`. -> `PERMISSION_DENIED`
10. **PII Blanket Read**: Customer A attempts `getDoc('/users/customer_b_uid/private/contact')`. -> `PERMISSION_DENIED`
11. **ID Poisoning / Resource Exhaustion**: Attacker passes a 300-character document ID or 50KB `notes` string to `/serviceInquiries/{id}`. -> `PERMISSION_DENIED`
12. **Client Timestamp Spoofing**: User sends `createdAt: new Date('2020-01-01')` instead of `serverTimestamp()` (`request.time`). -> `PERMISSION_DENIED`
