# Nestt recommendation catalog audit

25 November 2026

The repository catalog supports a Similar Products baseline that uses category, indoor or outdoor use, purchasable stock, and public price. The configured catalog currently lacks structured configuration, material, finish, and room assignments. Keep sibling-category fallback disabled for the initial rollout until merchandising validates it.

## Catalog findings

| Signal | Verified in the repository | Effect on the first release |
| --- | --- | --- |
| Categories | The category seed declares seven root categories. Broad groups such as Tables contain dining tables, coffee tables, desks, and side tables. The seed sets up no sibling hierarchy. | Use exact category ID as the baseline. Review broad categories before enabling them in production. Narrow the rollout to reviewed categories if broad groups produce weak substitutes. |
| Stock and price | Variants have stock quantity, stock status, and a decimal price. The product-level price-on-request flag is separate. The storefront permits purchase for `IN_STOCK` and `LOW_STOCK` variants with available quantity. | Use positive quantity, a purchasable stock status, and positive public price. Select an eligible alternate when the default is sold out. |
| Configuration, material, finish, and room | The attribute seed defines all four. The general product seed declares 70 products and 140 variants. The product detail demo seed declares 10 products and 20 variants. Both seeds attach only Color as a structured option. The demo seed also stores room, materials, and finish as descriptive data. | Compare published catalog option IDs. Give missing signals zero points. Avoid deriving matches from color, tags, variant names, and free-text specifications. |
| Room Planner dimensions | The product detail demo seed declares 20 published floor assets with dimensional tuples. The ordering is width, depth, height in millimetres. The same armchair source model has width and depth entries swapped between the mobile fallback catalog and product detail demo seed. | Review fit dimensions against measured variants, beginning with the armchair. Published dimensions and valid numeric tuples establish data availability. Physical accuracy requires a separate check. |
| Curated pairings | The product detail demo seed declares 20 `PairWellWith` entries. Product pages already render active curated pairings. | Reuse the existing relation and verify eligible targets in the target catalog before enabling Complete the Room. |

Sources are the [category seed](../server/prisma/seed-product-categories.ts), [attribute seed](../server/prisma/seed-product-attributes.ts), [general seed](../server/prisma/seed-products.ts), [detail seed](../server/prisma/seed-product-details.ts), [demo dimensions](../server/prisma/product-detail-demo-catalog.ts), [mobile dimensions](../mobile/src/catalog/ar-products.ts), and [storefront purchase limit](../web/lib/catalog.ts).

## Similar Products implementation contract

1. Use the selected active variant as the reference. When there is no selection, use the active default and then the first active variant by sort order and ID. A sold-out active reference remains valid. With no active reference variant, use product category and environment only.
2. Require an active product and active variant, a published category, and no soft deletion on any of the three. Exclude the reference product and price-on-request candidates. Require variant price and available quantity greater than zero and stock status of `IN_STOCK` or `LOW_STOCK`.
3. Match indoor and outdoor use exactly. Rank eligible candidates from the exact category first. Allow a sibling category only when both categories share a published, non-deleted parent and both variants have the same published room option. Keep sibling fallback behind a rollout flag until reviewed.
4. Score each eligible variant by configuration match (+25), material match (+20), price within 25% of the reference inclusive (+15), and finish match (+10). Compare published option IDs and use decimal price comparisons. Missing attributes earn zero. Skip price points and price tie-breaking for a missing, nonpositive, or price-on-request reference price.
5. Keep one card per product. Choose its variant by highest score, closest price when comparable, active default preference, variant sort order, and variant ID. Order the resulting cards within each category tier by highest score, closest price when comparable, and product ID. Always fill the exact-category tier before the sibling tier.
6. Return up to four results. The chosen variant supplies the card image, price, wishlist action, and product link with `?variant=`. Include a rule version and applicable reason codes. Hide the carousel on an empty response or request failure.

### Backend API

`GET /products/:slug/recommendations` accepts an optional `variantId` query parameter. It returns `{ ruleVersion, items }` in ranking order. Each item includes `productId`, `slug`, `name`, `category`, `avgRating`, `totalReviews`, `variantId`, `variantName`, `price`, `image`, `hasAr`, `href`, `score`, and `reasonCodes`. Price is a two-decimal string. Image is `{ url, alt }` or `null`. A valid source with no candidates returns an empty array. An unavailable source returns 404. A malformed variant ID or one outside the source product's active variants returns 400.

Sibling fallback defaults to off. Set `RECOMMENDATIONS_SIBLING_FALLBACK_ENABLED=true` in the server environment after validating the target catalog.

### Storefront integration

Set `SIMILAR_PRODUCTS_ENABLED=true` in the web environment to enable the variant-aware carousel on product pages. The default uses the existing carousel. The new carousel requests `/api/products/:slug/recommendations` through the storefront, renders cards in API order, and reloads when the selected variant changes. The storefront proxy times out after three seconds. Empty or failed responses hide the new carousel.

## MVP rollout and measurement

Apply the server migration with `npm run prisma:migrate` on the target environment. Configure the same private `SIMILAR_PRODUCTS_ANALYTICS_KEY` of at least 32 characters on the web and server. Keep the key server-side in both apps. Analytics collection begins when the web feature flag is enabled and the key is configured.

Set `SIMILAR_PRODUCTS_ENABLED=true` and `SIMILAR_PRODUCTS_ROLLOUT_PERCENT=10` on the web to run a 10% treatment against the existing carousel. Assignment uses a first-party, anonymous 30-minute session cookie. Keep the percentage fixed during a comparison window. The percentage defaults to 100 when the feature flag is on. Set `SIMILAR_PRODUCTS_ENABLED=false` and restart or redeploy the web app to roll back to the existing carousel and stop new collection.

Set `SIMILAR_PRODUCTS_ROLLOUT_CATEGORIES` to a comma-separated list of reviewed category slugs. In those categories, both groups record carousel exposure. Other product pages keep the existing carousel with no exposure events. Successful PDP cart additions can still be attributed after a shopper follows a recommendation into another category. Omitting the setting includes every category. A blank setting includes zero categories. The public ranking API remains available for catalog review.

Both groups record cards that reach 50% visibility or receive a click. An add-to-cart event follows a successful product-page cart update. The report attributes an add only when that same session clicked the exact variant in the same group during the preceding 30 minutes. Treatment also records request duration and empty, error, and timeout outcomes. Event records contain anonymous session and catalog IDs, event timing, and recommendation metadata.

From `server`, run `node scripts/report-similar-products.mjs` for the trailing 24 hours or pass ISO start and end timestamps. Compare add-to-cart sessions per exposed session as the primary metric. Use click rate, attributed add-to-cart rate, empty responses, errors, timeouts, and p95 request latency to interpret the result. The window includes events the server received during that period. Use a window long enough to include complete sessions.

## Homepage Popular Picks

`GET /products/collections/recommended` returns up to six products, with `source` set to `sales`, `featured`, or `catalog` per card. A product must be active in a published category and have an active variant with a positive public price, positive quantity, and `IN_STOCK` or `LOW_STOCK` status. For the card, choose an eligible default variant first, then variant sort order and ID. The homepage uses that variant's price, original catalog image, AR availability, wishlist action, and product link.

Rank products by qualifying units sold across their variants and order channels, then product sort order and ID. The sales count includes paid, partially refunded, or delivered orders, with exclusions for cancellations, failed or fully refunded payments, nonpositive quantities, and lines marked as received returns. Fill remaining slots from eligible featured products, then the other eligible catalog products. Use product sort order and ID in both fallback groups.

Popular Picks and Best Selling Products share one request per homepage render. Best Selling Products uses only the sales-ranked cards and is hidden when none qualify. Products with qualifying sales can appear in both sections. If the response is empty or the service is unavailable, the Popular Picks anchor leads to a Browse all furniture link. Sample cards are available in design preview.

## Complete the Room

Open an existing product in the admin panel, select **Complete the Room**, and choose products from the catalog. Staff can reorder items, hide an item while keeping the pairing, or remove it. **Save pairings** saves this list independently. Pairings are directional and stay on the source product.

`GET /admin/products/:id/pairings` requires `products:read`. `PUT /admin/products/:id/pairings` requires `products:update` and accepts an ordered `{ pairings: [{ pairedProductId, isActive }] }` list. An empty list clears it. The server validates the source and targets, rejects self-pairings and duplicates, and saves the order in one transaction.

The storefront uses active curated entries in saved order. A paired product must be active in a published category with at least one purchasable variant. Cards use the same selected variant for catalog media, price, product link, and cart addition. An eligible default variant wins, followed by variant sort order and ID. The section disappears when no pairings qualify. An existing curated section heading is used when available.

## Room Planner fit suggestions

In the admin panel, set the variant's published **Room** option and verify its measured width, depth, and height under **Variants → 3D & AR**. Apply the dimensions verification migration before running the updated backend. Existing assets start unverified. The editor clears verification when the GLB, measurements, or placement change. Staff can recheck the physical variant and verify it again.

The web Room Planner uses published floor models that have verified measurements, a purchasable exact variant, and the selected published Room option. Enter a ceiling height and optional maximum price per item. Floor clearance defaults to 30 cm and applies between the suggestion, walls, and existing furniture. Suggestions consider a 0° or 90° placement. Existing furniture at other angles is checked against its enclosing rectangle. If a placed item lacks verified measurements, the planner identifies it and waits before suggesting a placement.

Search refreshes the catalog and ranks fitting variants by price and stable variant ID. It shows up to six distinct products. **Place in room** uses the proposed coordinates and rotation. The placement is checked again against the updated layout for subsequent suggestions. Room measurements and positions stay in the browser during matching. The web planner accepts widths and lengths from 1 to 8 m. Fit guidance covers the modeled floor and measured ceiling. Doorways, fixed obstacles outside the layout, and the delivery route need separate measurements.

## Merchandising review examples

| Reference product from the general seed | Candidate or scenario to review | Expected decision |
| --- | --- | --- |
| Haven Three-seat Sofa | Morrow Deep-seat Sofa | Compare the actual configurations and materials before treating the products as close substitutes. |
| Mira Round Coffee Table | Cove Oval Coffee Table | Review as a substitute within the same furniture use. |
| Mira Round Coffee Table | Arlo Writing Desk | Flag as a weak substitute even though both are seeded into Tables. Validate category boundaries before rolling out this category. |
| Oslo High-back Lounge Chair | Veda Upholstered Ottoman | Flag as a weak substitute even though both are seeded into Chairs & Ottomans. Review separately as a possible curated pairing. |
| A product with a sold-out default | An available alternate finish on that product | The alternate may represent the candidate. Its own price, photo, and variant link must appear on the card. |

## Target catalog verification

From the `server` directory, run the catalog audit against the configured PostgreSQL database.

```sh
node scripts/audit-recommendation-catalog.mjs
```

The script uses a read-only transaction and prints aggregate totals and a per-category breakdown. Review eligible products and variants, stock and price inconsistencies, published attribute coverage, exact-category candidate gaps, potential sibling matches for any active source variant, curated targets, and dimension coverage. Compare each attribute count with the eligible variant count for that category. A category with enough eligible candidates still needs a review of whether those products are substitutes.

The configured database audit on 25 November 2026 found 80 active products, 160 eligible variants, and 20 active pairings with eligible targets. None of the eligible variants had a structured configuration, material, finish, or room assignment. Twenty eligible floor variants had published dimensions and zero had verified dimensions. The model media upload, Similar Products events, and dimensions verification migrations were pending. Confirm the deployment database separately.

The actual ranking placed two dining tables ahead of the first coffee table for Mira Round Coffee Table. Haven Three-seat Sofa ranked a sectional and a loveseat ahead of Morrow Deep-seat Sofa. Oslo High-back Lounge Chair returned four chairs. Have merchandising review the target category's substitutes and exact variants before adding that category to the cohort. Leave Tables out of the initial cohort while its catalog mixes different furniture uses. Assign normalized option values where coverage is weak.

## Production rollout

1. On staging, run `npx prisma migrate status` from `server`, apply the checked-in migrations with `npm run prisma:migrate`, and rerun status and the catalog audit. Deploy the API before deploying the web and admin panel. Confirm the API and both clients use the intended environment.
2. Smoke test the homepage with sales and featured stock, the storefront with a reviewed source and a variant switch, the admin pairing flow with an editor and a read-only role, and the Room Planner with a measured floor asset and a matching published Room option. Verify exact variant purchase links, excluded categories, empty shelves, request failures, and rollback on staging. Confirm telemetry from both cohorts with the same server-side key in web and API.
3. Use the same deploy order on production. Start with `SIMILAR_PRODUCTS_ENABLED=false` and `RECOMMENDATIONS_SIBLING_FALLBACK_ENABLED=false`. Verify homepage shelves, curated pairings, and the planner after deployment. These placements follow their sales, curation, and verified catalog inputs. The percentage setting controls the Similar Products experiment.
4. Set the reviewed category slugs, an explicit `SIMILAR_PRODUCTS_ROLLOUT_PERCENT=10`, and `SIMILAR_PRODUCTS_ENABLED=true`. Keep categories and percentage fixed during each measurement window. Run the analytics report for each completed window. Compare add-to-cart rate per exposed session with control. Check request errors, timeouts, empty results, p95 latency, and sampled rankings. Review sustained regressions before increasing exposure.
5. Use 25%, 50%, and 100% for subsequent windows when the previous window has enough exposure in both cohorts to support the decision. Use the last partial rollout for the final control comparison before moving to 100%. Track latency, request failures, and availability after full promotion. Expand the category list after each addition passes catalog review.
6. Disable `SIMILAR_PRODUCTS_ENABLED` and redeploy or restart the web app if the Similar Products cohort needs rollback. Confirm the existing rail returns and new experiment events stop. For homepage, pairings, or planner deployment regressions, restore the previous affected app release and keep the additive schema migrations in place.

### Local release verification

The full 16-migration chain applied to an empty PostgreSQL database. Builds passed for the API, storefront, and admin panel. Forty-five focused tests passed across the recommendation API, events, sales ranking, pairings, AR eligibility, and rollout configuration. Chrome exercised all placements, including admin authorization, stock changes, no-result behavior, and Similar Products rollback.

The following timings came from isolated local PostgreSQL fixtures after five warm-up requests. Each row includes 40 requests at concurrency four, with response parsing included. All 200 measured requests succeeded.

| Request | Median | p95 |
| --- | ---: | ---: |
| Similar Products API | 28.2 ms | 109.1 ms |
| Similar Products storefront proxy | 42.3 ms | 66.9 ms |
| Homepage Popular Picks and Best Selling source | 15.4 ms | 84.4 ms |
| Product detail with curated pairings | 17.4 ms | 35.7 ms |
| Room Planner catalog through storefront proxy | 37.1 ms | 106.7 ms |

The broader server suites still have the known 45 auth and order test failures and one admin authorization suite setup failure. Staging and production deploys, target catalog sign-off, and live traffic measurements remain pending.
