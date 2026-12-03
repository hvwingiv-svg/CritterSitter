/**
 * Security test specification for CritterSitter Firestore rules.
 * Verifies all "Dirty Dozen" adversarial payloads from security_spec.md are denied,
 * and valid zero-login capability-locked create/update/rotate/get operations succeed.
 */
export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  expected: 'PERMISSION_DENIED';
  payload?: Record<string, unknown>;
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'List scraping on sitterCodes',
    operation: 'list',
    path: '/sitterCodes',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Read unreadable lock secret',
    operation: 'get',
    path: '/sitterCodeLocks/7K4M9P',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'List unreadable locks collection',
    operation: 'list',
    path: '/sitterCodeLocks',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Shadow ghost field on create',
    operation: 'create',
    path: '/sitterCodes/7K4M9P',
    expected: 'PERMISSION_DENIED',
    payload: {
      code: '7K4M9P',
      revoked: false,
      isAdmin: true,
    },
  },
  {
    id: 5,
    name: 'Orphan sitterCodes create without companion lock',
    operation: 'create',
    path: '/sitterCodes/7K4M9P',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Unauthorized sitterCodes update without atomic lock rotation',
    operation: 'update',
    path: '/sitterCodes/7K4M9P',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Merge-bypass lock update omitting prevSecretToken',
    operation: 'update',
    path: '/sitterCodeLocks/7K4M9P',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Wrong prevSecretToken guess on lock update',
    operation: 'update',
    path: '/sitterCodeLocks/7K4M9P',
    expected: 'PERMISSION_DENIED',
    payload: {
      prevSecretToken: '0'.repeat(64),
      secretToken: '1'.repeat(64),
    },
  },
  {
    id: 9,
    name: 'ID poisoning with invalid code path',
    operation: 'get',
    path: '/sitterCodes/INVALID_LONG_ID_123456789',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Client timestamp forgery on create',
    operation: 'create',
    path: '/sitterCodes/7K4M9P',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Re-activating a terminal revoked code',
    operation: 'update',
    path: '/sitterCodes/7K4M9P',
    expected: 'PERMISSION_DENIED',
    payload: {
      revoked: false,
    },
  },
  {
    id: 12,
    name: 'Value/resource poisoning (>10 pets or oversized name)',
    operation: 'create',
    path: '/sitterCodes/7K4M9P',
    expected: 'PERMISSION_DENIED',
    payload: {
      code: '7K4M9P',
      revoked: false,
      snapshot: {
        pets: Array.from({ length: 11 }, (_, idx) => ({
          slotIndex: idx,
          name: 'A'.repeat(200),
        })),
      },
    },
  },
];
