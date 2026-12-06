"use client";

import { useEffect, useRef, useState } from "react";
import { HomePageDesignIcon } from "@/components/home-page/nestt-furniture-home-page-icons";
import { filterLabels, type FilterKey, type FilterOption } from "./products-listing-data";

const defaultKeys: FilterKey[] = ["category", "type", "material", "color"];
const extraKeys: FilterKey[] = ["price", "collection", "finish"];
const selectClass = "min-h-10 cursor-pointer appearance-none bg-transparent p-0 pr-4 text-sm font-medium [field-sizing:content] hover:text-[#bb4218] focus-visible:outline-[#f15a22] lg:min-h-0 lg:text-[15px]";

export type Selections = Record<FilterKey, string[]>;

export function ProductListingFilters({
  options, selected, onChange, onClear, newOnly, availableOnly, onNew, onAvailable,
  sort, onSort, count, loading, designPreview, searchTerm, onClearSearch,
}: {
  searchTerm: string;
  onClearSearch: () => void;
  options: Record<FilterKey, FilterOption[]>;
  selected: Selections;
  onChange: (key: FilterKey, values: string[]) => void;
  onClear: () => void;
  newOnly: boolean;
  availableOnly: boolean;
  onNew: (value: boolean) => void;
  onAvailable: (value: boolean) => void;
  sort: string;
  onSort: (value: string) => void;
  count: number;
  loading: boolean;
  designPreview: boolean;
}) {
  const panel = useRef<HTMLElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const chips = [...defaultKeys, ...extraKeys].flatMap((key) => selected[key].map((id) => ({
    key, id, label: options[key].find((item) => item.id === id)?.label ?? id,
  })));
  const hasSelection = chips.length > 0 || newOnly || availableOnly || Boolean(searchTerm);
  const showSampleChips = designPreview && !hasSelection;

  useEffect(() => {
    function closeOutside(event: MouseEvent) {
      if (!(event.target instanceof Node)) return;
      for (const menu of panel.current?.querySelectorAll<HTMLDetailsElement>("details[open]") ?? []) {
        if (!menu.contains(event.target)) menu.open = false;
      }
    }
    document.addEventListener("click", closeOutside);
    return () => document.removeEventListener("click", closeOutside);
  }, []);

  return (
    <section ref={panel} aria-label="Product filters" className="relative z-20 border-t border-[#e5e5ea] pb-4 pt-2.5 lg:pb-6">
      <div className="flex min-h-9 flex-wrap items-center justify-between gap-x-5 gap-y-2">
        <div className="flex w-full flex-wrap items-center gap-x-4 gap-y-1 text-sm font-medium text-[#2c292a] lg:w-auto lg:gap-x-6 lg:gap-y-2 lg:text-[15px]">
          <label className="relative inline-flex items-center">
            <span className="sr-only">Filter by arrival</span>
            <select aria-label="Filter by arrival" className={selectClass} value={newOnly ? "new" : "all"} onChange={(event) => onNew(event.target.value === "new")}>
              <option value="all">New</option><option value="new">New arrivals only</option>
            </select>
            <HomePageDesignIcon name="chevron-down" className="pointer-events-none absolute right-0 brightness-0" />
          </label>
          <button type="button" aria-pressed={availableOnly} onClick={() => onAvailable(!availableOnly)}
            className={`min-h-10 cursor-pointer hover:text-[#bb4218] aria-pressed:text-[#bb4218] lg:min-h-0 ${expanded ? "lg:hidden" : ""}`}>Available</button>
          <button type="button" aria-expanded={mobileFiltersOpen} aria-controls="listing-filter-options"
            onClick={() => setMobileFiltersOpen(!mobileFiltersOpen)}
            className="ml-auto inline-flex min-h-10 items-center gap-1 bg-[#f7f7f7] px-3 hover:bg-[#efefef] lg:hidden">
            Filters <span aria-hidden="true">{mobileFiltersOpen ? "−" : "+"}</span>
          </button>
          <div id="listing-filter-options" className={`${mobileFiltersOpen ? "grid" : "hidden"} w-full max-lg:divide-y max-lg:divide-[#e5e5ea] max-lg:border max-lg:border-[#e5e5ea] lg:contents`}>
            {[...defaultKeys, ...extraKeys].map((key) => (
              <details key={key} name="listing-filters" className={`min-w-0 lg:relative ${extraKeys.includes(key) && !expanded ? "lg:hidden" : ""}`} onKeyDown={(event) => {
                if (event.key === "Escape") {
                  event.currentTarget.open = false;
                  event.currentTarget.querySelector("summary")?.focus();
                }
              }}>
                <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-1.5 whitespace-nowrap px-3 hover:text-[#bb4218] lg:min-h-0 lg:px-0 [&::-webkit-details-marker]:hidden">
                  {expanded && key === "type" ? "Product" : designPreview && key === "finish" ? "Material" : filterLabels[key]}
                  <HomePageDesignIcon name="chevron-down" className="brightness-0" />
                </summary>
                <fieldset aria-label={filterLabels[key]} className="max-h-64 min-w-0 overflow-y-auto bg-white px-2.5 pb-2.5 lg:absolute lg:z-30 lg:mt-2 lg:w-max lg:min-w-36 lg:max-w-[230px] lg:border lg:border-[#e5e5ea] lg:pt-2.5 lg:shadow-lg">
                  {options[key].length ? options[key].map(({ id, label }) => (
                    <label key={id} className="flex min-h-9 cursor-pointer items-center gap-2 px-1.5 py-1.5 text-sm [overflow-wrap:anywhere] hover:bg-[#f5f5f5] lg:min-h-0 lg:text-[13px]">
                      <input type="checkbox" className="shrink-0 accent-[#f15a22]" checked={selected[key].includes(id)}
                        onChange={(event) => onChange(key, event.target.checked ? [...selected[key], id] : selected[key].filter((value) => value !== id))} />
                      {label}
                    </label>
                  )) : <p className="px-1.5 py-1.5 text-xs text-[#727272]">No options available</p>}
                </fieldset>
              </details>
            ))}
          </div>
          <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}
            className="hidden cursor-pointer items-center gap-1 whitespace-nowrap bg-[#f7f7f7] px-3 py-1 hover:bg-[#efefef] lg:inline-flex">
            {expanded ? "Less Filters" : "More Filters"} <span aria-hidden="true">{expanded ? "−" : "+"}</span>
          </button>
        </div>
        <div className="flex w-full min-w-0 flex-wrap items-center justify-between gap-x-3 text-sm leading-6 lg:ml-auto lg:w-auto lg:shrink-0">
          <p aria-live="polite">{loading ? "Loading products…" : `${showSampleChips ? 476 : count} ${count === 1 ? "Item" : "Items"}`}</p>
          <label className="relative inline-flex items-center">
            <span className="sr-only">Sort products</span>
            <select aria-label="Sort products" value={sort} onChange={(event) => onSort(event.target.value)} className={selectClass}>
              <option value="featured">Sort by featured</option><option value="newest">Sort by newest</option>
              <option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option><option value="name">Sort by name</option>
            </select>
            <HomePageDesignIcon name="chevron-down" className="pointer-events-none absolute right-0 brightness-0" />
          </label>
        </div>
      </div>
      <div className="mt-1 flex flex-wrap content-start items-center gap-2 text-xs text-[#575757] max-lg:empty:hidden lg:min-h-7" aria-label="Active filters">
        {showSampleChips && ["Category: Sofa", "Category: Chair", "Product Type: Arm Chair"].map((label) =>
          <span className="border border-[#e5e5ea] bg-[#fafafa] px-2 py-1 leading-4" key={label}>{label} ×</span>)}
        {chips.map(({ key, id, label }) => (
          <button key={`${key}:${id}`} type="button" aria-label={`Remove ${filterLabels[key]} filter: ${label}`}
            className="cursor-pointer border border-[#e5e5ea] bg-[#fafafa] px-2 py-1 leading-4 hover:bg-[#f3f3f3]"
            onClick={() => onChange(key, selected[key].filter((value) => value !== id))}>{filterLabels[key]}: {label} ×</button>
        ))}
        {searchTerm && <button type="button" className="cursor-pointer border border-[#e5e5ea] bg-[#fafafa] px-2 py-1 leading-4" onClick={onClearSearch} aria-label={`Remove search filter: ${searchTerm}`}>Search: {searchTerm} ×</button>}
        {newOnly && <button type="button" className="cursor-pointer border border-[#e5e5ea] bg-[#fafafa] px-2 py-1 leading-4" onClick={() => onNew(false)} aria-label="Remove New filter">New ×</button>}
        {availableOnly && <button type="button" className="cursor-pointer border border-[#e5e5ea] bg-[#fafafa] px-2 py-1 leading-4" onClick={() => onAvailable(false)} aria-label="Remove Available filter">Available ×</button>}
        {hasSelection && <button type="button" onClick={onClear} className="cursor-pointer p-1 font-semibold underline underline-offset-2">Clear filters</button>}
      </div>
    </section>
  );
}
