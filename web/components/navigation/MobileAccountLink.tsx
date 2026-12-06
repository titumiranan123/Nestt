import Link from "next/link";
import { HomePageUserIcon } from "@/components/home-page/nestt-furniture-home-page-icons";

export function MobileAccountLink({ onNavigate }: { onNavigate: () => void }) {
  return (
    <div className="shrink-0 border-t border-[#eeece8] bg-[#faf9f7] p-4">
      <Link href="/account" onClick={onNavigate} className="flex min-h-12 items-center gap-3 rounded-md px-2 text-sm font-semibold text-[#252522] transition-colors hover:bg-white hover:text-[#f15a22] focus-visible:outline-2 focus-visible:outline-[#f15a22]">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white text-[#252522]"><HomePageUserIcon className="size-5" /></span>
        <span className="flex-1">My account</span>
        <span aria-hidden="true" className="text-lg font-normal text-[#888]">→</span>
      </Link>
    </div>
  );
}
