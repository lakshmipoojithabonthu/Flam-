# Trip Planner — Frontend Internship Assignment

A small React + Node app that accepts a free-form trip prompt and returns a day-by-day itinerary. The UI lets you edit days, add/remove/reorder stops (buttons), and persist the last plan to localStorage.

---

## Quick Overview
- Frontend: Vite + React (client/)
- Backend: Node + Express (server/)
- Purpose: The app calls an LLM endpoint (`/api/trip`) to generate structured JSON itineraries. If no API key is configured, the server returns a deterministic fallback so the UI remains usable.

---

## Setup (local)
1. Clone repo and open terminal at the project root:
```powershell
cd 'C:\Users\HI\OneDrive\Documents\Frontend-Assignment'
```
2. Install dependencies:
```powershell
cd server
npm install
cd ../client
npm install
```
3. (Optional) Configure LLM access for real model responses:
- Copy `server/.env.example` to `server/.env` and set `OPENROUTER_API_KEY` and optionally `OPENROUTER_MODEL`.

4. Start services (two terminals):
```powershell
# terminal 1 - backend
cd server
npm run dev

# terminal 2 - frontend
cd client
npm run dev
```
- Vite prints the local URL (usually `http://localhost:5173` or a nearby port).

---

## Usage
- Open the frontend URL printed by Vite.
- Enter a prompt (e.g. "Barcelona, 3 days, museums + beaches") and click **Generate itinerary** or click **Use example**.
- Edit the returned itinerary: add a day, add stops, remove stops, move days or stops with the small arrow buttons.
- Changes persist to `localStorage` so you can reload and continue editing.

Quick API checks:
```bash
curl http://localhost:3001/api/health
curl -X POST http://localhost:3001/api/trip -H "Content-Type: application/json" -d '{"prompt":"Test trip"}'
```

---

## AI usage note (honest)
I used AI tools as assistants during development for small, local tasks: GitHub Copilot for inline code completions and ChatGPT for design brainstorming and troubleshooting. All production code, architecture choices, and edits were reviewed and written by me. The repo contains no third-party project copied wholesale.

Files involving AI interaction:
- `server/index.js` — calls LLM (OpenRouter) at `/api/trip`, but falls back to a deterministic generator if no API key is present.
- `client/src/lib/tripUtils.js` — normalizes & validates model JSON before rendering.

---

## Limitations
- Drag-and-drop reordering is not implemented yet; uses buttons for moving items.
- No automated tests included yet (I can add unit tests for `tripUtils` on request).
- LLM integration requires setting `OPENROUTER_API_KEY` in `server/.env` to get real model results.

---

## Time spent (approx)
- Core app + backend + validation: ~4 hours
- UI polish and UX tweaks: ~2 hours
- Debugging and run verification: ~1 hour

