import { apiEnabled } from '../../api/client.ts'
import { LEVELS } from '../../content/levels.ts'
import { randomSeed, useGame } from '../../store/game.ts'
import { useSession } from '../../store/session.ts'
import { useTutorial } from '../../store/tutorial.ts'
import { fmtMoney } from '../format.ts'
import { ConfirmDialog } from './ConfirmDialog.tsx'

/** Confirmar una campaña nueva: dice qué se borra de la actual. */
export function NewCampaignDialog({ onClose }: { onClose: () => void }) {
  const campaign = useGame((s) => s.campaign)
  const newGame = useGame((s) => s.newGame)
  const resetTips = useTutorial((s) => s.reset)
  const signedIn = useSession((s) => !!s.profile)
  if (!campaign) return null
  const done = Object.keys(campaign.stars).length
  const stars = Object.values(campaign.stars).reduce((s, n) => s + n, 0)
  return (
    <ConfirmDialog
      title="¿Empezar una campaña nueva?"
      confirmLabel="Sí, empezar de cero"
      onConfirm={() => {
        resetTips()
        newGame(randomSeed())
        onClose()
      }}
      onCancel={onClose}
    >
      <p>
        Se borra tu avance: {done} de {LEVELS.length} clientes, {stars} ★,{' '}
        {fmtMoney(campaign.money)} y los servicios que aprendiste.
      </p>
      {apiEnabled && signedIn && (
        <p className="small muted">También se reemplaza la campaña guardada en tu cuenta.</p>
      )}
    </ConfirmDialog>
  )
}
