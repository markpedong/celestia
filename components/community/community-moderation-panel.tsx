'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';

type Member = { id: string; userName: string; role: string };
type Action = { id: string; action: string; targetType: string; targetID: string; reason: string; createdAt: string };
type JoinRequest = { userID: string; userName: string };
type Invite = { userID: string; userName: string; status: string; expiresAt: string };

export const CommunityModerationPanel = ({ slug, rules, visibility, members, actions, joinRequests, invites, isOwner }: {
  slug: string; rules: string[]; visibility: string; members: Member[]; actions: Action[]; joinRequests: JoinRequest[]; invites: Invite[]; isOwner: boolean;
}) => {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [draftRules, setDraftRules] = useState(rules.join('\n'));
  const [draftVisibility, setDraftVisibility] = useState(visibility);
  const [inviteUserName, setInviteUserName] = useState('');
  const [targetID, setTargetID] = useState('');
  const [reason, setReason] = useState('');
  const [targetType, setTargetType] = useState<'post' | 'comment' | 'user'>('post');
  const [action, setAction] = useState('remove');
  const send = async (url: string, method: string, body: object) => {
    setBusy(true);
    try {
      const response = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const result = await response.json() as { success: boolean; message?: string };
      if (!response.ok || !result.success) throw new Error(result.message || 'Update failed.');
      toast.success('Community updated.');
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Update failed.');
    } finally {
      setBusy(false);
    }
  };

  return <div className='space-y-6'>
    {isOwner ? <section className='space-y-3 rounded border border-border p-4'>
      <h2 className='font-semibold'>Membership</h2>
      <p className='text-sm text-muted-foreground'>Restricted communities require approval to join and read. Private communities also stay out of public discovery.</p>
      <select aria-label='Membership policy' value={draftVisibility} onChange={event => setDraftVisibility(event.target.value)} className='rounded border border-border bg-background p-2 text-sm'>
        <option value='public'>Public · anyone can join and read</option><option value='restricted'>Restricted · request approval to join and read</option><option value='private'>Private · invitation required and hidden from discovery</option>
      </select>
      <Button disabled={busy} onClick={() => void send('/api/community', 'PATCH', { slug, visibility: draftVisibility })}>Save membership policy</Button>
    </section> : null}

    {isOwner ? <section className='space-y-3 rounded border border-border p-4'>
      <h2 className='font-semibold'>Community rules</h2>
      <p className='text-sm text-muted-foreground'>One rule per line, up to 15. Members must accept them before posting.</p>
      <textarea aria-label='Community rules' className='w-full rounded border border-border bg-background p-3 text-sm' rows={5} value={draftRules} onChange={event => setDraftRules(event.target.value)} />
      <Button disabled={busy} onClick={() => void send('/api/community', 'PATCH', { slug, rules: draftRules.split('\n').map(rule => rule.trim()).filter(Boolean) })}>Save rules</Button>
    </section> : null}

    <section className='space-y-3 rounded border border-border p-4'>
      <h2 className='font-semibold'>Pending join requests</h2>
      {joinRequests.length ? joinRequests.map(item => <div key={item.userID} className='flex flex-wrap items-center justify-between gap-2 text-sm'>
        <span>{item.userName}</span>
        <span className='flex gap-2'>
          <Button size='sm' disabled={busy} onClick={() => void send('/api/community/join-requests', 'PATCH', { communitySlug: slug, userID: item.userID, status: 'approved' })}>Approve</Button>
          <Button size='sm' variant='outline' disabled={busy} onClick={() => void send('/api/community/join-requests', 'PATCH', { communitySlug: slug, userID: item.userID, status: 'denied' })}>Deny</Button>
        </span>
      </div>) : <p className='text-sm text-muted-foreground'>No requests pending.</p>}
    </section>

    <section className='space-y-3 rounded border border-border p-4'>
      <h2 className='font-semibold'>Invitations</h2>
      <p className='text-sm text-muted-foreground'>Invite an existing user by username. Invitations expire after seven days.</p>
      <div className='flex flex-wrap gap-2'>
        <input aria-label='Username to invite' placeholder='Username' value={inviteUserName} onChange={event => setInviteUserName(event.target.value)} className='min-w-48 flex-1 rounded border border-border bg-background p-2 text-sm' />
        <Button disabled={busy || !inviteUserName.trim()} onClick={() => void send('/api/community/invitations', 'POST', { communitySlug: slug, userName: inviteUserName.trim() })}>Send invitation</Button>
      </div>
      {invites.map(invite => <div key={invite.userID} className='flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2 text-sm'>
        <span>{invite.userName} · {invite.status === 'pending' && new Date(invite.expiresAt) <= new Date() ? 'expired' : invite.status}</span>
        {invite.status === 'pending' && new Date(invite.expiresAt) > new Date() ? <Button size='sm' variant='outline' disabled={busy} onClick={() => void send('/api/community/invitations', 'PATCH', { action: 'revoke', communitySlug: slug, userID: invite.userID })}>Revoke</Button> : null}
      </div>)}
    </section>

    {isOwner ? <section className='space-y-3 rounded border border-border p-4'>
      <h2 className='font-semibold'>Moderator roles</h2>
      {members.map(member => <div key={member.id} className='flex items-center justify-between gap-3 text-sm'>
        <span>{member.userName} · {member.role}</span>
        {member.role !== 'owner' ? <Button size='sm' variant='outline' disabled={busy} onClick={() => void send('/api/community/moderators', 'PATCH', { communitySlug: slug, userID: member.id, role: member.role === 'moderator' ? 'member' : 'moderator' })}>
          {member.role === 'moderator' ? 'Remove moderator' : 'Make moderator'}
        </Button> : null}
      </div>)}
    </section> : null}

    <section className='space-y-3 rounded border border-border p-4'>
      <h2 className='font-semibold'>Moderation action</h2>
      <div className='flex flex-wrap gap-2'>
        <select aria-label='Target type' value={targetType} onChange={event => { setTargetType(event.target.value as typeof targetType); setAction(event.target.value === 'user' ? 'ban' : 'remove'); }} className='rounded border border-border bg-background p-2 text-sm'>
          <option value='post'>Post</option><option value='comment'>Comment</option><option value='user'>User</option>
        </select>
        <select aria-label='Action' value={action} onChange={event => setAction(event.target.value)} className='rounded border border-border bg-background p-2 text-sm'>
          {(targetType === 'user' ? ['ban', 'unban'] : targetType === 'comment' ? ['remove', 'restore'] : ['remove', 'restore', 'lock', 'unlock', 'pin', 'unpin']).map(value => <option key={value}>{value}</option>)}
        </select>
      </div>
      <input aria-label='Target ID' placeholder='Target ID' value={targetID} onChange={event => setTargetID(event.target.value)} className='w-full rounded border border-border bg-background p-2 text-sm' />
      <input aria-label='Reason' placeholder='Reason' value={reason} onChange={event => setReason(event.target.value)} className='w-full rounded border border-border bg-background p-2 text-sm' />
      <Button disabled={busy || !targetID.trim() || !reason.trim()} onClick={() => void send('/api/community/moderation', 'POST', { communitySlug: slug, action, targetType, targetID: targetID.trim(), reason: reason.trim() })}>Apply action</Button>
    </section>

    <section className='space-y-2 rounded border border-border p-4'>
      <h2 className='font-semibold'>Moderation log</h2>
      {actions.length ? actions.map(item => <div key={item.id} className='border-t border-border py-2 text-sm'>
        <strong>{item.action}</strong> {item.targetType} {item.targetID} · {item.reason} · {new Date(item.createdAt).toLocaleString()}
      </div>) : <p className='text-sm text-muted-foreground'>No actions yet.</p>}
    </section>
  </div>;
};
