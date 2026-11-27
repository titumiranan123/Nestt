import { Check, CircleHelp, Info, TriangleAlert, X, type LucideIcon } from "lucide-react";
import { createRoot, type Root } from "react-dom/client";
import type { SweetAlertIcon, SweetAlertOptions } from "sweetalert2";

const alertIcons: Record<SweetAlertIcon, LucideIcon> = {
  success: Check,
  error: X,
  warning: TriangleAlert,
  info: Info,
  question: CircleHelp,
};

type AlertIconOptions = Pick<SweetAlertOptions, "icon" | "iconHtml" | "didOpen" | "didDestroy">;

export function alertIconOptions(icon: SweetAlertIcon): AlertIconOptions {
  const Icon = alertIcons[icon];
  let root: Root | undefined;

  return {
    icon,
    iconHtml: '<span class="inline-flex" data-alert-icon aria-hidden="true"></span>',
    didOpen(popup) {
      const target = popup.querySelector("[data-alert-icon]");
      if (!target?.isConnected) return;
      root = createRoot(target);
      root.render(<Icon aria-hidden="true" size="0.75em" />);
    },
    didDestroy() {
      root?.unmount();
      root = undefined;
    },
  };
}
