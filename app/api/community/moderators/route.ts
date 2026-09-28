import { z } from 'zod';
import { getCurrentUserID } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { generateErrorResponse, generateSuccessResponse } from '@/services/request';

const schema = z.object({ communitySlug: z.string().min(1), userID: z.string().min(1), role: z.enum(['member', 'moderator']) });

export const PATCH = async (request: Request) => {
  const actorID = await getCurrentUserID();
  if (!actorID) return generateErrorResponse('Sign in required.', 401);
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return generateErrorResponse('Invalid moderator update.');
  const { communitySlug, userID, role } = parsed.data;
  const community = await prisma.community.findUnique({ where: { slug: communitySlug }, select: { createdByID: true } });
  if (!community) return generateErrorResponse('Community not found.', 404);
  if (community.createdByID !== actorID) return generateErrorResponse('Only the owner can assign moderators.', 403);
  if (userID === actorID) return generateErrorResponse('The owner role cannot be changed.', 403);
  const changed = await prisma.$transaction(async tx => {
    const membership = await tx.communityMembers.findUnique({ where: { userID_communitySlug: { userID, communitySlug } } });
    if (!membership) return false;
    if (membership.role === role) return true;
    await tx.communityMembers.update({ where: { userID_communitySlug: { userID, communitySlug } }, data: { role } });
    await tx.moderationAction.create({ data: { communitySlug, actorID, action: role === 'moderator' ? 'promote' : 'demote', targetType: 'user', targetID: userID, reason: 'Owner changed moderator role.' } });
    await tx.notification.create({ data: { userID, actorID, type: 'moderator', message: `Your role in r/${communitySlug} is now ${role}.`, href: `/r/${communitySlug}` } });
    return true;
  });
  return changed ? generateSuccessResponse({ role }) : generateErrorResponse('The user must join this community first.', 404);
};
