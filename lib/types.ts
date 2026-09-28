import type { LucideIcon } from 'lucide-react';
import type { ComponentProps, Dispatch, ReactNode, SetStateAction } from 'react';
import { Input } from '@/components/ui/input';
import type { CommentModel, CommunityModel, PostModel, UsersModel } from '@/lib/generated/prisma/models';

export type ApiResponse<TResponse = null> = {
  message: string;
  success: boolean;
  data: TResponse | null;
};

export type WithChildren<T extends object = Record<never, never>> = T & {
  children: ReactNode;
};

export type WithOptionalChildren<T extends object = Record<never, never>> = T & {
  children?: ReactNode;
};

export type WithClassName<T extends object = Record<never, never>> = T & {
  className?: string;
};

export type ErrorFormState<T extends object = Record<never, never>> = (T & {
  error?: string;
}) | null;

export type User = UsersModel;

export type Tag = Pick<CommunityModel, 'slug' | 'label' | 'hashColor' | 'avatarUrl'>;

export type Community = Pick<CommunityModel, 'slug' | 'label' | 'description' | 'hashColor' | 'avatarUrl' | 'coverUrl' | 'rules' | 'visibility'> & {
  createdByID?: string;
  createdAt?: string;
};

export type Post = Omit<PostModel, 'createdAt' | 'moderatorRemovedAt' | 'lockedAt' | 'pinnedAt'> & {
  tagSlugs: string[];
  createdAt: string;
  lockedAt: string | null;
  pinnedAt: string | null;
  commentCount: number;
};

export type Comment = Omit<CommentModel, 'createdAt' | 'editedAt' | 'deletedAt' | 'moderatorRemovedAt'> & {
  createdAt: string;
  editedAt: string | null;
  deletedAt: string | null;
};

export type ChatConversationType = 'community' | 'direct';

export type ChatParticipant = {
  user: User;
  lastReadAt: string | null;
};

export type ChatMessage = {
  id: string;
  conversationID: string;
  authorID: string;
  body: string;
  createdAt: string;
  deletedAt: string | null;
  author: User;
};

export type ChatConversation = {
  id: string;
  type: ChatConversationType;
  communitySlug: string | null;
  directKey: string | null;
  label: string;
  createdAt: string;
  updatedAt: string;
  community: Tag | null;
  participants: ChatParticipant[];
  lastMessage: ChatMessage | null;
  unreadCount: number;
};

export type ChatMessagesPage = {
  messages: ChatMessage[];
  nextCursor: string | null;
};

export type FeedSort = 'hot' | 'new' | 'top' | 'rising' | 'controversial';
export type FeedTimeRange = 'hour' | 'day' | 'week' | 'month' | 'year' | 'all';

export type VoteTarget = "post" | "comment";

export type SearchPostSuggestion = {
  id: string;
  title: string;
  body: string;
  tagSlugs: string[];
  postType: string;
  sourceUrl: string | null;
  isSpoiler: boolean;
  isNSFW: boolean;
};

export type SearchTagSuggestion = Tag & {
  postCount: number;
};

export type SearchResultUser = Pick<User, 'id' | 'userName' | 'displayName' | 'bio' | 'avatarUrl'>;

export type SearchResultPost = {
  id: string;
  title: string;
  body: string;
  createdAt: string;
  commentCount: number;
  tagSlugs: string[];
  postType: string;
  sourceUrl: string | null;
  isSpoiler: boolean;
  isNSFW: boolean;
  author: SearchResultUser | null;
};

export type SearchResultComment = {
  id: string;
  postID: string;
  postTitle: string;
  body: string;
  createdAt: string;
  author: SearchResultUser | null;
};

export type SearchResultCommunity = Community & {
  postCount: number;
  memberCount: number;
};

export type SearchResultType = 'posts' | 'comments' | 'communities' | 'people';

export type SearchResults = {
  type: SearchResultType;
  total: number;
  page: number;
  pageSize: number;
  posts: SearchResultPost[];
  comments: SearchResultComment[];
  communities: SearchResultCommunity[];
  people: SearchResultUser[];
};

export type CommunityStats = {
  postCount: number;
  memberCount: number;
  commentCount: number;
};

export type CommunityMember = User & {
  joinedAt: string;
  role: string;
};

export type UserStats = {
  postCount: number;
  commentCount: number;
  karma: number;
  commentKarma: number;
};

export type UserCommentActivity = {
  id: string;
  postID: string;
  postTitle: string;
  body: string;
  createdAt: string;
};

export type VoteValue = -1 | 0 | 1;

export type VoteActionValue = -1 | 1;

export type ContentActionKind = 'saved' | 'hidden' | 'followed' | 'muted';
export type ContentActionTarget = 'post' | 'comment' | 'user' | 'community';

export type ContentActionState = {
  active: boolean;
};

export type Notification = {
  id: string;
  userID: string;
  actorID: string | null;
  type: 'comment' | 'reply' | 'follow' | 'moderator' | 'community_invite';
  message: string;
  href: string;
  readAt: string | null;
  createdAt: string;
};

export type ModerationReport = {
  id: string;
  reporterID: string;
  targetType: 'post' | 'comment' | 'user';
  targetID: string;
  communitySlug: string | null;
  reason: string;
  status: 'pending' | 'approved' | 'dismissed';
  reviewedByID: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type TrendingItem = {
  rank: number;
  title: string;
  postCount: string;
};

export type TagPostCount = {
  tag: Tag;
  count: number;
};

export type FeedPostRow = {
  post: Post;
  score: number;
  userVote: VoteValue;
};

export type CommunityFeed = {
  rows: FeedPostRow[];
  authors: User[];
  authorStats: [string, UserStats][];
  tags: Tag[];
};

export type EnrichedCommentNode = {
  id: string;
  postID: string;
  parentID: string | null;
  body: string;
  createdAt: string;
  editedAt: string | null;
  deletedAt: string | null;
  authorID: string;
  author: User;
  score: number;
  userVote: VoteValue;
  isPending?: boolean;
  children: EnrichedCommentNode[];
};

export type EnrichedCommentRow = Comment & {
  author: User;
  score: number;
  userVote: VoteValue;
};

export type ImageBucket = 'profile-avatars' | 'profile-covers' | 'community-avatars' | 'community-covers' | 'post-images';

export type PostFormState = ErrorFormState;

export type CommentFormState = ErrorFormState<{ ok?: boolean; comment?: Comment }>;

export type CommunityFormState = ErrorFormState;

export type CommunitySettingsFormState = ErrorFormState<{ success?: string }>;

export type ProfileMediaFormState = ErrorFormState<{ success?: string }>;

export type AuthMode = 'sign-in' | 'sign-up';

export type AuthMethodsProps = {
  mode: AuthMode;
};

export type FeedSortTabsProps = {
  current: FeedSort;
  tag: string;
  query: string;
  basePath?: string;
  hotPath?: string;
  timeRange?: FeedTimeRange;
};

export type PostCardProps = {
  post: Post;
  author?: User;
  authorStats: UserStats;
  tagsBySlug: Map<string, Tag>;
  score: number;
  userVote: VoteValue;
  isSignedIn: boolean;
};

export type PostListProps = {
  rows: FeedPostRow[];
  authorsByID: Map<string, User>;
  authorStatsByID: Map<string, UserStats>;
  tagsBySlug: Map<string, Tag>;
  isSignedIn: boolean;
};

export type PostMetaProps = WithClassName<{
  author?: User;
  authorStats?: UserStats;
  post: Pick<Post, 'createdAt' | 'tagSlugs'>;
  tagsBySlug: Map<string, Tag>;
  compact?: boolean;
  afterTag?: ReactNode;
}>;

export type VoteButtonsProps = {
  target: VoteTarget;
  targetID: string;
  score: number;
  userVote: VoteValue;
  isSignedIn: boolean;
};

export type ContentWithSidebarProps = WithChildren<WithClassName<{
  sidebar: ReactNode;
  contentClassName?: string;
  sidebarClassName?: string;
}>>;

export type LeftTagsProps = {
  tags: TagPostCount[];
  emptyMessage?: string;
};

export type NavbarProps = {
  trending: TrendingItem[];
  communities: SearchTagSuggestion[];
};

export type SearchSuggestionsResponse = {
  posts: SearchPostSuggestion[];
  tags: SearchTagSuggestion[];
};

export type SearchBoxProps = {
  trending: TrendingItem[];
  communities: SearchTagSuggestion[];
};

export type SearchSectionProps = {
  title: string;
  children: ReactNode;
};

export type RightTrendingProps = {
  items: TrendingItem[];
  communities: SearchTagSuggestion[];
};

export type CommentComposerProps = {
  postID: string;
  user: User;
  parentID?: string | null;
  placeholder?: string;
  compact?: boolean;
};

export type PendingCommentInput = {
  postID: string;
  parentID: string | null;
  body: string;
  author: User;
};

export type CommentSubmitResult = CommentFormState;

export type CommentSubmissionContextValue = {
  submitComment: (pendingComment: PendingCommentInput) => Promise<CommentSubmitResult>;
  pending: boolean;
};

export type CommentNodeProps = {
  node: EnrichedCommentNode;
  postAuthorID: string;
  sessionUser: User | null;
  communitySlug: string;
  activeReplyID: string | null;
  onReplyChangeAction: (commentID: string | null) => void;
};

export type CommentThreadProps = {
  tree: EnrichedCommentNode[];
  postAuthorID: string;
  sessionUser: User | null;
  communitySlug: string;
  children: ReactNode;
};

export type ImageUploadFieldProps = {
  initialImageUrls?: string[];
  name?: string;
  multiple?: boolean;
  onUploadingChange?: (uploading: boolean) => void;
};

export type SubmitPostFormProps = {
  communities: Community[];
  defaultCommunitySlug?: string;
};

export type EditPostFormProps = {
  post: Post;
};

export type ProfileActivityTab = 'overview' | 'posts' | 'comments' | 'upvoted' | 'downvoted';

export type ProfileActivityTabsProps = {
  children: React.ReactNode[];
};

export type EmptyStateProps = WithOptionalChildren<WithClassName<{
  icon: LucideIcon;
  title: string;
  description: string;
}>>;

export type StatItem = {
  label: string;
  value: string;
};

export type StatGridProps = WithClassName<{
  stats: StatItem[];
}>;

export type UserAvatarProps = {
  user: User;
  size?: 'sm' | 'default' | 'lg';
  className?: string;
};

export type SearchParams = Record<string, string | string[] | undefined>;

export type RouteProps<T extends Record<string, string>> = {
  params: Promise<T>;
};

export type SearchParamsProps<T extends SearchParams = SearchParams> = {
  searchParams: Promise<T>;
};

export type MainLayoutProps = WithChildren;

export type RootLayoutProps = Readonly<MainLayoutProps>;

export type HomePageProps = SearchParamsProps;

export type PostPageProps = RouteProps<{ id: string }>;

export type CommunityPageProps = RouteProps<{ slug: string }> & SearchParamsProps;

export type CommunitySettingsPageProps = RouteProps<{ slug: string }>;

export type UserPageProps = RouteProps<{ username: string }> & SearchParamsProps<{ tab?: string | string[] }>;

export type AuthPageProps = RouteProps<{ pathname: string }>;

export type SubmitPageProps = SearchParamsProps<{ community?: string | string[] }>;

export type CommentsListProps = {
  comments: UserCommentActivity[];
  title: string;
};

type SharedFormFieldProps = {
  name?: string;
  id?: string;
  htmlFor?: string;
  label: React.ReactNode;
  children?: React.ReactNode;
  wrapperClassName?: string;
  labelClassName?: string;
  error?: string;
  hint?: React.ReactNode;
};

export type FormFieldProps =
  | (Omit<React.ComponentProps<'input'>, 'id' | 'name'> &
    SharedFormFieldProps & {
      as?: 'input';
    })
  | (Omit<React.ComponentProps<'textarea'>, 'id' | 'name' | 'type'> &
    SharedFormFieldProps & {
      as: 'textarea';
    });


export type PasswordFieldProps = Omit<ComponentProps<typeof Input>, 'type'> & Pick<FormFieldProps, 'error' | 'label' | 'labelClassName'>;

export type PasswordRecoveryValues = {
  email: string;
  password: string;
  confirmPassword: string;
};

export type ChangePasswordValues = { currentPassword: string; newPassword: string; confirmPassword: string };


export type SensitiveSetting = 'email' | 'phone' | 'gender' | 'location' | 'passkey' | 'mfa' | 'backupCodes';
export type EditableSetting = 'email' | 'phone' | 'gender' | 'location';

export type AccountDialog =
  | { type: 'verify'; setting: SensitiveSetting }
  | { type: 'edit'; setting: EditableSetting; token: string }
  | { type: 'changePassword' }
  | { type: 'setPassword' }
  | { type: 'mfa' }
  | { type: 'backupCodes' }
  | { type: 'deleteAccount' }
  | null;

export type MediaKind = 'avatar' | 'banner';

export type TChangeProfile = {
  open: boolean;
  setActiveEditor: Dispatch<SetStateAction<MediaKind | 'displayName' | 'bio' | null>>;
};
