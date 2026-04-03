import { GameState } from '../types'
import UnoCard, { CardBack } from './UnoCard'
import ColorPicker from './ColorPicker'

interface Props {
  state: GameState
  myId: string
  onCardClick: (idx: number) => void
  onDraw: () => void
  pendingWild: number | null
  onColorChoice: (color: string) => void
  onCancelWild: () => void
}

const COLOR_HEX: Record<string, string> = {
  red:    '#CC0000',
  blue:   '#005BB5',
  green:  '#007A38',
  yellow: '#FFAA00',
}

export default function GameBoard({
  state,
  myId,
  onCardClick,
  onDraw,
  pendingWild,
  onColorChoice,
  onCancelWild,
}: Props) {
  const others  = state.players.filter((p) => p.id !== myId)
  const current = state.players.find((p) => p.id === state.current_player_id)

  return (
    <div className="game-board">
      {/* ── Other players ────────────────────────────────── */}
      <div className="other-players">
        {others.length === 0 ? (
          <span style={{ color: 'rgba(255,255,255,0.3)', fontSize: 13 }}>
            Waiting for opponents…
          </span>
        ) : (
          others.map((p) => (
            <div
              key={p.id}
              className={`opponent${p.id === state.current_player_id ? ' active-turn' : ''}`}
            >
              <span className="opp-name">{p.name}</span>
              <span className="opp-count">{p.card_count}🃏</span>
            </div>
          ))
        )}
      </div>

      {/* ── Turn indicator ───────────────────────────────── */}
      <div className="turn-indicator">
        {state.is_my_turn ? (
          <span className="my-turn-text">🟢 Your turn!</span>
        ) : (
          <span>{current?.name ?? '…'}&apos;s turn</span>
        )}
        <span className="direction-badge">
          {state.direction === 1 ? '→' : '←'}
        </span>
      </div>

      {/* ── Play area ────────────────────────────────────── */}
      <div className="play-area">
        {/* Draw pile */}
        <div
          className="deck-pile"
          onClick={state.is_my_turn ? onDraw : undefined}
          title="Draw a card"
        >
          <CardBack size="large" />
          <span className="deck-label">{state.deck_size} left</span>
        </div>

        {/* Discard pile */}
        <div className="discard-pile">
          {state.top_card ? (
            <UnoCard card={state.top_card} size="large" />
          ) : (
            <CardBack size="large" />
          )}
          {/* Colour ring — shown after a wild is played */}
          {state.current_color && (
            <div
              className="color-ring"
              style={{ backgroundColor: COLOR_HEX[state.current_color] ?? '#888' }}
            />
          )}
        </div>
      </div>

      {/* ── Player hand ──────────────────────────────────── */}
      <div className="hand-section">
        <div className="hand-label">Your hand ({state.my_hand?.length ?? 0})</div>
        <div className="hand">
          {(state.my_hand ?? []).map((card, i) => (
            <UnoCard
              key={i}
              card={card}
              playable={state.playable_indices?.includes(i) ?? false}
              isMyTurn={state.is_my_turn ?? false}
              onClick={() => onCardClick(i)}
              size="medium"
            />
          ))}
        </div>
      </div>

      {/* ── Draw button ──────────────────────────────────── */}
      {state.is_my_turn && (
        <div className="actions-row">
          <button className="btn-draw" onClick={onDraw}>
            Draw Card
          </button>
        </div>
      )}

      {/* ── Wild colour picker (modal) ────────────────────── */}
      {pendingWild !== null && (
        <ColorPicker onChoose={onColorChoice} onCancel={onCancelWild} />
      )}
    </div>
  )
}
