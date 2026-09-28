ALTER TABLE "community" ADD COLUMN "rules" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "community" ADD COLUMN "visibility" TEXT NOT NULL DEFAULT 'public';
ALTER TABLE "community_members" ADD COLUMN "role" TEXT NOT NULL DEFAULT 'member';
ALTER TABLE "posts" ADD COLUMN "moderator_removed_at" TIMESTAMPTZ(6), ADD COLUMN "locked_at" TIMESTAMPTZ(6), ADD COLUMN "pinned_at" TIMESTAMPTZ(6);
ALTER TABLE "comments" ADD COLUMN "moderator_removed_at" TIMESTAMPTZ(6);

UPDATE "community_members" AS member SET "role" = 'owner'
FROM "community" AS community
WHERE member."community_slug" = community."slug" AND member."user_id" = community."created_by_id";
ALTER TABLE "community" ADD CONSTRAINT "community_visibility_check" CHECK ("visibility" IN ('public', 'restricted'));
ALTER TABLE "community_members" ADD CONSTRAINT "community_members_role_check" CHECK ("role" IN ('owner', 'moderator', 'member'));

CREATE TABLE "community_bans" (
  "community_slug" TEXT NOT NULL REFERENCES "community"("slug") ON DELETE CASCADE,
  "user_id" TEXT NOT NULL,
  "actor_id" TEXT NOT NULL,
  "reason" TEXT NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "community_bans_pkey" PRIMARY KEY ("community_slug", "user_id")
);
CREATE INDEX "community_bans_user_id_idx" ON "community_bans"("user_id");

CREATE TABLE "community_join_requests" (
  "community_slug" TEXT NOT NULL REFERENCES "community"("slug") ON DELETE CASCADE,
  "user_id" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'pending',
  "reviewed_by_id" TEXT,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "community_join_requests_pkey" PRIMARY KEY ("community_slug", "user_id")
);
CREATE INDEX "community_join_requests_community_slug_status_created_at_idx" ON "community_join_requests"("community_slug", "status", "created_at");
ALTER TABLE "community_join_requests" ADD CONSTRAINT "community_join_requests_status_check" CHECK ("status" IN ('pending', 'approved', 'denied'));

CREATE TABLE "moderation_actions" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "community_slug" TEXT NOT NULL REFERENCES "community"("slug") ON DELETE CASCADE,
  "actor_id" TEXT NOT NULL,
  "action" TEXT NOT NULL,
  "target_type" TEXT NOT NULL,
  "target_id" TEXT NOT NULL,
  "reason" TEXT NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "moderation_actions_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "moderation_actions_community_slug_created_at_idx" ON "moderation_actions"("community_slug", "created_at");
CREATE INDEX "moderation_actions_target_type_target_id_idx" ON "moderation_actions"("target_type", "target_id");
