const currency = new Intl.NumberFormat("en-BD", { maximumFractionDigits: 2 });

export function posMoney(value: number | string | null | undefined) {
  const amount = Number(value ?? 0);
  return `Tk. ${currency.format(Number.isFinite(amount) ? amount : 0)}`;
}

export const posButton =
  "inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-secondary/15 bg-white px-4 py-2 text-sm font-semibold text-gray-900 transition hover:border-secondary/30 hover:bg-secondary/5 min-[480px]:px-5 min-[480px]:py-2.5";
export const posPrimary =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-secondary to-secondary/90 px-4 py-2 text-sm font-semibold text-white transition hover:from-secondary/90 hover:to-secondary min-[480px]:px-5 min-[480px]:py-2.5";
