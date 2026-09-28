ALTER TABLE "community" DROP CONSTRAINT "community_visibility_check";
ALTER TABLE "community" ADD CONSTRAINT "community_visibility_check" CHECK ("visibility" IN ('public', 'restricted', 'private'));
