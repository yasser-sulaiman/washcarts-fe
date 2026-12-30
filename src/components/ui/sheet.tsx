import { X } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { NetGuard } from './net-guard'

export interface SheetProps {
  open: boolean
  onClose: () => void
  title?: ReactNode
  children?: ReactNode
  /** wrap the content in NetGuard (S-26.6 no-connection sample) */
  net?: boolean
}

/* bottom sheet: overlay + dialog, Escape closes it */
export function Sheet({ open, onClose, title, children, net }: SheetProps) {
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [open, onClose])
  if (!open) return null
  return createPortal(
    <div className="scrim" onClick={onClose}>
      <div
        className="sheet stack"
        role="dialog"
        aria-modal="true"
        aria-label={typeof title === 'string' ? title : undefined}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="row between">
          <h2 className="h2">{title}</h2>
          <button className="btn icon" aria-label="Close" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
        {net ? <NetGuard id="sheet-net">{children}</NetGuard> : children}
      </div>
    </div>,
    document.body,
  )
}
