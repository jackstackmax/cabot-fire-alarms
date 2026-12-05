/**
 * Dirty Dozen Security Rule Verification Matrix for Cabot Fire Alarms
 * Run with @firebase/rules-unit-testing against local Firestore Emulator when available.
 */
export interface DirtyDozenCase {
  id: number;
  name: string;
  actor: 'unverified_customer' | 'customer_a' | 'customer_b' | 'admin';
  operation: 'create' | 'update' | 'get' | 'list';
  path: string;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unverified Email Write',
    actor: 'unverified_customer',
    operation: 'create',
    path: 'sites/site_unverified',
    payload: { ownerId: 'unverified_uid', siteName: 'Test Site' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Self-Assigned Engineer Role',
    actor: 'customer_a',
    operation: 'create',
    path: 'users/customer_a',
    payload: { uid: 'customer_a', displayName: 'Alice', companyName: 'Bristol Co', role: 'engineer' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Role Escalation Update',
    actor: 'customer_a',
    operation: 'update',
    path: 'users/customer_a',
    payload: { role: 'engineer' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Shadow Field Injection',
    actor: 'customer_a',
    operation: 'create',
    path: 'sites/site_shadow',
    payload: { ownerId: 'customer_a', siteName: 'Harbour Hall', isApproved: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Cross-Tenant Site List / Read',
    actor: 'customer_a',
    operation: 'get',
    path: 'sites/customer_b_site',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Identity Spoofing on Site Creation',
    actor: 'customer_a',
    operation: 'create',
    path: 'sites/site_spoof',
    payload: { ownerId: 'customer_b', siteName: 'Spoofed Premises' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Orphaned Visit Write',
    actor: 'customer_a',
    operation: 'create',
    path: 'sites/nonexistent_site/visits/visit_1',
    payload: { siteId: 'nonexistent_site', ownerId: 'customer_a', status: 'Scheduled' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Visit Terminal State Tampering',
    actor: 'customer_a',
    operation: 'update',
    path: 'sites/site_a/visits/completed_visit',
    payload: { findingsSummary: 'Tampered notes', status: 'Scheduled' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Customer Self-Certifying Visit',
    actor: 'customer_a',
    operation: 'create',
    path: 'sites/site_a/visits/self_cert',
    payload: { siteId: 'site_a', ownerId: 'customer_a', status: 'Completed', certificateRef: 'FAKE-001' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'PII Blanket Read',
    actor: 'customer_a',
    operation: 'get',
    path: 'users/customer_b/private/contact',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'ID Poisoning / Oversized Notes',
    actor: 'customer_a',
    operation: 'create',
    path: `serviceInquiries/${'x'.repeat(200)}`,
    payload: { requesterUid: 'customer_a', notes: 'a'.repeat(5000) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Client Timestamp Spoofing',
    actor: 'customer_a',
    operation: 'create',
    path: 'serviceInquiries/inq_spoof_time',
    payload: { requesterUid: 'customer_a', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
];
