import { homePageTestimonials } from "./nestt-furniture-home-page-content";
import { HomePageDesignIcon } from "./nestt-furniture-home-page-icons";

export function NesttFurnitureHomePageTestimonialsSection() {
  return (
    <section aria-labelledby="testimonials-title" className="sectionarea grid gap-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="grid gap-1">
          <p className="flex items-center gap-2 text-base font-bold leading-6">
            <span aria-hidden="true" className="flex">
              {Array.from({ length: 5 }, (_, index) => <HomePageDesignIcon key={index} name="review-star" />)}
            </span>
            4.9 / 5 Rated
          </p>
          <h2 id="testimonials-title" className="text-2xl font-extrabold leading-8">Trusted by 18,500+ Discerning Homes</h2>
        </div>
        <p className="flex items-center gap-2 text-xs font-bold uppercase leading-4 text-[#727272]"><HomePageDesignIcon name="verified" />100% verified Nestt purchases</p>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        {homePageTestimonials.map(({ name, location, quote }) => (
          <figure key={name} className="flex min-h-[162px] flex-col justify-between border border-[#f5f5f5] bg-white p-5 shadow-[0_1px_1px_rgba(0,0,0,0.05)]">
            <blockquote className="max-w-[350px] text-xs italic leading-[19.5px]">“{quote}”</blockquote>
            <figcaption className="mt-4 flex items-center gap-3 border-t border-[#f5f5f5] pt-3">
              <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-[#f15a22] font-[family-name:var(--font-nestt-montserrat)] text-xs font-bold text-white">
                {name.split(" ").map((part) => part[0]).join("")}
              </span>
              <div>
                <p className="font-[family-name:var(--font-nestt-montserrat)] text-xs font-bold leading-4">{name}</p>
                <p className="font-[family-name:var(--font-nestt-inter)] text-[10px] leading-[15px] text-[#727272]">{location}</p>
              </div>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
