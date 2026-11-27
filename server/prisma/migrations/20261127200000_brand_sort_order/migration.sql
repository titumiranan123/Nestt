ALTER TABLE "brands" ADD COLUMN "sortOrder" INTEGER NOT NULL DEFAULT 0;

WITH ranked AS (
  SELECT id, ROW_NUMBER() OVER (ORDER BY name ASC, id ASC) - 1 AS position FROM "brands"
)
UPDATE "brands" SET "sortOrder" = ranked.position FROM ranked WHERE "brands".id = ranked.id;
