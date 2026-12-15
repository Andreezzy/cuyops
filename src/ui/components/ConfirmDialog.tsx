import { motion } from 'motion/react'
import type { ReactNode } from 'react'
import { focusOnMount } from '../focus.ts'

/** Confirmación de una acción que no se puede deshacer, dentro del juego (sin diálogos del navegador). */
export function ConfirmDialog({
  title,
  children,
  confirmLabel,
  onConfirm,
  onCancel,
}: {
  title: string
  children: ReactNode
  confirmLabel: string
  onConfirm: () => void
  onCancel: () => void
}) {
  return (
    <div className="overlay" role="presentation" onClick={onCancel}>
      <motion.div
        className="px-panel confirm-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        onClick={(e) => e.stopPropagation()}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h2 id="confirm-title" className="px-title">
          {title}
        </h2>
        <div className="confirm-body">{children}</div>
        <div className="result-actions">
          <button type="button" className="btn btn-danger" onClick={onConfirm}>
            {confirmLabel}
          </button>
          <button type="button" className="btn btn-ghost" onClick={onCancel} ref={focusOnMount}>
            Cancelar
          </button>
        </div>
      </motion.div>
    </div>
  )
}
