import { Suspense } from "react";
import { NesttFurnitureHomePageBestSellingProductsSection } from "./NesttFurnitureHomePageBestSellingProductsSection";
import { NesttFurnitureHomePageBudgetSection } from "./NesttFurnitureHomePageBudgetSection";
import { NesttFurnitureHomePageCategoryShoppingSection } from "./NesttFurnitureHomePageCategoryShoppingSection";
import { NesttFurnitureHomePageDesignCircleSection } from "./NesttFurnitureHomePageDesignCircleSection";
import { NesttFurnitureHomePageFooter } from "./NesttFurnitureHomePageFooter";
import { NesttFurnitureHomePageFurnitureExperienceSection } from "./NesttFurnitureHomePageFurnitureExperienceSection";
import { NesttFurnitureHomePageHardwoodPromotionSection } from "./NesttFurnitureHomePageHardwoodPromotionSection";
import { HeroSection } from "./HeroSection";
import { NesttFurnitureHomePagePopularBundlesSection } from "./NesttFurnitureHomePagePopularBundlesSection";
import { NesttFurnitureHomePageRecommendedProductsSection } from "./NesttFurnitureHomePageRecommendedProductsSection";
import { NesttFurnitureHomePageRoomFitSection } from "./NesttFurnitureHomePageRoomFitSection";
import { NesttFurnitureHomePageRoomShoppingSection } from "./NesttFurnitureHomePageRoomShoppingSection";
import { NesttFurnitureHomePageServiceBenefitsSection } from "./NesttFurnitureHomePageServiceBenefitsSection";
import { NesttFurnitureHomePageTestimonialsSection } from "./NesttFurnitureHomePageTestimonialsSection";
import { NesttFurnitureHomePageFreshArrivalsSection } from "./NesttFurnitureHomePageFreshArrivalsSection";
import { NesttFurnitureHomePageVirtualShowroomSection } from "./NesttFurnitureHomePageVirtualShowroomSection";
import { homePageAccentFont, homePageFont, siteFont } from "@/lib/fonts";

export function NesttFurnitureHomePage({
  designPreview = false,
}: {
  designPreview?: boolean;
}) {
  return (
    <div
      className={`${homePageFont.className} ${homePageAccentFont.variable} ${siteFont.variable} relative overflow-x-clip bg-white text-[#191919] [font-variation-settings:'opsz'_14]`}
    >
      <main>
        <HeroSection />
        <NesttFurnitureHomePageFurnitureExperienceSection />
        <NesttFurnitureHomePageRoomShoppingSection />
        <Suspense fallback={null}>
          <NesttFurnitureHomePageCategoryShoppingSection
            designPreview={designPreview}
          />
        </Suspense>
        <NesttFurnitureHomePageBudgetSection />
        <Suspense fallback={null}>
          <NesttFurnitureHomePageRecommendedProductsSection
            designPreview={designPreview}
          />
        </Suspense>
        <div className="bg-[#f5f5f5] px-5 py-12 sm:px-6">
          <div className="mx-auto flex max-w-[1392px] flex-col gap-12">
            <NesttFurnitureHomePageHardwoodPromotionSection
              designPreview={designPreview}
            />
            <Suspense fallback={null}>
              <NesttFurnitureHomePageFreshArrivalsSection
                designPreview={designPreview}
              />
            </Suspense>
          </div>
        </div>
        <NesttFurnitureHomePagePopularBundlesSection
          designPreview={designPreview}
        />
        <NesttFurnitureHomePageVirtualShowroomSection />
        <Suspense fallback={null}>
          <NesttFurnitureHomePageBestSellingProductsSection
            designPreview={designPreview}
          />
        </Suspense>
        <NesttFurnitureHomePageRoomFitSection />
        <div className="mx-auto max-w-[1440px] space-y-12 px-5 py-16 sm:px-6">
          <NesttFurnitureHomePageServiceBenefitsSection />
          <NesttFurnitureHomePageTestimonialsSection />
        </div>
        <NesttFurnitureHomePageDesignCircleSection />
      </main>
      <NesttFurnitureHomePageFooter />
    </div>
  );
}
