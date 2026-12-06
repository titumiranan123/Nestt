import { homePageServiceBenefits } from "./nestt-furniture-home-page-content";
import { HomePageDesignIcon } from "./nestt-furniture-home-page-icons";

export function NesttFurnitureHomePageServiceBenefitsSection() {
  return (
    <section id="service-benefits" aria-label="Nestt services" className="sectionarea grid gap-3 border-b border-[#f5f5f5] pb-[48.5px] sm:grid-cols-2 lg:grid-cols-4">
      {homePageServiceBenefits.map(({ icon, title, description }) => (
        <article className="flex min-h-[136px] items-start gap-3.5 border border-[#f5f5f5] bg-[#f5f5f7] p-4" key={title}>
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[rgba(226,27,34,0.1)]"><HomePageDesignIcon name={icon} /></span>
          <div className="grid max-w-[190px] gap-1">
            <h3 className="text-sm font-bold leading-5">{title}</h3>
            <p className="text-xs leading-[19.5px] text-[#727272]">{description}</p>
          </div>
        </article>
      ))}
    </section>
  );
}
