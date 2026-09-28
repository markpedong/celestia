import { z } from 'zod';
import { normalizeSourceUrl } from './source-url';
import {
  MAX_COMMENT_LENGTH,
  MAX_COMMUNITY_DESCRIPTION_LENGTH,
  MAX_COMMUNITY_NAME_LENGTH,
  MAX_COMMUNITY_SLUG_LENGTH,
  MAX_POST_BODY_LENGTH,
  MAX_POST_TITLE_LENGTH,
  MIN_COMMUNITY_NAME_LENGTH,
  MIN_COMMUNITY_SLUG_LENGTH,
  MIN_POST_TITLE_LENGTH,
} from '../constants';

const postFields = {
  title: z.string().trim().min(MIN_POST_TITLE_LENGTH, `Title must be at least ${MIN_POST_TITLE_LENGTH} characters.`).max(MAX_POST_TITLE_LENGTH, `Title must be ${MAX_POST_TITLE_LENGTH} characters or fewer.`),
  body: z.string().trim().max(MAX_POST_BODY_LENGTH, `Post body must be ${MAX_POST_BODY_LENGTH.toLocaleString()} characters or fewer.`),
  postType: z.enum(['discussion', 'link']).default('discussion'),
  sourceUrl: z.string().default(''),
  isSpoiler: z.boolean().default(false),
  isNSFW: z.boolean().default(false),
};

const validatePostMetadata = (value: { postType: 'discussion' | 'link'; sourceUrl: string }, context: z.RefinementCtx) => {
  if (value.postType === 'link' && !normalizeSourceUrl(value.sourceUrl)) context.addIssue({ code: 'custom', path: ['sourceUrl'], message: 'Enter a valid http or https link.' });
};

export const postSchema = z.object({
  ...postFields,
  communitySlug: z.string().min(1, 'Choose a community.'),
}).superRefine(validatePostMetadata);

export const editPostSchema = z.object(postFields).superRefine(validatePostMetadata);

export const commentSchema = z.object({
  body: z.string().trim().min(1, 'Comment cannot be empty.').max(MAX_COMMENT_LENGTH, `Comment must be ${MAX_COMMENT_LENGTH.toLocaleString()} characters or fewer.`),
});

const communityFields = {
  label: z.string()
    .trim()
    .min(MIN_COMMUNITY_NAME_LENGTH, `Community name must be at least ${MIN_COMMUNITY_NAME_LENGTH} characters.`)
    .max(MAX_COMMUNITY_NAME_LENGTH, `Community name must be ${MAX_COMMUNITY_NAME_LENGTH} characters or fewer.`),
  description: z.string()
    .trim()
    .max(MAX_COMMUNITY_DESCRIPTION_LENGTH, `Description must be ${MAX_COMMUNITY_DESCRIPTION_LENGTH} characters or fewer.`),
  hashColor: z.string().regex(/^#[0-9a-f]{6}$/i, 'Choose a valid hex color.'),
};

export const createCommunitySchema = z.object({
  ...communityFields,
  slug: z.string().trim().min(MIN_COMMUNITY_SLUG_LENGTH, `Community URL must be at least ${MIN_COMMUNITY_SLUG_LENGTH} characters.`).max(MAX_COMMUNITY_SLUG_LENGTH, `Community URL must be ${MAX_COMMUNITY_SLUG_LENGTH} characters or fewer.`).regex(/^[a-zA-Z0-9 _-]+$/, 'Use letters, numbers, spaces, hyphens, or underscores.'),
  avatar: z.custom<FileList>().optional(),
  cover: z.custom<FileList>().optional(),
});

export const communitySettingsSchema = z.object(communityFields);

export const profileSettingsSchema = z.object({
  userName: z
    .string()
    .trim()
    .min(3, 'Username must be at least 3 characters.')
    .max(28, 'Username must be 28 characters or fewer.')
    .regex(/^[a-z0-9_]+$/, 'Use lowercase letters, numbers, or underscores.'),
  displayName: z.string().trim().max(80, 'Display name must be 80 characters or fewer.'),
  bio: z.string().trim().max(500, 'About must be 500 characters or fewer.'),
});

export const passwordSchema = z.object({
  password: z.string().min(1, 'Enter your password.'),
});

export const setPasswordSchema = z.object({
  newPassword: z.string().min(6, 'Use at least 6 characters.'),
  confirmPassword: z.string(),
}).refine(values => values.newPassword === values.confirmPassword, {
  message: 'Passwords do not match.',
  path: ['confirmPassword'],
});


export const sensitiveSettingSchema = z.object({
  value: z.string().trim(),
});

export const profileDetailsSchema = profileSettingsSchema.pick({ displayName: true, bio: true });

export const profileMediaSchema = z.object({
  avatar: z.custom<FileList>().optional(),
  cover: z.custom<FileList>().optional(),
}).refine(values => values.avatar?.length || values.cover?.length, 'Choose an image to upload.');

export const passwordRecoverySchema = z
  .object({
    email: z.string(),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    confirmPassword: z.string(),
  })
  .refine(data => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const deleteAccountSchema = z.object({
  confirmation: z.literal('DELETE', 'Type DELETE to confirm.'),
});
