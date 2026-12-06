# Get the look: schema and interaction contract

This is a data model and implementation contract; dashboard screens, upload endpoints, storefront APIs and hotspot UI are not implemented here.

## Data

- `looks`: title, durable image URL, descriptive alt text, oriented image width and height, draft/published/archived status, display order and timestamps.
- `look_hotspots`: parent look, normalized `x` and `y`, display order, and exactly one of `product_id` or `variant_id`.
- Coordinates are fractions between 0 and 1 measured from the top-left of the oriented source image. Database checks enforce coordinate bounds, positive dimensions and exactly one target. Multiple points can reference the same product.
- Deletion of a referenced product or variant is restricted. Queries must hide unpublished or deleted targets; deleting a look cascades to its hotspots.
- Product names, prices, stock, media and links come from the current catalog. Product-only targets use the normal default-variant and price-on-request rules; variant targets resolve that exact variant and its parent. Never invent a price if no suitable variant exists.

## Dashboard editor

1. Upload an image using the existing media flow and save its durable URL, descriptive alt text and oriented intrinsic dimensions.
2. Display the complete image at its original aspect ratio. Clicking it creates a point, then the editor selects a product or specific variant. Support editing, moving, deleting, ordering and numeric coordinate input; keep unsaved changes in draft.
3. Convert clicks using the actual image bounds, not a surrounding letterbox: `x = (clientX - imageRect.left) / imageRect.width`; `y = (clientY - imageRect.top) / imageRect.height`. Clamp values to `[0,1]`; ignore clicks outside the image.
4. When replacing the image, require the editor to review and reposition hotspots before publishing. Validate target visibility and image metadata on publish.

## Storefront behavior

- Return published looks with currently visible catalog targets. Render image and markers in the same coordinate space. Prefer `object-fit: contain`; a `cover` implementation must account for scale, cropping and object-position.
- Dots gently pulse, respecting `prefers-reduced-motion`. Hover or keyboard focus reveals the card; click/tap toggles it. Show current product image, name, variant when applicable, price or price-on-request, availability and product link.
- Use accessible buttons and product-specific labels; allow Escape to close. Keep the card reachable when moving the pointer into it, show at most one at a time and keep it within viewport bounds.
- Do not claim recently viewed personalization until a separate ranking feature exists.
