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
    setOpenGroup(null);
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
    const swatches = choices.filter((choice) => choice.image || choice.swatch);

    return (
      <div key={id} className={`border-b border-[#e5e5ea] py-2.5 ${swatches.length ? "lg:py-[18px]" : index === 0 ? "lg:pb-4 lg:pt-0" : "lg:py-2"}`}>
        <button type="button" aria-expanded={isOpen} onClick={() => setOpenGroup(isOpen ? null : id)}
          className="flex min-h-9 w-full cursor-pointer items-center text-left text-sm font-semibold leading-5 hover:text-[#b2421b] lg:min-h-5 lg:text-base">
          <span className="flex-1">{label} <span className="ml-1 text-[11px] font-normal text-[#737373] lg:text-xs">{choices.length} {choices.length === 1 ? "Option" : "Options"}</span></span>
          <PlusIcon className={`size-5 text-[#505050] transition-transform ${isOpen ? "rotate-45" : ""}`} />
        </button>
        <div className="flex min-h-5 flex-col items-start justify-between gap-2 text-sm leading-5 text-[#303030] lg:flex-row">
          <span>{selectedChoice?.label}</span>
          {!!swatches.length && <div className="min-w-0 lg:shrink-0">
            <button type="button" aria-expanded={isOpen} aria-label={`More ${label} options`}
              onClick={() => setOpenGroup(isOpen ? null : id)} className="block min-h-7 cursor-pointer text-xs leading-[18px] text-[#737373] hover:underline lg:min-h-0">
              +more options
            </button>
            <div className="mt-0.5 flex flex-wrap gap-1 lg:max-w-32 lg:gap-px">
              {swatches.map((choice) => (
                <button key={choice.id} type="button" onClick={() => choose(id, choice.id)}
                  aria-label={`Select ${label}: ${choice.label}`} aria-pressed={selectedId === choice.id}
                  className="group grid size-9 cursor-pointer place-items-center hover:bg-[#f5f5f5] lg:size-[15px]">
                  <span className="size-6 group-aria-pressed:outline group-aria-pressed:outline-offset-[-1px] group-aria-pressed:outline-[#222] lg:size-full"
                    style={{ backgroundColor: choice.swatch ?? "#efeee9" }}>
                    {choice.image && <img src={choice.image} alt="" className="size-full object-cover" />}
                  </span>
                </button>
              ))}
            </div>
          </div>}
        </div>
        {isOpen && <div className="mt-2 flex flex-wrap gap-1.5">
          {choices.map((choice) => (
            <button type="button" key={choice.id} aria-pressed={selectedId === choice.id} onClick={() => choose(id, choice.id)}
              className="min-h-9 cursor-pointer border border-[#ddd] px-2 py-1 text-xs hover:border-[#999] aria-pressed:border-[#f15a22] aria-pressed:text-[#a93917] lg:min-h-0 lg:text-[11px]">
              {choice.label}
            </button>
          ))}
        </div>}
      </div>
    );
  });
}
