import { GameState } from '../types'

interface Props {
  state: GameState
  myId: string
  onStart: () => void
}

export default function Lobby({ state, myId, onStart }: Props) {
  const canStart = state.players.length >= 2
  const shortId  = state.game_id.replace(/[^0-9]/g, '').slice(-6) || state.game_id.slice(-6)

  return (
    <div className="lobby">
      <div className="lobby-header">
        <div className="uno-logo">UNO</div>
        <h2>Waiting Room</h2>
        <p className="game-id">#{shortId}</p>
      </div>

      <div className="player-list">
        <h3>Players ({state.players.length} / 10)</h3>

        {state.players.map((p) => (
          <div key={p.id} className={`player-item${p.id === myId ? ' me' : ''}`}>
            <span className="player-dot" />
            <span className="player-name">{p.name}</span>
            {p.id === myId && <span className="you-badge">You</span>}
          </div>
        ))}

        {state.players.length < 2 && (
          <p className="waiting-hint">Waiting for more players…</p>
        )}
      </div>

      <div className="lobby-actions">
        <button className="btn-start" disabled={!canStart} onClick={onStart}>
          {canStart
            ? '🃏 Start Game'
            : `Need ${2 - state.players.length} more player${state.players.length === 1 ? '' : 's'}`}
        </button>
        <p className="hint">Any player can start</p>
      </div>
    </div>
  )
}
