-- CreateEnum
CREATE TYPE "RoomSceneStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "RoomSceneCategory" AS ENUM ('LIVING_ROOM', 'BEDROOM', 'OFFICE', 'DINING', 'OTHER');

-- CreateEnum
CREATE TYPE "RoomFurnishingLevel" AS ENUM ('EMPTY', 'SEMI_FURNISHED', 'FULLY_FURNISHED');

-- CreateTable
CREATE TABLE "room_scenes" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(120) NOT NULL,
    "name" VARCHAR(160) NOT NULL,
    "description" TEXT,
    "category" "RoomSceneCategory" NOT NULL,
    "furnishing_level" "RoomFurnishingLevel" NOT NULL,
    "status" "RoomSceneStatus" NOT NULL DEFAULT 'DRAFT',
    "interior_model_url" VARCHAR(1000),
    "thumbnail_url" VARCHAR(1000),
    "width_m" DOUBLE PRECISION NOT NULL,
    "length_m" DOUBLE PRECISION NOT NULL,
    "height_m" DOUBLE PRECISION NOT NULL DEFAULT 2.8,
    "scene_config" JSONB,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "published_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "room_scenes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "room_scene_items" (
    "id" UUID NOT NULL,
    "room_scene_id" UUID NOT NULL,
    "product_variant_id" UUID NOT NULL,
    "position_x" DOUBLE PRECISION NOT NULL,
    "position_y" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "position_z" DOUBLE PRECISION NOT NULL,
    "rotation_y" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "room_scene_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "room_scenes_slug_key" ON "room_scenes"("slug");

-- CreateIndex
CREATE INDEX "room_scenes_status_sort_order_idx" ON "room_scenes"("status", "sort_order");

-- CreateIndex
CREATE INDEX "room_scenes_status_category_furnishing_level_sort_order_idx" ON "room_scenes"("status", "category", "furnishing_level", "sort_order");

-- CreateIndex
CREATE INDEX "room_scene_items_room_scene_id_sort_order_idx" ON "room_scene_items"("room_scene_id", "sort_order");

-- CreateIndex
CREATE INDEX "room_scene_items_product_variant_id_idx" ON "room_scene_items"("product_variant_id");

-- AddForeignKey
ALTER TABLE "room_scene_items" ADD CONSTRAINT "room_scene_items_room_scene_id_fkey" FOREIGN KEY ("room_scene_id") REFERENCES "room_scenes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "room_scene_items" ADD CONSTRAINT "room_scene_items_product_variant_id_fkey" FOREIGN KEY ("product_variant_id") REFERENCES "product_variants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

