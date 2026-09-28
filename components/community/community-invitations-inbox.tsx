'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';

type Invite = { communitySlug: string; label: string; status: string; expiresAt: string };

export const CommunityInvitationsInbox = ({ invites }: { invites: Invite[] }) => {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const respond = async (communitySlug: string, action: 'accept' | 'decline') => {
    setBusy(communitySlug);
    try {
      const response = await fetch('/api/community/invitations', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ communitySlug, action }) });
      const result = await response.json() as { success: boolean; message?: string };
      if (!response.ok || !result.success) throw new Error(result.message || 'Could not update invitation.');
      toast.success(action === 'accept' ? `Joined r/${communitySlug}.` : 'Invitation declined.');
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not update invitation.');
    } finally {
      setBusy(null);
    }
  };

  return <div className='space-y-3'>
    {invites.length ? invites.map(invite => {
      const active = invite.status === 'pending' && new Date(invite.expiresAt) > new Date();
      return <div key={invite.communitySlug} className='celestia-card flex flex-wrap items-center justify-between gap-3 p-4'>
        <div><p className='font-semibold'>r/{invite.communitySlug} · {invite.label}</p><p className='text-sm text-muted-foreground'>{active ? `Expires ${new Date(invite.expiresAt).toLocaleString()}` : invite.status === 'pending' ? 'Expired' : invite.status}</p></div>
        {active ? <div className='flex gap-2'><Button disabled={busy !== null} onClick={() => void respond(invite.communitySlug, 'accept')}>Accept</Button><Button variant='outline' disabled={busy !== null} onClick={() => void respond(invite.communitySlug, 'decline')}>Decline</Button></div> : null}
      </div>;
    }) : <p className='text-muted-foreground'>No community invitations yet.</p>}
  </div>;
};
