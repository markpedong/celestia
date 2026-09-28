import type { FC } from 'react';
import Link from 'next/link';
import { ActiveNowDynamic } from '@/components/dynamic-import';
import type { RightTrendingProps } from '@/lib/types';
import classNames from 'classnames';
import Image from 'next/image';
import styles from './right-trending.module.scss';

export const RightTrending: FC<RightTrendingProps> = ({ items, communities }) => {
  return (
    <div className={styles.root}>
      <section className={styles.section} aria-labelledby='trending-posts-heading'>
        <h2 id='trending-posts-heading' className={styles.heading}>Trending posts</h2>
        <div className={styles.list}>
          {items.map(item => (
            <Link
              key={item.rank}
              href={`/?q=${encodeURIComponent(item.title)}`}
              className={classNames('celestia-hover-surface', styles.postLink)}
            >
              <span className={styles.rank} aria-label={`Rank ${item.rank}`}>{item.rank}</span>
              <span className={styles.postBody}>
                <span className={styles.postTitle}>{item.title}</span>
                <span className={styles.postCount}>{item.postCount} posts</span>
              </span>
            </Link>
          ))}
          <Link href='/explore' className={styles.viewAll}>View all</Link>
        </div>
      </section>

      <ActiveNowDynamic />

      <section className={styles.section} aria-labelledby='top-communities-heading'>
        <h2 id='top-communities-heading' className={styles.heading}>Top communities</h2>
        <div className={styles.communityList}>
          {communities.slice(0, 3).map(community => (
            <Link
              key={community.slug}
              href={`/r/${encodeURIComponent(community.slug)}`}
              className={classNames('celestia-hover-surface', styles.communityLink)}
            >
              <span className={styles.avatar}>
                {community.avatarUrl ? (
                  <Image
                    src={community.avatarUrl}
                    width={32}
                    height={32}
                    className={styles.avatarImage}
                    alt=''
                  />
                ) : (
                  <span style={{ color: community.hashColor }} aria-hidden>{community.label[0]}</span>
                )}
              </span>
              <span className={styles.communityBody}>
                <span className={styles.communitySlug}>r/{community.slug}</span>
                <span className={styles.communityCount}>{community.postCount} posts</span>
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
};
