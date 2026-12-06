"use client";

import { useState } from "react";
import { catalogImageUrl, type ProductDetailVariant } from "@/lib/catalog";
import { PlusIcon } from "./ProductDetailsIcons";

type Choice = { id: string; label: string; image?: string; swatch?: string | null };
type Group = { label: string; choices: Map<string, Choice> };

export function ProductOptions({
  variants,
  selected,
  onChange,
}: {
  variants: ProductDetailVariant[];
  selected: ProductDetailVariant;
  onChange: (id: string) => void;
}) {
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const groups = new Map<string, Group>();
  const selections = new Map<string, Map<string, string>>();

  for (const variant of variants) {
    const values = new Map<string, string>();
    for (const option of variant.variantOptions ?? []) {
      const { attributeId, attributeOptionId, attributeName, displayValue, displayImage, swatch } = option;
      if (!attributeId || !attributeOptionId || !attributeName || !displayValue) continue;

      const group = groups.get(attributeId) ?? { label: attributeName, choices: new Map<string, Choice>() };
      group.choices.set(attributeOptionId, {
        id: attributeOptionId, label: displayValue, image: catalogImageUrl(displayImage), swatch,
      });
      groups.set(attributeId, group);
      values.set(attributeId, attributeOptionId);
    }
    selections.set(variant.id, values);
  }

  // Preserve access to legacy variants and variants that share the same attributes.
  const combinations = variants.map((variant) => {
    const values = selections.get(variant.id);
    return Array.from(groups.keys(), (key) => values?.get(key) ?? "");
  });
  const needsVariantSelector = combinations.some((values) => !values.length || values.includes(""))
    || new Set(combinations.map((values) => JSON.stringify(values))).size !== variants.length;

  const selectedValues = selections.get(selected.id);

  function choose(groupId: string, choiceId: string) {
    if (groupId === "variant") {
      onChange(choiceId);
    } else {
      let best: ProductDetailVariant | undefined;
      let bestScore = -1;
      for (const variant of variants) {
        const values = selections.get(variant.id);
        if (values?.get(groupId) !== choiceId) continue;
        const score = Array.from(values).filter(([key, value]) => key !== groupId && selectedValues?.get(key) === value).length;
        if (score > bestScore) {
          best = variant;
          bestScore = score;
        }
      }
      if (best) onChange(best.id);
    }
  }

  const rows = needsVariantSelector
    ? [{
        id: "variant", label: "Options", selectedId: selected.id,
        choices: variants.map(({ id, name }) => ({ id, label: name } as Choice)),
      }]
    : Array.from(groups, ([id, group]) => ({
        id, label: group.label, selectedId: selectedValues?.get(id), choices: Array.from(group.choices.values()),
      }));

  return rows.map(({ id, label, selectedId, choices }, index) => {
    const isOpen = openGroup === id;
    const selectedChoice = choices.find((choice) => choice.id === selectedId);
    return (
      <div key={id} className={`border-b border-[#e5e5ea] py-4 ${index === 0 ? "lg:pt-0" : ""}`}>
        <button type="button" aria-expanded={isOpen} onClick={() => setOpenGroup(isOpen ? null : id)}
          className="flex min-h-9 w-full cursor-pointer items-center text-left text-base font-semibold leading-6 hover:text-[#b2421b] lg:min-h-5 lg:text-lg">
          <span className="flex-1">{label} <span className="ml-1 text-sm font-normal text-[#737373]">{choices.length} {choices.length === 1 ? "Option" : "Options"}</span></span>
          <PlusIcon className={`size-5 text-[#505050] transition-transform ${isOpen ? "rotate-45" : ""}`} />
        </button>
        {!isOpen && selectedChoice && <div className="mt-2 flex items-center gap-2 text-base leading-6 text-[#303030]">
          {(selectedChoice.swatch || selectedChoice.image) && <span className="size-5 shrink-0 overflow-hidden rounded-sm border border-black/15" style={{ backgroundColor: selectedChoice.swatch ?? "#efeee9" }}>
            {selectedChoice.image && <img src={selectedChoice.image} alt="" className="size-full object-cover" />}
          </span>}
          <span>{selectedChoice.label}</span>
        </div>}
        {isOpen && <div role="group" aria-label={`${label} options`} className="mt-3 flex flex-wrap gap-2">
          {choices.map((choice) => (
            <button type="button" key={choice.id} aria-pressed={selectedId === choice.id} onClick={() => choose(id, choice.id)}
              className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded border border-[#ddd] bg-white px-3 py-2 text-sm text-[#303030] transition-colors hover:border-[#999] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f15a22] aria-pressed:border-[#f15a22] aria-pressed:bg-[#fff7f3] aria-pressed:font-semibold aria-pressed:text-[#a93917]">
              {(choice.swatch || choice.image) && <span className="size-5 shrink-0 overflow-hidden rounded-sm border border-black/15" style={{ backgroundColor: choice.swatch ?? "#efeee9" }}>
                {choice.image && <img src={choice.image} alt="" className="size-full object-cover" />}
              </span>}
              {choice.label}
            </button>
          ))}
        </div>}
      </div>
    );
  });
}
