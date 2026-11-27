import BundleCategoryManager from "@/components/admin/catalog-groups/BundleCategoryManager";

export default function BundleCategoriesPage() {
  return (
    <div className="brand-page">
      <header className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Bundle Category</h1>
          <p className="admin-page-description">
            Organize bundle groups, storefront visibility, sort order, and
            publishing status.
          </p>
        </div>
      </header>
      <BundleCategoryManager />
    </div>
  );
}
