import { api, unwrap, unwrapList } from '@/lib/axios'
import type {
  CompanyServicePriceRes,
  ServiceRes,
  SetCompanyServicePriceItem,
} from './services.types'

export interface ServiceListQuery {
  page?: number
  pageSize?: number
  kind?: 'service' | 'addon'
  q?: string
}

/** The global wash catalog (GET /v1/service). */
export async function fetchServices(query: ServiceListQuery = {}) {
  const params: Record<string, string | number> = {
    page: query.page ?? 1,
    pageSize: query.pageSize ?? 100,
  }
  if (query.kind) params.kind = query.kind
  if (query.q) params.q = query.q
  return unwrapList<ServiceRes>(await api.get('/v1/service', { params }))
}

/** Every catalog item with a washer company's current prices (root-only). */
export async function fetchCompanyServicePrices(
  companyId: number,
): Promise<CompanyServicePriceRes[]> {
  return unwrap<CompanyServicePriceRes[]>(
    await api.get('/v1/service/prices', { params: { companyId } }),
  )
}

/** Set a washer company's prices per catalog item and vehicle size (root-only). */
export async function setCompanyServicePrices(
  companyId: number,
  items: SetCompanyServicePriceItem[],
): Promise<void> {
  await api.put('/v1/service/prices', { companyId, items })
}
