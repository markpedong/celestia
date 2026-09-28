'use client';

import { useState } from 'react';
import type { Post } from '@/lib/types';
import PostImageGallery from './post-image-gallery';
import { normalizeSourceUrl } from '@/lib/source-url';

export const PostContent = ({ post, compact = false }: { post: Post; compact?: boolean }) => {
  const [revealed, setRevealed] = useState(false);
  const sensitive = post.isSpoiler || post.isNSFW;
  const hidden = sensitive && !revealed;
  const safeSourceUrl = post.sourceUrl ? normalizeSourceUrl(post.sourceUrl) : null;
  const domain = safeSourceUrl ? new URL(safeSourceUrl).hostname : null;
  return <div className='space-y-3'>
    <div className='flex flex-wrap gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground'>
      <span>{post.postType === 'link' ? 'Link' : 'Discussion'}</span>
      {post.isSpoiler ? <span>Spoiler</span> : null}
      {post.isNSFW ? <span>NSFW</span> : null}
    </div>
    {hidden ? <button type='button' onClick={() => setRevealed(true)} className='rounded border border-border px-3 py-2 text-sm'>Reveal {post.isNSFW ? 'NSFW' : 'spoiler'} content</button> : <>
      {safeSourceUrl ? <a href={safeSourceUrl} target='_blank' rel='noopener noreferrer nofollow' className='block break-all text-sm text-primary underline'>Source: {domain}</a> : null}
      {post.body ? <p className={compact ? 'line-clamp-3 whitespace-pre-wrap break-words text-sm text-muted-foreground' : 'whitespace-pre-wrap break-words text-[15px] leading-7 text-foreground/85'}>{post.body}</p> : null}
      {post.imageUrls.length > 0 ? <PostImageGallery images={post.imageUrls} /> : null}
    </>}
  </div>;
};
