import type { ZoneSubitem } from "./types";

export function sumSubitemCost(subitems: Pick<ZoneSubitem, "cost">[]): number {
  return subitems.reduce((sum, item) => sum + Number(item.cost ?? 0), 0);
}

export function sumSubitemArea(
  subitems: Pick<ZoneSubitem, "sub_area">[],
): number {
  return subitems.reduce((sum, item) => sum + Number(item.sub_area ?? 0), 0);
}

export function sumZoneCosts(
  zones: { total_cost?: number; cost?: number }[],
): number {
  return zones.reduce(
    (sum, zone) => sum + Number(zone.total_cost ?? zone.cost ?? 0),
    0,
  );
}

export function formatCurrency(value: number | null | undefined): string {
  const amount = Number(value ?? 0);
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatArea(value: number | null | undefined): string {
  const area = Number(value ?? 0);
  return `${new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
  }).format(area)} m²`;
}
