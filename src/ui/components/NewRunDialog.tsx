import { apiEnabled } from '../../api/client.ts'
import { useGame } from '../../store/game.ts'
import { useSession } from '../../store/session.ts'
import { fmtInt } from '../format.ts'
import { ConfirmDialog } from './ConfirmDialog.tsx'

/** Confirmar una partida nueva del modo libre: dice qué pasa con la que está en curso. */
export function NewRunDialog({ onClose }: { onClose: () => void }) {
  const run = useGame((s) => s.free?.free)
  const restartFreeRun = useGame((s) => s.restartFreeRun)
  const signedIn = useSession((s) => !!s.profile)
  if (!run || run.over) return null
  return (
    <ConfirmDialog
      title="¿Empezar otra partida?"
      confirmLabel="Sí, empezar otra"
      onConfirm={() => {
        restartFreeRun()
        onClose()
      }}
      onCancel={onClose}
    >
      <p>
        La partida actual (cliente {run.completed + 1} · {fmtInt(run.score)} puntos) termina y no se
        puede retomar.
      </p>
      {apiEnabled && run.score > 0 && (
        <p className="small muted">
          {signedIn
            ? 'Su puntaje se guarda igual en la tabla de líderes.'
            : 'Como invitado, su puntaje no entra en la tabla de líderes.'}
        </p>
      )}
    </ConfirmDialog>
  )
}
