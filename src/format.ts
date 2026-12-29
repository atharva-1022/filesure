const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export function formatInr(amount: number): string {
  if (!Number.isFinite(amount)) return "—";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return iso;
  const year = match[1];
  const month = MONTHS[Number(match[2]) - 1] ?? match[2];
  const day = String(Number(match[3]));
  return `${day} ${month} ${year}`;
}

export function yearOf(iso: string): string {
  return iso.slice(0, 4);
}

export function statusClass(status: string): string {
  switch (status) {
    case "Active":
      return "status-active";
    case "Strike Off":
      return "status-strike";
    case "Amalgamated":
      return "status-amalgamated";
    case "Under Liquidation":
      return "status-liquidation";
    default:
      return "";
  }
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function highlight(text: string, query: string): string {
  const safe = escapeHtml(text);
  const tokens = query
    .trim()
    .split(/\s+/)
    .map((token) => token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .filter((token) => token.length >= 2);

  if (tokens.length === 0) return safe;

  const pattern = new RegExp(`(${tokens.join("|")})`, "ig");
  return safe.replace(pattern, "<mark>$1</mark>");
}
