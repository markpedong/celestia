import Link from 'next/link';
import type { FeedSort, FeedTimeRange } from '@/lib/types';
import { cn } from '@/lib/utils';

const ranges: { id: FeedTimeRange; label: string }[] = [
  { id: 'hour', label: 'Hour' },
  { id: 'day', label: 'Day' },
  { id: 'week', label: 'Week' },
  { id: 'month', label: 'Month' },
  { id: 'year', label: 'Year' },
  { id: 'all', label: 'All time' },
];

export const FeedTimeFilter = ({
  sort,
  current,
  tag,
  query,
}: {
  sort: Extract<FeedSort, 'top' | 'controversial'>;
  current: FeedTimeRange;
  tag?: string;
  query?: string;
}) => (
  <nav className='mt-2 flex max-w-full gap-1 overflow-x-auto overscroll-x-contain pb-1' aria-label='Feed time range'>
    {ranges.map(range => {
      const params = new URLSearchParams();
      if (range.id !== 'all') params.set('t', range.id);
      if (tag) params.set('tag', tag);
      if (query) params.set('q', query);
      const href = `/${sort}${params.size ? `?${params}` : ''}`;
      return (
        <Link
          key={range.id}
          href={href}
          aria-current={current === range.id ? 'page' : undefined}
          className={cn(
            'flex min-h-10 shrink-0 items-center rounded-lg px-3 text-sm font-medium transition-colors',
            current === range.id ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
          )}
        >
          {range.label}
        </Link>
      );
    })}
  </nav>
);
