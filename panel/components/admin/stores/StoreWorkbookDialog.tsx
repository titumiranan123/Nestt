"use client";

import { Download, FileSpreadsheet, UploadCloud, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { applyStoreWorkbook, downloadStoreWorkbook, previewStoreWorkbook, type ImportPreview } from "@/features/stores/api";

const fileLimit = 10 * 1024 * 1024;

export function StoreWorkbookDialog({ onImported }: { onImported: (message: string) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const closeTimer = useRef<number | null>(null);
  const [closing, setClosing] = useState(false);
  useEffect(() => () => { if (closeTimer.current !== null) window.clearTimeout(closeTimer.current); }, []);

  function openDialog() {
    if (closeTimer.current !== null) window.clearTimeout(closeTimer.current);
    closeTimer.current = null;
    setClosing(false);
    if (!dialog.current?.open) dialog.current?.showModal();
  }

  function closeDialog() {
    if (!dialog.current?.open || closeTimer.current !== null) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      dialog.current.close();
      return;
    }
    setClosing(true);
    closeTimer.current = window.setTimeout(() => {
      closeTimer.current = null;
      dialog.current?.close();
      setClosing(false);
    }, 220);
  }

  const [file, setFile] = useState<File>();
  const [preview, setPreview] = useState<ImportPreview>();
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  function reset() {
    setFile(undefined);
    setPreview(undefined);
    setError("");
  }

  function chooseFile(next?: File) {
    reset();
    if (next && (!/\.xlsx$/i.test(next.name) || !next.size || next.size > fileLimit)) {
      setError("Choose a non-empty .xlsx workbook up to 10 MB.");
    } else {
      setFile(next);
    }
  }

  async function run(action: "template" | "export" | "preview" | "apply") {
    if (busy || ((action === "preview" || action === "apply") && !file)) return;
    setBusy(action);
    setError("");
    try {
      if (action === "template" || action === "export") {
        const blob = await downloadStoreWorkbook(action);
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `store-locations-${action}.xlsx`;
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      } else if (action === "preview" && file) {
        setPreview(undefined);
        setPreview(await previewStoreWorkbook(file));
      } else if (file && preview && !preview.errors.length) {
        const result = await applyStoreWorkbook(file);
        closeDialog();
        onImported(`${result.created} added · ${result.updated} updated`);
      }
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Unable to process the workbook.");
    } finally {
      setBusy("");
    }
  }

  return (
    <>
      <button className="admin-btn-secondary" type="button" aria-haspopup="dialog" onClick={openDialog}>
        <UploadCloud size={16} /> Bulk upload
      </button>
      <dialog ref={dialog} aria-labelledby="store-workbook-title" onClose={reset}
        onCancel={(event) => { event.preventDefault(); if (!busy) closeDialog(); }}
        data-closing={closing ? "true" : undefined}
        className="store-workbook-dialog fixed inset-0 m-auto max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] max-w-2xl overflow-y-auto rounded-xl border border-line bg-white shadow-2xl backdrop:bg-gray-950/45">
        <header className="flex items-start justify-between gap-4 border-b border-line p-5">
          <div>
            <h2 id="store-workbook-title" className="text-lg font-semibold text-ink">Bulk upload store locations</h2>
            <p className="mt-1 text-sm text-gray-600">Use a workbook to add or update multiple stores and review the changes before applying them.</p>
          </div>
          <button type="button" aria-label="Close bulk upload" disabled={!!busy} onClick={closeDialog}
            className="grid size-9 shrink-0 place-items-center rounded-lg text-gray-600 hover:bg-slate-100 disabled:opacity-50"><X size={18} /></button>
        </header>
        <div className="space-y-5 p-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-line bg-slate-50 p-4">
              <h3 className="text-sm font-semibold text-ink">Start with a template</h3>
              <p className="my-2 text-xs text-gray-600">Use the template columns to enter new store details.</p>
              <button type="button" onClick={() => void run("template")} disabled={!!busy} className="admin-btn-secondary"><Download size={15} /> Download template</button>
            </div>
            <div className="rounded-lg border border-line bg-slate-50 p-4">
              <h3 className="text-sm font-semibold text-ink">Update existing stores</h3>
              <p className="my-2 text-xs text-gray-600">Export current stores and retain their Store IDs when editing.</p>
              <button type="button" onClick={() => void run("export")} disabled={!!busy} className="admin-btn-secondary"><Download size={15} /> Export stores</button>
            </div>
          </div>
          <label className="block rounded-lg border border-dashed border-secondary/55 bg-secondary/5 p-4">
            <span className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink"><FileSpreadsheet size={17} /> Select an Excel workbook</span>
            <input type="file" accept=".xlsx" disabled={!!busy} onChange={(event) => {
              chooseFile(event.target.files?.[0]);
              event.target.value = "";
            }} className="block w-full text-sm text-gray-600 file:mr-3 file:rounded-md file:border-0 file:bg-white file:px-3 file:py-2 file:font-medium file:text-orange-800" />
            {file && <span className="mt-2 block break-all text-sm text-gray-700">{file.name}</span>}
          </label>
          {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
          {preview && (
            <div className="space-y-2 rounded-lg border border-line bg-slate-50 p-4 text-sm">
              <p role="status" className="font-semibold text-ink">{preview.total} rows · {preview.create} to add · {preview.update} to update</p>
              {preview.errors.length > 0 ? (
                <ul aria-label="Workbook errors" className="max-h-44 space-y-2 overflow-auto text-red-800">
                  {preview.errors.slice(0, 50).map(({ row, message }) => <li key={row}>Row {row} · {message}</li>)}
                  {preview.errors.length > 50 && <li>And {preview.errors.length - 50} more errors.</li>}
                </ul>
              ) : (
                <ul aria-label="Workbook changes" className="max-h-44 divide-y divide-line overflow-auto text-gray-700">
                  {preview.rows.slice(0, 50).map(({ row, title, action }) => (
                    <li key={row} className="flex justify-between gap-2 py-1.5"><span>Row {row} · {title}</span><span>{action === "create" ? "Add" : "Update"}</span></li>
                  ))}
                  {preview.rows.length > 50 && <li className="py-1.5">And {preview.rows.length - 50} more rows.</li>}
                </ul>
              )}
            </div>
          )}
          <div className="flex flex-wrap justify-end gap-2 border-t border-line pt-4">
            <button type="button" onClick={() => void run("preview")} disabled={!file || !!busy} className="admin-btn-secondary">
              {busy === "preview" ? "Validating…" : "Validate workbook"}
            </button>
            <button type="button" onClick={() => void run("apply")} disabled={!file || !preview?.rows.length || !!preview.errors.length || !!busy}
              className="rounded-lg bg-secondary px-4 py-2.5 text-sm font-semibold text-gray-950 hover:bg-secondary/85 disabled:opacity-50">
              {busy === "apply" ? "Importing…" : "Apply import"}
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
