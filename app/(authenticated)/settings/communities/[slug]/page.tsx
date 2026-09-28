import { CommunityManagementTabs } from '@/components/community/community-management-tabs';
import { CommunityModerationPanel } from '@/components/community/community-moderation-panel';
import { CommunityReportsPanel } from '@/components/community/community-reports-panel';
import { CommunityDetailsSettingsForm, CommunityVisualSettingsForm } from '@/components/community/community-settings-panels';
import { PostList } from '@/components/feed/post-list';
import { RightTrending } from '@/components/layout/right-trending';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { StatGrid } from '@/components/ui/stat-grid';
import { UserAvatar } from '@/components/ui/user-avatar';
import { getSessionUser } from '@/lib/auth';
import { getCommunityBySlug, getCommunityFeedData, getCommunityStatsData, listCommunityMembers } from '@/lib/db/community.queries';
import { getPublicShellData } from '@/lib/public-data';
import type { Community, CommunityMember, CommunitySettingsPageProps, CommunityStats, CommunityFeed } from '@/lib/types';
import { formatCount, formatTimeAgo } from '@/lib/utils';
import { ArrowLeft, ExternalLink, FileText, Settings, UsersRound } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import type { ModerationReport } from '@/lib/types';

const validCommunitySlug = /^[a-z0-9_-]{3,32}$/;

const CommunitySettingsPage = async ({ params }: CommunitySettingsPageProps) => {
  const { slug: rawSlug } = await params;
  const slug = decodeURIComponent(rawSlug).trim().toLowerCase();

  if (!validCommunitySlug.test(slug)) notFound();

  const user = await getSessionUser();
  if (!user) redirect('/auth/sign-in');
  const [community, shellData] = await Promise.all([
    getCommunityBySlug(slug, user.id),
    getPublicShellData(),
  ]);
  if (!community) notFound();
  const isOwner = community.createdByID === user.id;
  const actorMembership = await prisma.communityMembers.findUnique({ where: { userID_communitySlug: { userID: user.id, communitySlug: slug } }, select: { role: true } });
  if (!isOwner && actorMembership?.role !== 'moderator') redirect(`/r/${community.slug}`);

  const [stats, members, feed, reportRows, actionRows, joinRows, inviteRows] = await Promise.all([
    getCommunityStatsData(community.slug),
    listCommunityMembers(community.slug),
    getCommunityFeedData(community.slug, 'new', user.id),
    prisma.report.findMany({ where: { communitySlug: community.slug }, orderBy: { createdAt: 'desc' }, take: 100 }),
    prisma.moderationAction.findMany({ where: { communitySlug: community.slug }, orderBy: { createdAt: 'desc' }, take: 100 }),
    prisma.communityJoinRequest.findMany({ where: { communitySlug: community.slug, status: 'pending' }, orderBy: { createdAt: 'asc' }, take: 100 }),
    prisma.communityInvite.findMany({ where: { communitySlug: community.slug }, orderBy: { createdAt: 'desc' }, take: 100 }),
  ]);
  const reports: ModerationReport[] = reportRows.map(report => ({
    ...report,
    targetType: report.targetType as ModerationReport['targetType'],
    status: report.status as ModerationReport['status'],
    reviewedAt: report.reviewedAt?.toISOString() ?? null,
    createdAt: report.createdAt.toISOString(),
    updatedAt: report.updatedAt.toISOString(),
  }));
  const authorsByID = new Map(feed.authors.map(author => [author.id, author]));
  const authorStatsByID = new Map(feed.authorStats);
  const tagsBySlug = new Map(feed.tags.map(tag => [tag.slug, tag]));
  const requestUsers = await prisma.users.findMany({ where: { id: { in: [...joinRows, ...inviteRows].map(row => row.userID) } }, select: { id: true, userName: true } });
  const requestNames = new Map(requestUsers.map(row => [row.id, row.userName]));
  const moderation = <CommunityModerationPanel slug={slug} rules={community.rules} visibility={community.visibility} members={members} joinRequests={joinRows.map(row => ({ userID: row.userID, userName: requestNames.get(row.userID) ?? 'Unknown user' }))} invites={inviteRows.map(row => ({ userID: row.userID, userName: requestNames.get(row.userID) ?? 'Unknown user', status: row.status, expiresAt: row.expiresAt.toISOString() }))} actions={actionRows.map(item => ({ ...item, createdAt: item.createdAt.toISOString() }))} isOwner={isOwner} />;
  if (!isOwner) return <section className='mx-auto w-full max-w-4xl space-y-6 px-4 py-6'>
    <h1 className='text-2xl font-semibold'>Moderate r/{slug}</h1>
    <CommunityReportsPanel reports={reports} />
    {moderation}
  </section>;

  return (
    <section className='mx-auto w-full max-w-7xl px-4 py-6 md:py-10'>
      <Link href={`/u/${encodeURIComponent(user.userName)}`} className='mb-6 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground'>
        <ArrowLeft className='size-4' /> Back to profile
      </Link>
      <div className='grid min-w-0 gap-6 2xl:grid-cols-[minmax(0,1fr)_18rem]'>
        <div className='min-w-0'>
          <section className='celestia-card mb-6 overflow-hidden'>
            <div className='relative h-28 overflow-hidden border-b border-border bg-primary/5 sm:h-36'>
              {community.coverUrl ? (
                <Image src={community.coverUrl} alt={`${community.label} cover`} fill unoptimized className='object-cover' />
              ) : null}
            </div>
            <div className='flex min-w-0 items-start gap-4 p-4 sm:p-6'>
              <span className='relative grid size-14 shrink-0 place-items-center overflow-hidden rounded-xl border border-border bg-primary/10 text-xl font-semibold text-primary sm:size-16'>
                {community.avatarUrl ? (
                  <Image src={community.avatarUrl} alt={`${community.label} community avatar`} fill unoptimized className='object-cover' />
                ) : (
                  community.label.slice(0, 1).toUpperCase()
                )}
              </span>
              <div className='min-w-0'>
                <p className='inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground'>
                  <Settings className='size-4' aria-hidden='true' /> Community settings
                </p>
                <h1 className='mt-1 break-words text-2xl font-semibold tracking-tight text-foreground sm:text-3xl'>
                  Manage r/{community.slug}
                </h1>
              </div>
            </div>
            <p className='border-t border-border px-4 py-3 text-sm leading-6 text-muted-foreground sm:px-6'>
              Update the public identity, cover image, profile image, and accent color for your community.
            </p>
          </section>
          <CommunityManagementTabs
            memberCount={stats.memberCount}
            postCount={stats.postCount}
            reportCount={reports.filter(report => report.status === 'pending').length}
            overview={<CommunityOverview community={community} stats={stats} members={members} feed={feed} />}
            details={<CommunityDetailsSettingsForm community={community} />}
            visuals={<CommunityVisualSettingsForm community={community} />}
            members={<CommunityMembersPanel members={members} />}
            reports={<CommunityReportsPanel reports={reports} />}
            moderation={moderation}
            posts={
              feed.rows.length ? (
                <div className='space-y-3'>
                  <div className='flex flex-wrap items-center justify-between gap-3'>
                    <div>
                      <p className='celestia-panel-label'>Posts</p>
                      <h2 className='mt-2 text-xl font-bold tracking-tight'>Community posts</h2>
                    </div>
                    <Button asChild size='sm'>
                      <Link href={`/submit?community=${encodeURIComponent(community.slug)}`}>Create post</Link>
                    </Button>
                  </div>
                  <PostList
                    rows={feed.rows}
                    authorsByID={authorsByID}
                    authorStatsByID={authorStatsByID}
                    tagsBySlug={tagsBySlug}
                    isSignedIn
                  />
                </div>
              ) : (
                <EmptyState
                  icon={FileText}
                  title='No posts yet'
                  description={`Posts published in r/${community.slug} will show here.`}
                  className='py-12'
                >
                  <Button asChild size='sm'>
                    <Link href={`/submit?community=${encodeURIComponent(community.slug)}`}>Create first post</Link>
                  </Button>
                </EmptyState>
              )
            }
          />
        </div>
        <aside className='hidden min-w-0 2xl:block'>
          <div className='sticky top-20'>
            <RightTrending items={shellData.trending} communities={shellData.communities} />
          </div>
        </aside>
      </div>
    </section>
  );
};

const CommunityOverview = ({
  community,
  stats,
  members,
  feed,
}: {
  community: Community;
  stats: CommunityStats;
  members: CommunityMember[];
  feed: CommunityFeed;
}) => (
  <div className='space-y-5'>
    <div className='grid gap-5 lg:grid-cols-[minmax(0,1fr)_18rem]'>
      <div className='celestia-card min-w-0 p-4'>
        <p className='celestia-panel-label'>Overview</p>
        <h2 className='mt-2 text-xl font-bold tracking-tight'>r/{community.slug}</h2>
        <p className='mt-3 whitespace-pre-wrap text-sm leading-6 text-muted-foreground'>
          {community.description || 'No community description yet.'}
        </p>
        <div className='mt-4 flex flex-wrap gap-2'>
          <Button asChild size='sm' variant='outline'>
            <Link href={`/r/${encodeURIComponent(community.slug)}`}>
              <ExternalLink /> View community
            </Link>
          </Button>
          <Button asChild size='sm'>
            <Link href={`/submit?community=${encodeURIComponent(community.slug)}`}>Create post</Link>
          </Button>
        </div>
      </div>
      <StatGrid
        className='grid-cols-1'
        stats={[
          { label: 'Members', value: formatCount(stats.memberCount) },
          { label: 'Posts', value: formatCount(stats.postCount) },
          { label: 'Comments', value: formatCount(stats.commentCount) },
        ]}
      />
    </div>
    <div className='grid gap-5 lg:grid-cols-2'>
      <section className='celestia-card p-4'>
        <h3 className='mb-3 flex items-center gap-2 text-sm font-semibold'>
          <UsersRound className='size-4 text-primary' /> New members
        </h3>
        {members.length ? (
          <div className='space-y-2'>
            {members.slice(0, 5).map(member => (
              <MemberRow key={member.id} member={member} />
            ))}
          </div>
        ) : (
          <p className='text-sm text-muted-foreground'>No members have joined yet.</p>
        )}
      </section>
      <section className='rounded border border-border bg-muted/25 p-4'>
        <h3 className='mb-3 flex items-center gap-2 text-sm font-semibold'>
          <FileText className='size-4 text-primary' /> Recent posts
        </h3>
        {feed.rows.length ? (
          <div className='space-y-2'>
            {feed.rows.slice(0, 5).map(({ post, score }) => (
              <Link
                key={post.id}
                href={`/post/${post.id}`}
                className='block rounded-lg px-3 py-3 celestia-hover-surface'
              >
                <p className='truncate text-sm font-semibold'>{post.title}</p>
                <p className='mt-1 font-mono text-[11px] text-muted-foreground'>
                  {formatTimeAgo(post.createdAt)} · {score} score · {post.commentCount} comments
                </p>
              </Link>
            ))}
          </div>
        ) : (
          <p className='text-sm text-muted-foreground'>No posts have been published yet.</p>
        )}
      </section>
    </div>
  </div>
);

const CommunityMembersPanel = ({ members }: { members: CommunityMember[] }) =>
  members.length ? (
    <section className='space-y-3'>
      <div>
        <p className='celestia-panel-label'>Members</p>
        <h2 className='mt-2 text-xl font-bold tracking-tight'>People who joined</h2>
        <p className='mt-1 text-sm text-muted-foreground'>The latest members following this community.</p>
      </div>
      <div className='grid gap-2 md:grid-cols-2'>
        {members.map(member => (
          <MemberRow key={member.id} member={member} />
        ))}
      </div>
    </section>
  ) : (
    <EmptyState
      icon={UsersRound}
      title='No members yet'
      description='People who join this community will show here.'
      className='py-12'
    />
  );

const MemberRow = ({ member }: { member: CommunityMember }) => {
  const label = member.displayName || member.userName;

  return (
    <Link
      href={`/u/${encodeURIComponent(member.userName)}`}
      className='flex min-h-14 min-w-0 items-center gap-3 rounded-lg px-3 py-2 celestia-hover-surface'
    >
      <UserAvatar user={member} />
      <span className='min-w-0 flex-1'>
        <span className='block truncate text-sm font-semibold'>{label}</span>
        <span className='block truncate font-mono text-[11px] text-muted-foreground'>u/{member.userName}</span>
      </span>
      <span className='shrink-0 text-xs text-muted-foreground'>{formatTimeAgo(member.joinedAt)}</span>
    </Link>
  );
};

export default CommunitySettingsPage;
