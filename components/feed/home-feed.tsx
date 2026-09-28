import FeedSortTabs from '@/components/feed/feed-sort-tabs';
import { PostList } from '@/components/feed/post-list';
import { RightTrending } from '@/components/layout/right-trending';
import { EmptyState } from '@/components/ui/empty-state';
import { trendingToday } from '@/lib/trending';
import type { FeedSort, FeedTimeRange, SearchParams } from '@/lib/types';
import { listCommunity, tagsPostCounts } from '@/lib/db/community.queries';
import { listPostSorted } from '@/lib/db/post.queries';
import { batchUserStatsForIDs, getUserByID } from '@/lib/db/user.queries';
import { FileQuestion } from 'lucide-react';
import uniq from 'lodash/uniq';
import { getCurrentUserID } from '@/lib/auth';
import { FeedTimeFilter } from './feed-time-filter';

type HomeFeedProps = {
  searchParams: Promise<SearchParams>;
  sort: FeedSort;
  hotPath?: '/' | '/explore';
};

const HomeFeed = async ({ searchParams, sort, hotPath }: HomeFeedProps) => {
  const query = await searchParams;
  const tagFilter = (Array.isArray(query.tag) ? query.tag[0] : query.tag)?.toLowerCase() ?? '';
  const cleanedSearchQuery = ((Array.isArray(query.q) ? query.q[0] : query.q) ?? '').trim();
  const rawTimeRange = Array.isArray(query.t) ? query.t[0] : query.t;
  const timeRange: FeedTimeRange = rawTimeRange === 'hour' || rawTimeRange === 'day' || rawTimeRange === 'week' ||
    rawTimeRange === 'month' || rawTimeRange === 'year' ? rawTimeRange : 'all';
  const viewerID = await getCurrentUserID();

  const [rows, tags, tagCounts] = await Promise.all([
    listPostSorted(sort, tagFilter, viewerID, cleanedSearchQuery, timeRange),
    listCommunity(viewerID ?? undefined),
    tagsPostCounts(),
  ]);

  const authorIDs = uniq(rows.map(({ post }) => post.authorID));
  const [authors, authorStatsByID] = await Promise.all([
    Promise.all(authorIDs.map(getUserByID)),
    batchUserStatsForIDs(authorIDs),
  ]);
  const authorByID = new Map(authors.flatMap(author => author ? [[author.id, author] as const] : []));

  const tagsMap = new Map(tags.map(tag => [tag.slug, tag]));
  const communities = tagCounts
    .sort((a, b) => b.count - a.count)
    .slice(0, 6)
    .map(({ tag, count }) => ({ ...tag, postCount: count }));
  const hasSearch = Boolean(cleanedSearchQuery);

  return (
    <div className='flex w-full min-w-0 gap-6'>
      <section aria-label='Home feed' className='w-full min-w-0 flex-1'>
        <header className='mb-4'>
          <h1 className='mb-4 text-2xl font-semibold tracking-tight text-foreground md:text-[1.75rem]'>
            {tagFilter
              ? `r/${tagFilter}`
              : hasSearch
                ? 'Search results'
                : hotPath === '/explore'
                  ? 'Explore'
                  : sort === 'new'
                    ? 'New posts'
                    : sort === 'top'
                      ? 'Top posts'
                      : sort === 'rising'
                        ? 'Rising posts'
                        : sort === 'controversial'
                          ? 'Controversial posts'
                          : 'Home'}
          </h1>
          <FeedSortTabs current={sort} tag={tagFilter} query={cleanedSearchQuery} hotPath={hotPath} timeRange={timeRange} />
          {sort === 'top' || sort === 'controversial' ? (
            <FeedTimeFilter sort={sort} current={timeRange} tag={tagFilter} query={cleanedSearchQuery} />
          ) : null}
        </header>

        {hasSearch && (
          <div className='mb-4 rounded border border-border/80 bg-secondary/45 px-4 py-3 text-sm text-muted-foreground'>
            Showing results for <span className='font-semibold text-foreground'>&quot;{cleanedSearchQuery}&quot;</span>
          </div>
        )}

        <div className='w-full space-y-3'>
          <PostList rows={rows} authorsByID={authorByID} authorStatsByID={authorStatsByID} tagsBySlug={tagsMap} isSignedIn={Boolean(viewerID)} />

          {rows.length === 0 && (
            <EmptyState
              icon={FileQuestion}
              title={hasSearch ? 'No matching posts found' : 'No posts here yet'}
              description={hasSearch ? 'Try a different keyword or clear the search.' : 'Be the first to start a discussion.'}
              className='flex min-h-80 w-full flex-col items-center justify-center py-20'
            />
          )}
        </div>
      </section>

      <aside className='sticky top-14 hidden h-[calc(100vh-3.5rem)] w-72 shrink-0 space-y-6 overflow-y-auto xl:block'>
        <RightTrending items={trendingToday} communities={communities} />
      </aside>
    </div>
  );
};

export default HomeFeed;
