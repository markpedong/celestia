import Skeleton from 'react-loading-skeleton';

const CommunitySettingsLoading = () => (
  <section className='mx-auto w-full max-w-7xl px-4 py-6 md:py-10'>
    <div role='status' aria-live='polite' aria-busy='true'>
      <div className='mb-6'>
        <Skeleton width={136} height={20} />
      </div>
      <div className='grid min-w-0 gap-6 2xl:grid-cols-[minmax(0,1fr)_18rem]'>
        <div className='min-w-0'>
          <section className='celestia-card mb-6 overflow-hidden'>
            <Skeleton height={144} borderRadius={0} />
            <div className='flex items-start gap-4 p-4 sm:p-6'>
              <div className='size-14 shrink-0 overflow-hidden rounded-xl sm:size-16'>
                <Skeleton height='100%' />
              </div>
              <div className='min-w-0 flex-1'>
                <Skeleton width={112} height={12} />
                <Skeleton className='mt-2' width='48%' height={30} />
              </div>
            </div>
            <div className='border-t border-border px-4 py-3 sm:px-6'>
              <Skeleton width='72%' />
            </div>
          </section>

          <nav className='mb-5 flex min-h-12 gap-2 overflow-hidden border-b border-border' aria-hidden='true'>
            {[92, 82, 76, 88, 72].map(width => (
              <div key={width} className='flex min-h-12 items-center px-3'>
                <Skeleton width={width} height={16} />
              </div>
            ))}
          </nav>

          <section className='celestia-card p-5'>
            <Skeleton width='30%' />
            <Skeleton width='65%' />
            <div className='mt-5 grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]'>
              <Skeleton height={160} />
              <div className='space-y-3'>
                <Skeleton height={52} />
                <Skeleton height={52} />
                <Skeleton height={52} />
              </div>
            </div>
          </section>
        </div>

        <aside className='hidden min-w-0 2xl:block'>
          <div className='space-y-4'>
            <section className='celestia-card p-4'>
              <Skeleton count={4} />
            </section>
            <section className='celestia-card p-4'>
              <Skeleton count={5} />
            </section>
          </div>
        </aside>
      </div>
    </div>
    <span className='sr-only'>Loading community settings</span>
  </section>
);

export default CommunitySettingsLoading;
