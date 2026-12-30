import type { CompanyRes } from '@/features/auth/auth.types'

export interface BookingEventRes {
  id: number
  type: string
  status: string
  message: string
  actorId?: number
  createdAt: string
}

export interface ImageRes {
  id: number
  url: string
  type: 'before' | 'after' | 'profile'
  bookingId?: number
  companyId?: number
  userId?: number
  createdAt: string
}

export type BookingStatus =
  'matching' | 'matched' | 'enroute' | 'arrived' | 'washing' | 'done' | 'paid' | 'cancelled'

/* One service or add-on of a booking. customerPriceCents is the catalog price
 * for the booking's vehicle size; washerPriceCents is only present in washer
 * and root/team responses. */
export interface BookingItemRes {
  id: number
  serviceId: number
  kind: 'service' | 'addon'
  code: string
  name: string
  size: string
  customerPriceCents: number
  washerPriceCents?: number
}

export interface PaymentIntentRes {
  id: string
  clientSecret: string
  amount: number // cents
  currency: string
  status: string // Stripe PaymentIntent status
  paymentStatus: string // local booking payment status
}

export interface BookingRes {
  id: number
  customerCompanyId: number
  customerCompany?: CompanyRes
  washerCompanyId?: number
  washerCompany?: CompanyRes
  vehicleId: number
  addressId: number
  size: string
  vehicleDescription: string
  vehiclePlate?: string
  vehicleSpecialCare: boolean
  vehicleTop?: string
  vehicleFinish?: string
  addressLine1: string
  addressCity: string
  addressZip?: string
  addressNote?: string
  condition: string
  items?: BookingItemRes[]
  priceCents: number
  cardFeeCents?: number // root/team responses only
  washerPayoutCents?: number // washer and root/team responses only
  platformNetCents?: number // root/team responses only
  scheduledDate: string
  windowStart?: string
  windowEnd?: string
  flexible: boolean
  note?: string
  status: BookingStatus
  paymentStatus?: string
  paymentIntentId?: string
  stripeTransferId?: string
  payment?: PaymentIntentRes // only on booking creation / payment endpoints
  paidAt?: string
  rating?: number
  review?: string
  ratedAt?: string
  events?: BookingEventRes[]
  images?: ImageRes[]
  matchedAt?: string
  completedAt?: string
  cancelledAt?: string
  cancelReason?: string
  createdAt: string
  updatedAt: string
}

export interface CreateBookingReq {
  vehicleId: number
  addressId: number
  serviceIds: number[] // one or more catalog services
  addonIds?: number[] // zero or more catalog add-ons
  condition: string
  scheduledDate: string // YYYY-MM-DD (at most 7 days ahead)
  windowStart?: string // RFC3339 with the client's offset
  windowEnd?: string
  flexible?: boolean
  note?: string
}

export interface BookingListParams {
  page?: number
  pageSize?: number
  status?: string
  washerCompanyId?: number
}
