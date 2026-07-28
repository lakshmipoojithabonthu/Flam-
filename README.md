# Frontend Internship Assignment — Trip Planner

## What this app does
This project implements a Trip Planner. Describe a trip (destination, duration, interests) and the app returns a day-by-day itinerary as structured JSON. The UI lets you expand days, add/remove/reorder stops, and persist the plan locally.

## How to run locally
1. Start the backend server:
   - `cd server`
   - `npm install`
   - Copy `.env.example` to `.env` and add an OpenRouter API key if you want real model responses (PowerShell: `Copy-Item .env.example .env`).
   - `npm run dev` (or `node index.js`)
2. Start the frontend:
   - `cd client`
   - `npm install`
   - `npm run dev`
3. Open the URL printed by Vite (usually `http://localhost:5173` or a nearby port).

## Quick test
- Health: `curl http://localhost:3001/api/health`
- Generate: `curl -X POST http://localhost:3001/api/trip -H "Content-Type: application/json" -d '{"prompt":"Barcelona, 3 days, mix of museums and beaches"}'`

## AI usage note (honest)
I used AI tools to assist during development for tasks like: brainstorming UI/UX options, generating example fallback content, and getting help with small code patterns. Tools used include GitHub Copilot for inline code completions and ChatGPT for design ideas and troubleshooting. All code and design decisions in this repo are my work; I used AI to speed routine parts and to explore alternatives but I reviewed and adapted every change.

## How the app handles bad AI output
- The server attempts to parse model output as JSON and falls back to a deterministic generator when no API key is set or when parsing fails.
- The frontend validates the trip JSON with `client/src/lib/tripUtils.js` and shows a clear error message (with options to retry or use the fallback) when the structure is unexpected.

## Known limitations
- The app currently uses a simple deterministic fallback when the model is not configured.
- Drag-and-drop reordering is not implemented yet (uses buttons to move items). This is a planned small feature.

## Time spent (approx)
- App and core features: 4–5 hours
- Validation, error handling, and polish: 2–3 hours

## Demo checklist (what to show)
1. Start backend and frontend (see "How to run locally").
2. Click "Use example" or generate an itinerary.
3. Edit days and stops: add, remove, move between days.
4. Show fallback behavior by running without an API key.

## Next steps (for interview)
- Add drag-and-drop reordering.
- Add a Dark/Light toggle persisted to `localStorage`.
- Add unit tests for `client/src/lib/tripUtils.js`.

---
If you want, I can add a short screen recording script and a `Dockerfile` + `docker-compose.yml` to simplify cloud deployment.
