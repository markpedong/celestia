'use client';

import { Button } from '@/components/ui/button';
import { ArrowLeft, Home, Star } from 'lucide-react';
import Link from 'next/link';

const NotFound = () => (
  <main id='main-content' tabIndex={-1} className='flex min-h-dvh items-center justify-center px-4 py-10'>
    <section
      className='celestia-card w-full max-w-2xl p-6 sm:p-8'
      aria-labelledby='not-found-title'
    >
      <div className='mb-8 flex items-center gap-3 text-sm font-semibold text-foreground'>
        <span className='celestia-brand-mark size-10 rounded-lg'>
          <Star className='size-5 fill-current' aria-hidden='true' />
        </span>
        Celestia
      </div>

      <p className='mb-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground'>404 · Page not found</p>
      <h1 id='not-found-title' className='text-balance text-3xl font-semibold tracking-tight text-foreground sm:text-4xl'>
        This page isn’t here.
      </h1>
      <p className='mt-4 max-w-xl text-sm leading-7 text-muted-foreground'>
        The page may have moved, been removed, or the address may be incorrect. Head back to the feed or return to the previous page.
      </p>

      <div className='mt-7 flex flex-wrap gap-3'>
        <Button asChild size='lg' className='celestia-primary-action rounded-lg px-4'>
          <Link href='/'>
            <Home className='size-4' aria-hidden='true' />
            Go to home
          </Link>
        </Button>
        <Button type='button' variant='outline' size='lg' className='rounded-lg px-4' onClick={() => window.history.back()}>
          <ArrowLeft className='size-4' aria-hidden='true' />
          Go back
        </Button>
      </div>
    </section>
  </main>
);

export default NotFound;
