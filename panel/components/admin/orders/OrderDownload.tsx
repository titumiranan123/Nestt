"use client";

import { Download } from "lucide-react";
import { useState } from "react";
import { ordersApi } from "@/features/orders/api";
import { getErrorMessage } from "@/lib/api/errors";
import { showAdminNotice } from "@/lib/admin-swal";
import { orderButton, orderIconButton } from "./orderUi";

export function saveOrderFile(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function OrderDownload({ id, code, iconOnly = false }: { id: string; code: string; iconOnly?: boolean }) {
  const [downloading, setDownloading] = useState(false);

  async function download() {
    setDownloading(true);
    try {
      const file = await ordersApi.invoice(id);
      saveOrderFile(file, `${code}-invoice.pdf`);
    } catch (error) {
      await showAdminNotice("Invoice could not be downloaded", getErrorMessage(error), "error");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <button type="button" disabled={downloading} onClick={() => void download()} aria-label="Download invoice" title="Download invoice"
      className={iconOnly ? orderIconButton : orderButton}>
      <Download aria-hidden="true" size={16} />{!iconOnly && (downloading ? "Downloading…" : "Print invoice")}
    </button>
  );
}
