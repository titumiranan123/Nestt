import type { ReactNode } from "react";

export default function OrdersLayout({ children }: { children: ReactNode }) {
  return (
    <div className="font-sans tracking-[-0.005em] [&_h1]:tracking-[-0.025em] [&_h2]:tracking-[-0.025em] [&_h3]:tracking-[-0.025em] [&_p]:leading-[1.45] [&_td]:leading-[1.45] [&_th]:leading-[1.45] [&_label]:leading-[1.45] [&_button]:leading-[1.45] [&_input]:leading-[1.45] [&_select]:leading-[1.45] [&_textarea]:leading-[1.45] [&_th]:tracking-[0.055em] [&_.uppercase]:tracking-[0.055em]">
      {children}
    </div>
  );
}
