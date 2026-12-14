import { motion } from 'motion/react'
import { useMemo, useState } from 'react'
import {
  TECH_KIND_LABEL,
  TECH_META,
  currentFreshTechs,
  techFallbackArt,
  techParentService,
  techStats,
} from '../../content/catalog.ts'
import { LANES, SERVICES, TECH } from '../../content/services.ts'
import { buyBlocker } from '../../engine/campaign.ts'
import type { CampaignState, TechId } from '../../engine/types.ts'
import { useGame } from '../../store/game.ts'
import { Sprite } from '../components/Sprite.tsx'
import { fmtMoney } from '../format.ts'

type ShopFilter = 'disponibles' | 'aprendidas' | 'todas'

const LANE_LABEL = Object.fromEntries(LANES.map((l) => [l.id, l.name])) as Record<string, string>

/** Pantalla completa de la Tienda: El Bazar del Cuy Mercader. */
export function ShopScreen({ campaign }: { campaign: CampaignState }) {
  const { buy, shopFocus, setShopFocus, inspectInBook, setMapView } = useGame()
  const [filter, setFilter] = useState<ShopFilter>('disponibles')
  const [justBought, setJustBought] = useState<TechId | null>(null)

  const fresh = useMemo(() => currentFreshTechs(campaign), [campaign])

  const allMarket = useMemo(() => {
    const unique = [...new Set([...campaign.market, ...campaign.owned])]
    return unique.sort((a, b) => {
      const aOwned = Number(campaign.owned.includes(a))
      const bOwned = Number(campaign.owned.includes(b))
      if (aOwned !== bOwned) return aOwned - bOwned
      const aFresh = Number(fresh.includes(a))
      const bFresh = Number(fresh.includes(b))
      if (aFresh !== bFresh) return bFresh - aFresh
      return TECH[a].name.localeCompare(TECH[b].name)
    })
  }, [campaign.market, campaign.owned, fresh])

  const available = useMemo(
    () => allMarket.filter((t) => !campaign.owned.includes(t)),
    [allMarket, campaign.owned],
  )
  const owned = useMemo(
    () => allMarket.filter((t) => campaign.owned.includes(t)),
    [allMarket, campaign.owned],
  )

  const visibleList =
    filter === 'disponibles' ? available : filter === 'aprendidas' ? owned : allMarket

  const selected: TechId | null = useMemo(() => {
    if (shopFocus && allMarket.includes(shopFocus)) return shopFocus
    if (visibleList[0]) return visibleList[0]
    return allMarket[0] ?? null
  }, [shopFocus, visibleList, allMarket])

  const baseShelf = visibleList.filter((t) => TECH_META[t].kind === 'servicio')
  const upgradeShelf = visibleList.filter((t) => TECH_META[t].kind !== 'servicio')

  const selectedDef = selected ? TECH[selected] : null
  const selectedMeta = selected ? TECH_META[selected] : null
  const selectedStats = selected ? techStats(selected) : null
  const selectedParent = selected ? SERVICES[techParentService(selected)] : null
  const selectedOwned = selected ? campaign.owned.includes(selected) : false
  const selectedBlocker = selected ? buyBlocker(campaign, selected) : null
  const missingParent =
    selected &&
    selectedParent &&
    selectedParent.tech !== selected &&
    !campaign.owned.includes(selectedParent.tech)
      ? selectedParent
      : null

  const merchantLine = (() => {
    if (justBought && justBought === selected) {
      return `¡Trato hecho! Ya dominas ${TECH[justBought].name} para todos tus clientes.`
    }
    if (missingParent) {
      return `¡Ojo! Antes de aprender esta mejora necesitas conocer ${missingParent.name} para poder usarla.`
    }
    if (selectedMeta) return selectedMeta.shopPitch
    return '¡Bienvenido al bazar! Todo lo que aprendas aquí queda en tu consultora para siempre.'
  })()

  const handleBuy = (tech: TechId) => {
    if (buyBlocker(campaign, tech) !== null) return
    buy(tech)
    setJustBought(tech)
  }

  return (
    <div className="shop-screen">
      <div className="shop-awning" aria-hidden="true" />

      <div className="shop-layout">
        {/* Izquierda: Puesto del Cuy Mercader */}
        <aside className="px-panel shop-merchant">
          <div className="shop-merchant-top">
            <span className="panel-title">Bazar Cloud</span>
            <button
              type="button"
              className="btn btn-mini btn-ghost"
              onClick={() => setMapView('mapa')}
            >
              ← {campaign.free ? 'Cliente' : 'Mapa'}
            </button>
          </div>

          <div className="shop-booth">
            <motion.div
              key={merchantLine}
              className="speech shop-speech"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
            >
              {merchantLine}
            </motion.div>
            <div className="shop-keeper-stage">
              <Sprite
                name="cuy-mercader"
                fallback="equipo-finops"
                size={112}
                alt="Cuy Mercader"
                className="bob"
              />
              <div className="shop-counter-wood" aria-hidden="true" />
            </div>
          </div>

          <div className="shop-register">
            <div>
              <span className="stat-label">Caja disponible</span>
              <span className="num gold big-num">{fmtMoney(campaign.money)}</span>
            </div>
            <div>
              <span className="stat-label">En catálogo</span>
              <span className="num big-num">
                {owned.length} / {allMarket.length}
              </span>
            </div>
          </div>

          <p className="small muted">
            No todo lo nuevo sirve para cada cliente: revisa capacidad y costo diario antes de
            invertir tu caja.
          </p>
        </aside>

        {/* Centro: Estanterías del Bazar */}
        <section className="px-panel shop-shelves" aria-label="Estanterías de la tienda">
          <div className="shop-shelves-head">
            <div>
              <h1 className="px-title">Estanterías del Bazar</h1>
              <p className="small muted">Selecciona un módulo para ver su ficha en el mostrador.</p>
            </div>
            <div className="shop-filter-bar" role="group" aria-label="Filtrar módulos">
              <button
                type="button"
                className={`btn btn-mini ${filter === 'disponibles' ? 'btn-primary' : ''}`}
                onClick={() => setFilter('disponibles')}
              >
                Por aprender ({available.length})
              </button>
              <button
                type="button"
                className={`btn btn-mini ${filter === 'aprendidas' ? 'btn-primary' : ''}`}
                onClick={() => setFilter('aprendidas')}
              >
                Aprendidas ({owned.length})
              </button>
              <button
                type="button"
                className={`btn btn-mini ${filter === 'todas' ? 'btn-primary' : ''}`}
                onClick={() => setFilter('todas')}
              >
                Todas
              </button>
            </div>
          </div>

          {visibleList.length === 0 ? (
            <div className="shop-empty">
              <p>
                {filter !== 'disponibles'
                  ? 'No hay módulos en esta vista.'
                  : campaign.free
                    ? '¡Ya aprendiste todo el catálogo!'
                    : '¡Ya aprendiste todo lo que llegó al bazar hasta ahora! Atiende más clientes en el mapa para desbloquear nuevas tecnologías.'}
              </p>
              {filter === 'disponibles' && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setMapView('mapa')}
                >
                  {campaign.free ? 'Volver al cliente' : 'Volver al mapa de clientes'}
                </button>
              )}
            </div>
          ) : (
            <div className="shop-shelves-scroll">
              {baseShelf.length > 0 && (
                <div className="shop-shelf-group">
                  <h2 className="shop-shelf-label">Servicios base</h2>
                  <div className="shop-shelf-grid">
                    {baseShelf.map((t) => (
                      <ShopSlot
                        key={t}
                        tech={t}
                        campaign={campaign}
                        isNew={fresh.includes(t)}
                        isSelected={selected === t}
                        onSelect={() => {
                          setJustBought(null)
                          setShopFocus(t)
                        }}
                      />
                    ))}
                  </div>
                </div>
              )}

              {upgradeShelf.length > 0 && (
                <div className="shop-shelf-group">
                  <h2 className="shop-shelf-label">Mejoras, tamaños y opciones</h2>
                  <div className="shop-shelf-grid">
                    {upgradeShelf.map((t) => (
                      <ShopSlot
                        key={t}
                        tech={t}
                        campaign={campaign}
                        isNew={fresh.includes(t)}
                        isSelected={selected === t}
                        onSelect={() => {
                          setJustBought(null)
                          setShopFocus(t)
                        }}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Derecha: Mostrador de Ficha Técnica */}
        <aside className="px-panel shop-counter" aria-label="Ficha del módulo seleccionado">
          <div className="panel-title">Mostrador</div>
          {selected && selectedDef && selectedMeta && selectedStats && selectedParent ? (
            <div className="shop-inspect">
              <div className={`shop-inspect-pad lane-${selectedParent.lane}`}>
                <Sprite
                  name={selectedDef.art}
                  fallback={techFallbackArt(selected)}
                  size={84}
                  alt={selectedDef.name}
                />
                <span className="shop-inspect-kind">
                  {TECH_KIND_LABEL[selectedMeta.kind]} · {LANE_LABEL[selectedParent.lane]}
                </span>
              </div>

              <div className="shop-inspect-head">
                <h2>{selectedDef.name}</h2>
                {fresh.includes(selected) && !selectedOwned && (
                  <span className="new-tag">Nuevo</span>
                )}
              </div>

              <p className="shop-inspect-desc">{selectedDef.desc}</p>

              <div className="shop-spec-cards">
                <div className="shop-spec-box">
                  <span className="stat-label">Capacidad / efecto</span>
                  <strong>{selectedStats.cap}</strong>
                </div>
                <div className="shop-spec-box">
                  <span className="stat-label">Costo operativo al cliente</span>
                  <strong className="num gold">{selectedStats.cost}</strong>
                </div>
              </div>

              {missingParent && (
                <div className="shop-prereq-warn">
                  <span>
                    Requiere aprender primero <strong>{missingParent.name}</strong>.
                  </span>
                  <button
                    type="button"
                    className="btn btn-mini"
                    onClick={() => setShopFocus(missingParent.tech)}
                  >
                    Ver {missingParent.name}
                  </button>
                </div>
              )}

              <div className="shop-inspect-actions">
                {selectedOwned ? (
                  <div className="shop-owned-seal">✓ Ya aprendida en tu consultora</div>
                ) : (
                  <button
                    type="button"
                    className="btn btn-primary btn-big btn-full"
                    disabled={selectedBlocker !== null}
                    onClick={() => handleBuy(selected)}
                  >
                    {selectedBlocker && missingParent
                      ? selectedBlocker
                      : `Aprender por ${fmtMoney(selectedDef.price)}`}
                  </button>
                )}

                {selectedBlocker && !missingParent && !selectedOwned && (
                  <p className="small neg shop-blocker-note">{selectedBlocker}</p>
                )}

                <button
                  type="button"
                  className="btn btn-full"
                  onClick={() => inspectInBook(selectedParent.id, selected)}
                >
                  Ver ficha en el Libro →
                </button>
              </div>
            </div>
          ) : (
            <p className="muted">Elige un módulo de las estanterías para inspeccionarlo.</p>
          )}
        </aside>
      </div>
    </div>
  )
}

function ShopSlot({
  tech,
  campaign,
  isNew,
  isSelected,
  onSelect,
}: {
  tech: TechId
  campaign: CampaignState
  isNew: boolean
  isSelected: boolean
  onSelect: () => void
}) {
  const def = TECH[tech]
  const parent = SERVICES[techParentService(tech)]
  const owned = campaign.owned.includes(tech)
  const blocker = buyBlocker(campaign, tech)
  const needsParent = parent.tech !== tech && !campaign.owned.includes(parent.tech)
  const stats = techStats(tech)

  return (
    <motion.button
      type="button"
      className={`shop-slot lane-${parent.lane} ${isSelected ? 'is-selected' : ''} ${owned ? 'is-owned' : ''}`}
      onClick={onSelect}
      whileHover={{ y: -3 }}
      transition={{ type: 'spring', stiffness: 460, damping: 26 }}
      aria-pressed={isSelected}
    >
      <div className="shop-slot-top">
        <span className="shop-slot-parent">{parent.name}</span>
        {isNew && !owned && <span className="new-tag">Nuevo</span>}
        {owned && <span className="shop-slot-owned">✓</span>}
      </div>

      <div className="shop-slot-art">
        <Sprite name={def.art} fallback={techFallbackArt(tech)} size={48} alt={def.name} />
      </div>

      <strong className="shop-slot-name">{def.name}</strong>
      <span className="shop-slot-stat">{stats.summary}</span>

      <span
        className={`shop-slot-price num ${owned ? 'is-done' : needsParent ? 'is-locked' : blocker ? 'is-short' : ''}`}
      >
        {owned ? 'Aprendida' : needsParent ? `Requiere ${parent.name}` : fmtMoney(def.price)}
      </span>
    </motion.button>
  )
}
