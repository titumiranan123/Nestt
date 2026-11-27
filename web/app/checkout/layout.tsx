import type { ReactNode } from "react";
import { StorefrontChrome } from "@/components/navigation/StorefrontChrome";
import { homePageFont } from "@/lib/fonts";

export default function CheckoutLayout({ children }: { children: ReactNode }) {
  return (
    <div className={`${homePageFont.className} [font-variation-settings:'opsz'_14]`}>
      <StorefrontChrome>{children}</StorefrontChrome>
    </div>
  );
}
