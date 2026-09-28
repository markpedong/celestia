import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { getCurrentUserID } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { moderatorRole } from '@/lib/server/moderation';
import { generateErrorResponse, generateSuccessResponse } from '@/services/request';

const reviewSchema = z.object({ communitySlug: z.string().min(1), userID: z.string().min(1), status: z.enum(['approved', 'denied']) });

export const GET = async (request: Request) => {
  const actorID = await getCurrentUserID();
  if (!actorID) return generateErrorResponse('Sign in required.', 401);
  const communitySlug = new URL(request.url).searchParams.get('communitySlug') ?? '';
  if (!await moderatorRole(communitySlug, actorID)) return generateErrorResponse('Moderator permission required.', 403);
  const rows = await prisma.communityJoinRequest.findMany({ where: { communitySlug, status: 'pending' }, orderBy: { createdAt: 'asc' }, take: 100 });
  const users = await prisma.users.findMany({ where: { id: { in: rows.map(row => row.userID) } }, select: { id: true, userName: true } });
  const byID = new Map(users.map(user => [user.id, user.userName]));
  return generateSuccessResponse(rows.map(row => ({ ...row, userName: byID.get(row.userID) ?? 'Unknown user' })));
};

export const PATCH = async (request: Request) => {
  const actorID = await getCurrentUserID();
  if (!actorID) return generateErrorResponse('Sign in required.', 401);
  const parsed = reviewSchema.safeParse(await request.json());
  if (!parsed.success) return generateErrorResponse('Invalid join request.');
  const { communitySlug, userID, status } = parsed.data;
  if (!await moderatorRole(communitySlug, actorID)) return generateErrorResponse('Moderator permission required.', 403);
  const result = await prisma.$transaction(async tx => {
    const community = await tx.community.findUnique({ where: { slug: communitySlug }, select: { visibility: true } });
    if (status === 'approved' && community?.visibility === 'private') return 'private';
    const requestRow = await tx.communityJoinRequest.findUnique({ where: { communitySlug_userID: { communitySlug, userID } } });
    if (!requestRow) return 'missing';
    if (requestRow.status !== 'pending') return requestRow.status;
    if (status === 'approved' && await tx.communityBan.findUnique({ where: { communitySlug_userID: { communitySlug, userID } } })) return 'banned';
    const updated = await tx.communityJoinRequest.updateMany({ where: { communitySlug, userID, status: 'pending' }, data: { status, reviewedByID: actorID } });
    if (!updated.count) return 'already-reviewed';
    if (status === 'approved') {
      await tx.communityMembers.upsert({ where: { userID_communitySlug: { userID, communitySlug } }, create: { userID, communitySlug }, update: {} });
      const conversation = await tx.chatConversation.upsert({ where: { communitySlug }, create: { type: 'community', communitySlug }, update: {}, select: { id: true } });
      await tx.chatParticipant.upsert({ where: { conversationID_userID: { conversationID: conversation.id, userID } }, create: { conversationID: conversation.id, userID }, update: {} });
    }
    await tx.moderationAction.create({ data: { communitySlug, actorID, action: status === 'approved' ? 'approve_join' : 'deny_join', targetType: 'user', targetID: userID, reason: 'Join request reviewed.' } });
    await tx.notification.create({ data: { userID, actorID, type: 'moderator', message: `Your request to join r/${communitySlug} was ${status}.`, href: `/r/${communitySlug}` } });
    return status;
  });
  if (result === 'missing') return generateErrorResponse('Join request not found.', 404);
  if (result === 'banned') return generateErrorResponse('Banned users cannot be approved.', 403);
  if (result === 'private') return generateErrorResponse('Private communities require an invitation.', 403);
  revalidatePath(`/r/${communitySlug}`);
  revalidatePath(`/settings/communities/${communitySlug}`);
  return generateSuccessResponse({ status: result });
};
