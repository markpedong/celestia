import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { getCurrentUserID } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { invalidateFeedCache } from '@/lib/server/feed-cache';
import { moderate, ModerationError } from '@/lib/server/moderation';
import { generateErrorResponse, generateSuccessResponse } from '@/services/request';

const commandSchema = z.object({
  communitySlug: z.string().min(1),
  action: z.enum(['remove', 'restore', 'lock', 'unlock', 'pin', 'unpin', 'ban', 'unban']),
  targetType: z.enum(['post', 'comment', 'user']),
  targetID: z.string().min(1),
  reason: z.string().trim().min(1).max(500),
});

export const GET = async (request: Request) => {
  const userID = await getCurrentUserID();
  if (!userID) return generateErrorResponse('Sign in required.', 401);
  const slug = new URL(request.url).searchParams.get('communitySlug') ?? '';
  const community = await prisma.community.findUnique({ where: { slug }, select: { createdByID: true } });
  const member = await prisma.communityMembers.findUnique({ where: { userID_communitySlug: { userID, communitySlug: slug } }, select: { role: true } });
  if (!community || (community.createdByID !== userID && member?.role !== 'moderator')) return generateErrorResponse('Moderator permission required.', 403);
  return generateSuccessResponse(await prisma.moderationAction.findMany({ where: { communitySlug: slug }, orderBy: { createdAt: 'desc' }, take: 100 }));
};

export const POST = async (request: Request) => {
  const actorID = await getCurrentUserID();
  if (!actorID) return generateErrorResponse('Sign in required.', 401);
  const parsed = commandSchema.safeParse(await request.json());
  if (!parsed.success) return generateErrorResponse(parsed.error.issues[0]?.message ?? 'Invalid moderation action.');
  try {
    const result = await moderate({ ...parsed.data, actorID });
    revalidatePath(`/r/${parsed.data.communitySlug}`);
    revalidatePath(`/settings/communities/${parsed.data.communitySlug}`);
    if (parsed.data.targetType === 'post') revalidatePath(`/post/${parsed.data.targetID}`);
    await invalidateFeedCache();
    return generateSuccessResponse(result);
  } catch (error) {
    if (error instanceof ModerationError) return generateErrorResponse(error.message, error.status);
    throw error;
  }
};
