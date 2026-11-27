export function showProductModal(dialog: HTMLDialogElement | null) {
  if (!dialog || dialog.open) return;

  const root = document.documentElement;
  if (!root.querySelector(".product-modal:modal")) {
    root.style.setProperty("--product-modal-page-gutter", `${window.innerWidth - root.clientWidth}px`);
  }
  dialog.showModal();
}
