import assert from 'node:assert/strict';
import test from 'node:test';
import { canModerate, validModerationTarget } from '../lib/moderation-policy';

test('only the owner or a moderator may moderate', () => {
  assert.equal(canModerate('owner', 'owner', null), true);
  assert.equal(canModerate('owner', 'mod', 'moderator'), true);
  assert.equal(canModerate('owner', 'member', 'member'), false);
  assert.equal(canModerate('owner', 'outsider', null), false);
});

test('moderation actions cannot be applied to the wrong target kind', () => {
  assert.equal(validModerationTarget('ban', 'post'), false);
  assert.equal(validModerationTarget('pin', 'comment'), false);
  assert.equal(validModerationTarget('remove', 'user'), false);
  assert.equal(validModerationTarget('remove', 'comment'), true);
  assert.equal(validModerationTarget('unban', 'user'), true);
});
