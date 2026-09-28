import assert from 'node:assert/strict';
import test from 'node:test';
import { canAcceptInvite, canIssueInvite, inviteIsActive } from '../lib/invite-policy';

const now = new Date('2026-09-28T00:00:00Z');
const invite = { communitySlug: 'celestia', userID: 'target', status: 'pending' as const, expiresAt: new Date('2026-09-29T00:00:00Z') };

test('only owners and moderators can issue invitations', () => {
  assert.equal(canIssueInvite('owner'), true);
  assert.equal(canIssueInvite('moderator'), true);
  assert.equal(canIssueInvite('member'), false);
  assert.equal(canIssueInvite(null), false);
});

test('acceptance is bound to recipient, community, active status and expiry', () => {
  assert.equal(canAcceptInvite(invite, 'celestia', 'target', now), true);
  assert.equal(canAcceptInvite(invite, 'elsewhere', 'target', now), false);
  assert.equal(canAcceptInvite(invite, 'celestia', 'other', now), false);
  assert.equal(canAcceptInvite({ ...invite, status: 'revoked' }, 'celestia', 'target', now), false);
  assert.equal(canAcceptInvite({ ...invite, status: 'accepted' }, 'celestia', 'target', now), false);
  assert.equal(inviteIsActive('pending', invite.expiresAt, invite.expiresAt), false);
});
