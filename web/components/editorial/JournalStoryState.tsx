import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { homePageFont } from "@/lib/fonts";
import { StorefrontChrome } from "@/components/navigation/StorefrontChrome";

export function JournalStoryState({ missing = false }: { missing?: boolean }) {
  return <StorefrontChrome><main className={`${homePageFont.className} bg-[#f7f5f2] text-[#191919]`}><div className="mx-auto grid w-full max-w-[1600px] grid-cols-1 items-center gap-9 px-[clamp(20px,4vw,72px)] py-[clamp(56px,7vw,100px)] md:grid-cols-[minmax(0,1fr)_minmax(0,.82fr)] md:gap-[clamp(40px,7vw,110px)]">
    <div className="max-w-[660px]">
      <p className="text-[11px] font-extrabold tracking-[.14em] text-[#ef5923]">THE NESTT JOURNAL / {missing ? "PAGE NOT FOUND" : "A LITTLE PAUSE"}</p>
      <h1 className="my-[18px] text-[clamp(42px,5vw,72px)] leading-[1.08] font-bold tracking-[-.04em] md:my-[22px]">{missing ? <>This story is <em className="not-italic text-[#f15a22]">nowhere to be found.</em></> : <>This story is <em className="not-italic text-[#f15a22]">taking a little break.</em></>}</h1>
      <p className="max-w-[480px] text-base leading-[1.65] text-[#575757]">{missing ? "The story you’re looking for may have moved or is no longer available. There’s plenty more inspiration waiting for you in the journal." : "We can’t load this story right now. Please try again in a little while, or explore more inspiration in the journal."}</p>
      <div className="mt-8 flex flex-wrap items-center gap-6"><Link className="inline-flex min-h-[52px] items-center justify-center gap-7 bg-[#f15a22] px-[22px] text-sm font-bold text-white transition-colors hover:bg-[#d74a15] focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-[#f15a22]" href="/blog">Explore the journal <ArrowUpRight size={18} aria-hidden="true" /></Link><Link className="inline-flex items-center gap-2.5 text-sm font-bold hover:text-[#d74a15] focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-[#f15a22]" href="/"><ArrowLeft size={16} aria-hidden="true" /> Back to home</Link></div>
    </div>
    <div className="relative min-w-0"><img className="block h-[260px] w-full object-cover md:h-[clamp(320px,31vw,460px)]" src="/assets/blog/bedroom.png" alt="" /><span className="absolute right-0 bottom-0 flex items-center gap-7 bg-white px-5 py-[17px] text-[10px] font-extrabold tracking-[.12em] text-[#292929]">ROOM FOR INSPIRATION <ArrowUpRight className="text-[#f15a22]" size={18} aria-hidden="true" /></span></div>
  </div></main></StorefrontChrome>;
}
