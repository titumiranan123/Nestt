CREATE TABLE "look_section" (
  "id" INTEGER NOT NULL DEFAULT 1,
  "title" VARCHAR(160) NOT NULL,
  "description" VARCHAR(500),
  "is_published" BOOLEAN NOT NULL DEFAULT false,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "look_section_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "look_section_singleton_check" CHECK ("id" = 1)
);
