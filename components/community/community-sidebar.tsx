'use client';

import { useGetCommunityStats } from '@/hooks/useQueries';
import { formatCount } from '@/lib/utils';
import type { Community } from '@/lib/types';
import { Hash, MessageSquare, Users } from 'lucide-react';
import { usePathname } from 'next/navigation';
import type { FC } from 'react';

const CommunitySidebar: FC<{ community?: Community }> = ({ community }) => {
  const slug = usePathname().split('/').pop() ?? '';

  const { data: stats } = useGetCommunityStats(slug);

  return (
    <section className='celestia-card p-4'>
      <div className='flex items-center gap-3'>
        <div className='grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary'>
          <Hash className='size-4' aria-hidden='true' />
        </div>
        <div className='min-w-0'>
          <h2 className='truncate text-sm font-semibold text-foreground'>About this community</h2>
          <p className='truncate text-xs text-muted-foreground'>r/{community?.slug ?? slug}</p>
        </div>
      </div>

      <p className='mt-4 text-sm leading-6 text-muted-foreground'>
        {community?.description || 'No description provided.'}
      </p>

      {community?.rules.length ? (
        <div className='mt-4 border-t border-border pt-3 text-sm'>
          <h3 className='font-semibold'>Community rules</h3>
          <ol className='mt-2 list-decimal space-y-2 pl-5 text-muted-foreground'>
            {community.rules.map((rule, index) => <li key={`${index}-${rule}`}>{rule}</li>)}
          </ol>
        </div>
      ) : null}

      <dl className='mt-4 space-y-1 border-t border-border pt-3 text-sm'>
        <div className='celestia-stat-row'>
          <dt className='flex items-center gap-2 text-muted-foreground'>
            <Users className='size-4' aria-hidden='true' /> Members
          </dt>
          <dd className='font-medium text-foreground'>{formatCount(stats?.data?.memberCount)}</dd>
        </div>
        <div className='celestia-stat-row'>
          <dt className='flex items-center gap-2 text-muted-foreground'>
            <MessageSquare className='size-4' aria-hidden='true' /> Comments
          </dt>
          <dd className='font-medium text-foreground'>{formatCount(stats?.data?.commentCount)}</dd>
        </div>
        <div className='celestia-stat-row'>
          <dt className='flex items-center gap-2 text-muted-foreground'>
            <Hash className='size-4' aria-hidden='true' /> Posts
          </dt>
          <dd className='font-medium text-foreground'>{formatCount(stats?.data?.postCount)}</dd>
        </div>
      </dl>
    </section>
  );
};

export default CommunitySidebar;
