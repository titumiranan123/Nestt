# Navigation API

All IDs are UUIDs. Admin routes use `website:read/create/update/delete` permissions and the existing admin roles. Menu locations are uppercase identifiers such as `HEADER`, unique across menus.

- `GET /admin/navigation-menus` lists menus; `POST` creates one with `{name, location, isPublished?}`.
- `GET /admin/navigation-menus/:menuId` returns the menu and flat, ordered items; `PUT` updates menu fields; `DELETE` deletes the menu and its items.
- `GET /admin/navigation-menus/:menuId/preview` returns the public tree even when the menu itself is unpublished. Hidden items and unpublished/deleted category branches are excluded.
- `POST /admin/navigation-menus/:menuId/items` creates an item. `PUT /admin/navigation-menus/:menuId/items/:itemId` updates one, including moving it by setting `parentId`. `DELETE` requires moving or deleting children first.
- `PATCH /admin/navigation-menus/:menuId/items/:itemId/reorder` accepts `{targetId, position: "before" | "after"}` for siblings.
- `GET /public/navigation-menus/:location` returns a published menu as a nested tree. Category items include their category's `id`, `name`, and `slug`.

Items require `label` and `type`. `CATEGORY` requires `categoryId` and no `url`; `PAGE` requires a relative `url`; `CUSTOM_URL` requires an HTTP(S) URL or relative path. Other fields match the Prisma model. Optional promotional URLs use the same safe URL rules. Hidden parents and their descendants do not appear publicly.

Publishing is a menu-level visibility switch, not a separate draft version: edits to a published menu are visible immediately. To prepare changes privately, unpublish the menu first. There is no seeded menu; clients should handle a missing or unpublished location.
