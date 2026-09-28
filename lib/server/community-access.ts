import { prisma } from '@/lib/prisma';
import { canDiscoverCommunity, canReadContent, type CommunityVisibility } from '@/lib/community-access';

export const getCommunityAccess = async (slug: string, viewerID?: string) => {
  const community = await prisma.community.findUnique({
    where: { slug },
    select: {
      slug: true, visibility: true, createdByID: true,
      memberships: viewerID ? { where: { userID: viewerID }, select: { userID: true } } : false,
    },
  });
  if (!community) return null;
  const participant = Boolean(viewerID && (community.createdByID === viewerID || ('memberships' in community && community.memberships.length > 0)));
  const visibility = community.visibility as CommunityVisibility;
  return {
    community,
    canDiscover: canDiscoverCommunity(visibility, participant),
    canRead: canReadContent(visibility, participant),
  };
};
