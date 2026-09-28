export type InviteStatus = 'pending' | 'accepted' | 'declined' | 'revoked';

export const canIssueInvite = (role: string | null) => role === 'owner' || role === 'moderator';

export const inviteIsActive = (status: InviteStatus, expiresAt: Date, now = new Date()) =>
  status === 'pending' && expiresAt.getTime() > now.getTime();

export const canAcceptInvite = (invite: {
  communitySlug: string;
  userID: string;
  status: InviteStatus;
  expiresAt: Date;
}, communitySlug: string, actorID: string, now = new Date()) =>
  invite.communitySlug === communitySlug && invite.userID === actorID && inviteIsActive(invite.status, invite.expiresAt, now);
