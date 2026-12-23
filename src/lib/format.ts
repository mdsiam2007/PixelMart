export const money = (value: number | undefined | null, currency = "USD") =>
  new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 2 }).format(value ?? 0);

export const dateText = (value?: string | Date | null) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
};

export const shortId = (value?: string) => (value ? `#${value.slice(-8).toUpperCase()}` : "—");
export const effectivePrice = (p: { effectivePrice?: number; discountPrice?: number | null; regularPrice: number }) =>
  p.effectivePrice ?? (p.discountPrice && p.discountPrice > 0 ? p.discountPrice : p.regularPrice);
