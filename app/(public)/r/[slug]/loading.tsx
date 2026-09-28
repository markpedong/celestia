import { ContentWithSidebar } from '@/components/layout/content-with-sidebar';
import Skeleton from 'react-loading-skeleton';

const CommunityLoading = () => (
  <ContentWithSidebar sidebar={<CommunitySidebarSkeleton />}>
    <div role='status' aria-live='polite' aria-busy='true'>
      <section className='celestia-card mb-5 overflow-hidden'>
        <Skeleton height={144} borderRadius={0} />
        <div className='flex flex-col gap-5 p-4 sm:flex-row sm:items-start sm:p-6'>
          <div className='size-14 shrink-0 overflow-hidden rounded-xl sm:size-16'>
            <Skeleton height='100%' />
          </div>
          <div className='min-w-0 flex-1'>
            <Skeleton width={88} height={12} />
            <Skeleton className='mt-2' width='45%' height={30} />
            <Skeleton className='mt-3' width='80%' />
            <Skeleton width='64%' />
          </div>
          <Skeleton width={112} height={40} />
        </div>
        <div className='border-t border-border px-4 py-3 sm:px-6'>
          <div className='grid grid-cols-3 divide-x divide-border'>
            {[0, 1, 2].map(item => <Skeleton key={item} height={32} className='mx-2' />)}
          </div>
        </div>
      </section>

      <section className='space-y-3'>
        {[0, 1, 2].map(item => (
          <div key={item} className='celestia-card p-4'>
            <Skeleton width='35%' />
            <Skeleton width='70%' />
            <Skeleton count={2} />
          </div>
        ))}
      </section>
    </div>
    <span className='sr-only'>Loading community</span>
  </ContentWithSidebar>
);

const CommunitySidebarSkeleton = () => (
  <div className='celestia-card space-y-3 p-4' aria-hidden='true'>
    <Skeleton width={144} />
    <Skeleton count={3} />
    <Skeleton className='mt-4' height={36} />
    <Skeleton height={36} />
    <Skeleton height={36} />
  </div>
);

export default CommunityLoading;
