import { useEffect, useRef, useState, useCallback } from 'react'
import { GameState } from './types'
import Lobby from './components/Lobby'
import GameBoard from './components/GameBoard'
import GameOver from './components/GameOver'

// Telegram WebApp typings (subset)
declare global {
  interface Window {
    Telegram?: {
      WebApp?: {
        initDataUnsafe?: {
          user?: { id: number; first_name: string; username?: string }
        }
        expand?: () => void
        close?: () => void
        ready?: () => void
      }
    }
  }
}

// Backend WebSocket URL, e.g. wss://my-backend.railway.app
// In development set VITE_BACKEND_WS_URL=ws://localhost:8000 in .env.local
const BACKEND_WS = import.meta.env.VITE_BACKEND_WS_URL ?? 'ws://localhost:8000'

function getGameId(): string {
  return new URLSearchParams(window.location.search).get('game_id') ?? 'dev_game'
}

function getUserInfo() {
  const user = window.Telegram?.WebApp?.initDataUnsafe?.user
  return {
    id: user?.id?.toString() ?? 'dev_' + Math.random().toString(36).slice(2, 8),
    name: user?.first_name ?? 'Player',
  }
}

export default function App() {
  const [gameState, setGameState] = useState<GameState | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [connected, setConnected] = useState(false)
  const [pendingWild, setPendingWild] = useState<number | null>(null)
  const wsRef = useRef<WebSocket | null>(null)

  const { id: myId, name: myName } = getUserInfo()
  const gameId = getGameId()

  const send = useCallback((msg: object) => {
    wsRef.current?.send(JSON.stringify(msg))
  }, [])

  useEffect(() => {
    const tg = window.Telegram?.WebApp
    tg?.expand?.()
    tg?.ready?.()

    const ws = new WebSocket(`${BACKEND_WS}/ws/${gameId}`)
    wsRef.current = ws

    ws.onopen = () => {
      setConnected(true)
      ws.send(JSON.stringify({ type: 'join', player_id: myId, player_name: myName }))
    }

    ws.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data)
        if (data.type === 'game_state') {
          setGameState(data.state)
          setError(null)
        } else if (data.type === 'error') {
          showError(data.message)
        }
      } catch {}
    }

    ws.onclose = () => setConnected(false)
    ws.onerror = () => showError('Connection lost — please reopen the game.')

    return () => ws.close()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function showError(msg: string) {
    setError(msg)
    setTimeout(() => setError(null), 3500)
  }

  function handleStart() {
    send({ type: 'start' })
  }

  function handleCardClick(index: number) {
    if (!gameState?.is_my_turn) return
    if (!gameState.playable_indices?.includes(index)) return
    const card = gameState.my_hand![index]
    if (card.type === 'wild' || card.type === 'wild_draw_four') {
      setPendingWild(index)
    } else {
      send({ type: 'play_card', card_index: index })
    }
  }

  function handleColorChoice(color: string) {
    if (pendingWild !== null) {
      send({ type: 'play_card', card_index: pendingWild, color })
      setPendingWild(null)
    }
  }

  function handleDraw() {
    send({ type: 'draw_card' })
  }

  function handleClose() {
    window.Telegram?.WebApp?.close?.()
  }

  // ── Render ────────────────────────────────────────────────────────────────

  if (!connected && !gameState) {
    return (
      <div className="loading">
        <div className="spinner" />
        <p>Connecting…</p>
      </div>
    )
  }

  if (!gameState) {
    return (
      <div className="loading">
        <p>Loading game…</p>
        {error && <p style={{ color: '#e94560', fontSize: 14 }}>{error}</p>}
      </div>
    )
  }

  return (
    <div className="app">
      {error && <div className="error-toast">{error}</div>}

      {gameState.phase === 'lobby' && (
        <Lobby state={gameState} myId={myId} onStart={handleStart} />
      )}

      {gameState.phase === 'playing' && (
        <GameBoard
          state={gameState}
          myId={myId}
          onCardClick={handleCardClick}
          onDraw={handleDraw}
          pendingWild={pendingWild}
          onColorChoice={handleColorChoice}
          onCancelWild={() => setPendingWild(null)}
        />
      )}

      {gameState.phase === 'finished' && (
        <GameOver state={gameState} myId={myId} onClose={handleClose} />
      )}
    </div>
  )
}
