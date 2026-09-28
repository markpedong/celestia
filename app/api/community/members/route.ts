import { listCommunityMembers } from '@/lib/db/community.queries';
import { generateErrorResponse, generateSuccessResponse } from '@/services/request';
import { getCurrentUserID } from '@/lib/auth';
import { getCommunityAccess } from '@/lib/server/community-access';

export const GET = async (request: Request) => {
  const { searchParams } = new URL(request.url);
  const slug = searchParams.get('slug') ?? '';
  if (!slug) return generateErrorResponse('Community slug is required.');
  const access = await getCommunityAccess(slug.trim().toLowerCase(), (await getCurrentUserID()) ?? undefined);
  if (!access?.canRead) return generateErrorResponse('Community not found.', 404);

  return generateSuccessResponse(await listCommunityMembers(slug.trim().toLowerCase()));
};
