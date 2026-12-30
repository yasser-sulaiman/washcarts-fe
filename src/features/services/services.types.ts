/* Global wash catalog item (GET /v1/service): a one-time service or an add-on.
 * Prices are in US cents per vehicle size and are what the customer pays (card
 * fee included). Every washer company sets its own prices per item and size,
 * never above these catalog prices. */
export interface ServiceRes {
  id: number
  code: string
  name: string
  description: string
  kind: 'service' | 'addon'
  priceSedanCents: number
  priceSuvCents: number
  priceLargeCents: number
  createdAt: string
  updatedAt: string
}

/* One catalog item with a washer company's current prices (root-only pricing
 * view: GET /v1/service/prices?companyId=). The price fields are absent when
 * the company has not set that item yet. */
export interface CompanyServicePriceRes {
  serviceId: number
  code: string
  name: string
  kind: 'service' | 'addon'
  catalogPriceSedanCents: number
  catalogPriceSuvCents: number
  catalogPriceLargeCents: number
  priceSedanCents?: number
  priceSuvCents?: number
  priceLargeCents?: number
}

export interface SetCompanyServicePriceItem {
  serviceId: number
  priceSedanCents: number
  priceSuvCents: number
  priceLargeCents: number
}
