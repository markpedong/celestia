'use client';

import type { FC } from 'react';
import { Button } from '@/components/ui/button';
import { Check, Plus, UserMinus } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSession } from '@/hooks/useSession';
import { useCommunityJoin, useGetCommunityMember, useGetProfile } from '@/hooks/useQueries';
import { ContentActionButton } from '@/components/ui/content-action-button';

type CommunityMembershipButtonProps = {
  ownerID: string;
};

const CommunityMembershipButton: FC<CommunityMembershipButtonProps> = ({ ownerID }) => {
  const slug = usePathname().split('/').pop() ?? '';
  const user = useGetProfile().data?.data;
  const session = useSession().session;
  const memberQuery = useGetCommunityMember(slug);
  const isMember = memberQuery.data?.data?.isMember;
  const pending = memberQuery.data?.data?.pending;
  const { mutate, isPending } = useCommunityJoin();

  const resolvedIsOwner = Boolean(ownerID) && user?.id === ownerID;
  const resolvedIsSignedIn = session === undefined ? !!user : Boolean(session);

  if (session === undefined) return null;

  if (!resolvedIsSignedIn) {
    return (
      <Button asChild size='sm' className='celestia-primary-action min-h-10 rounded-lg px-3'>
        <Link href='/auth/sign-in'>Join community</Link>
      </Button>
    );
  }

  const toggleMembership = () => {
    mutate(slug);
  };

  const renderCreatePost = () => (
    <Button asChild size='sm' className='celestia-primary-action min-h-10 rounded-lg px-3'>
      <Link href={`/submit?community=${encodeURIComponent(slug)}`}>
        <Plus /> Create Post
      </Link>
    </Button>
  );

  if (resolvedIsOwner) {
    return (
      <div className='flex flex-wrap items-center gap-2'>
        <Button asChild type='button' variant='outline' size='sm' className='min-h-10 rounded-lg px-3'>
          <Link href={`/settings/communities/${encodeURIComponent(slug)}`}>
            <Check /> Manage
          </Link>
        </Button>

        {renderCreatePost()}
      </div>
    );
  }

  return (
    <div className='flex flex-wrap items-center gap-2'>
      <Button
        type='button'
        variant={isMember ? 'outline' : 'default'}
        size='sm'
        onClick={toggleMembership}
        disabled={pending}
        isLoading={isPending || isMember === undefined || memberQuery.isFetching}
        loadingText={isMember === undefined ? 'Checking…' : 'Saving…'}
        className={isMember ? 'min-h-10 rounded-lg px-3' : 'celestia-primary-action min-h-10 rounded-lg px-3'}
      >
        {isMember ? <Check /> : <Plus />}
        {isMember ? 'Joined' : pending ? 'Request pending' : 'Join or request access'}
        {isMember ? <UserMinus /> : null}
      </Button>

      {isMember && renderCreatePost()}
      <ContentActionButton
        kind='muted'
        targetType='community'
        targetID={slug}
        className='inline-flex min-h-10 items-center gap-2 rounded-lg border border-border px-3 text-sm text-muted-foreground hover:bg-muted'
      />
    </div>
  );
};

export default CommunityMembershipButton;
