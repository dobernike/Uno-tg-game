"""
FastAPI server:
  POST /webhook   — Telegram bot webhook
  GET  /health    — health check
  WS   /ws/{game_id} — real-time game WebSocket
"""
import asyncio
import os
from contextlib import asynccontextmanager
from typing import Dict

from fastapi import FastAPI, WebSocket, WebSocketDisconnect, Request
from fastapi.middleware.cors import CORSMiddleware
from telegram import Update, InlineKeyboardButton, InlineKeyboardMarkup, WebAppInfo
from telegram.ext import Application, CommandHandler, ContextTypes

from game import UnoGame

BOT_TOKEN: str = os.getenv("BOT_TOKEN", "")
WEBAPP_URL: str = os.getenv("WEBAPP_URL", "https://uno-tg-game.vercel.app")
WEBHOOK_URL: str = os.getenv("WEBHOOK_URL", "")

# In-memory state (resets on server restart — acceptable for a casual game)
games: Dict[str, UnoGame] = {}
connections: Dict[str, Dict[str, WebSocket]] = {}   # game_id -> {player_id: ws}

bot_app: Application = None  # type: ignore


# ── Helpers ──────────────────────────────────────────────────────────────────

async def broadcast(game_id: str):
    """Send personalised game state to every connected player."""
    game = games.get(game_id)
    conns = connections.get(game_id, {})
    if not game or not conns:
        return
    dead = []
    for pid, ws in list(conns.items()):
        try:
            await ws.send_json({"type": "game_state", "state": game.state_for(pid)})
        except Exception:
            dead.append(pid)
    for pid in dead:
        conns.pop(pid, None)


# ── Telegram bot ─────────────────────────────────────────────────────────────

async def uno_command(update: Update, context: ContextTypes.DEFAULT_TYPE):
    chat_id = str(update.effective_chat.id)

    # Reset any existing non-lobby game for this chat
    if chat_id not in games or games[chat_id].phase != 'lobby':
        games[chat_id] = UnoGame(chat_id)
        connections.pop(chat_id, None)

    url = f"{WEBAPP_URL}?game_id={chat_id}"
    keyboard = InlineKeyboardMarkup([[
        InlineKeyboardButton("🃏 Join UNO", web_app=WebAppInfo(url=url))
    ]])
    await update.message.reply_text(
        "🎮 *UNO Game!*\nTap the button to join\\. Need 2\\+ players to start\\.",
        reply_markup=keyboard,
        parse_mode="MarkdownV2",
    )


# ── App lifecycle ─────────────────────────────────────────────────────────────

@asynccontextmanager
async def lifespan(app: FastAPI):
    global bot_app
    if BOT_TOKEN:
        bot_app = Application.builder().token(BOT_TOKEN).build()
        bot_app.add_handler(CommandHandler("uno", uno_command))
        await bot_app.initialize()
        await bot_app.start()
        if WEBHOOK_URL:
            await bot_app.bot.set_webhook(
                url=f"{WEBHOOK_URL}/webhook",
                allowed_updates=["message"],
            )
    yield
    if bot_app:
        await bot_app.stop()
        await bot_app.shutdown()


# ── FastAPI app ───────────────────────────────────────────────────────────────

app = FastAPI(lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.post("/webhook")
async def webhook(req: Request):
    if not bot_app:
        return {"ok": False, "error": "bot not configured"}
    data = await req.json()
    update = Update.de_json(data, bot_app.bot)
    await bot_app.process_update(update)
    return {"ok": True}


@app.get("/health")
async def health():
    return {"ok": True, "active_games": len(games)}


# ── WebSocket game endpoint ───────────────────────────────────────────────────

@app.websocket("/ws/{game_id}")
async def ws_endpoint(ws: WebSocket, game_id: str):
    await ws.accept()
    pid: str = ""

    try:
        # First message must be "join"
        try:
            msg = await asyncio.wait_for(ws.receive_json(), timeout=15.0)
        except asyncio.TimeoutError:
            await ws.close(code=4000)
            return

        if msg.get("type") != "join":
            await ws.close(code=4001)
            return

        pid = str(msg.get("player_id", "")).strip()
        name = str(msg.get("player_name", "Player")).strip() or "Player"

        if not pid:
            await ws.close(code=4002)
            return

        # Get or create game
        if game_id not in games:
            games[game_id] = UnoGame(game_id)

        game = games[game_id]
        ok, reason = game.add_player(pid, name)

        if not ok:
            await ws.send_json({"type": "error", "message": reason})
            await ws.close()
            return

        # Register connection (overwrites any stale reconnect)
        if game_id not in connections:
            connections[game_id] = {}
        connections[game_id][pid] = ws

        # Send initial state
        await broadcast(game_id)

        # ── Main message loop ────────────────────────────────────────────────
        while True:
            msg = await ws.receive_json()
            t = msg.get("type")

            if t == "start":
                ok, err = game.start()
                if not ok:
                    await ws.send_json({"type": "error", "message": err})
                else:
                    await broadcast(game_id)

            elif t == "play_card":
                result = game.play_card(
                    pid,
                    int(msg.get("card_index", -1)),
                    msg.get("color"),
                )
                if not result["ok"]:
                    await ws.send_json({"type": "error", "message": result["error"]})
                else:
                    await broadcast(game_id)

            elif t == "draw_card":
                result = game.draw_card(pid)
                if not result["ok"]:
                    await ws.send_json({"type": "error", "message": result["error"]})
                else:
                    await broadcast(game_id)

    except WebSocketDisconnect:
        pass
    except Exception as e:
        print(f"[WS error] game={game_id} player={pid}: {e}")
    finally:
        if pid and game_id in connections:
            connections[game_id].pop(pid, None)
