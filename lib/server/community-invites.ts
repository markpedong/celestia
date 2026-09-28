import { prisma } from '@/lib/prisma';
import { canAcceptInvite, canIssueInvite, type InviteStatus } from '@/lib/invite-policy';

export class InviteError extends Error {
  constructor(message: string, public status = 400) { super(message); }
}

const expiry = () => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

export const createCommunityInvite = async (communitySlug: string, actorID: string, userName: string) =>
  prisma.$transaction(async tx => {
    const community = await tx.community.findUnique({ where: { slug: communitySlug }, select: { createdByID: true } });
    if (!community) throw new InviteError('Community not found.', 404);
    const member = await tx.communityMembers.findUnique({ where: { userID_communitySlug: { userID: actorID, communitySlug } }, select: { role: true } });
    const role = community.createdByID === actorID ? 'owner' : member?.role ?? null;
    if (!canIssueInvite(role)) throw new InviteError('Moderator permission required.', 403);
    const target = await tx.users.findUnique({ where: { userName }, select: { id: true, userName: true } });
    if (!target) throw new InviteError('User not found.', 404);
    if (await tx.communityMembers.findUnique({ where: { userID_communitySlug: { userID: target.id, communitySlug } }, select: { userID: true } })) {
      throw new InviteError('User is already a member.');
    }
    if (await tx.communityBan.findUnique({ where: { communitySlug_userID: { communitySlug, userID: target.id } }, select: { userID: true } })) {
      throw new InviteError('Banned users cannot be invited.', 403);
    }
    const key = { communitySlug_userID: { communitySlug, userID: target.id } };
    const expiresAt = expiry();
    const created = await tx.communityInvite.createMany({ data: [{ communitySlug, userID: target.id, invitedByID: actorID, expiresAt }], skipDuplicates: true });
    const refreshed = created.count ? created : await tx.communityInvite.updateMany({
      where: { communitySlug, userID: target.id, OR: [{ status: { not: 'pending' } }, { expiresAt: { lte: new Date() } }] },
      data: { invitedByID: actorID, status: 'pending', expiresAt },
    });
    const invite = await tx.communityInvite.findUniqueOrThrow({ where: key });
    if (!refreshed.count) return { invite, created: false };
    await tx.notification.create({ data: {
      userID: target.id, actorID, type: 'community_invite',
      message: `You were invited to r/${communitySlug}.`, href: '/invitations',
    } });
    await tx.moderationAction.create({ data: { communitySlug, actorID, action: 'invite', targetType: 'user', targetID: target.id, reason: 'Community invitation sent.' } });
    return { invite, created: true };
  });

export const respondToCommunityInvite = async (communitySlug: string, actorID: string, decision: 'accepted' | 'declined') =>
  prisma.$transaction(async tx => {
    const invite = await tx.communityInvite.findUnique({ where: { communitySlug_userID: { communitySlug, userID: actorID } } });
    if (!invite) throw new InviteError('Invitation not found.', 404);
    if (invite.status === decision) return { status: decision, changed: false };
    if (!canAcceptInvite({ ...invite, status: invite.status as InviteStatus }, communitySlug, actorID)) {
      throw new InviteError(invite.status === 'pending' ? 'Invitation expired.' : 'Invitation is no longer active.', 410);
    }
    if (decision === 'accepted' && await tx.communityBan.findUnique({ where: { communitySlug_userID: { communitySlug, userID: actorID } } })) {
      throw new InviteError('Banned users cannot join.', 403);
    }
    const changed = await tx.communityInvite.updateMany({
      where: { communitySlug, userID: actorID, status: 'pending', expiresAt: { gt: new Date() } },
      data: { status: decision },
    });
    if (!changed.count) throw new InviteError('Invitation is no longer active.', 410);
    if (decision === 'accepted') {
      await tx.communityMembers.upsert({ where: { userID_communitySlug: { userID: actorID, communitySlug } }, create: { userID: actorID, communitySlug }, update: {} });
      await tx.communityJoinRequest.updateMany({ where: { communitySlug, userID: actorID, status: 'pending' }, data: { status: 'approved', reviewedByID: invite.invitedByID } });
      const conversation = await tx.chatConversation.upsert({ where: { communitySlug }, create: { type: 'community', communitySlug }, update: {}, select: { id: true } });
      await tx.chatParticipant.upsert({ where: { conversationID_userID: { conversationID: conversation.id, userID: actorID } }, create: { conversationID: conversation.id, userID: actorID }, update: {} });
    }
    await tx.moderationAction.create({ data: { communitySlug, actorID, action: decision === 'accepted' ? 'accept_invite' : 'decline_invite', targetType: 'user', targetID: actorID, reason: 'Invitation response.' } });
    if (invite.invitedByID !== actorID) await tx.notification.create({ data: {
      userID: invite.invitedByID, actorID, type: 'moderator',
      message: `Your invitation to r/${communitySlug} was ${decision}.`, href: `/settings/communities/${communitySlug}`,
    } });
    return { status: decision, changed: true };
  });

export const revokeCommunityInvite = async (communitySlug: string, actorID: string, targetID: string) =>
  prisma.$transaction(async tx => {
    const community = await tx.community.findUnique({ where: { slug: communitySlug }, select: { createdByID: true } });
    if (!community) throw new InviteError('Community not found.', 404);
    const member = await tx.communityMembers.findUnique({ where: { userID_communitySlug: { userID: actorID, communitySlug } }, select: { role: true } });
    if (!canIssueInvite(community.createdByID === actorID ? 'owner' : member?.role ?? null)) throw new InviteError('Moderator permission required.', 403);
    const invite = await tx.communityInvite.findUnique({ where: { communitySlug_userID: { communitySlug, userID: targetID } } });
    if (!invite) throw new InviteError('Invitation not found.', 404);
    if (invite.status === 'revoked') return { changed: false };
    if (invite.status !== 'pending') throw new InviteError('Only pending invitations can be revoked.');
    const changed = await tx.communityInvite.updateMany({ where: { communitySlug, userID: targetID, status: 'pending' }, data: { status: 'revoked' } });
    if (changed.count) {
      await tx.moderationAction.create({ data: { communitySlug, actorID, action: 'revoke_invite', targetType: 'user', targetID, reason: 'Invitation revoked.' } });
      await tx.notification.create({ data: { userID: targetID, actorID, type: 'community_invite', message: `Your invitation to r/${communitySlug} was revoked.`, href: '/invitations' } });
    }
    return { changed: Boolean(changed.count) };
  });
