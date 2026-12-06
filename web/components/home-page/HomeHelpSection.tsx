import Link from "next/link";
import { HomePageArrowRightIcon } from "./nestt-furniture-home-page-icons";
const questions = [
  { question: "How can I check delivery and installation options?", answer: "Delivery and installation options can vary by product and location. Contact our customer care team for details about your order." },
  { question: "How can I learn about returns and exchanges?", answer: "Contact customer care to check the applicable return and exchange terms for your purchase." },
  { question: "Where can I find warranty and payment information?", answer: "Please contact customer care for product-specific warranty coverage and available payment options." },
  { question: "Can I see furniture before purchasing?", answer: "Visit our showroom finder to explore available locations and plan your visit." },
];
const guides = [
  {title:"Measure your space", text:"Measure the room, doorways and access route before choosing furniture."},
  {title:"Choose the right fit", text:"Consider how the piece will be used and allow space to move around it."},
  {title:"Explore materials", text:"Check product details for materials, finishes and care instructions."},
];
export function HomeHelpSection() {
  return <section id="faq" aria-labelledby="home-help-title" className="bg-[#f8f7f6]   py-4"><div className="sectionarea"><div className="mb-8"><p className="text-xs font-bold tracking-[0.1em] text-[#f15a22]">HERE TO HELP</p><h2 id="home-help-title" className="mt-2 text-[30px] font-bold tracking-[-0.035em] md:text-[40px]">Advice for a confident choice</h2><p className="mt-2 text-base text-[#575757]">Answers and practical tips for finding furniture that fits your home.</p></div><div className="grid gap-8 lg:grid-cols-2 lg:gap-8"><div><h3 className="mb-4 text-xl font-bold">Frequently Asked Questions</h3><div className="border-t border-[#ddd9d5]">{questions.map(({question,answer})=><details key={question} className="group border-b border-[#ddd9d5]"><summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-base font-semibold marker:content-none">{question}<span aria-hidden="true" className="text-xl font-normal text-[#f15a22] group-open:rotate-45">+</span></summary><p className="pb-4 text-sm leading-6 text-[#575757]">{answer}</p></details>)}</div><a href="mailto:care@nestt.com" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#f15a22] hover:underline">Contact customer care <HomePageArrowRightIcon className="size-4" /></a></div><div><h3 className="mb-4 text-xl font-bold">Furniture Buying Tips</h3><div className="grid gap-3">{guides.map(({title,text},index)=><article key={title} className="flex gap-4 border border-[#e5e1dd] bg-white p-4"><span className="text-sm font-bold text-[#f15a22]">0{index+1}</span><div><h4 className="font-bold">{title}</h4><p className="mt-1 text-sm leading-6 text-[#575757]">{text}</p></div></article>)}</div><Link href="/products" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#f15a22] hover:underline">Explore furniture <HomePageArrowRightIcon className="size-4" /></Link></div></div></div></section>;
}
