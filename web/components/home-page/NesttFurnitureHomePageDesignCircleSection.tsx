import { HomePageNewsletterForm } from "./HomePageNewsletterForm";
import { HomePageDesignIcon } from "./nestt-furniture-home-page-icons";

export function NesttFurnitureHomePageDesignCircleSection() {
  return (
    <section id="newsletter" aria-labelledby="design-circle-title" className="bg-[#f5f5f5] px-5 py-16 text-center">
      <div className="mx-auto flex max-w-[672px] flex-col items-center gap-5">
        <span className="grid size-12 place-items-center rounded-full bg-[#f15a22] shadow-md">
          <HomePageDesignIcon name="design-circle" />
        </span>
        <div className="grid justify-items-center gap-1.5">
          <h2 id="design-circle-title" className="text-[29px] font-extrabold leading-8 sm:text-[36px]">Join the Nestt Design Circle</h2>
          <p className="max-w-[448px] text-sm leading-5 text-[#727272]">
            Subscribe for private preview lookbooks, seasonal offers, and<br className="hidden sm:block" />{" "}
            <strong className="font-bold text-[#f15a22]">exclusive member-only rewards.</strong>
          </p>
        </div>
        <HomePageNewsletterForm />
        <p className="text-xs leading-[16.5px] text-[#727272]">
          By registering, you agree to Nestt&apos;s Terms and Privacy Policy. Unsubscribe anytime.
        </p>
      </div>
    </section>
  );
}
