import { useState, type ChangeEvent } from "react";
import { modelMaxSize, type ProductModelFiles } from "@/features/products/api";
import type { ProductArAssetInput } from "@/features/products/types";
import { Field, SelectField, TextField, ToggleField } from "./ProductFormFields";

const dimensionLabels = ["Width (mm)", "Depth (mm)", "Height (mm)"];
const removeClass = "text-xs font-semibold text-red-600 hover:underline";
const fileClass = "w-full rounded-lg border border-gray-200 p-1 text-sm text-gray-600 file:mr-3 file:rounded-md file:border-0 file:bg-brand-soft file:px-3 file:py-2 file:font-semibold file:text-brand hover:file:bg-brand/10";

type Props = {
  asset?: ProductArAssetInput | null;
  files?: ProductModelFiles;
  onChange: (asset: ProductArAssetInput | null, files?: ProductModelFiles) => void;
};

export function ProductVariantModelUpload({ asset, files, onChange }: Props) {
  const [error, setError] = useState("");

  function chooseFile(extension: "glb" | "usdz", event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(`.${extension}`) || file.size === 0 || file.size > modelMaxSize) {
      setError(`Choose a .${extension} file up to 20 MB.`);
      return;
    }

    setError("");
    const pending = { id: crypto.randomUUID(), file };
    if (extension === "glb") {
      const nextAsset: ProductArAssetInput = {
        dimensionsMm: asset?.dimensionsMm ?? [0, 0, 0],
        dimensionsVerified: false,
        placement: asset?.placement ?? "floor",
        isPublished: asset?.isPublished ?? true,
        modelUrl: "",
        usdzUrl: null,
      };
      onChange(nextAsset, { ...files, glb: pending });
    } else if (asset) {
      onChange(asset, { ...files, usdz: pending });
    }
  }

  return (
    <section className="space-y-3 rounded-xl border border-gray-200 p-4">
      <div>
        <h3 className="text-sm font-semibold text-gray-800">3D &amp; AR</h3>
        <p className="mt-1 text-xs text-muted">Upload a GLB with embedded textures. Add a USDZ for iOS Quick Look if available.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="GLB model" hint={files?.glb?.file.name ?? (asset?.modelUrl ? "GLB saved. Choose a file to replace it." : "Up to 20 MB.")}>
          <input type="file" accept=".glb,model/gltf-binary" className={fileClass} onChange={(event) => chooseFile("glb", event)} />
        </Field>
        {asset && (
          <div>
            <Field label="USDZ model (optional)" hint={files?.usdz?.file.name ?? (asset.usdzUrl ? "USDZ saved. Choose a file to replace it." : "Up to 20 MB.")}>
              <input type="file" accept=".usdz,model/vnd.usdz+zip" className={fileClass} onChange={(event) => chooseFile("usdz", event)} />
            </Field>
            {(asset.usdzUrl || files?.usdz) && (
              <button type="button" className={`mt-1 ${removeClass}`} onClick={() => onChange({ ...asset, usdzUrl: null }, { glb: files?.glb })}>Remove USDZ</button>
            )}
          </div>
        )}
      </div>
      {error && <p role="alert" className="text-xs text-red-700">{error}</p>}
      {asset && (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            {dimensionLabels.map((label, index) => (
              <TextField key={label} label={label} type="number" step="any" min="0" value={asset.dimensionsMm[index] || ""} onChange={(next) => {
                const dimensionsMm: ProductArAssetInput["dimensionsMm"] = [...asset.dimensionsMm];
                dimensionsMm[index] = Number(next);
                onChange({ ...asset, dimensionsMm, dimensionsVerified: false }, files);
              }} />
            ))}
          </div>
          <div className="grid items-start gap-3 sm:grid-cols-2">
            <SelectField label="Placement" value={asset.placement} options={[{ value: "floor", label: "Floor" }, { value: "wall", label: "Wall" }]} onChange={(next) => {
              if (next === "floor" || next === "wall") onChange({ ...asset, placement: next, dimensionsVerified: false }, files);
            }} />
            <ToggleField label="Publish 3D model" checked={asset.isPublished} onChange={(isPublished) => onChange({ ...asset, isPublished }, files)} />
          </div>
          {asset.placement === "floor" && <ToggleField label="Verify dimensions for Room Planner"
            checked={asset.dimensionsVerified === true}
            onChange={(dimensionsVerified) => onChange({ ...asset, dimensionsVerified }, files)}
            description="Confirm the width, depth and height against the physical variant, including which side faces forward." />}
          <button type="button" className={removeClass} onClick={() => { setError(""); onChange(null); }}>Remove 3D model</button>
        </>
      )}
    </section>
  );
}
