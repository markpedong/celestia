import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeSourceUrl } from '../lib/source-url';
import { editPostSchema, postSchema } from '../lib/form-schemas';

test('source links normalize safe HTTP(S) URLs only', () => {
  assert.equal(normalizeSourceUrl(' https://example.com/a#fragment '), 'https://example.com/a');
  assert.equal(normalizeSourceUrl('http://example.com'), 'http://example.com/');
  for (const url of ['javascript:alert(1)', 'file:///etc/passwd', 'https://user:pass@example.com', 'https://example.com/\n', 'not a url', '']) {
    assert.equal(normalizeSourceUrl(url), null, url);
  }
});

test('create and edit reject invalid link posts, retain legacy discussion defaults', () => {
  const base = { title: 'Useful article', body: '', communitySlug: 'celestia' };
  assert.equal(postSchema.safeParse(base).success, true);
  assert.equal(postSchema.safeParse({ ...base, postType: 'link', sourceUrl: 'https://example.com/a' }).success, true);
  assert.equal(postSchema.safeParse({ ...base, postType: 'link', sourceUrl: 'javascript:alert(1)' }).success, false);
  assert.equal(editPostSchema.safeParse({ title: 'Useful article', body: '', postType: 'link', sourceUrl: 'ftp://example.com' }).success, false);
  assert.equal(editPostSchema.safeParse({ title: 'Useful article', body: '', isSpoiler: true, isNSFW: true }).success, true);
});
