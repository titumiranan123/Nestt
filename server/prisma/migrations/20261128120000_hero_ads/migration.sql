-- CreateEnum
CREATE TYPE "HeroAdAssetType" AS ENUM ('IMAGE', 'VIDEO');

-- CreateTable
CREATE TABLE "hero_ads" (
    "id" UUID NOT NULL,
    "title" VARCHAR(255),
    "subtitle" VARCHAR(255),
    "description" TEXT,
    "button_text" VARCHAR(100),
    "brand_id" UUID,
    "category_id" UUID,
    "is_active" BOOLEAN NOT NULL DEFAULT false,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "starts_at" TIMESTAMP(3),
    "ends_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "hero_ads_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "hero_ad_products" (
    "hero_ad_id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "hero_ad_products_pkey" PRIMARY KEY ("hero_ad_id","product_id")
);

-- CreateTable
CREATE TABLE "hero_ad_assets" (
    "id" UUID NOT NULL,
    "hero_ad_id" UUID NOT NULL,
    "type" "HeroAdAssetType" NOT NULL,
    "url" VARCHAR(1000) NOT NULL,
    "alt" VARCHAR(255),
    "sort_order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "hero_ad_assets_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "hero_ads_is_active_sort_order_idx" ON "hero_ads"("is_active", "sort_order");

-- CreateIndex
CREATE INDEX "hero_ads_brand_id_idx" ON "hero_ads"("brand_id");

-- CreateIndex
CREATE INDEX "hero_ads_category_id_idx" ON "hero_ads"("category_id");

-- CreateIndex
CREATE INDEX "hero_ad_products_hero_ad_id_sort_order_idx" ON "hero_ad_products"("hero_ad_id", "sort_order");

-- CreateIndex
CREATE INDEX "hero_ad_products_product_id_idx" ON "hero_ad_products"("product_id");

-- CreateIndex
CREATE INDEX "hero_ad_assets_hero_ad_id_sort_order_idx" ON "hero_ad_assets"("hero_ad_id", "sort_order");

-- AddForeignKey
ALTER TABLE "hero_ads" ADD CONSTRAINT "hero_ads_brand_id_fkey" FOREIGN KEY ("brand_id") REFERENCES "brands"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hero_ads" ADD CONSTRAINT "hero_ads_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hero_ad_products" ADD CONSTRAINT "hero_ad_products_hero_ad_id_fkey" FOREIGN KEY ("hero_ad_id") REFERENCES "hero_ads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hero_ad_products" ADD CONSTRAINT "hero_ad_products_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hero_ad_assets" ADD CONSTRAINT "hero_ad_assets_hero_ad_id_fkey" FOREIGN KEY ("hero_ad_id") REFERENCES "hero_ads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

