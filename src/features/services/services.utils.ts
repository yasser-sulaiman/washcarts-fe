import type { ServiceRes } from './services.types'

export type VehicleSize = 'sedan' | 'suv' | 'large_suv_or_truck'

export const VEHICLE_SIZES: [VehicleSize, string][] = [
  ['sedan', 'Sedan'],
  ['suv', 'SUV'],
  ['large_suv_or_truck', 'Large'],
]

type Priced = Pick<ServiceRes, 'priceSedanCents' | 'priceSuvCents' | 'priceLargeCents'>

/** The catalog price (cents) of an item for a vehicle size. */
export function catalogPriceForSize(item: Priced, size: string): number {
  if (size === 'suv') return item.priceSuvCents
  if (size === 'large_suv_or_truck') return item.priceLargeCents
  return item.priceSedanCents
}

/** A washer company's price (cents) for a vehicle size, from a price view row. */
export function companyPriceForSize(
  row: {
    priceSedanCents?: number
    priceSuvCents?: number
    priceLargeCents?: number
  },
  size: string,
): number | undefined {
  if (size === 'suv') return row.priceSuvCents
  if (size === 'large_suv_or_truck') return row.priceLargeCents
  return row.priceSedanCents
}
