import { Prisma } from '@/lib/generated/prisma/client';

export type CommunityVisibility = 'public' | 'restricted' | 'private';

export const canReadContent = (visibility: CommunityVisibility, isOwnerOrMember: boolean) =>
  visibility === 'public' || isOwnerOrMember;

export const canDiscoverCommunity = (visibility: CommunityVisibility, isOwnerOrMember: boolean) =>
  visibility !== 'private' || isOwnerOrMember;

const participantWhere = (viewerID: string): Prisma.CommunityWhereInput => ({
  OR: [{ createdByID: viewerID }, { memberships: { some: { userID: viewerID } } }],
});

export const discoverableCommunityWhere = (viewerID?: string): Prisma.CommunityWhereInput =>
  viewerID
    ? { OR: [{ visibility: { not: 'private' } }, participantWhere(viewerID)] }
    : { visibility: { not: 'private' } };

export const readableCommunityWhere = (viewerID?: string): Prisma.CommunityWhereInput =>
  viewerID
    ? { OR: [{ visibility: 'public' }, participantWhere(viewerID)] }
    : { visibility: 'public' };

export const readablePostWhere = (viewerID?: string): Prisma.PostWhereInput => ({
  moderatorRemovedAt: null,
  postTags: {
    some: {},
    none: { tag: { isNot: readableCommunityWhere(viewerID) } },
  },
});

export const readablePostSql = (viewerID?: string): Prisma.Sql => Prisma.sql`
  EXISTS (SELECT 1 FROM post_tags AS required_tag WHERE required_tag.post_id = post.id)
  AND NOT EXISTS (
    SELECT 1 FROM post_tags AS guarded_tag
    JOIN community AS guarded_community ON guarded_community.slug = guarded_tag.tag_slug
    WHERE guarded_tag.post_id = post.id
      AND guarded_community.visibility <> 'public'
      ${viewerID ? Prisma.sql`AND guarded_community.created_by_id IS DISTINCT FROM ${viewerID}
        AND NOT EXISTS (
          SELECT 1 FROM community_members AS allowed_member
          WHERE allowed_member.community_slug = guarded_community.slug AND allowed_member.user_id = ${viewerID}
        )` : Prisma.empty}
  )
`;
