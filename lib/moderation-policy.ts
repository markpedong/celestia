export const canModerate = (ownerID: string | null, actorID: string, role: string | null | undefined) =>
  ownerID === actorID || role === 'moderator';

export const validModerationTarget = (action: string, targetType: string) =>
  targetType === 'user'
    ? action === 'ban' || action === 'unban'
    : targetType === 'comment'
      ? action === 'remove' || action === 'restore'
      : targetType === 'post' && ['remove', 'restore', 'lock', 'unlock', 'pin', 'unpin'].includes(action);
