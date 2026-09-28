import VoteButtons from '@/components/feed/vote-buttons';
import { ClientCommunityJoinButton } from '@/components/auth/client-community-join-button';
import { ClientCommentComposerGate } from '@/components/auth/client-comment-composer-gate';
import { ClientPostControls } from '@/components/auth/client-post-controls';
import { PostMeta } from '@/components/feed/post-meta';
import CommentThread from '@/components/post/comment-thread';
import { Separator } from '@/components/ui/separator';
import type { PostPageProps } from '@/lib/types';
import { getCommentTree } from '@/lib/db/comment.queries';
import { listCommunity } from '@/lib/db/community.queries';
import { getPostByID, listPostIDs } from '@/lib/db/post.queries';
import { getUserByID } from '@/lib/db/user.queries';
import { getPostScore, getUserVote } from '@/lib/db/vote.queries';
import { getSessionUser } from '@/lib/auth';
import { MessageSquare } from 'lucide-react';
import { notFound } from 'next/navigation';
import { PostContent } from '@/components/post/post-content';
import type { Metadata } from 'next';
import { defaultOgImage, truncateDescription } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export const generateStaticParams = async () => {
  const ids = await listPostIDs();
  return ids.map(id => ({ id }));
};

export const generateMetadata = async ({ params }: PostPageProps): Promise<Metadata> => {
  const { id } = await params;
  const post = await getPostByID(id, (await getSessionUser())?.id);

  if (!post) {
    return {
      title: 'Post Not Found',
    };
  }

  const title = post.title;
  const description = post.isSpoiler || post.isNSFW ? 'Sensitive community post on Celestia.' : truncateDescription(post.body || `Join the discussion on Celestia: ${post.title}`);
  const image = post.isSpoiler || post.isNSFW ? defaultOgImage : post.imageUrls[0] || defaultOgImage;

  return {
    title,
    description,
    alternates: {
      canonical: `/post/${post.id}`,
    },
    openGraph: {
      type: 'article',
      title,
      description,
      url: `/post/${post.id}`,
      images: [{ url: image, alt: post.title }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [image],
    },
  };
};

const Page = async ({ params }: PostPageProps) => {
  const { id } = await params;
  const sessionUser = await getSessionUser();
  const post = await getPostByID(id, sessionUser?.id);
  if (!post) return notFound();

  const [author, score, tags] = await Promise.all([
    getUserByID(post.authorID),
    getPostScore(post.id),
    listCommunity(sessionUser?.id),
  ]);

  const communitySlug = post.tagSlugs[0];
  const [commentTree, userVote] = await Promise.all([
    getCommentTree(post.id, sessionUser?.id),
    getUserVote(sessionUser?.id, 'post', post.id),
  ]);
  const tagsBySlug = new Map(tags.map(tag => [tag.slug, tag]));

  return (
    <div className='mx-auto max-w-3xl'>
      <article className='celestia-card overflow-hidden'>
        <div className='flex'>
          <div className='celestia-vote-rail flex w-12 shrink-0 flex-col items-center justify-start border-r border-border/70 px-2 py-5 sm:py-6'>
            <VoteButtons target='post' targetID={post.id} score={score} userVote={userVote} isSignedIn={Boolean(sessionUser)} />
          </div>
          <div className='min-w-0 flex-1 p-4 sm:p-5 md:p-7'>
            <PostMeta
              author={author ?? undefined}
              post={post}
              tagsBySlug={tagsBySlug}
              className='mb-4'
              afterTag={communitySlug ? <ClientCommunityJoinButton communitySlug={communitySlug} /> : null}
            />
            <h1 className='text-balance text-2xl font-semibold leading-tight tracking-tight text-foreground md:text-3xl'>{post.title}</h1>
            <div className='mt-6 max-w-[68ch]'><PostContent post={post} /></div>
            <Separator className='my-6' />
            <div className='flex flex-wrap items-center justify-between gap-3'>
              <span className='inline-flex min-h-10 items-center gap-2 rounded-lg px-2.5 text-sm text-muted-foreground'>
                <MessageSquare className='size-4' aria-hidden='true' />
                <span>{post.commentCount} comments</span>
              </span>
              <ClientPostControls postID={post.id} authorID={post.authorID} />
            </div>
          </div>
        </div>
      </article>

      <section className='celestia-card mt-5 mb-5 p-4 sm:p-5 md:p-7' aria-labelledby='comments-heading'>
        <h2 id='comments-heading' className='mb-5 text-lg font-semibold tracking-tight'>
          {post.commentCount} {post.commentCount === 1 ? 'Comment' : 'Comments'}
        </h2>
        <CommentThread tree={commentTree} postAuthorID={post.authorID} sessionUser={sessionUser} communitySlug={communitySlug}>
          <ClientCommentComposerGate postID={post.id} communitySlug={communitySlug} />
        </CommentThread>
      </section>
    </div>
  );
};

export default Page;
