/**
 * Firestore Security Rules — Dirty Dozen Verification Suite
 * Covers all 12 adversarial payloads defined in security_spec.md.
 * Run against Firebase Emulator Suite when verifying locally.
 */
export interface AdversarialTestCase {
  id: number;
  name: string;
  operation: 'create' | 'update' | 'delete' | 'get' | 'list';
  path: string;
  auth: { uid: string; email?: string; email_verified?: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: AdversarialTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated note create',
    operation: 'create',
    path: 'portfolioNotes/note_1',
    auth: null,
    payload: { sectionId: 1, title: 'Hack', content: 'Body', order: 0, visibility: 'public' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Spoofed unverified admin email',
    operation: 'create',
    path: 'portfolioProfile/main',
    auth: { uid: 'spoof1', email: 'dakoasylbek2003@gmail.com', email_verified: false },
    payload: { fullName: 'Fake', visibility: 'public', authorUid: 'spoof1' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Verified non-admin review create',
    operation: 'create',
    path: 'portfolioReviews/rev_1',
    auth: { uid: 'user2', email: 'attacker@example.com', email_verified: true },
    payload: { authorName: 'Spam', authorRole: 'student', message: 'Spam', visibility: 'public', authorUid: 'user2' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Shadow/Ghost field injection on create',
    operation: 'create',
    path: 'portfolioNotes/note_ghost',
    auth: { uid: 'admin1', email: 'dakoasylbek2003@gmail.com', email_verified: true },
    payload: {
      sectionId: 1,
      title: 'Valid',
      content: 'Valid',
      order: 0,
      visibility: 'public',
      authorUid: 'admin1',
      isVerified: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Path ID poisoning with invalid characters',
    operation: 'create',
    path: 'portfolioNotes/..$bad!id',
    auth: { uid: 'admin1', email: 'dakoasylbek2003@gmail.com', email_verified: true },
    payload: { sectionId: 1, title: 'Valid', content: 'Valid', order: 0, visibility: 'public', authorUid: 'admin1' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Author UID spoofing',
    operation: 'create',
    path: 'portfolioNotes/note_spoof',
    auth: { uid: 'admin1', email: 'dakoasylbek2003@gmail.com', email_verified: true },
    payload: { sectionId: 1, title: 'Valid', content: 'Valid', order: 0, visibility: 'public', authorUid: 'other_uid' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Client timestamp forgery',
    operation: 'create',
    path: 'portfolioNotes/note_ts',
    auth: { uid: 'admin1', email: 'dakoasylbek2003@gmail.com', email_verified: true },
    payload: {
      sectionId: 1,
      title: 'Valid',
      content: 'Valid',
      order: 0,
      visibility: 'public',
      authorUid: 'admin1',
      createdAt: '2020-01-01T00:00:00Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Immutable createdAt mutation on update',
    operation: 'update',
    path: 'portfolioNotes/note_existing',
    auth: { uid: 'admin1', email: 'dakoasylbek2003@gmail.com', email_verified: true },
    payload: { createdAt: '2025-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Oversized title string value poisoning',
    operation: 'update',
    path: 'portfolioNotes/note_existing',
    auth: { uid: 'admin1', email: 'dakoasylbek2003@gmail.com', email_verified: true },
    payload: { title: 'A'.repeat(500) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Unbounded values array poisoning on profile',
    operation: 'update',
    path: 'portfolioProfile/main',
    auth: { uid: 'admin1', email: 'dakoasylbek2003@gmail.com', email_verified: true },
    payload: { values: Array.from({ length: 25 }, (_, i) => `v${i}`) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Orphaned binary chunk without parent document',
    operation: 'create',
    path: 'portfolioDocuments/missing_parent/chunks/chunk_0',
    auth: { uid: 'admin1', email: 'dakoasylbek2003@gmail.com', email_verified: true },
    payload: { index: 0, data: 'AAAA', visibility: 'public', authorUid: 'admin1' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Self-assigned admin privilege escalation',
    operation: 'create',
    path: 'admins/attacker_uid',
    auth: { uid: 'attacker_uid', email: 'attacker@example.com', email_verified: true },
    payload: { role: 'admin' },
    expected: 'PERMISSION_DENIED',
  },
];
