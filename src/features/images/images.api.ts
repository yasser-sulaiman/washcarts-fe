import { api, unwrap, unwrapList } from '@/lib/axios'
import type { ImageRes } from '@/features/booking/booking.types'

export type ImageType = 'before' | 'after' | 'profile'

/**
 * Uploads an image (POST /v1/image, multipart): the backend stores it in
 * Cloudinary and saves the URL on the Image table.
 *   - type "profile": the caller's profile photo;
 *   - type "before" | "after": a booking photo (bookingId required; the
 *     caller's target company must be the booking's washer company).
 */
export async function uploadImage(
  file: File,
  type: ImageType,
  bookingId?: number,
): Promise<ImageRes> {
  const form = new FormData()
  form.append('file', file)
  form.append('type', type)
  if (bookingId) form.append('bookingId', String(bookingId))
  const res = await api.post('/v1/image', form)
  return unwrap<ImageRes>(res)
}

export interface ImageSearchQuery {
  page?: number
  pageSize?: number
  type?: ImageType
  bookingId?: number
  companyId?: number
  userId?: number
}

export async function fetchImages(query: ImageSearchQuery = {}) {
  const params: Record<string, string | number> = {
    page: query.page ?? 1,
    pageSize: query.pageSize ?? 50,
  }
  if (query.type) params.type = query.type
  if (query.bookingId) params.bookingId = query.bookingId
  if (query.companyId) params.companyId = query.companyId
  if (query.userId) params.userId = query.userId
  return unwrapList<ImageRes>(await api.get('/v1/image', { params }))
}
