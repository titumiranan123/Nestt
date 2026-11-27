"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Boxes, Check, ClipboardList, Lock } from "lucide-react";

import { useCatalogPermissions } from "@/features/catalog-groups/hooks";
import CollectionBundleForm from "./CollectionBundleForm";
import CollectionProductForm from "./CollectionProductForm";
import CollectionBundleCategoryForm from "./CollectionBundleCategoryForm";
import CollectionForm from "./CreatecollectionsFrom";

export interface Collection {
  id: string;
  title: string;
  slug: string;
  description?: string | null;
  thumbnail?: string | null;
  isActive: boolean;
  sortOrder: number;
}

interface CollectionEditorTabsProps {
  initialData?: Collection;
  redirectTo?: string | null;
}

type MainTab = "collection" | "contents";
type ContentsSubTab = "products" | "categories" | "bundles";

export default function CollectionEditorTabs({
  initialData,
  redirectTo,
}: CollectionEditorTabsProps) {
  const router = useRouter();
  const permissions = useCatalogPermissions();
  const [collection, setCollection] = useState(initialData);
  const collectionId = collection?.id;
  const [activeTab, setActiveTab] = useState<MainTab>("collection");
  const [contentsTab, setContentsTab] = useState<ContentsSubTab>("products");

  const isCollectionSaved = Boolean(collectionId);

  const handleCollectionSaved = (saved: Collection) => {
    setCollection(saved);
    if (!permissions.update) {
      router.push(redirectTo ?? "/admin/collections");
      return;
    }
    setActiveTab("contents");
    setContentsTab("products");
  };

  const handleFinish = () => {
    router.push(redirectTo ?? "/admin/collections");
    router.refresh();
  };

  return (
    <div className="space-y-6">
      <div className="admin-page-header">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-accent">
            {isCollectionSaved ? "Collection workspace" : "New collection"}
          </p>
          <h1 className="admin-page-title">
            {isCollectionSaved
              ? collection?.title || "Edit Collection"
              : "Create New Collection"}
          </h1>
          <p className="admin-page-description">
            Save the collection first, then use the timeline below to add
            products or bundle categories without leaving the page.
          </p>
        </div>
      </div>

      <div className="rounded-sm border border-[var(--line)] bg-white p-2 shadow-none">
        <div className="grid gap-2 md:grid-cols-3">
          <button
            type="button"
            onClick={() => setActiveTab("collection")}
            className={`flex items-center gap-3 rounded-sm px-4 py-3 text-left text-sm font-semibold transition ${
              activeTab === "collection"
                ? "bg-accent text-white"
                : "bg-[#fffaf8] text-gray-700 hover:bg-[#fff4f1]"
            }`}
          >
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                isCollectionSaved
                  ? activeTab === "collection"
                    ? "bg-white/15 text-white"
                    : "bg-emerald-500 text-white"
                  : "bg-white text-accent"
              }`}
            >
              {isCollectionSaved ? <Check className="h-3.5 w-3.5" /> : "1"}
            </span>
            <span className="min-w-0">
              <span className="block truncate">Collection info</span>
              <span
                className={`block truncate text-xs ${
                  activeTab === "collection" ? "text-white/75" : "text-gray-500"
                }`}
              >
                Title, slug, thumbnail, status
              </span>
            </span>
          </button>

          <button
            type="button"
            disabled={!isCollectionSaved}
            onClick={() => {
              setActiveTab("contents");
              setContentsTab("products");
            }}
            className={`flex items-center gap-3 rounded-sm px-4 py-3 text-left text-sm font-semibold transition ${
              activeTab === "contents"
                ? "bg-accent text-white"
                : isCollectionSaved
                  ? "bg-[#fffaf8] text-gray-700 hover:bg-[#fff4f1]"
                  : "cursor-not-allowed bg-gray-50 text-gray-300"
            }`}
          >
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                activeTab === "contents"
                  ? "bg-white/15 text-white"
                  : isCollectionSaved
                    ? "bg-orange-100 text-orange-700"
                    : "bg-white text-gray-300"
              }`}
            >
              {isCollectionSaved ? "2" : <Lock className="h-3 w-3" />}
            </span>
            <span className="min-w-0">
              <span className="block truncate">Products</span>
              <span
                className={`block truncate text-xs ${
                  activeTab === "contents" ? "text-white/75" : "text-gray-500"
                }`}
              >
                Add products after saving
              </span>
            </span>
          </button>

          <button
            type="button"
            disabled={!isCollectionSaved}
            onClick={() => {
              setActiveTab("contents");
              setContentsTab("categories");
            }}
            className={`flex items-center gap-3 rounded-sm px-4 py-3 text-left text-sm font-semibold transition ${
              activeTab === "contents"
                ? "bg-accent text-white"
                : isCollectionSaved
                  ? "bg-[#fffaf8] text-gray-700 hover:bg-[#fff4f1]"
                  : "cursor-not-allowed bg-gray-50 text-gray-300"
            }`}
          >
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                activeTab === "contents"
                  ? "bg-white/15 text-white"
                  : isCollectionSaved
                    ? "bg-orange-100 text-orange-700"
                    : "bg-white text-gray-300"
              }`}
            >
              {isCollectionSaved ? "3" : <Lock className="h-3 w-3" />}
            </span>
            <span className="min-w-0">
              <span className="block truncate">Bundle categories</span>
              <span
                className={`block truncate text-xs ${
                  activeTab === "contents" ? "text-white/75" : "text-gray-500"
                }`}
              >
                Optional collection grouping
              </span>
            </span>
          </button>
        </div>
      </div>

      {activeTab === "collection" && (
        <CollectionForm
          initialData={collection}
          redirectTo={redirectTo}
          onSaved={handleCollectionSaved}
        />
      )}

      {activeTab === "contents" && collectionId && (
        <div className="space-y-5">
          <div className="rounded-sm border border-[var(--line)] bg-white p-2 shadow-none">
            <div className="grid gap-2 md:grid-cols-3">
              <button
                type="button"
                onClick={() => setContentsTab("products")}
                className={`flex items-center justify-center gap-2 rounded-sm px-4 py-3 text-sm font-semibold transition ${
                  contentsTab === "products"
                    ? "bg-accent text-white"
                    : "bg-[#fffaf8] text-gray-700 hover:bg-[#fff4f1]"
                }`}
              >
                <Boxes className="h-4 w-4" />
                Products
              </button>
              <button
                type="button"
                onClick={() => setContentsTab("categories")}
                className={`flex items-center justify-center gap-2 rounded-sm px-4 py-3 text-sm font-semibold transition ${
                  contentsTab === "categories"
                    ? "bg-accent text-white"
                    : "bg-[#fffaf8] text-gray-700 hover:bg-[#fff4f1]"
                }`}
              >
                <ClipboardList className="h-4 w-4" />
                Bundle categories
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-medium ${
                    contentsTab === "categories"
                      ? "bg-white/15 text-white"
                      : "bg-neutral-200 text-neutral-500"
                  }`}
                >
                  optional
                </span>
              </button>
              <button
                type="button"
                onClick={() => setContentsTab("bundles")}
                className={`flex items-center justify-center gap-2 rounded-sm px-4 py-3 text-sm font-semibold transition ${
                  contentsTab === "bundles"
                    ? "bg-accent text-white"
                    : "bg-[#fffaf8] text-gray-700 hover:bg-[#fff4f1]"
                }`}
              >
                <Boxes className="h-4 w-4" />
                Bundles
              </button>
            </div>
          </div>

          {contentsTab === "bundles" && (
            <CollectionBundleForm
              collectionId={collectionId}
              onSuccess={handleFinish}
            />
          )}

          {contentsTab === "products" && (
            <CollectionProductForm
              collectionId={collectionId}
              onSuccess={() => setContentsTab("categories")}
            />
          )}

          {contentsTab === "categories" && (
            <div className="space-y-4">
              <CollectionBundleCategoryForm
                collectionId={collectionId}
                onSuccess={handleFinish}
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleFinish}
                  className="inline-flex items-center gap-1 text-sm font-semibold text-neutral-500 hover:text-neutral-700"
                >
                  Skip for now - I&apos;ll add categories later
                  <ArrowRight aria-hidden="true" size={16} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
