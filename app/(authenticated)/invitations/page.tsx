import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { CommunityInvitationsInbox } from '@/components/community/community-invitations-inbox';

export const dynamic = 'force-dynamic';

const Page = async () => {
  const user = await getSessionUser();
  if (!user) redirect('/auth/sign-in');
  const rows = await prisma.communityInvite.findMany({ where: { userID: user.id }, orderBy: { createdAt: 'desc' }, take: 100,
    include: { community: { select: { label: true } } },
  });
  return <main className='mx-auto max-w-3xl space-y-5 p-4 md:p-8'>
    <h1 className='text-2xl font-semibold'>Community invitations</h1>
    <CommunityInvitationsInbox invites={rows.map(row => ({ communitySlug: row.communitySlug, label: row.community.label, status: row.status, expiresAt: row.expiresAt.toISOString() }))} />
  </main>;
};

export default Page;
