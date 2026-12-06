import { ArrowUpRight, CreditCard, Headset, Wrench } from "lucide-react";

const services = [
  {
    icon: Headset,
    number: "01",
    title: "Talk to an expert",
    description: "Need a little guidance? Our team is here to help you find the right pieces for your space.",
    action: "Get in touch",
    subject: "Furniture advice",
  },
  {
    icon: Wrench,
    number: "02",
    title: "Delivery & installation",
    description: "From delivery to getting everything in place, ask us about the options available for your order.",
    action: "Ask about installation",
    subject: "Delivery and installation",
  },
  {
    icon: CreditCard,
    number: "03",
    title: "Flexible payments",
    description: "Make room for what you love. Get in touch to learn about available payment and EMI options.",
    action: "Explore payment options",
    subject: "Payment and EMI options",
  },
];

export function NesttServicesSection() {
  return (
    <section aria-labelledby="nestt-services-title" className="py-8 sm:py-12">
      <div className="sectionarea">
        <div className="bg-[#f7f5f2] px-6 py-10 sm:px-10 sm:py-12 lg:px-14">
          <div className="flex flex-col gap-3 border-b border-[#ded9d2] pb-8 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-bold tracking-[0.14em] text-[#f15a22]">THE NESTT EXPERIENCE</p>
              <h2 id="nestt-services-title" className="mt-3 text-[30px] font-bold leading-tight tracking-[-0.035em] md:text-[40px]">Here for every step home.</h2>
            </div>
            <p className="max-w-xs text-sm leading-6 text-[#62605d]">Thoughtful support, from finding your favourite pieces to making them feel at home.</p>
          </div>
          <div className="grid md:grid-cols-3">
            {services.map(({ icon: Icon, number, title, description, action, subject }) => (
              <article key={title} className="flex flex-col border-b border-[#ded9d2] py-8 last:border-b-0 last:pb-0 md:border-b-0 md:border-r md:px-8 md:pb-0 md:first:pl-0 md:last:border-r-0 md:last:pr-0">
                <div className="flex items-start justify-between">
                  <span className="grid size-12 place-items-center rounded-full bg-[#fbe7dc] text-[#e65320]"><Icon aria-hidden="true" size={22} strokeWidth={1.6} /></span>
                  <span className="text-xs font-semibold tracking-wider text-[#a49c94]">{number}</span>
                </div>
                <h3 className="mt-6 text-xl font-bold tracking-[-0.025em]">{title}</h3>
                <p className="mt-3 max-w-sm flex-1 text-sm leading-6 text-[#62605d]">{description}</p>
                <a href={`mailto:care@nestt.com?subject=${encodeURIComponent(subject)}`} className="mt-6 inline-flex w-fit items-center gap-2 text-sm font-semibold text-[#d94e1b] hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#f15a22]">{action}<ArrowUpRight aria-hidden="true" size={16} /></a>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
