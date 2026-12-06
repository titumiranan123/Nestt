import { CreditCard, Headset, ShieldCheck, Truck } from "lucide-react";

const benefits = [
  { icon: Truck, title: "Delivery & Installation", description: "Learn about delivery and installation for your order." },
  { icon: CreditCard, title: "Payment & EMI", description: "Explore available payment methods and EMI options." },
  { icon: ShieldCheck, title: "Warranty Protection", description: "Find out about product warranty and care guidance." },
  { icon: Headset, title: "After-Sales Support", description: "Get in touch with our team for assistance after your purchase." },
];

export function WhyChooseNesttSection() {
  return (
    <section aria-labelledby="why-choose-nestt" className="w-full bg-[#f5f5f4] py-8 sm:py-10">
      <div className="mx-auto w-full max-w-[1440px] px-5 sm:px-6">
        <h2 id="why-choose-nestt" className="!m-0 text-center !text-[26px] !leading-tight !font-medium !tracking-normal text-[#191919] sm:!text-[32px]">Why Choose Nestt</h2>
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {benefits.map(({ icon: Icon, title, description }) => (
            <article key={title} className="flex min-h-[180px] flex-col items-center rounded-md border border-[#e7e7e5] bg-white px-5 py-7 text-center">
              <Icon aria-hidden="true" size={28} strokeWidth={1.4} className="shrink-0 text-[#f15a22]" />
              <h3 className="!mb-0 !mt-5 !text-base !leading-6 !font-medium !tracking-normal text-[#191919]">{title}</h3>
              <p className="!mb-0 !mt-2 max-w-[280px] !text-sm !leading-6 !font-normal !text-[#727272]">{description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
