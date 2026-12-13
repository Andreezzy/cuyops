import { useState } from 'react'
import { PRACTICES, UPGRADES } from '../../content/practices.ts'
import { BALANCE, BOSSES } from '../../content/world.ts'
import * as engine from '../../engine/run.ts'
import type { RunState, ShopItem } from '../../engine/types.ts'
import { useGame } from '../../store/game.ts'
import { Card } from '../components/Card.tsx'
import { fmtMoney } from '../format.ts'
import { Cuy, Sprite } from '../components/Sprite.tsx'

export function ShopScreen({ run }: { run: RunState }) {
  const { buy, sell, reroll, leaveShop, removeCard } = useGame()
  const [removing, setRemoving] = useState(false)
  const shop = run.shop
  if (!shop) return null
  const nextIsBossAct = run.contractIndex === 2 ? run.act + 1 : run.act
  const nextIndex = run.contractIndex === 2 ? 0 : run.contractIndex + 1
  const upcomingBoss = nextIndex === 2 ? run.bosses[nextIsBossAct - 1] : undefined

  return (
    <div className="shop">
      <header className="shop-head">
        <Cuy mood="feliz" size={80} say="¡Hora de invertir! Lo que compres se queda toda la partida." />
        <div className="shop-intro">
          <h1 className="px-title">Tienda</h1>
          <p className="muted">
            Compra servicios para tu mazo y buenas prácticas permanentes. Tienes{' '}
            <strong className="num gold">{fmtMoney(run.cash)}</strong> en caja. Lo que gastes aquí sale de tu caja.
          </p>
          {upcomingBoss && (
            <div className="boss-box">
              <Sprite name={`jefe-${upcomingBoss}`} size={48} />
              <p>
                Próximo: <strong>{BOSSES[upcomingBoss].name}</strong>. {BOSSES[upcomingBoss].rule}
              </p>
            </div>
          )}
        </div>
        <div className="shop-actions">
          <button
            type="button"
            className="btn"
            onClick={reroll}
            disabled={run.cash < engine.rerollPrice(run)}
          >
            Refrescar ({fmtMoney(engine.rerollPrice(run))})
          </button>
          <button type="button" className="btn btn-primary" onClick={leaveShop}>
            Continuar
          </button>
        </div>
      </header>

      <div className="shop-items">
        {shop.items.map((item, i) => (
          <ShopTile key={`${shop.rerolls}-${i}`} item={item} canBuy={engine.canBuy(run, i)} onBuy={() => buy(i)} />
        ))}
      </div>

      <section className="px-panel">
        <h2>
          Tus buenas prácticas ({run.practices.length}/{BALANCE.maxPractices})
        </h2>
        {run.practices.length === 0 && <p className="muted">Aún no tienes ninguna.</p>}
        <div className="owned-practices">
          {run.practices.map((id) => (
            <div key={id} className="practice-tile owned">
              <div className="practice-title">
                <span className="practice-kind">{PRACTICES[id].kind}</span> {PRACTICES[id].name}
              </div>
              <p>{PRACTICES[id].effect}</p>
              <button type="button" className="btn btn-mini" onClick={() => sell(id)}>
                Vender (+{fmtMoney(engine.sellValue(run, id))})
              </button>
            </div>
          ))}
        </div>
        {run.upgrades.length > 0 && (
          <p className="muted">Mejoras: {run.upgrades.map((u) => UPGRADES[u].name).join(', ')}</p>
        )}
      </section>

      <section className="px-panel">
        <div className="deck-head">
          <h2>Tu mazo ({run.deck.length} cartas)</h2>
          <button
            type="button"
            className="btn"
            onClick={() => setRemoving((v) => !v)}
            disabled={!engine.canRemoveCard(run) && !removing}
          >
            Desmantelar una carta ({fmtMoney(engine.removePrice(run))})
          </button>
        </div>
        {removing && <p className="muted">Elige la carta a eliminar. Apagar lo que no usas también es optimizar costos.</p>}
        <div className="deck-cards">
          {run.deck.map((card) => (
            <Card
              key={card.uid}
              id={card.id}
              compact
              onClick={
                removing && engine.canRemoveCard(run)
                  ? () => {
                      removeCard(card.uid)
                      setRemoving(false)
                    }
                  : undefined
              }
            />
          ))}
        </div>
      </section>
    </div>
  )
}

function ShopTile({ item, canBuy, onBuy }: { item: ShopItem; canBuy: boolean; onBuy: () => void }) {
  const button = (
    <button type="button" className="btn btn-buy" onClick={onBuy} disabled={!canBuy}>
      {item.sold ? 'Comprado' : `Comprar ${fmtMoney(item.price)}`}
    </button>
  )
  if (item.kind === 'card') {
    return <Card id={item.cardId} dim={item.sold} footer={button} />
  }
  const def = item.kind === 'practice' ? PRACTICES[item.practiceId] : UPGRADES[item.upgradeId]
  return (
    <div className={`practice-tile ${item.sold ? 'is-dim' : ''}`} title={def.concept}>
      <div className="practice-label">{item.kind === 'practice' ? 'Buena práctica' : 'Mejora de servicio'}</div>
      <div className="practice-title">
        {item.kind === 'practice' && <span className="practice-kind">{PRACTICES[item.practiceId].kind}</span>}{' '}
        {def.name}
      </div>
      <p>{def.effect}</p>
      <p className="muted small">{def.concept}</p>
      {button}
    </div>
  )
}
