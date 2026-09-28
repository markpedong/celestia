import assert from 'node:assert/strict';
import test from 'node:test';
import { canDiscoverCommunity, canReadContent, readablePostWhere } from '../lib/community-access';

test('restricted and private content require membership', () => {
  assert.equal(canReadContent('public', false), true);
  assert.equal(canReadContent('restricted', false), false);
  assert.equal(canReadContent('private', false), false);
  assert.equal(canReadContent('restricted', true), true);
  assert.equal(canReadContent('private', true), true);
  assert.equal(canDiscoverCommunity('restricted', false), true);
  assert.equal(canDiscoverCommunity('private', false), false);
});

test('post policy requires a tag and excludes any inaccessible tagged community', () => {
  const where = readablePostWhere('viewer');
  assert.deepEqual(where.postTags, {
    some: {},
    none: { tag: { isNot: {
      OR: [
        { visibility: 'public' },
        { OR: [{ createdByID: 'viewer' }, { memberships: { some: { userID: 'viewer' } } }] },
      ],
    } } },
  });
});
