import { GameState } from '../types'

interface Props {
  state: GameState
  myId: string
  onClose: () => void
}

export default function GameOver({ state, myId, onClose }: Props) {
  const winner = state.players.find((p) => p.id === state.winner_id)
  const iWon   = state.winner_id === myId

  return (
    <div className="game-over">
      <div className="result-emoji">{iWon ? '🎉' : '😔'}</div>

      <h1>{iWon ? 'You Win!' : `${winner?.name ?? 'Someone'} Wins!`}</h1>

      <p>{iWon ? 'Congratulations!' : 'Better luck next time!'}</p>

      <div className="final-scores">
        <h3>Final Card Counts</h3>
        {state.players.map((p) => (
          <div
            key={p.id}
            className={`score-row${p.id === state.winner_id ? ' winner-row' : ''}`}
          >
            <span>{p.name}{p.id === myId ? ' (You)' : ''}</span>
            <span>{p.card_count === 0 ? '🏆 0' : p.card_count} cards</span>
          </div>
        ))}
      </div>

      <button className="btn-close" onClick={onClose}>
        Close
      </button>

      <p className="hint">Use /uno in chat to start a new game</p>
    </div>
  )
}
