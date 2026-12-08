/**
 * Dirty Dozen Security Rule Verification Cases for KlangFlow Warehouse Inventory
 * Reference specification matching security_spec.md and firestore.rules.
 */

export interface AdversarialCase {
  id: number;
  name: string;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED';
  description: string;
}

export const DIRTY_DOZEN_CASES: AdversarialCase[] = [
  {
    id: 1,
    name: 'Self-Elevation on Sign-Up',
    collection: 'users',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Non-admin user tries to create /users/{uid} with role: "admin".',
  },
  {
    id: 2,
    name: 'PII Cross-Read',
    collection: 'users',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    description: 'Staff A tries to read /users/{staffB} containing email PII.',
  },
  {
    id: 3,
    name: 'Unverified Email Bypass',
    collection: 'products',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Token with email_verified: false tries to write to /products.',
  },
  {
    id: 4,
    name: 'Shadow Field Injection',
    collection: 'products',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Payload includes unauthorized shadow key "isFeatured": true.',
  },
  {
    id: 5,
    name: 'ID Poisoning',
    collection: 'products',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Document ID contains invalid characters or exceeds 128 chars.',
  },
  {
    id: 6,
    name: 'Timestamp Spoofing',
    collection: 'products',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Client sends backdated createdAt timestamp instead of serverTimestamp().',
  },
  {
    id: 7,
    name: 'Negative Stock Write',
    collection: 'products',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    description: 'Client attempts to update product quantity to -5.',
  },
  {
    id: 8,
    name: 'Orphan Movement Log',
    collection: 'movements',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Movement references a productId that does not exist after transaction.',
  },
  {
    id: 9,
    name: 'Desynced Movement Log',
    collection: 'movements',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Movement afterQty does not match products/{productId}.quantity via getAfter().',
  },
  {
    id: 10,
    name: 'Ledger Tampering',
    collection: 'movements',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    description: 'Staff attempts to modify an immutable stock movement record.',
  },
  {
    id: 11,
    name: 'Identity Spoofing on Movement',
    collection: 'movements',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Staff A submits staffUid belonging to Staff B.',
  },
  {
    id: 12,
    name: 'Blanket Unscoped List Query',
    collection: 'products',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    description: 'Unauthenticated or unscoped query missing workspaceId == "main" constraint.',
  },
];
