import { useAppStore } from './app.store'

/* Compatibility hook for the screens still on the prototype store shape:
 * `const { s, set, req, toast, reset } = useStore()`.
 * New code selects from useAppStore directly. */
export function useStore() {
  const s = useAppStore((st) => st.data)
  const set = useAppStore((st) => st.set)
  const req = useAppStore((st) => st.req)
  const toast = useAppStore((st) => st.showToast)
  const reset = useAppStore((st) => st.reset)
  return { s, set, req, toast, reset }
}
