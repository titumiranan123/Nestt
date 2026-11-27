BEGIN;

CREATE TYPE "StoreLocationType" AS ENUM ('NESTT_SHOWROOM', 'FLAGSHIP_STORE', 'AUTHORIZED_DEALER', 'SERVICE_CENTRE');

CREATE TABLE "store_locations" (
    "id" UUID NOT NULL,
    "type" "StoreLocationType" NOT NULL,
    "title" VARCHAR(180) NOT NULL,
    "slug" VARCHAR(200) NOT NULL,
    "showroom_code" VARCHAR(40),
    "email" VARCHAR(255),
    "districtId" UUID NOT NULL,
    "location" TEXT NOT NULL,
    "number" VARCHAR(30),
    "open_close_range" VARCHAR(180),
    "map_url" TEXT NOT NULL,
    "map_embed_url" TEXT,
    "latitude" DECIMAL(9, 6),
    "longitude" DECIMAL(9, 6),
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "store_locations_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "store_locations_slug_key" ON "store_locations"("slug");
CREATE UNIQUE INDEX "store_locations_showroom_code_key" ON "store_locations"("showroom_code");
CREATE INDEX "store_locations_type_is_active_sort_order_idx" ON "store_locations"("type", "is_active", "sort_order");
CREATE INDEX "store_locations_districtId_is_active_idx" ON "store_locations"("districtId", "is_active");

ALTER TABLE "store_locations" ADD CONSTRAINT "store_locations_districtId_fkey"
    FOREIGN KEY ("districtId") REFERENCES "districts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

COMMIT;
