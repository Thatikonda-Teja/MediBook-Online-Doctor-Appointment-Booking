export function formatFeeFromPaise(
  amountPaise: number | null | undefined,
  currency = "INR",
): string {
  if (amountPaise == null) return "Not recorded";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
  }).format(amountPaise / 100);
}

export function formatDateTime(value: string | Date | null | undefined): string {
  if (!value) return "Not available";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "Not available";
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}
