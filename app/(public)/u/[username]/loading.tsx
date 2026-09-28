import { ContentWithSidebar } from '@/components/layout/content-with-sidebar';
import Skeleton from 'react-loading-skeleton';

const UserProfileLoading = () => (
  <ContentWithSidebar sidebar={<ProfileSidebarSkeleton />}>
    <div role='status' aria-live='polite' aria-busy='true'>
      <section className='celestia-card mb-5 overflow-hidden'>
        <Skeleton height={144} borderRadius={0} />
        <div className='flex min-w-0 flex-col gap-4 p-4 sm:flex-row sm:items-start sm:p-6'>
          <div className='size-16 shrink-0 overflow-hidden rounded-xl sm:size-20'>
            <Skeleton height='100%' />
          </div>
          <div className='min-w-0 flex-1'>
            <Skeleton width='52%' height={30} />
            <Skeleton className='mt-2' width={120} />
            <Skeleton className='mt-4' width='82%' />
            <Skeleton width='64%' />
          </div>
        </div>
        <div className='border-t border-border px-4 py-3 sm:px-6'>
          <div className='grid grid-cols-3 divide-x divide-border'>
            {[0, 1, 2].map(item => <Skeleton key={item} height={32} className='mx-2' />)}
          </div>
        </div>
      </section>

      <nav className='mb-4 flex min-h-11 border-b border-border' aria-hidden='true'>
        {[96, 64, 88, 84, 104].map(width => (
          <div key={width} className='flex min-h-11 items-center px-3 sm:px-4'>
            <Skeleton width={width} height={16} />
          </div>
        ))}
      </nav>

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
    <span className='sr-only'>Loading profile</span>
  </ContentWithSidebar>
);

const ProfileSidebarSkeleton = () => (
  <div className='celestia-card space-y-4 p-4' aria-hidden='true'>
    <Skeleton width={144} />
    <Skeleton width={96} height={14} />
    <Skeleton height={40} />
    <Skeleton className='mt-4' width='100%' height={32} />
    <Skeleton width='100%' height={32} />
    <Skeleton width='100%' height={32} />
    <Skeleton className='mt-4' width={144} />
    <Skeleton count={3} />
  </div>
);

export default UserProfileLoading;
