import { useState } from 'react'
import { CARDS } from '../../content/cards.ts'
import { CONFIGS, configBlocker, isUnlockable } from '../../content/configs.ts'
import { PRACTICES, UPGRADES } from '../../content/practices.ts'
import { TEAM, TEAM_SLOTS } from '../../content/team.ts'
import { BALANCE, BOSSES } from '../../content/world.ts'
import * as engine from '../../engine/run.ts'
import type { RunState, ShopItem } from '../../engine/types.ts'
import { useGame } from '../../store/game.ts'
import { Card } from '../components/Card.tsx'
import { fmtMoney } from '../format.ts'
import { Cuy, Sprite } from '../components/Sprite.tsx'

const RARITY_LABEL = { comun: 'Común', poco_comun: 'Poco común', rara: 'Rara', legendaria: 'Legendaria' } as const

export function ShopScreen({ run }: { run: RunState }) {
  const { buy, buyConfig, sell, fire, reroll, leaveShop, removeCard } = useGame()
  const [removing, setRemoving] = useState(false)
  // Índice del paquete de configuración que se está aplicando (elige la carta).
  const [applying, setApplying] = useState<number | null>(null)
  const shop = run.shop
  if (!shop) return null
  const nextAct = run.contractIndex === 2 ? run.act + 1 : run.act
  const nextIndex = run.contractIndex === 2 ? 0 : run.contractIndex + 1
  const boss = nextAct <= 3 ? run.bosses[nextAct - 1] : undefined
  const applyingItem = applying !== null ? shop.items[applying] : undefined
  const applyingConfig = applyingItem?.kind === 'config' ? applyingItem.configId : null

  return (
    <div className="shop">
      <header className="shop-head">
        <Cuy
          mood="feliz"
          size={80}
          say={
            applyingConfig
              ? `¿A qué carta le pones «${CONFIGS[applyingConfig].name}»?`
              : '¡Hora de invertir! Lo que compres se queda toda la partida.'
          }
        />
        <div className="shop-intro">
          <h1 className="px-title">Tienda</h1>
          <p className="muted">
            Servicios para tu mazo, configuraciones para tus cartas y buenas prácticas. Tienes{' '}
            <strong className="num gold">{fmtMoney(run.cash)}</strong> en caja.
          </p>
          {boss && (
            <div className="boss-box">
              <Sprite name={`jefe-${boss}`} fallback="cuy-panico" size={48} />
              <p>
                {nextIndex === 2 ? 'Próximo contrato' : `Jefe del acto ${nextAct}`}:{' '}
                <strong>{BOSSES[boss].name}</strong>. {BOSSES[boss].rule}{' '}
                <span className="muted">Contra: {BOSSES[boss].counters}.</span>
              </p>
            </div>
          )}
        </div>
        <div className="shop-actions">
          <button type="button" className="btn" onClick={reroll} disabled={run.cash < engine.rerollPrice(run)}>
            Refrescar ({fmtMoney(engine.rerollPrice(run))})
          </button>
          <button type="button" className="btn btn-primary" onClick={leaveShop}>
            Continuar
          </button>
        </div>
      </header>

      <div className="shop-items">
        {shop.items.map((item, i) => (
          <ShopTile
            key={`${shop.rerolls}-${i}`}
            item={item}
            canBuy={engine.canBuy(run, i)}
            active={applying === i}
            cash={run.cash}
            onBuy={() => {
              if (item.kind === 'config' && !isUnlockable(item.configId)) {
                setRemoving(false)
                setApplying((cur) => (cur === i ? null : i))
              } else buy(i)
            }}
          />
        ))}
      </div>

      <section className="px-panel">
        <h2>
          Tu equipo ({run.team.length}/{TEAM_SLOTS})
        </h2>
        {run.team.length === 0 && (
          <p className="muted">Nadie todavía. Cada integrante cambia las reglas a tu favor (y a veces en tu contra).</p>
        )}
        <div className="team-row">
          {run.team.map((id) => (
            <div key={id} className={`team-tile owned rarity-${TEAM[id].rarity}`}>
              <Sprite name={TEAM[id].art} fallback="cuy-normal" size={48} />
              <div className="team-text">
                <strong>{TEAM[id].name}</strong>
                <span className="small">{TEAM[id].effect}</span>
                {id === 'cuy_produccion' && run.cuyStacks > 0 && (
                  <span className="small gold">Acumulado: +{run.cuyStacks.toFixed(2).replace('.', ',')}</span>
                )}
                <button
                  type="button"
                  className="btn btn-mini"
                  onClick={() => fire(id)}
                  title={id === 'no_documenta' ? 'Se lleva el conocimiento: pierdes 2 cartas al azar' : undefined}
                >
                  Despedir (+{fmtMoney(engine.teamSellValue(run, id))}){id === 'no_documenta' ? ' · −2 cartas' : ''}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="px-panel">
        <div className="deck-head">
          <h2>Tu mazo ({run.deck.length} cartas)</h2>
          {applyingConfig ? (
            <button type="button" className="btn btn-ghost" onClick={() => setApplying(null)}>
              Cancelar configuración
            </button>
          ) : (
            <button
              type="button"
              className="btn"
              onClick={() => setRemoving((v) => !v)}
              disabled={!engine.canRemoveCard(run) && !removing}
            >
              Desmantelar una carta ({fmtMoney(engine.removePrice(run))})
            </button>
          )}
        </div>
        {applyingConfig && (
          <p className="gold">
            Elige la carta para «{CONFIGS[applyingConfig].name}». {CONFIGS[applyingConfig].effect}
          </p>
        )}
        {removing && <p className="muted">Elige la carta a eliminar. Apagar lo que no usas también es optimizar costos.</p>}
        <div className="deck-cards">
          {run.deck.map((card) => {
            const blocker = applyingConfig ? configBlocker(card, applyingConfig) : null
            let onClick: (() => void) | undefined
            if (applyingConfig && applying !== null && !blocker) {
              onClick = () => {
                buyConfig(applying, card.uid)
                setApplying(null)
              }
            } else if (removing && engine.canRemoveCard(run)) {
              onClick = () => {
                removeCard(card.uid)
                setRemoving(false)
              }
            }
            return (
              <Card
                key={card.uid}
                id={card.id}
                cfg={card.cfg}
                compact
                dim={!!applyingConfig && !!blocker}
                selected={!!applyingConfig && !blocker}
                onClick={onClick}
              />
            )
          })}
        </div>
      </section>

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
    </div>
  )
}

function ShopTile({
  item,
  canBuy,
  active,
  cash,
  onBuy,
}: {
  item: ShopItem
  canBuy: boolean
  active: boolean
  cash: number
  onBuy: () => void
}) {
  const label = item.sold ? 'Comprado' : active ? 'Elige la carta ↓' : `Comprar ${fmtMoney(item.price)}`
  const button = (
    <button type="button" className={`btn btn-buy ${active ? 'is-active' : ''}`} onClick={onBuy} disabled={!canBuy}>
      {label}
    </button>
  )
  if (item.kind === 'card') {
    const rarity = CARDS[item.cardId].rarity
    return (
      <div className={`shop-card rarity-${rarity}`}>
        {rarity !== 'inicial' && <span className="rarity-tag">{RARITY_LABEL[rarity]}</span>}
        <Card id={item.cardId} cfg={item.cfg} dim={item.sold} footer={button} />
      </div>
    )
  }
  if (item.kind === 'config') {
    const def = CONFIGS[item.configId]
    return (
      <div className={`practice-tile config-tile rarity-${def.rarity} ${item.sold ? 'is-dim' : ''}`} title={def.niche}>
        <div className="practice-label">
          {def.group === 'tipo'
            ? 'Tipo de instancia · todas tus EC2'
            : def.toggle
              ? `Se activa en el tablero · ${def.cards.map((c) => CARDS[c].name).join(', ')}`
              : `Configuración · ${def.cards.map((c) => CARDS[c].name).join(', ')}`}
        </div>
        <div className="practice-title">⚙ {def.name}</div>
        <p>{def.effect}</p>
        <p className="muted small">{def.niche}</p>
        <p className="small">
          {def.fixed > 0 ? `+$${def.fixed}/día` : 'Sin costo diario'}
          {def.requires ? ` · Requiere ${CONFIGS[def.requires].name}` : ''}
        </p>
        {!canBuy && !item.sold && cash >= item.price && (
          <p className="small muted">
            {isUnlockable(item.configId) ? 'Ya lo tienes desbloqueado.' : 'Ninguna carta de tu mazo la admite.'}
          </p>
        )}
        {button}
      </div>
    )
  }
  if (item.kind === 'team') {
    const def = TEAM[item.teamId]
    return (
      <div className={`practice-tile team-tile rarity-${def.rarity} ${item.sold ? 'is-dim' : ''}`}>
        <div className="practice-label">Equipo · {RARITY_LABEL[def.rarity]}</div>
        <div className="team-head">
          <Sprite name={def.art} fallback="cuy-normal" size={56} />
          <div className="practice-title">{def.name}</div>
        </div>
        <p>{def.effect}</p>
        <p className="muted small">{def.flavor}</p>
        {!canBuy && !item.sold && cash >= item.price && <p className="small muted">Tu equipo está completo.</p>}
        {button}
      </div>
    )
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
