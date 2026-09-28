'use client';
import type { FC, FormEventHandler } from 'react';
import useFormSchema from '@/hooks/useFormSchema';
import useFormValidate from '@/hooks/useFormValidate';
import { Label } from '../ui/label';
import FormField from '../ui/form-field';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';
import { Button } from '../ui/button';
import { Send } from 'lucide-react';
import type { SubmitPostFormProps } from '@/lib/types';
import { ImageUploadField } from './image-upload-field';
import { MAX_POST_BODY_LENGTH, MAX_POST_TITLE_LENGTH } from '@/constants';
import { useState } from 'react';
import { useCreatePost } from '@/hooks/useQueries';

export const SubmitPostForm: FC<SubmitPostFormProps> = ({ communities, defaultCommunitySlug }) => {
  const [uploadingImages, setUploadingImages] = useState(false);
  const { postSchema } = useFormSchema();
  const createPost = useCreatePost();
  const selectedCommunity =
    defaultCommunitySlug && communities.some(community => community.slug === defaultCommunitySlug)
      ? defaultCommunitySlug
      : '';
  const {
    handleSubmit,
    register,
    watch,
    formState: { errors, isSubmitted, isValid, touchedFields },
    onFormKeyDown,
  } = useFormValidate({
    schema: postSchema,
    defaultValues: {
      title: '',
      body: '',
      communitySlug: selectedCommunity,
      postType: 'discussion',
      sourceUrl: '',
      isSpoiler: false,
      isNSFW: false,
    },
  });
  const pending = createPost.isPending;
  const activeCommunity = communities.find(community => community.slug === watch('communitySlug'));
  const onSubmit: FormEventHandler<HTMLFormElement> = event => {
    const formData = new FormData(event.currentTarget);
    void handleSubmit(values => {
      createPost.mutate({
        ...values,
        images: JSON.parse(String(formData.get('images') ?? '[]')) as string[],
        rulesAccepted: formData.get('rulesAccepted') === 'on',
      });
    })(event);
  };

  return (
    <form onSubmit={onSubmit} onKeyDown={onFormKeyDown} className='celestia-card space-y-4 p-4 md:p-5' noValidate>
      <FormField
        htmlFor='title'
        label='Post title'
        labelClassName='text-card-foreground'
        error={errors.title && (touchedFields.title || isSubmitted) ? errors.title.message : undefined}
      >
        <Input
          id='title'
          maxLength={MAX_POST_TITLE_LENGTH}
          placeholder='What do you want to discuss?'
          className='celestia-input-surface h-10 px-4 text-[15px]'
          aria-invalid={Boolean(errors.title && (touchedFields.title || isSubmitted))}
          {...register('title')}
        />
      </FormField>

      <div className='space-y-2'>
        <Label htmlFor='postType'>Post format</Label>
        <select id='postType' {...register('postType')} className='celestia-field-shell h-10 w-full px-4 text-sm'>
          <option value='discussion'>Discussion</option><option value='link'>Link</option>
        </select>
      </div>
      {watch('postType') === 'link' ? <FormField htmlFor='sourceUrl' label='Source URL' error={errors.sourceUrl && (touchedFields.sourceUrl || isSubmitted) ? errors.sourceUrl.message : undefined}>
        <Input id='sourceUrl' type='url' placeholder='https://example.com/article' {...register('sourceUrl')} />
      </FormField> : null}
      <div className='flex flex-wrap gap-4 text-sm'>
        <label className='flex items-center gap-2'><input type='checkbox' {...register('isSpoiler')} /> Spoiler</label>
        <label className='flex items-center gap-2'><input type='checkbox' {...register('isNSFW')} /> NSFW</label>
      </div>

      {activeCommunity?.rules.length ? (
        <section className='rounded border border-border p-3 text-sm'>
          <h2 className='font-semibold'>Rules for r/{activeCommunity.slug}</h2>
          <ol className='mt-2 list-decimal space-y-1 pl-5'>
            {activeCommunity.rules.map((rule, index) => <li key={`${index}-${rule}`}>{rule}</li>)}
          </ol>
          <label className='mt-3 flex items-center gap-2'>
            <input type='checkbox' name='rulesAccepted' required /> I have read and agree to these rules.
          </label>
        </section>
      ) : null}
      <FormField
        htmlFor='body'
        label='Body'
        labelClassName='text-card-foreground'
        error={errors.body && (touchedFields.body || isSubmitted) ? errors.body.message : undefined}
      >
        <Textarea
          id='body'
          rows={5}
          maxLength={MAX_POST_BODY_LENGTH}
          placeholder='Add context, details, links...'
          className='celestia-input-surface resize-y px-4 py-3 leading-6'
          aria-invalid={Boolean(errors.body && (touchedFields.body || isSubmitted))}
          {...register('body')}
        />
      </FormField>
      <FormField
        htmlFor='communitySlug'
        label='Community'
        labelClassName='text-card-foreground'
        hint='You can post in communities you have joined. Communities are no longer created from post text.'
        error={
          errors.communitySlug && (touchedFields.communitySlug || isSubmitted)
            ? errors.communitySlug.message
            : undefined
        }
      >
        <select
          id='communitySlug'
          disabled={communities.length === 0 || pending}
          className='celestia-field-shell h-10 w-full px-4 text-sm text-foreground outline-none disabled:cursor-not-allowed disabled:opacity-60'
          aria-invalid={Boolean(errors.communitySlug && (touchedFields.communitySlug || isSubmitted))}
          {...register('communitySlug')}
        >
          <option value='' disabled>
            Select a community
          </option>
          {communities.map(community => (
            <option key={community.slug} value={community.slug}>
              r/{community.slug} — {community.label}
            </option>
          ))}
        </select>
      </FormField>

      {communities.length === 0 ? (
        <p className='rounded border border-dashed border-primary/25 bg-primary/5 px-3 py-2 text-sm text-muted-foreground'>
          Join a community before creating a post.
        </p>
      ) : null}

      <div className='space-y-2'>
        <Label>
          Images <span className='text-muted-foreground'>(optional, up to 4)</span>
        </Label>
        <ImageUploadField name='images' multiple onUploadingChange={setUploadingImages} />
      </div>

      <Button
        type='submit'
        disabled={communities.length === 0 || !isValid || uploadingImages}
        isLoading={pending || uploadingImages}
        loadingText={uploadingImages ? 'Optimizing images...' : 'Posting...'}
        className='celestia-primary-action h-10 w-full rounded'
      >
        <Send />
        Create Post
      </Button>
    </form>
  );
};
