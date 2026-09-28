import { z } from 'zod';
import { getCurrentUserID } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { checkRateLimit } from '@/lib/server/rate-limit';
import { generateErrorResponse, generateSuccessResponse } from '@/services/request';
import { moderate, ModerationError, moderatorRole } from '@/lib/server/moderation';
import { invalidateFeedCache } from '@/lib/server/feed-cache';
import { revalidatePath } from 'next/cache';
import { readablePostWhere } from '@/lib/community-access';

const reportSchema = z.object({
  targetType: z.enum(['post', 'comment', 'user']),
  targetID: z.string().trim().min(1),
  reason: z.string().trim().min(3, 'Describe the problem in at least 3 characters.').max(500),
});

const reportCommunity = async (targetType: 'post' | 'comment' | 'user', targetID: string, viewerID: string) => {
  if (targetType === 'post') {
    const post = await prisma.post.findFirst({
      where: { id: targetID, AND: [readablePostWhere(viewerID)] },
      select: { postTags: { take: 1, select: { tagSlug: true } } },
    });
    return post ? { exists: true, communitySlug: post.postTags[0]?.tagSlug ?? null } : { exists: false, communitySlug: null };
  }
  if (targetType === 'comment') {
    const comment = await prisma.comment.findFirst({
      where: { id: targetID, post: readablePostWhere(viewerID) },
      select: { post: { select: { postTags: { take: 1, select: { tagSlug: true } } } } },
    });
    return comment ? { exists: true, communitySlug: comment.post.postTags[0]?.tagSlug ?? null } : { exists: false, communitySlug: null };
  }
  return { exists: Boolean(await prisma.users.findUnique({ where: { id: targetID }, select: { id: true } })), communitySlug: null };
};

export const POST = async (request: Request) => {
  const reporterID = await getCurrentUserID();
  if (!reporterID) return generateErrorResponse('You must be signed in to report content.', 401);
  if (!await checkRateLimit(`report:${reporterID}`, 20, 3600)) {
    return generateErrorResponse('Report limit reached. Try again later.', 429);
  }

  const parsed = reportSchema.safeParse(await request.json());
  if (!parsed.success) return generateErrorResponse(parsed.error.issues[0]?.message ?? 'Invalid report.');
  const target = await reportCommunity(parsed.data.targetType, parsed.data.targetID, reporterID);
  if (!target.exists) return generateErrorResponse('Content not found.', 404);

  await prisma.report.upsert({
    where: {
      reporterID_targetType_targetID: {
        reporterID,
        targetType: parsed.data.targetType,
        targetID: parsed.data.targetID,
      },
    },
    create: { reporterID, communitySlug: target.communitySlug, ...parsed.data },
    update: { reason: parsed.data.reason, status: 'pending', reviewedAt: null, reviewedByID: null },
  });
  if (target.communitySlug) {
    const community = await prisma.community.findUnique({ where: { slug: target.communitySlug }, select: { createdByID: true } });
    const moderators = await prisma.communityMembers.findMany({ where: { communitySlug: target.communitySlug, role: 'moderator' }, select: { userID: true } });
    const recipients = new Set([community?.createdByID, ...moderators.map(member => member.userID)]);
    recipients.delete(undefined);
    recipients.delete(reporterID);
    if (recipients.size) await prisma.notification.createMany({ data: [...recipients].map(userID => ({
      userID: userID!, actorID: reporterID, type: 'moderator', message: `A new ${parsed.data.targetType} report needs review in r/${target.communitySlug}.`, href: `/settings/communities/${target.communitySlug}`,
    })) });
  }
  return generateSuccessResponse({ ok: true }, 201, 'Report submitted.');
};

export const GET = async (request: Request) => {
  const userID = await getCurrentUserID();
  if (!userID) return generateErrorResponse('You must be signed in.', 401);
  const communitySlug = new URL(request.url).searchParams.get('communitySlug')?.trim().toLowerCase();
  if (!communitySlug) return generateErrorResponse('Community is required.');
  if (!await moderatorRole(communitySlug, userID)) return generateErrorResponse('Moderator permission required.', 403);

  return generateSuccessResponse(await prisma.report.findMany({
    where: { communitySlug },
    orderBy: { createdAt: 'desc' },
    take: 100,
  }));
};

export const PATCH = async (request: Request) => {
  const userID = await getCurrentUserID();
  if (!userID) return generateErrorResponse('You must be signed in.', 401);
  const { reportID, status, reason } = await request.json();
  if (typeof reportID !== 'string' || (status !== 'approved' && status !== 'dismissed')) {
    return generateErrorResponse('Invalid report update.');
  }
  const report = await prisma.report.findUnique({ where: { id: reportID } });
  if (!report?.communitySlug) return generateErrorResponse('Report not found.', 404);
  if (!await moderatorRole(report.communitySlug, userID)) return generateErrorResponse('Moderator permission required.', 403);

  if (status === 'approved') {
    if (report.targetType !== 'post' && report.targetType !== 'comment') return generateErrorResponse('Use a direct community action for user reports.');
    try {
      await moderate({ communitySlug: report.communitySlug, actorID: userID, action: 'remove', targetType: report.targetType, targetID: report.targetID, reason: typeof reason === 'string' && reason.trim() ? reason.trim() : report.reason, reportID });
    } catch (error) {
      if (error instanceof ModerationError) return generateErrorResponse(error.message, error.status);
      throw error;
    }
    revalidatePath(`/r/${report.communitySlug}`);
    const postID = report.targetType === 'post' ? report.targetID : (await prisma.comment.findUnique({ where: { id: report.targetID }, select: { postID: true } }))?.postID;
    if (postID) revalidatePath(`/post/${postID}`);
    await invalidateFeedCache();
    return generateSuccessResponse(await prisma.report.findUnique({ where: { id: reportID } }), 200, 'Content removed and report reviewed.');
  }

  const updated = await prisma.report.update({
    where: { id: reportID },
    data: { status, reviewedAt: new Date(), reviewedByID: userID },
  });
  return generateSuccessResponse(updated, 200, 'Report reviewed.');
};
