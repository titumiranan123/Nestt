export type HomePageImageCard = {
  label: string;
  title: string;
  description: string;
  image: string;
  action: "Explore" | "Try AR";
  href: string;
};

export const homePageRoomLinks = [
  { name: "Living Room", image: "/assets/figma-home/room-living.png", href: "/products?category=sofas-sectionals" },
  { name: "Bedroom", image: "/assets/figma-home/room-bedroom.png", href: "/products?category=beds-bedroom" },
  { name: "Dining Room", image: "/assets/figma-home/room-dining.png", href: "/products?category=tables" },
  { name: "Home Office", image: "/assets/figma-home/room-office.png", href: "/products?category=chairs-ottomans" },
];

export const homePageExperienceCards: HomePageImageCard[] = [
  { label: "VR Showroom", title: "Step Into Your Dream Home", description: "Explore an immersive virtual showroom from anywhere.", image: "/assets/figma-home/feature-showroom.png", action: "Explore", href: "#showrooms" },
  { label: "Augmented Reality", title: "See It in Your Space", description: "Visualize furniture in your room before making a decision.", image: "/assets/figma-home/feature-ar.png", action: "Try AR", href: "/room-planner" },
];

export const homePageFitSpaces = [
  { name: "Japandi Modern", description: "Low profile & blonde beech", image: "/assets/figma-home/fit-japandi.png", crop: "w-[244.68%] left-[-72.34%]" },
  { name: "Mid-Century Modern", description: "Dark oak & cognac saddle leather", image: "/assets/figma-home/fit-midcentury.png", crop: "w-[238.69%] left-[-69.34%]" },
  { name: "Urban Minimalist", description: "Clean geometry & woven linen", image: "/assets/figma-home/fit-minimal.png", crop: "w-[244.67%] left-[-72.34%]" },
];

export const homePageServiceBenefits = [
  { icon: "assembly", title: "White-Glove Assembly", description: "Nationwide delivery with hassle-free unboxing and structural installation by certified Nestt technicians." },
  { icon: "returns", title: "Easy 14-Day Returns", description: "Evaluate scale in your home setting. If it doesn't align with your aesthetic, enjoy quick pickup support." },
  { icon: "financing", title: "0% EMI Financing", description: "Convenient zero-interest monthly installments up to 24 months through 25+ partner banks." },
  { icon: "warranty", title: "10-Year Warranty", description: "Guaranteed protection against wood seasoning defects, pest infestation, and joint failures." },
];

export const homePageTestimonials = [
  { quote: "The robotic joinery on the Kyoto extendable dining table is flawless. You cannot see or feel any gaps. Delivery team in Gulshan completed setup in under 20 minutes.", name: "Tariq Siddiqui", location: "Architect • Studio ArchiForm" },
  { quote: "Tested our living room layout using Nestt's WebAR feature beforehand. When the actual Sylvan hydraulic bed and sofa arrived, the scale and timber tone matched 1:1.", name: "Nadia Mansoor", location: "Banani Residence, Dhaka" },
  { quote: "Nestt defines modern furniture excellence in the country. Four years after purchase, our executive writing desk still looks crisp, sturdy, and immaculate.", name: "Rehan Ahmed", location: "Design Director • Minimalist Labs" },
];
