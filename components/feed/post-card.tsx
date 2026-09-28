import type { FC } from 'react';
import type { PostCardProps } from '@/lib/types';
import { MessageSquare } from 'lucide-react';
import classNames from 'classnames';
import Link from 'next/link';
import VoteButtons from './vote-buttons';
import { PostMeta } from './post-meta';
import { PostContent } from '../post/post-content';
import styles from './post-card.module.scss';
import { ShareButton } from '@/components/ui/share-button';

const PostCard: FC<PostCardProps> = ({ post, author, authorStats, tagsBySlug, score, userVote, isSignedIn }) => {

  return (
    <article className={classNames('celestia-card celestia-card-hover', styles.card)}>
      <div className={classNames('celestia-vote-rail', styles.voteRail)}>
        <VoteButtons target='post' targetID={post.id} score={score} userVote={userVote} isSignedIn={isSignedIn} />
      </div>
      <div className={styles.body}>
        <PostMeta
          author={author}
          authorStats={authorStats}
          post={post}
          tagsBySlug={tagsBySlug}
          compact
          className={styles.meta}
        />
        <Link href={`/post/${post.id}`} className={styles.link}>
          <h2 className={styles.title}>
            {post.title}
          </h2>
        </Link>
        <PostContent post={post} compact />
        <div className={styles.actions}>
          <Link
            href={`/post/${post.id}`}
            className={classNames('celestia-hover-surface', styles.action)}
          >
            <MessageSquare className='size-3.5' />
            {post.commentCount} comments
          </Link>
          <ShareButton
            path={`/post/${post.id}`}
            title={post.title}
            className={classNames('celestia-hover-surface', styles.action)}
          />
        </div>
      </div>
    </article>
  );
};

export default PostCard;
