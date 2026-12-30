import { useAppStore } from '@/store/app.store'

/* the prototype's small toast line, shown for a moment after toast(...) */
export function AppToast() {
  const message: string | null = useAppStore((st) => st.data.toast)
  if (!message) return null
  return (
    <div className="toast" role="status">
      {message}
    </div>
  )
}
