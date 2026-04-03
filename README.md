# UNO Telegram Mini App

A fully playable UNO card game inside Telegram — no external images, no assets, pure SVG cards.

## Stack

| Layer | Tech | Deploy |
|---|---|---|
| Frontend | React + TypeScript + Vite | Vercel (free) |
| Backend | Python FastAPI + python-telegram-bot | Railway |

## Features

- `/uno` command launches the game in any group chat
- SVG cards rendered programmatically — all 108 cards, 4 colours + wilds
- Full UNO rules: Skip, Reverse, Draw Two, Wild, Wild Draw Four
- Real-time multiplayer via WebSocket (up to 10 players)
- Turn enforcement, win detection, direction indicator

## Project Structure

```
.
├── backend/
│   ├── game.py          # Pure UNO game logic (108-card deck, all rules)
│   ├── server.py        # FastAPI: WebSocket game rooms + Telegram webhook
│   ├── requirements.txt
│   ├── .env.example
│   ├── railway.json     # Railway deployment config
│   └── Procfile
└── frontend/
    ├── index.html       # Telegram Mini App SDK included here
    ├── vercel.json
    ├── src/
    │   ├── App.tsx      # WebSocket management, game state, routing
    │   ├── types.ts     # Shared TypeScript interfaces
    │   ├── index.css
    │   └── components/
    │       ├── UnoCard.tsx      # SVG card renderer (front + back)
    │       ├── Lobby.tsx        # Waiting room
    │       ├── GameBoard.tsx    # Main game UI
    │       ├── ColorPicker.tsx  # Wild card colour selection
    │       └── GameOver.tsx     # Winner screen
    └── package.json
```

## Setup & Deployment

### 1. Create a Telegram Bot

1. Message [@BotFather](https://t.me/BotFather) → `/newbot`
2. Copy the `BOT_TOKEN`

### 2. Deploy Frontend → Vercel

1. Push this repo to GitHub
2. On [vercel.com](https://vercel.com) → New Project → import repo
3. Set **Root Directory** to `frontend`
4. Add environment variable:
   - `VITE_BACKEND_WS_URL` = `wss://your-backend.railway.app` *(fill in after step 3)*
5. Deploy → copy the Vercel URL (e.g. `https://uno-tg-game.vercel.app`)

### 3. Deploy Backend → Railway (add service to existing project)

Railway's free tier limits the number of **projects**, but you can add unlimited **services** inside one project.

1. Open your existing Railway project at [railway.app](https://railway.app)
2. Click **New Service** → **GitHub Repo** → select this repo
3. In the service settings set **Root Directory** to `backend`
4. Railway auto-detects `railway.json` and uses it — no extra config needed
5. Add environment variables (service → Variables tab):
   - `BOT_TOKEN` = your Telegram bot token
   - `WEBAPP_URL` = your Vercel frontend URL
   - `WEBHOOK_URL` = the public domain Railway assigns this service  
     (Settings → Networking → Generate Domain, looks like `xxx.up.railway.app`)
6. Deploy

> **Alternative — Render (also free):**  
> [render.com](https://render.com) → New Web Service → connect repo → Root Directory `backend`  
> Build command: `pip install -r requirements.txt`  
> Start command: `uvicorn server:app --host 0.0.0.0 --port $PORT`  
> Free tier sleeps after 15 min idle but spins back up on the next request.

### 4. Update Frontend Env Var

Go back to Vercel → Settings → Environment Variables  
Set `VITE_BACKEND_WS_URL` to `wss://your-backend.railway.app`  
Redeploy.

### 5. Configure Bot Menu Button (optional)

In BotFather:
```
/setmenubutton → choose your bot → set URL → your Vercel URL
```

## Playing

1. Add the bot to a Telegram group
2. Type `/uno`
3. Players tap **Join UNO** — the Mini App opens
4. When 2+ players have joined, any player taps **Start Game**
5. Tap a highlighted card to play it; tap **Draw Card** or the deck to draw
6. Wild cards show a colour picker before playing
7. First player to empty their hand wins 🎉

## Local Development

```bash
# Backend
cd backend
pip install -r requirements.txt
cp .env.example .env   # fill in BOT_TOKEN (leave WEBHOOK_URL blank for polling)
uvicorn server:app --reload --port 8000

# Frontend (separate terminal)
cd frontend
npm install
# create .env.local:  VITE_BACKEND_WS_URL=ws://localhost:8000
npm run dev            # open http://localhost:3000?game_id=test
```

Open two browser tabs at `http://localhost:3000?game_id=test` to simulate two players.

## Card Design

All cards are generated as inline SVG — no external images or fonts required:

- **Coloured background** with rounded corners
- **Decorative inner oval** (rotated 30°)
- **Centre symbol**: digit, ⊘, ↺, +2, W, or +4
- **Corner labels** (top-left normal, bottom-right rotated 180°)
- **Wild cards**: 4-colour diamond circle (red / blue / yellow / green quadrants)
- **Card back**: dark with UNO logotype in red
