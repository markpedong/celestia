import { z } from 'zod';
import { revalidatePath } from 'next/cache';
import { getCurrentUserID } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { checkRateLimit } from '@/lib/server/rate-limit';
import { moderatorRole } from '@/lib/server/moderation';
import { createCommunityInvite, InviteError, respondToCommunityInvite, revokeCommunityInvite } from '@/lib/server/community-invites';
import { generateErrorResponse, generateSuccessResponse } from '@/services/request';

const slug = z.string().trim().toLowerCase().regex(/^[a-z0-9_-]{3,32}$/);
const issueSchema = z.object({ communitySlug: slug, userName: z.string().trim().toLowerCase().regex(/^[a-z0-9_]{3,28}$/) });
const responseSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('accept'), communitySlug: slug }),
  z.object({ action: z.literal('decline'), communitySlug: slug }),
  z.object({ action: z.literal('revoke'), communitySlug: slug, userID: z.string().min(1) }),
]);

const respondError = (error: unknown) => {
  if (error instanceof InviteError) return generateErrorResponse(error.message, error.status);
  throw error;
};

export const GET = async (request: Request) => {
  const actorID = await getCurrentUserID();
  if (!actorID) return generateErrorResponse('Sign in required.', 401);
  const communitySlug = new URL(request.url).searchParams.get('communitySlug');
  if (communitySlug) {
    if (!await moderatorRole(communitySlug, actorID)) return generateErrorResponse('Moderator permission required.', 403);
    const invites = await prisma.communityInvite.findMany({ where: { communitySlug }, orderBy: { createdAt: 'desc' }, take: 100 });
    const users = await prisma.users.findMany({ where: { id: { in: invites.map(invite => invite.userID) } }, select: { id: true, userName: true } });
    const names = new Map(users.map(user => [user.id, user.userName]));
    return generateSuccessResponse(invites.map(invite => ({ ...invite, userName: names.get(invite.userID) ?? 'Unknown user' })));
  }
  return generateSuccessResponse(await prisma.communityInvite.findMany({
    where: { userID: actorID }, orderBy: { createdAt: 'desc' }, take: 100,
    include: { community: { select: { label: true } } },
  }));
};

export const POST = async (request: Request) => {
  const actorID = await getCurrentUserID();
  if (!actorID) return generateErrorResponse('Sign in required.', 401);
  if (!await checkRateLimit(`community-invite:${actorID}`, 30, 3600)) return generateErrorResponse('Invitation limit reached.', 429);
  const parsed = issueSchema.safeParse(await request.json());
  if (!parsed.success) return generateErrorResponse('Choose a valid community and username.');
  try {
    const result = await createCommunityInvite(parsed.data.communitySlug, actorID, parsed.data.userName);
    revalidatePath(`/settings/communities/${parsed.data.communitySlug}`);
    return generateSuccessResponse({ userID: result.invite.userID, expiresAt: result.invite.expiresAt, created: result.created });
  } catch (error) { return respondError(error); }
};

export const PATCH = async (request: Request) => {
  const actorID = await getCurrentUserID();
  if (!actorID) return generateErrorResponse('Sign in required.', 401);
  if (!await checkRateLimit(`community-invite-response:${actorID}`, 60, 3600)) return generateErrorResponse('Invitation update limit reached.', 429);
  const parsed = responseSchema.safeParse(await request.json());
  if (!parsed.success) return generateErrorResponse('Invalid invitation update.');
  try {
    const { communitySlug, action } = parsed.data;
    const result = action === 'revoke'
      ? await revokeCommunityInvite(communitySlug, actorID, parsed.data.userID)
      : await respondToCommunityInvite(communitySlug, actorID, action === 'accept' ? 'accepted' : 'declined');
    revalidatePath('/invitations');
    revalidatePath('/submit');
    revalidatePath(`/r/${communitySlug}`);
    revalidatePath(`/settings/communities/${communitySlug}`);
    return generateSuccessResponse(result);
  } catch (error) { return respondError(error); }
};
