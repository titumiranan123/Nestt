import { catalogImageUrl, type ProductDetail, type ProductSpecification } from "@/lib/catalog";

export function ProductSpecifications({ specification }: { specification: ProductSpecification }) {
  const image = catalogImageUrl(specification.image);

  return (
    <>
      {image && <img src={image} alt="Product specification diagram" className="mb-4 h-auto w-full" />}
      {!!specification.specs?.length && <dl className="divide-y divide-[#ededed]">
        {specification.specs.map(({ id, label, value }) => (
          <div key={id} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] gap-4 py-3">
            <dt className="text-[#777]">{label}</dt>
            <dd className="text-base font-medium text-[#333]">{value}</dd>
          </div>
        ))}
      </dl>}
    </>
  );
}

export function CareAndAssembly({ product }: { product: ProductDetail }) {
  const { careItems, assemblyRequired, assemblyDuration, assemblyPdfUrl } = product;
  const guide = catalogImageUrl(assemblyPdfUrl);
  const duration = assemblyDuration ?? 0;
  return (
    <div className="space-y-5 wrap-anywhere">
      {(!!careItems?.length || typeof assemblyRequired === "boolean" || duration > 0) && <ul className="list-disc pl-5 text-[#333]">
        {careItems?.map((item) => <li key={item.id} className="whitespace-pre-line">
          {item.title}{item.description && <>: {item.description}</>}
        </li>)}
        {typeof assemblyRequired === "boolean" ? <li>
          {assemblyRequired ? "Some assembly required" : "Arrives assembled"}{duration > 0 && ` (approximately ${duration} minutes)`}
        </li> : duration > 0 && <li>Assembly takes approximately {duration} minutes</li>}
      </ul>}
      {guide && <a href={guide} target="_blank" rel="noreferrer"
        className="inline-block font-semibold text-[#f15a22] underline underline-offset-2 hover:text-[#ba481b]">
        View assembly instructions (PDF)
      </a>}
    </div>
  );
}
