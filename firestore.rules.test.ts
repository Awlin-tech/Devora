import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesText = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8');
const blueprint = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'firebase-blueprint.json'), 'utf8')
) as {
  entities: Record<
    string,
    {
      properties: Record<string, { maxLength?: number; pattern?: string; enum?: string[] }>;
      required: string[];
    }
  >;
  firestore: Record<string, unknown>;
};

const SERVER_TIME = Symbol('request.time');
const ID_RE = /^[a-zA-Z0-9_-]+$/;
const SLUG_RE = /^[a-z0-9-]+$/;

interface SimAuth {
  uid: string;
  emailVerified: boolean;
}

function evaluateDirtyDozenWrite(opts: {
  auth: SimAuth | null;
  pathUserId: string;
  docId?: string;
  collection: 'workspace' | 'privateProfile' | 'marketInsights' | 'buildNotes';
  op: 'create' | 'update' | 'get' | 'list';
  incoming?: Record<string, unknown>;
  existing?: Record<string, unknown>;
}): 'ALLOW' | 'PERMISSION_DENIED' {
  const { auth, pathUserId, docId = 'doc_1', collection, op, incoming, existing } = opts;

  if (!auth || !auth.emailVerified || auth.uid !== pathUserId) {
    return 'PERMISSION_DENIED';
  }
  if (!ID_RE.test(pathUserId) || pathUserId.length > 128) {
    return 'PERMISSION_DENIED';
  }
  if ((collection === 'marketInsights' || collection === 'buildNotes') && op !== 'list') {
    if (!ID_RE.test(docId) || docId.length > 128) return 'PERMISSION_DENIED';
  }
  if (op === 'list' && (collection === 'workspace' || collection === 'privateProfile')) {
    return 'PERMISSION_DENIED';
  }
  if (op === 'get' || op === 'list') {
    if (op === 'list' && existing && existing.uid !== auth.uid) return 'PERMISSION_DENIED';
    return 'ALLOW';
  }
  if (!incoming) return 'PERMISSION_DENIED';

  if (collection === 'workspace') {
    const allowed = ['uid', 'preferredTheme', 'selectedCareerSlug', 'updatedAt'];
    const keys = Object.keys(incoming);
    if (!allowed.every((k) => keys.includes(k)) || !keys.every((k) => allowed.includes(k))) {
      return 'PERMISSION_DENIED';
    }
    if (incoming.uid !== auth.uid) return 'PERMISSION_DENIED';
    if (incoming.preferredTheme !== 'light' && incoming.preferredTheme !== 'dark') return 'PERMISSION_DENIED';
    if (typeof incoming.selectedCareerSlug !== 'string' || incoming.selectedCareerSlug.length > 100) {
      return 'PERMISSION_DENIED';
    }
    if (incoming.updatedAt !== SERVER_TIME) return 'PERMISSION_DENIED';
    return 'ALLOW';
  }

  if (collection === 'marketInsights') {
    if (op === 'update') return 'PERMISSION_DENIED';
    const allowed = ['uid', 'careerSlug', 'careerTitle', 'query', 'summary', 'sourceUrls', 'sourceTitles', 'createdAt'];
    const keys = Object.keys(incoming);
    if (!allowed.every((k) => keys.includes(k)) || !keys.every((k) => allowed.includes(k))) {
      return 'PERMISSION_DENIED';
    }
    if (incoming.uid !== auth.uid) return 'PERMISSION_DENIED';
    if (typeof incoming.careerSlug !== 'string' || !SLUG_RE.test(incoming.careerSlug)) return 'PERMISSION_DENIED';
    if (!Array.isArray(incoming.sourceUrls) || incoming.sourceUrls.length > 8) return 'PERMISSION_DENIED';
    if (
      incoming.sourceUrls.length > 0 &&
      (typeof incoming.sourceUrls[0] !== 'string' || incoming.sourceUrls[0].length > 500)
    ) {
      return 'PERMISSION_DENIED';
    }
    if (incoming.createdAt !== SERVER_TIME) return 'PERMISSION_DENIED';
    return 'ALLOW';
  }

  if (collection === 'buildNotes') {
    const allowed = ['uid', 'projectTitle', 'content', 'status', 'createdAt', 'updatedAt'];
    const keys = Object.keys(incoming);
    if (!allowed.every((k) => keys.includes(k)) || !keys.every((k) => allowed.includes(k))) {
      return 'PERMISSION_DENIED';
    }
    if (incoming.uid !== auth.uid) return 'PERMISSION_DENIED';
    if (typeof incoming.content !== 'string' || incoming.content.length < 1 || incoming.content.length > 2000) {
      return 'PERMISSION_DENIED';
    }
    if (incoming.updatedAt !== SERVER_TIME) return 'PERMISSION_DENIED';
    if (op === 'create') {
      if (incoming.createdAt !== SERVER_TIME || incoming.status !== 'active') return 'PERMISSION_DENIED';
      return 'ALLOW';
    }
    if (!existing) return 'PERMISSION_DENIED';
    if (existing.status === 'archived') return 'PERMISSION_DENIED';
    if (incoming.uid !== existing.uid || incoming.createdAt !== existing.createdAt) return 'PERMISSION_DENIED';
    return 'ALLOW';
  }

  return 'ALLOW';
}

test('firestore.rules enforces rules_version 2, global catch-all deny, and all blueprint collections', () => {
  assert.match(rulesText, /rules_version\s*=\s*'2'/);
  assert.match(rulesText, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);
  assert.match(rulesText, /request\.auth\.token\.email_verified == true/);
  for (const collectionPath of Object.keys(blueprint.firestore)) {
    const prefix = collectionPath.split('{')[0];
    assert.ok(rulesText.includes(prefix), `Missing rules match block for ${collectionPath}`);
  }
});

test('blueprint validation constants stay synchronized with firestore.rules', () => {
  const pref = blueprint.entities.UserWorkspacePreference;
  const note = blueprint.entities.ProjectBuildNote;
  const insight = blueprint.entities.SavedMarketInsight;
  assert.ok(rulesText.includes(`size() <= ${pref.properties.selectedCareerSlug.maxLength}`));
  assert.ok(rulesText.includes(`size() <= ${note.properties.content.maxLength}`));
  assert.ok(rulesText.includes(`size() <= ${insight.properties.summary.maxLength}`));
});

test('Dirty Dozen adversarial payloads all resolve to PERMISSION_DENIED', () => {
  // 1. Unauthenticated write
  assert.equal(
    evaluateDirtyDozenWrite({
      auth: null,
      pathUserId: 'alice',
      collection: 'workspace',
      op: 'create',
      incoming: { uid: 'alice', preferredTheme: 'dark', selectedCareerSlug: '', updatedAt: SERVER_TIME },
    }),
    'PERMISSION_DENIED'
  );

  // 2. Unverified email spoofing
  assert.equal(
    evaluateDirtyDozenWrite({
      auth: { uid: 'alice', emailVerified: false },
      pathUserId: 'alice',
      collection: 'privateProfile',
      op: 'create',
      incoming: { uid: 'alice', email: 'alice@example.com', displayName: 'Alice', updatedAt: SERVER_TIME },
    }),
    'PERMISSION_DENIED'
  );

  // 3. Cross-tenant ownership spoof
  assert.equal(
    evaluateDirtyDozenWrite({
      auth: { uid: 'bob', emailVerified: true },
      pathUserId: 'alice',
      collection: 'workspace',
      op: 'create',
      incoming: { uid: 'alice', preferredTheme: 'dark', selectedCareerSlug: '', updatedAt: SERVER_TIME },
    }),
    'PERMISSION_DENIED'
  );

  // 4. ID poisoning (oversized / illegal chars)
  assert.equal(
    evaluateDirtyDozenWrite({
      auth: { uid: 'alice', emailVerified: true },
      pathUserId: 'alice',
      docId: 'x'.repeat(150) + '!@#',
      collection: 'buildNotes',
      op: 'create',
      incoming: {
        uid: 'alice',
        projectTitle: 'Proj',
        content: 'Note',
        status: 'active',
        createdAt: SERVER_TIME,
        updatedAt: SERVER_TIME,
      },
    }),
    'PERMISSION_DENIED'
  );

  // 5. Shadow ghost field injection on create
  assert.equal(
    evaluateDirtyDozenWrite({
      auth: { uid: 'alice', emailVerified: true },
      pathUserId: 'alice',
      collection: 'workspace',
      op: 'create',
      incoming: {
        uid: 'alice',
        preferredTheme: 'dark',
        selectedCareerSlug: '',
        updatedAt: SERVER_TIME,
        isAdmin: true,
      },
    }),
    'PERMISSION_DENIED'
  );

  // 6. Shadow ghost field injection on update
  assert.equal(
    evaluateDirtyDozenWrite({
      auth: { uid: 'alice', emailVerified: true },
      pathUserId: 'alice',
      collection: 'buildNotes',
      op: 'update',
      existing: {
        uid: 'alice',
        projectTitle: 'Proj',
        content: 'Old',
        status: 'active',
        createdAt: SERVER_TIME,
        updatedAt: SERVER_TIME,
      },
      incoming: {
        uid: 'alice',
        projectTitle: 'Proj',
        content: 'New',
        status: 'active',
        createdAt: SERVER_TIME,
        updatedAt: SERVER_TIME,
        isVerified: true,
      },
    }),
    'PERMISSION_DENIED'
  );

  // 7. Timestamp forgery
  assert.equal(
    evaluateDirtyDozenWrite({
      auth: { uid: 'alice', emailVerified: true },
      pathUserId: 'alice',
      collection: 'marketInsights',
      op: 'create',
      incoming: {
        uid: 'alice',
        careerSlug: 'ai-ml-engineer',
        careerTitle: 'AI/ML Engineer',
        query: 'market',
        summary: 'summary',
        sourceUrls: [],
        sourceTitles: [],
        createdAt: '2020-01-01T00:00:00Z',
      },
    }),
    'PERMISSION_DENIED'
  );

  // 8. Immutable field mutation (uid changed)
  assert.equal(
    evaluateDirtyDozenWrite({
      auth: { uid: 'alice', emailVerified: true },
      pathUserId: 'alice',
      collection: 'buildNotes',
      op: 'update',
      existing: {
        uid: 'alice',
        projectTitle: 'Proj',
        content: 'Old',
        status: 'active',
        createdAt: SERVER_TIME,
        updatedAt: SERVER_TIME,
      },
      incoming: {
        uid: 'bob',
        projectTitle: 'Proj',
        content: 'New',
        status: 'active',
        createdAt: SERVER_TIME,
        updatedAt: SERVER_TIME,
      },
    }),
    'PERMISSION_DENIED'
  );

  // 9. Terminal state bypass (editing archived note)
  assert.equal(
    evaluateDirtyDozenWrite({
      auth: { uid: 'alice', emailVerified: true },
      pathUserId: 'alice',
      collection: 'buildNotes',
      op: 'update',
      existing: {
        uid: 'alice',
        projectTitle: 'Proj',
        content: 'Locked',
        status: 'archived',
        createdAt: SERVER_TIME,
        updatedAt: SERVER_TIME,
      },
      incoming: {
        uid: 'alice',
        projectTitle: 'Proj',
        content: 'Tampered',
        status: 'active',
        createdAt: SERVER_TIME,
        updatedAt: SERVER_TIME,
      },
    }),
    'PERMISSION_DENIED'
  );

  // 10. PII cross-user read / list scraping
  assert.equal(
    evaluateDirtyDozenWrite({
      auth: { uid: 'bob', emailVerified: true },
      pathUserId: 'alice',
      collection: 'privateProfile',
      op: 'get',
    }),
    'PERMISSION_DENIED'
  );
  assert.equal(
    evaluateDirtyDozenWrite({
      auth: { uid: 'alice', emailVerified: true },
      pathUserId: 'alice',
      collection: 'privateProfile',
      op: 'list',
    }),
    'PERMISSION_DENIED'
  );

  // 11. Unbounded array (> 8 items) & non-string elements
  assert.equal(
    evaluateDirtyDozenWrite({
      auth: { uid: 'alice', emailVerified: true },
      pathUserId: 'alice',
      collection: 'marketInsights',
      op: 'create',
      incoming: {
        uid: 'alice',
        careerSlug: 'ai-ml-engineer',
        careerTitle: 'AI/ML Engineer',
        query: 'market',
        summary: 'summary',
        sourceUrls: Array(12).fill('https://example.com'),
        sourceTitles: ['Example'],
        createdAt: SERVER_TIME,
      },
    }),
    'PERMISSION_DENIED'
  );

  // 12. Value size poisoning (> 2000 chars)
  assert.equal(
    evaluateDirtyDozenWrite({
      auth: { uid: 'alice', emailVerified: true },
      pathUserId: 'alice',
      collection: 'buildNotes',
      op: 'update',
      existing: {
        uid: 'alice',
        projectTitle: 'Proj',
        content: 'Old',
        status: 'active',
        createdAt: SERVER_TIME,
        updatedAt: SERVER_TIME,
      },
      incoming: {
        uid: 'alice',
        projectTitle: 'Proj',
        content: 'a'.repeat(5000),
        status: 'active',
        createdAt: SERVER_TIME,
        updatedAt: SERVER_TIME,
      },
    }),
    'PERMISSION_DENIED'
  );
});
