ALTER TABLE "posts"
  ADD COLUMN "post_type" TEXT NOT NULL DEFAULT 'discussion',
  ADD COLUMN "source_url" TEXT,
  ADD COLUMN "is_spoiler" BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN "is_nsfw" BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE "posts" ADD CONSTRAINT "posts_post_type_check" CHECK ("post_type" IN ('discussion', 'link'));
ALTER TABLE "posts" ADD CONSTRAINT "posts_link_source_check" CHECK ("post_type" <> 'link' OR "source_url" IS NOT NULL);

CREATE TABLE "community_invites" (
  "community_slug" TEXT NOT NULL REFERENCES "community"("slug") ON DELETE CASCADE,
  "user_id" TEXT NOT NULL,
  "invited_by_id" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'pending',
  "expires_at" TIMESTAMPTZ(6) NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "community_invites_pkey" PRIMARY KEY ("community_slug", "user_id"),
  CONSTRAINT "community_invites_status_check" CHECK ("status" IN ('pending', 'accepted', 'declined', 'revoked'))
);
CREATE INDEX "community_invites_user_id_status_expires_at_idx" ON "community_invites"("user_id", "status", "expires_at");
