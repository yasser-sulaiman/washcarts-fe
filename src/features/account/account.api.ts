import { api, unwrap, unwrapList } from '@/lib/axios'
import type { AddressDto, CompanyRes, UserRes, VehicleDto } from '@/features/auth/auth.types'

/* Own-profile data: addresses, vehicles and companies. */

export interface CreateAddressInput {
  title: string
  line1: string
  city?: string
  zip?: string
  note?: string
  permissionConfirmed?: boolean
}

export interface CreateVehicleInput {
  description: string
  size: 'sedan' | 'suv' | 'large_suv_or_truck'
  plate?: string
}

export interface UpdateVehicleInput {
  id: number
  description: string
  size: 'sedan' | 'suv' | 'large_suv_or_truck'
  plate?: string // empty string clears the plate
}

export interface UpdateAddressInput {
  id: number
  title: string
  line1: string
  city?: string
  zip?: string // empty string clears it
  note?: string // empty string clears it
}

export async function fetchMyAddresses(): Promise<AddressDto[]> {
  return unwrap<AddressDto[]>(await api.get('/v1/address/me'))
}

export async function createAddress(req: CreateAddressInput): Promise<AddressDto> {
  return unwrap<AddressDto>(await api.post('/v1/address', req))
}

export async function updateAddress(req: UpdateAddressInput): Promise<void> {
  await api.put('/v1/address', req)
}

export async function deleteAddress(id: number): Promise<void> {
  await api.delete(`/v1/address/${id}`)
}

export async function fetchMyVehicles(): Promise<VehicleDto[]> {
  return unwrap<VehicleDto[]>(await api.get('/v1/vehicle/me'))
}

export async function createVehicle(req: CreateVehicleInput): Promise<VehicleDto> {
  return unwrap<VehicleDto>(await api.post('/v1/vehicle', req))
}

export async function updateVehicle(req: UpdateVehicleInput): Promise<void> {
  await api.put('/v1/vehicle', req)
}

export async function deleteVehicle(id: number): Promise<void> {
  await api.delete(`/v1/vehicle/${id}`)
}

export interface CompanySearchQuery {
  page?: number
  pageSize?: number
  type?: string
  kind?: string
  online?: boolean
  q?: string
}

/** Platform company directory (GET /v1/company — root only). */
export async function searchCompanies(query: CompanySearchQuery = {}) {
  const params: Record<string, string | number | boolean> = {
    page: query.page ?? 1,
    pageSize: query.pageSize ?? 100,
  }
  if (query.type) params.type = query.type
  if (query.kind) params.kind = query.kind
  if (query.online !== undefined) params.online = query.online
  if (query.q) params.q = query.q
  return unwrapList<CompanyRes>(await api.get('/v1/company', { params }))
}

export async function fetchCompany(id: number): Promise<CompanyRes> {
  return unwrap<CompanyRes>(await api.get(`/v1/company/${id}`))
}

export async function fetchMyCompany(): Promise<CompanyRes> {
  return unwrap<CompanyRes>(await api.get('/v1/company/me'))
}

/** Re-fetches the signed-in user's profile with relations. */
export async function fetchProfile(preloads = 'Role,Company,Addresses,Vehicles'): Promise<UserRes> {
  return unwrap<UserRes>(await api.get('/v1/user/me', { params: { preloads } }))
}
