import type { AxiosResponse } from 'axios'
import type { Meta } from '@/features/auth/auth.types'

export function extractResponsePayload(res: AxiosResponse | { data?: unknown }): unknown {
  const body = res.data
  if (body !== null && typeof body === 'object' && 'data' in body) {
    return (body as { data?: unknown }).data ?? body
  }
  return body
}

export function extractPayload(raw: unknown): unknown {
  if (raw !== null && typeof raw === 'object' && 'data' in raw) {
    return (raw as { data?: unknown }).data ?? raw
  }
  return raw
}

/** Unwraps the washcarts Result envelope: `{ success, message, data }` → `data`. */
export function unwrap<T>(res: AxiosResponse): T {
  return extractResponsePayload(res) as T
}

/** Unwraps a paginated Result envelope: `{ data: [...], meta }`. */
export function unwrapList<T>(res: AxiosResponse): { items: T[]; meta?: Meta } {
  const body = res.data as { data?: T[]; meta?: Meta } | T[] | null
  if (Array.isArray(body)) return { items: body }
  return { items: body?.data ?? [], meta: body?.meta }
}

/**
 * Best-effort extraction of the backend's error message from a rejected
 * request (washlib `Result` envelope: `{ status, message, code }`).
 * Returns null when no message is present.
 */
export function extractApiErrorMessage(err: unknown): string | null {
  const data = (err as { response?: { data?: { message?: string; error?: string } } })?.response
    ?.data
  return data?.message ?? data?.error ?? null
}
