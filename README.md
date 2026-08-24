# altitude Meet

A standalone video meeting application with AI-powered features, part of the altitude workspace platform.

## Features

- 🎥 HD video meetings with WebRTC
- 🤖 AI-powered meeting summaries
- 📝 Real-time transcription and captions
- 📊 Meeting recordings and highlights
- 🧠 AI Memory for meeting insights

## Quick Start

```bash
# Install dependencies
npm install

# Copy environment variables
cp .env.example .env.local

# Start development server
npm run dev
```

The app will be available at `http://localhost:3000`.

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `VITE_SUPABASE_URL` | Yes | Your Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Yes | Your Supabase anon key |
| `GEMINI_API_KEY` | No | Google Gemini API key for AI features |

## Architecture

- **Frontend**: React + Vite + Tailwind CSS
- **Backend**: Express.js + Socket.IO server
- **Database**: Supabase (PostgreSQL)
- **WebRTC**: PeerJS for peer connections
- **AI**: Google Gemini API (optional)

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/gemini/summary` | Generate AI meeting summary |
| POST | `/api/gemini/assistant` | AI assistant during meeting |
| POST | `/api/gemini/translate` | Translate meeting captions |

## Socket.IO Events

| Event | Description |
|-------|-------------|
| `join-room` | Join a meeting room |
| `offer` | WebRTC offer |
| `answer` | WebRTC answer |
| `ice-candidate` | ICE candidate exchange |
| `chat-message` | In-meeting chat |

## License

Part of the altitude workspace platform.
