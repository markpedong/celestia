import CommunityFeed from '@/components/feed/community-feed';
import { ContentWithSidebar } from '@/components/layout/content-with-sidebar';
import CommunityMembershipButton from '@/components/community/community-membership-button';
import type { CommunityPageProps } from '@/lib/types';
import { getCommunityBySlug, listCommunity } from '@/lib/db/community.queries';
import { notFound } from 'next/navigation';
import CommunitySidebar from '@/components/community/community-sidebar';
import CommunityStats from '@/components/community/community-stats';
import Image from 'next/image';
import type { Metadata } from 'next';
import { defaultOgImage, truncateDescription } from '@/lib/seo';
import { getSessionUser } from '@/lib/auth';
import { getCommunityAccess } from '@/lib/server/community-access';

export const dynamic = 'force-dynamic';

export const generateStaticParams = async () => {
  const communities = await listCommunity();
  return communities.map(({ slug }) => ({ slug }));
};

export const generateMetadata = async ({ params }: CommunityPageProps): Promise<Metadata> => {
  const { slug: rawSlug } = await params;
  const slug = decodeURIComponent(rawSlug).toLowerCase();
  const community = await getCommunityBySlug(slug, (await getSessionUser())?.id);

  if (!community) {
    return {
      title: 'Community Not Found',
    };
  }

  const title = `${community.label} Community`;
  const description = truncateDescription(
    community.description || `Join r/${community.slug} on Celestia for posts, votes, and threaded community discussions.`,
  );
  const image = community.coverUrl || community.avatarUrl || defaultOgImage;

  return {
    title,
    description,
    alternates: {
      canonical: `/r/${community.slug}`,
    },
    openGraph: {
      title,
      description,
      url: `/r/${community.slug}`,
      images: [{ url: image, alt: `${community.label} community on Celestia` }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [image],
    },
  };
};

const CommunityPage = async ({ params }: CommunityPageProps) => {
  const { slug: rawSlug } = await params;
  const slug = decodeURIComponent(rawSlug).toLowerCase();
  const sessionUser = await getSessionUser();
  const community = await getCommunityBySlug(slug, sessionUser?.id);

  if (!community) {
    notFound();
  }
  const access = await getCommunityAccess(slug, sessionUser?.id);

  return (
    <ContentWithSidebar sidebar={<CommunitySidebar community={community} />}>
      <section className='celestia-card mb-5 overflow-hidden'>
        <div className='relative h-28 overflow-hidden border-b border-border bg-muted sm:h-36'>
          {community.coverUrl ? (
            <Image src={community.coverUrl} alt={`${community.label} cover`} fill unoptimized className='object-cover' />
          ) : (
            <div aria-hidden='true' className='size-full bg-primary/5' />
          )}
        </div>
        <div className='flex flex-col gap-5 p-4 sm:flex-row sm:items-start sm:justify-between sm:p-6'>
          <div className='flex min-w-0 items-start gap-4'>
            <span className='relative grid size-14 shrink-0 place-items-center overflow-hidden rounded-xl border border-border bg-primary/10 text-xl font-semibold text-primary sm:size-16'>
              {community.avatarUrl ? (
                <Image
                  src={community.avatarUrl}
                  alt={`${community.label} community avatar`}
                  fill
                  unoptimized
                  className='object-cover'
                />
              ) : (
                community.label.slice(0, 1).toUpperCase()
              )}
            </span>
            <div className='min-w-0'>
              <p className='text-xs font-semibold uppercase tracking-wide text-muted-foreground'>r/{community.slug}</p>
              <h1 className='mt-1 truncate text-2xl font-semibold tracking-tight text-foreground sm:text-3xl'>
                {community.label}
              </h1>
              <p className='mt-2 max-w-2xl whitespace-pre-line text-sm leading-6 text-muted-foreground'>
                {community.description || 'No description provided.'}
              </p>
            </div>
          </div>
          <div className='flex shrink-0 flex-wrap items-center gap-2'>
            <CommunityMembershipButton ownerID={community.createdByID ?? ''} />
          </div>
        </div>
        <div className='border-t border-border px-4 py-3 sm:px-6'>
          <CommunityStats className='mt-0' />
        </div>
      </section>

      {access?.canRead ? <CommunityFeed /> : <p className='celestia-card p-6 text-sm text-muted-foreground'>Join this community to view its posts and discussion.</p>}
    </ContentWithSidebar>
  );
};

export default CommunityPage;
