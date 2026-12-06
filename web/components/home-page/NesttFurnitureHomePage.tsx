import { TrustedCompanies } from "@/components/shared/TrustedCompanies";
import { NewlyReleasedShorts } from "@/components/shorts/NewlyReleasedShorts";
import { Suspense } from "react";
import { HeroSectionData, HeroSectionFallback } from "./HeroSectionData";
import { NesttFurnitureHomePageRoomShoppingSection } from "./NesttFurnitureHomePageRoomShoppingSection";
import { PopularFurnitureSection } from "./PopularFurnitureSection";
import { NesttFurnitureHomePageRecommendedProductsSection } from "./NesttFurnitureHomePageRecommendedProductsSection";
import { NesttFurnitureHomePageBudgetSection } from "./NesttFurnitureHomePageBudgetSection";
import { NesttFurnitureHomePageFreshArrivalsSection } from "./NesttFurnitureHomePageFreshArrivalsSection";
import { NesttFurnitureHomePageHardwoodPromotionSection } from "./NesttFurnitureHomePageHardwoodPromotionSection";
import { OfficeCollectionSection } from "./OfficeCollectionSection";
import { GetTheLookData } from "./GetTheLookData";
import { ExperienceSection } from "./ExperienceSection";
import { NesttFurnitureHomePageRoomFitSection } from "./NesttFurnitureHomePageRoomFitSection";
import { ShoppingConfidenceSection } from "./ShoppingConfidenceSection";
import { BrandQualitySection } from "./BrandQualitySection";
import { NesttFurnitureHomePageFooter } from "./NesttFurnitureHomePageFooter";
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
        <Suspense fallback={<HeroSectionFallback />}>
          <HeroSectionData designPreview={designPreview} />
        </Suspense>
        <NesttFurnitureHomePageRoomShoppingSection />
        <PopularFurnitureSection />
        <Suspense fallback={null}>
          <NesttFurnitureHomePageRecommendedProductsSection
            designPreview={designPreview}
          />
        </Suspense>
        <NesttFurnitureHomePageHardwoodPromotionSection
          designPreview={designPreview}
        />
        <NesttFurnitureHomePageBudgetSection />
        <Suspense fallback={null}>
          <NesttFurnitureHomePageFreshArrivalsSection />
        </Suspense>
        <OfficeCollectionSection />
        <Suspense fallback={null}>
          <GetTheLookData />
        </Suspense>
        <ExperienceSection />
        <TrustedCompanies />
        <BrandQualitySection />
        <NewlyReleasedShorts />
        <NesttFurnitureHomePageRoomFitSection />
        <ShoppingConfidenceSection />
      </main>
      <NesttFurnitureHomePageFooter />
    </div>
  );
}
