import 'dotenv/config';
import express from 'express';
import { createServer as createHttpServer } from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { Server as SocketIOServer } from 'socket.io';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import { verifyBearerToken, isAdminToken } from './src/lib/firebase-admin.ts';
import { RaceManager } from './src/server/raceManager.ts';
import { generateRuleBasedCoachAdvice } from './src/engine/typingMath.ts';
import type { Difficulty, Language, RaceMode, TypingResult, RaceHistoryItem } from './src/types/typeverse.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

async function bootstrap() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '512kb' }));

  // Simple in-memory rate limiting per IP for /api/*
  const apiHits = new Map<string, { count: number; resetAt: number }>();
  app.use('/api', (req, res, next) => {
    const ip = req.ip || 'local';
    const now = Date.now();
    const record = apiHits.get(ip);
    if (!record || now > record.resetAt) {
      apiHits.set(ip, { count: 1, resetAt: now + 60000 });
      return next();
    }
    if (record.count >= 120) {
      return res.status(429).json({ error: 'Rate limit exceeded. Please wait a moment.' });
    }
    record.count += 1;
    next();
  });

  const raceManager = new RaceManager();

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'typeverse', timestamp: new Date().toISOString() });
  });

  app.get('/api/rooms', (_req, res) => {
    res.json({ rooms: raceManager.getPublicRooms() });
  });

  app.get('/api/admin/status', async (req, res) => {
    const decoded = await verifyBearerToken(req.headers.authorization);
    if (!isAdminToken(decoded)) {
      return res.status(403).json({ error: 'Admin privileges required.' });
    }
    res.json({
      authorized: true,
      adminEmail: decoded?.email,
      activeRooms: raceManager.getPublicRooms().length,
      uptimeSeconds: Math.round(process.uptime()),
      nodeVersion: process.version,
    });
  });

  app.post('/api/coach', async (req, res) => {
    const body = req.body as {
      language?: Language;
      results?: TypingResult[];
      races?: RaceHistoryItem[];
    };
    const language: Language = body.language && ['en', 'ru', 'uz'].includes(body.language) ? body.language : 'en';
    const results = Array.isArray(body.results) ? body.results.slice(0, 25) : [];
    const races = Array.isArray(body.races) ? body.races.slice(0, 20) : [];

    const baseline = generateRuleBasedCoachAdvice(results, races, language);

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || results.length === 0) {
      return res.json({ source: 'rule-engine', analysis: baseline });
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: { 'User-Agent': 'aistudio-build' },
        },
      });
      const langName = language === 'ru' ? 'Russian' : language === 'uz' ? 'Uzbek (Latin script)' : 'English';
      const prompt = `You are a concise, high-precision touch-typing coach. Respond strictly in ${langName}.
Given these verified user stats:
- Baseline summary: ${baseline.summary}
- Recent WPM trend delta: ${baseline.trendDeltaWpm}
- Most mistyped keys: ${baseline.weakKeys.map((k) => `${k.key}(${k.errors})`).join(', ') || 'none'}
- Recent accuracy samples: ${results.slice(0, 5).map((r) => `${r.wpm}WPM/${r.accuracy}%`).join(', ')}

Provide 2 short actionable coaching sentences and 2 targeted practice drills as JSON: {"summary": string, "recommendations": string[]}.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
        },
      });
      const parsed = JSON.parse((response.text ?? '{}').trim()) as {
        summary?: string;
        recommendations?: string[];
      };

      return res.json({
        source: 'gemini',
        analysis: {
          ...baseline,
          summary: parsed.summary || baseline.summary,
          recommendations:
            Array.isArray(parsed.recommendations) && parsed.recommendations.length > 0
              ? parsed.recommendations
              : baseline.recommendations,
        },
      });
    } catch (error) {
      console.warn('Gemini coach fallback activated:', error instanceof Error ? error.message : error);
      return res.json({ source: 'rule-engine', analysis: baseline });
    }
  });

  const httpServer = createHttpServer(app);
  const io = new SocketIOServer(httpServer, {
    cors: { origin: true, credentials: true },
  });

  // Broadcast lobby room updates
  const broadcastPublicRooms = () => {
    io.to('lobby').emit('lobby:rooms', raceManager.getPublicRooms());
  };

  io.on('connection', (socket) => {
    let userUid = `guest_${socket.id.slice(0, 8)}`;
    let userName = `Guest_${socket.id.slice(0, 4)}`;
    let userAvatar = '';

    socket.on('auth:identify', async (payload: { token?: string; username?: string; avatarUrl?: string; guestUid?: string }) => {
      if (payload.token) {
        const decoded = await verifyBearerToken(`Bearer ${payload.token}`);
        if (decoded) {
          userUid = decoded.uid;
        }
      } else if (payload.guestUid && /^[a-zA-Z0-9_-]{4,64}$/.test(payload.guestUid)) {
        userUid = payload.guestUid;
      }
      if (payload.username) {
        userName = payload.username.trim().slice(0, 24) || userName;
      }
      if (payload.avatarUrl) {
        userAvatar = payload.avatarUrl.slice(0, 512);
      }
      socket.emit('auth:identified', { uid: userUid, username: userName });
    });

    socket.on('lobby:subscribe', () => {
      socket.join('lobby');
      socket.emit('lobby:rooms', raceManager.getPublicRooms());
    });

    socket.on('race:create', (payload: {
      name?: string;
      mode: RaceMode;
      isPublic: boolean;
      language: Language;
      difficulty: Difficulty;
      maxPlayers?: number;
      botCount?: number;
      botWpm?: number;
    }) => {
      const room = raceManager.createRoom({
        hostUid: userUid,
        hostName: userName,
        hostAvatar: userAvatar,
        socketId: socket.id,
        ...payload,
      });
      socket.join(room.id);
      socket.emit('race:state', room);
      broadcastPublicRooms();
    });

    socket.on('race:quickMatch', (payload: { language: Language; difficulty: Difficulty }) => {
      const room = raceManager.findOrCreateQuickMatch({
        uid: userUid,
        username: userName,
        avatarUrl: userAvatar,
        socketId: socket.id,
        language: payload.language,
        difficulty: payload.difficulty,
      });
      socket.join(room.id);
      io.to(room.id).emit('race:state', room);
      broadcastPublicRooms();
    });

    socket.on('race:join', (payload: { roomCodeOrId: string }) => {
      const room = raceManager.joinRoom({
        roomCodeOrId: payload.roomCodeOrId,
        uid: userUid,
        username: userName,
        avatarUrl: userAvatar,
        socketId: socket.id,
      });
      if (!room) {
        socket.emit('race:error', { message: 'Room not found, full, or already started.' });
        return;
      }
      socket.join(room.id);
      io.to(room.id).emit('race:state', room);
      broadcastPublicRooms();
    });

    socket.on('race:leave', (payload: { roomId: string }) => {
      socket.leave(payload.roomId);
      const result = raceManager.leaveRoom(payload.roomId, userUid, socket.id);
      if (result.room) {
        io.to(payload.roomId).emit('race:state', result.room);
      }
      broadcastPublicRooms();
    });

    socket.on('race:ready', (payload: { roomId: string; ready: boolean }) => {
      const room = raceManager.setReady(payload.roomId, userUid, payload.ready);
      if (room) io.to(room.id).emit('race:state', room);
    });

    socket.on('race:kick', (payload: { roomId: string; targetUid: string }) => {
      const room = raceManager.kickParticipant(payload.roomId, userUid, payload.targetUid);
      if (room) {
        io.to(room.id).emit('race:state', room);
        io.to(room.id).emit('race:kicked', { targetUid: payload.targetUid });
      }
    });

    socket.on('race:start', (payload: { roomId: string }) => {
      const room = raceManager.startCountdown(payload.roomId, userUid);
      if (room) {
        io.to(room.id).emit('race:state', room);
        broadcastPublicRooms();
      }
    });

    socket.on('race:keystroke', (payload: { roomId: string; char?: string; isBackspace?: boolean }) => {
      const result = raceManager.processKeystroke(payload.roomId, userUid, payload);
      if (result) {
        io.to(result.room.id).emit('race:state', result.room);
      }
    });

    socket.on('race:chat', (payload: { roomId: string; text: string }) => {
      const room = raceManager.addChatMessage(payload.roomId, userUid, userName, payload.text);
      if (room) io.to(room.id).emit('race:state', room);
    });

    socket.on('race:rematch', (payload: { roomId: string }) => {
      const room = raceManager.requestRematch(payload.roomId, userUid);
      if (room) io.to(room.id).emit('race:state', room);
    });

    socket.on('disconnect', () => {
      const info = raceManager.handleDisconnect(socket.id);
      if (info?.room) {
        io.to(info.roomId).emit('race:state', info.room);
      }
    });
  });

  // Authoritative 1Hz ticker for countdowns and server-controlled bot racers
  setInterval(() => {
    const changedRooms = raceManager.tick();
    for (const room of changedRooms) {
      io.to(room.id).emit('race:state', room);
      if (room.status === 'racing' || room.status === 'finished') {
        broadcastPublicRooms();
      }
    }
  }, 1000);

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`TYPEVERSE server listening on http://0.0.0.0:${PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
