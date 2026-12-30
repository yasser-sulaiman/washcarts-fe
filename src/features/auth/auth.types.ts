/* Response/request shapes of the WashCarts backend (camelCase JSON). */

export interface Meta {
  page: number
  pageSize: number
  total: number
}

export interface RoleRes {
  id: number
  name: string
  description?: string
}

export interface CompanyRes {
  id: number
  name: string
  type: string
  parentId?: number
  /* washer profile fields — present only for INDIVIDUAL_WASHER companies */
  kind?: string
  online?: boolean
  level?: number
  areas?: string[]
  sensitiveSurfaces?: boolean
  rating?: number
  jobsCompleted?: number
  stripeAccount?: string // Stripe Connect account id (acct_...) for the washer payout
}

export interface AddressDto {
  id: number
  userId: number
  title: string
  zip?: string
  country?: string
  state: string
  city: string
  street?: string
  building?: string
  line1: string
  line2?: string
  formattedAddress: string
  lat?: number
  long?: number
  note?: string
  permissionConfirmedAt?: string
  createdAt: string
  updatedAt: string
}

export interface VehicleDto {
  id: number
  userId: number
  description: string
  size: string // sedan | suv | large_suv_or_truck
  plate?: string
  specialCare: boolean
  top?: string
  finish?: string
  createdAt: string
  updatedAt: string
}

export interface UserRes {
  id: number
  name: string
  surname?: string
  email?: string
  phone?: string
  language?: string
  status: string
  provider: string
  profileImageUri?: string
  emailConfirmedAt?: string
  phoneConfirmedAt?: string
  roleId: number
  role?: RoleRes
  companyId: number
  company?: CompanyRes
  addresses?: AddressDto[]
  vehicles?: VehicleDto[]
  emailNotificationsEnabled: boolean
  smsNotificationsEnabled: boolean
  marketingEnabled: boolean
  termsAcceptedAt?: string
  createdAt: string
  updatedAt: string
}

export interface TokenPairRes {
  accessToken: string
  tokenType: string
  expiresIn: number
  refreshToken: string
  refreshExpiresIn: number
}

export interface SignupReq {
  signupWith: 'phone' | 'email'
  name: string
  surname?: string
  email?: string
  phone?: string
  password?: string
  address?: {
    title: string
    line1: string
    city?: string
    zip?: string
    note?: string
    permissionConfirmed?: boolean
  }
  vehicle?: {
    description: string
    size: 'sedan' | 'suv' | 'large_suv_or_truck'
    plate?: string
  }
}

export interface LoginCodeRes {
  expiresIn: number
}
