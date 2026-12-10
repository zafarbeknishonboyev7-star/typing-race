# TYPEVERSE — Multilingual Typing & Multiplayer Racing Platform

TYPEVERSE is a full-stack typing mastery, real-time multiplayer racing, learning curriculum, and arcade gaming web application supporting **English (EN)**, **Russian (RU)**, and **Uzbek Latin (UZ)**.

## Architecture
- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Recharts, Lucide Icons, Socket.IO Client, Firebase Auth & Firestore SDK.
- **Backend**: Node.js + Express + Socket.IO server-authoritative race engine (`server.ts`, `src/server/raceManager.ts`), Firebase Admin token verification (`src/lib/firebase-admin.ts`), and Gemini AI Typing Coach endpoint (`/api/coach`).
- **Database**: Firebase Firestore (`firebase-applet-config.json`, `firestore.rules`, `firebase-blueprint.json`).

## Development
1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables (`.env.example`):
   - `GEMINI_API_KEY` (optional; enables Gemini AI Typing Coach with rule-based fallback)
   - `APP_URL`
3. Start development server on port 3000:
   ```bash
   npm run dev
   ```
4. Run unit tests:
   ```bash
   npx tsx --test src/engine/typingMath.test.ts src/server/raceManager.test.ts
   ```

## Production Build & Run
```bash
npm run build
NODE_ENV=production npm start
```
