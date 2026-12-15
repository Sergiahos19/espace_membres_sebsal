-- Prisma migration entrypoint.
-- Run `npx prisma migrate dev` against PostgreSQL to generate the complete table SQL
-- from schema.prisma, or `npx prisma db push` for a local development database.
-- The partial unique index is an additional database invariant for the single super administrator.
CREATE UNIQUE INDEX IF NOT EXISTS "users_single_super_admin"
ON "User" ("isSuperAdmin")
WHERE "isSuperAdmin" = true;
