import { prisma } from '@/lib/prisma';
import { canModerate, validModerationTarget } from '@/lib/moderation-policy';

export type ModerationCommand = 'remove' | 'restore' | 'lock' | 'unlock' | 'pin' | 'unpin' | 'ban' | 'unban';
export type ModerationTarget = 'post' | 'comment' | 'user';

export class ModerationError extends Error {
  constructor(message: string, public status = 400) { super(message); }
}

export const moderatorRole = async (communitySlug: string, userID: string) => {
  const community = await prisma.community.findUnique({ where: { slug: communitySlug }, select: { createdByID: true } });
  if (!community) return null;
  if (community.createdByID === userID) return 'owner';
  const membership = await prisma.communityMembers.findUnique({
    where: { userID_communitySlug: { userID, communitySlug } }, select: { role: true },
  });
  return membership?.role === 'moderator' ? 'moderator' : null;
};

export const moderate = async (input: {
  communitySlug: string;
  actorID: string;
  action: ModerationCommand;
  targetType: ModerationTarget;
  targetID: string;
  reason: string;
  reportID?: string;
}) => {
  const { communitySlug, actorID, action, targetType, targetID, reason, reportID } = input;
  if (!reason.trim() || reason.length > 500) throw new ModerationError('A reason of up to 500 characters is required.');
  if (!validModerationTarget(action, targetType)) {
    throw new ModerationError('Invalid target for this action.');
  }

  return prisma.$transaction(async tx => {
    const community = await tx.community.findUnique({ where: { slug: communitySlug }, select: { createdByID: true } });
    if (!community) throw new ModerationError('Community not found.', 404);
    const actorMembership = await tx.communityMembers.findUnique({
      where: { userID_communitySlug: { userID: actorID, communitySlug } }, select: { role: true },
    });
    if (!canModerate(community.createdByID, actorID, actorMembership?.role)) {
      throw new ModerationError('Moderator permission required.', 403);
    }

    let changed = false;
    let affectedUserID: string | null = null;
    let postID: string | null = null;
    if (targetType === 'post') {
      const post = await tx.post.findFirst({ where: { id: targetID, postTags: { some: { tagSlug: communitySlug } } }, select: { id: true, authorID: true } });
      if (!post) throw new ModerationError('Post not found in this community.', 404);
      affectedUserID = post.authorID;
      postID = post.id;
      const field = action === 'remove' || action === 'restore' ? 'moderatorRemovedAt' : action === 'lock' || action === 'unlock' ? 'lockedAt' : 'pinnedAt';
      const clearing = action === 'restore' || action === 'unlock' || action === 'unpin';
      const result = await tx.post.updateMany({
        where: { id: post.id, [field]: clearing ? { not: null } : null },
        data: { [field]: clearing ? null : new Date() },
      });
      changed = result.count > 0;
    } else if (targetType === 'comment') {
      const comment = await tx.comment.findFirst({
        where: { id: targetID, post: { postTags: { some: { tagSlug: communitySlug } } } },
        select: { authorID: true, postID: true },
      });
      if (!comment) throw new ModerationError('Comment not found in this community.', 404);
      affectedUserID = comment.authorID;
      postID = comment.postID;
      const result = await tx.comment.updateMany({
        where: { id: targetID, moderatorRemovedAt: action === 'restore' ? { not: null } : null },
        data: { moderatorRemovedAt: action === 'restore' ? null : new Date() },
      });
      changed = result.count > 0;
    } else {
      if (community.createdByID === targetID || targetID === actorID) throw new ModerationError('Cannot ban yourself or the community owner.', 403);
      const target = await tx.users.findUnique({ where: { id: targetID }, select: { id: true } });
      if (!target) throw new ModerationError('User not found.', 404);
      const targetMembership = await tx.communityMembers.findUnique({ where: { userID_communitySlug: { userID: targetID, communitySlug } }, select: { role: true } });
      if (targetMembership?.role === 'moderator' && community.createdByID !== actorID) throw new ModerationError('Only the owner can ban a moderator.', 403);
      affectedUserID = targetID;
      if (action === 'ban') {
        const result = await tx.communityBan.createMany({ data: [{ communitySlug, userID: targetID, actorID, reason: reason.trim() }], skipDuplicates: true });
        changed = result.count > 0;
        if (changed) {
          await tx.communityMembers.deleteMany({ where: { userID: targetID, communitySlug } });
          await tx.chatParticipant.deleteMany({ where: { userID: targetID, conversation: { communitySlug } } });
        }
      } else {
        changed = (await tx.communityBan.deleteMany({ where: { userID: targetID, communitySlug } })).count > 0;
      }
    }

    if (reportID) {
      const report = await tx.report.findFirst({ where: { id: reportID, communitySlug, targetType, targetID } });
      if (!report) throw new ModerationError('Report does not match this target.', 404);
      await tx.report.update({ where: { id: reportID }, data: { status: 'approved', reviewedByID: actorID, reviewedAt: new Date() } });
    }
    if (changed) {
      await tx.moderationAction.create({ data: { communitySlug, actorID, action, targetType, targetID, reason: reason.trim() } });
      if (affectedUserID && affectedUserID !== actorID) {
        await tx.notification.create({ data: {
          userID: affectedUserID, actorID, type: 'moderator',
          message: `A moderator applied ${action} to ${targetType === 'user' ? 'your account' : `your ${targetType}`} in r/${communitySlug}. Reason: ${reason.trim()}`,
          href: postID ? `/post/${postID}` : `/r/${communitySlug}`,
        } });
      }
    }
    return { changed };
  });
};
