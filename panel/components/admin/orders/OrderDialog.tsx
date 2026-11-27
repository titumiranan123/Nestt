"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";

export function OrderDialog({ title, description, open, onClose, children, width = "max-w-xl", modal = false, scrollBody = true }: {
  title: string; description?: string; open: boolean; onClose: () => void; children: ReactNode; width?: string; modal?: boolean; scrollBody?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, [open]);

  return (
    <dialog ref={ref} aria-labelledby={titleId} aria-describedby={description ? descriptionId : undefined}
      data-contained-scroll={scrollBody ? undefined : ""}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      className={`fixed border border-gray-200 bg-white p-0 shadow-xl backdrop:bg-black/20 backdrop:backdrop-blur-sm open:flex open:flex-col open:overflow-hidden ${width} ${modal
        ? "inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] rounded-2xl"
        : "inset-y-0 left-auto right-0 m-0 h-dvh max-h-none w-full border-y-0 border-r-0"}`}>
      <header className="flex items-start justify-between gap-4 border-b border-gray-200 px-5 py-4 sm:px-6 sm:py-5">
        <div>
          <h2 id={titleId} className="text-xl font-bold text-gray-950">{title}</h2>
          {description && <p id={descriptionId} className="mt-1 text-sm text-gray-500">{description}</p>}
        </div>
        <button type="button" autoFocus aria-label={`Close ${title}`} onClick={onClose}
          className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-lg border border-gray-200 text-gray-600 hover:bg-secondary/5">
          <X size={18} />
        </button>
      </header>
      <div className={`min-h-0 flex-1 ${scrollBody ? "overflow-y-auto overscroll-contain" : "overflow-clip"}`}>
        {children}
      </div>
    </dialog>
  );
}

export function OrderDialogFooter({ children }: { children: ReactNode }) {
  return <footer className="sticky bottom-0 z-10 flex flex-wrap items-center justify-end gap-3 border-t border-gray-200 bg-white px-5 py-4 sm:px-6">{children}</footer>;
}
