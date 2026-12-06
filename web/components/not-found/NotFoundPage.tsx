import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Search } from "lucide-react";
import { StorefrontChrome } from "@/components/navigation/StorefrontChrome";
import { homePageFont } from "@/lib/fonts";

type NotFoundPageProps = { kind?: "page" | "product" | "unavailable" };

export function NotFoundPage({ kind = "page" }: NotFoundPageProps) {
  const isProduct = kind !== "page";
  const isUnavailable = kind === "unavailable";

  return (
    <StorefrontChrome>
      <main className={`${homePageFont.className} bg-[#f7f5f2] text-[#191919]`}>
        <div className="mx-auto grid w-full max-w-[1600px] items-center gap-10 px-[clamp(20px,4vw,72px)] py-14 md:grid-cols-2 md:gap-[clamp(40px,7vw,110px)] md:py-20 lg:py-24">
          <div className="max-w-[620px]">
            <p className="flex items-center gap-3 text-[11px] font-extrabold tracking-[.14em] text-[#ef5923]">
              <span className="h-px w-8 bg-[#ef5923]" aria-hidden="true" />
              {isUnavailable ? "PRODUCT TEMPORARILY UNAVAILABLE" : isProduct ? "PRODUCT NOT FOUND" : "404 / PAGE NOT FOUND"}
            </p>
            <h1 className="mt-6 text-[clamp(42px,5vw,72px)] leading-[1.08] font-bold tracking-[-.04em]">
              {isUnavailable ? <>This piece is <span className="text-[#f15a22]">taking a little break.</span></> : isProduct ? <>This piece is <span className="text-[#f15a22]">hard to find.</span></> : <>Looks like you’ve <span className="text-[#f15a22]">wandered off.</span></>}
            </h1>
            <p className="mt-5 max-w-[460px] text-base leading-[1.7] text-[#575757]">
              {isUnavailable ? "We can’t load this product right now. Please try again in a little while, or explore our collection." : isProduct ? "The product you’re looking for may have moved or is no longer available. Explore our collection to find something else you’ll love." : "We couldn’t find the page you’re looking for. It may have moved, or the address may be incorrect. Let’s get you back to a place that feels like home."}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-6">
              <Link href={isProduct ? "/products" : "/"} className="inline-flex min-h-[52px] items-center justify-center gap-8 bg-[#f15a22] px-[22px] text-sm font-bold text-white transition-colors hover:bg-[#d74a15] focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-[#f15a22]">
                {isProduct ? "Browse furniture" : "Back to home"} <ArrowUpRight size={18} aria-hidden="true" />
              </Link>
              <Link href={isProduct ? "/" : "/products"} className="inline-flex items-center gap-2.5 text-sm font-bold transition-colors hover:text-[#d74a15] focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-[#f15a22]">
                {isProduct ? <ArrowLeft size={16} aria-hidden="true" /> : <Search size={16} aria-hidden="true" />}
                {isProduct ? "Back to home" : "Explore furniture"}
              </Link>
            </div>
          </div>
          <div className="relative min-w-0">
            <img className="block h-[280px] w-full object-cover sm:h-[360px] md:h-[clamp(360px,35vw,500px)]" src={isProduct ? "/assets/home-sections/sofas.webp" : "/assets/rooms/living-room.jpg"} alt="" />
            <div className="absolute right-0 bottom-0 flex items-center gap-8 bg-white px-5 py-4 text-[10px] font-extrabold tracking-[.12em] text-[#292929] sm:px-6">
              {isProduct ? "MADE FOR EVERYDAY LIVING" : "THERE’S MORE TO EXPLORE"} <ArrowUpRight className="text-[#f15a22]" size={18} aria-hidden="true" />
            </div>
          </div>
        </div>
      </main>
    </StorefrontChrome>
  );
}
