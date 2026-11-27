CREATE TYPE "SimilarProductsCohort" AS ENUM ('control', 'treatment');
CREATE TYPE "SimilarProductsEventKind" AS ENUM ('impression', 'click', 'add_to_cart', 'request');

CREATE TABLE "similar_products_events" (
    "id" UUID NOT NULL,
    "session_id" UUID NOT NULL,
    "cohort" "SimilarProductsCohort" NOT NULL,
    "kind" "SimilarProductsEventKind" NOT NULL,
    "product_id" UUID NOT NULL,
    "variant_id" UUID,
    "rank" INTEGER,
    "rule_version" VARCHAR(64),
    "outcome" VARCHAR(12),
    "duration_ms" INTEGER,
    "occurred_at" TIMESTAMPTZ(3) NOT NULL,
    "received_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "similar_products_events_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "similar_products_events_received_at_idx" ON "similar_products_events"("received_at");
CREATE INDEX "similar_products_event_attribution_idx" ON "similar_products_events"("session_id", "cohort", "kind", "variant_id", "occurred_at");
