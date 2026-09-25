import { getCloudflareContext } from '@opennextjs/cloudflare';
import { ACCEPTED_IMAGE_TYPES, IMAGE_CACHE_CONTROL, MAX_IMAGE_BYTES, MAX_POST_IMAGES } from '@/constants';
import { HTTP_MESSAGE } from '@/constants/enums';
import { getCurrentUserID } from '@/lib/auth';
import { getUploadErrorMessage } from '@/lib/error-messages';
import { checkRateLimit } from '@/lib/server/rate-limit';
import { createSupabaseAdminClient } from '@/lib/supabase/admin';
import { getPublicFileUrl, parsePublicFileUrl } from '@/lib/storage';
import type { ImageBucket } from '@/lib/types';
import { generateErrorResponse, generateSuccessResponse } from '@/services/request';

const IMAGE_BUCKETS = new Set<ImageBucket>(['profile-avatars', 'profile-covers', 'community-avatars', 'community-covers', 'post-images']);

const validateImage = (value: File) => {
  if (!ACCEPTED_IMAGE_TYPES.has(value.type)) throw new Error('Use a PNG, JPEG, WebP, or GIF image.');
  if (value.size > MAX_IMAGE_BYTES) throw new Error('Images must be 2 MB or smaller.');
};

const optimizeImage = async (value: File) => {
  const { env } = getCloudflareContext();
  const source = new Response(value.stream()).body;
  if (!source) throw new Error('Unable to read image data.');

  const result = await env.IMAGES.input(source)
    .output({ format: 'image/webp', quality: 80, anim: value.type === 'image/gif' });

  return result.response().arrayBuffer();
};

const getImageBucket = (value: FormDataEntryValue | null): ImageBucket => {
  if (typeof value !== 'string' || !IMAGE_BUCKETS.has(value as ImageBucket)) throw new Error('Invalid image bucket.');
  return value as ImageBucket;
};

const uploadImages = async (values: FormDataEntryValue[], bucket: ImageBucket, userID: string) => {
  const files = values.filter((value): value is File => value instanceof File && value.size > 0);
  const maxImages = bucket === 'post-images' ? MAX_POST_IMAGES : 1;
  if (files.length > maxImages) throw new Error(`Upload up to ${maxImages} image${maxImages === 1 ? '' : 's'}.`);
  files.forEach(validateImage);

  const supabase = createSupabaseAdminClient();
  return Promise.all(files.map(async file => {
    const path = `${userID}/${crypto.randomUUID()}.webp`;
    const { error } = await supabase.storage.from(bucket).upload(path, await optimizeImage(file), {
      cacheControl: IMAGE_CACHE_CONTROL,
      contentType: 'image/webp',
      upsert: false,
    });
    if (error) throw new Error(error.message);
    return getPublicFileUrl(bucket, path);
  }));
};

const removeImages = async (imageUrls: unknown, bucket: ImageBucket, userID: string) => {
  if (!Array.isArray(imageUrls)) throw new Error('Choose images to remove.');

  const paths = imageUrls.flatMap(imageUrl => {
    if (typeof imageUrl !== 'string') return [];
    const file = parsePublicFileUrl(imageUrl);
    return file?.bucket === bucket && file.path.startsWith(`${userID}/`) ? [file.path] : [];
  });

  if (paths.length === 0) return;

  const supabase = createSupabaseAdminClient();
  const { error } = await supabase.storage.from(bucket).remove(paths);
  if (error) throw new Error(error.message);
};

export const POST = async (request: Request) => {
  const userID = await getCurrentUserID();
  if (!userID) return generateErrorResponse(HTTP_MESSAGE.UNAUTHORIZED, 401);
  if (!await checkRateLimit(`upload:${userID}`, 30, 600)) {
    return generateErrorResponse('Upload limit reached. Try again later.', 429);
  }

  try {
    const formData = await request.formData();
    const bucket = getImageBucket(formData.get('bucket') ?? 'post-images');
    const imageUrls = await uploadImages(formData.getAll('images'), bucket, userID);
    return generateSuccessResponse({ imageUrls }, 201, 'Images uploaded.');
  } catch (error) {
    return generateErrorResponse(getUploadErrorMessage(error, 'We could not upload your images. Please try again.'));
  }
};

export const DELETE = async (request: Request) => {
  const userID = await getCurrentUserID();
  if (!userID) return generateErrorResponse(HTTP_MESSAGE.UNAUTHORIZED, 401);
  if (!await checkRateLimit(`upload-delete:${userID}`, 60, 600)) {
    return generateErrorResponse('Image removal limit reached. Try again later.', 429);
  }

  try {
    const { bucket = 'post-images', imageUrls } = await request.json();
    if (!IMAGE_BUCKETS.has(bucket)) throw new Error('Invalid image bucket.');
    await removeImages(imageUrls, bucket, userID);
    return generateSuccessResponse(null, 200, 'Images removed.');
  } catch (error) {
    return generateErrorResponse(getUploadErrorMessage(error, 'We could not remove your images. Please try again.'));
  }
};
