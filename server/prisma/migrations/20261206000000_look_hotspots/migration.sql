CREATE TYPE "LookStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');

CREATE TABLE "looks" (
  "id" UUID NOT NULL,
  "title" VARCHAR(160) NOT NULL,
  "image_url" VARCHAR(1000) NOT NULL,
  "image_alt" VARCHAR(255) NOT NULL,
  "image_width" INTEGER NOT NULL,
  "image_height" INTEGER NOT NULL,
  "status" "LookStatus" NOT NULL DEFAULT 'DRAFT',
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "looks_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "looks_image_dimensions_check" CHECK ("image_width" > 0 AND "image_height" > 0)
);

CREATE TABLE "look_hotspots" (
  "id" UUID NOT NULL,
  "look_id" UUID NOT NULL,
  "product_id" UUID,
  "variant_id" UUID,
  "x" DECIMAL(7,6) NOT NULL,
  "y" DECIMAL(7,6) NOT NULL,
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "look_hotspots_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "look_hotspots_target_check" CHECK (("product_id" IS NOT NULL) <> ("variant_id" IS NOT NULL)),
  CONSTRAINT "look_hotspots_coordinates_check" CHECK ("x" BETWEEN 0 AND 1 AND "y" BETWEEN 0 AND 1),
  CONSTRAINT "look_hotspots_look_id_fkey" FOREIGN KEY ("look_id") REFERENCES "looks"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "look_hotspots_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "look_hotspots_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "product_variants"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX "looks_status_sort_order_idx" ON "looks"("status", "sort_order");
CREATE INDEX "look_hotspots_look_id_sort_order_idx" ON "look_hotspots"("look_id", "sort_order");
CREATE INDEX "look_hotspots_product_id_idx" ON "look_hotspots"("product_id");
CREATE INDEX "look_hotspots_variant_id_idx" ON "look_hotspots"("variant_id");
