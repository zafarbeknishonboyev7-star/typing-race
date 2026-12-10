import { generateTypingText } from '../data/datasets.ts';
import { calculateAccuracy, calculateWPM, isCharMatch } from '../engine/typingMath.ts';
import type { Difficulty, Language, RaceMode, RaceParticipant, RaceRoom } from '../types/typeverse.ts';

interface InternalParticipantState {
  cursor: number;
  correctKeystrokes: number;
  totalKeystrokes: number;
  lastKeystrokeAt: number;
  finishOrder: number;
}

interface InternalRoom extends RaceRoom {
  participantMeta: Map<string, InternalParticipantState>;
  nextPlacement: number;
  lastActivityAt: number;
  botDifficultyWpm: number;
}

const BANNED_CHAT_WORDS = ['spam', 'scam', 'http://', 'https://'];

export class RaceManager {
  private rooms = new Map<string, InternalRoom>();
  private codeToRoomId = new Map<string, string>();
  private socketToRoom = new Map<string, { roomId: string; uid: string }>();

  private generateCode(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    if (this.codeToRoomId.has(code)) return this.generateCode();
    return code;
  }

  private sanitizeRoom(room: InternalRoom): RaceRoom {
    return {
      id: room.id,
      code: room.code,
      name: room.name,
      mode: room.mode,
      isPublic: room.isPublic,
      hostUid: room.hostUid,
      language: room.language,
      difficulty: room.difficulty,
      maxPlayers: room.maxPlayers,
      status: room.status,
      countdownValue: room.countdownValue,
      text: room.text,
      startedAt: room.startedAt,
      participants: room.participants.map((p) => ({ ...p })),
      chat: room.chat.slice(-40),
    };
  }

  getPublicRooms(): RaceRoom[] {
    const list: RaceRoom[] = [];
    for (const room of this.rooms.values()) {
      if (room.isPublic && room.status === 'waiting') {
        list.push(this.sanitizeRoom(room));
      }
    }
    return list;
  }

  getRoom(roomId: string): RaceRoom | null {
    const room = this.rooms.get(roomId);
    return room ? this.sanitizeRoom(room) : null;
  }

  getRoomByCode(code: string): RaceRoom | null {
    const roomId = this.codeToRoomId.get(code.trim().toUpperCase());
    if (!roomId) return null;
    return this.getRoom(roomId);
  }

  createRoom(params: {
    hostUid: string;
    hostName: string;
    hostAvatar: string;
    socketId: string;
    name?: string;
    mode: RaceMode;
    isPublic: boolean;
    language: Language;
    difficulty: Difficulty;
    maxPlayers?: number;
    botCount?: number;
    botWpm?: number;
  }): RaceRoom {
    const id = `race_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const code = this.generateCode();
    const maxPlayers = Math.min(10, Math.max(2, params.maxPlayers ?? 6));
    const text = generateTypingText({
      language: params.language,
      mode: 'words',
      wordCount: params.difficulty === 'easy' ? 22 : params.difficulty === 'hard' ? 36 : 28,
      difficulty: params.difficulty,
      punctuation: params.difficulty === 'hard',
    });

    const hostParticipant: RaceParticipant = {
      id: params.hostUid,
      uid: params.hostUid,
      username: params.hostName.slice(0, 24) || 'Racer',
      avatarUrl: params.hostAvatar,
      isBot: false,
      ready: params.mode === 'bot',
      progress: 0,
      typedLength: 0,
      wpm: 0,
      accuracy: 100,
      mistakes: 0,
      finished: false,
      finishTimeMs: null,
      placement: null,
      connected: true,
    };

    const room: InternalRoom = {
      id,
      code,
      name: (params.name || `${params.hostName}'s Circuit`).slice(0, 48),
      mode: params.mode,
      isPublic: params.isPublic,
      hostUid: params.hostUid,
      language: params.language,
      difficulty: params.difficulty,
      maxPlayers,
      status: 'waiting',
      countdownValue: 3,
      text,
      startedAt: null,
      participants: [hostParticipant],
      chat: [
        {
          id: `sys_${Date.now()}`,
          senderUid: 'system',
          senderName: 'TYPEVERSE',
          text: `Room ${code} created (${params.language.toUpperCase()} · ${params.difficulty}).`,
          timestamp: new Date().toISOString(),
          isSystem: true,
        },
      ],
      participantMeta: new Map([
        [
          params.hostUid,
          { cursor: 0, correctKeystrokes: 0, totalKeystrokes: 0, lastKeystrokeAt: 0, finishOrder: 0 },
        ],
      ]),
      nextPlacement: 1,
      lastActivityAt: Date.now(),
      botDifficultyWpm: params.botWpm ?? 55,
    };

    if (params.mode === 'bot') {
      const count = Math.min(4, Math.max(1, params.botCount ?? 3));
      const botNames = ['AstraBot', 'NovaKey', 'PulseAI', 'ApexBot'];
      for (let i = 0; i < count; i++) {
        const botUid = `bot_${id}_${i + 1}`;
        const targetWpm = Math.max(25, Math.min(130, (params.botWpm ?? 58) + (i - 1) * 12));
        room.participants.push({
          id: botUid,
          uid: botUid,
          username: botNames[i % botNames.length],
          avatarUrl: '',
          isBot: true,
          botTargetWpm: targetWpm,
          ready: true,
          progress: 0,
          typedLength: 0,
          wpm: 0,
          accuracy: 98,
          mistakes: 0,
          finished: false,
          finishTimeMs: null,
          placement: null,
          connected: true,
        });
        room.participantMeta.set(botUid, {
          cursor: 0,
          correctKeystrokes: 0,
          totalKeystrokes: 0,
          lastKeystrokeAt: 0,
          finishOrder: 0,
        });
      }
    }

    this.rooms.set(id, room);
    this.codeToRoomId.set(code, id);
    this.socketToRoom.set(params.socketId, { roomId: id, uid: params.hostUid });
    return this.sanitizeRoom(room);
  }

  findOrCreateQuickMatch(params: {
    uid: string;
    username: string;
    avatarUrl: string;
    socketId: string;
    language: Language;
    difficulty: Difficulty;
  }): RaceRoom {
    for (const room of this.rooms.values()) {
      if (
        room.mode === 'quick' &&
        room.status === 'waiting' &&
        room.language === params.language &&
        room.participants.length < room.maxPlayers
      ) {
        const joined = this.joinRoom({
          roomCodeOrId: room.id,
          uid: params.uid,
          username: params.username,
          avatarUrl: params.avatarUrl,
          socketId: params.socketId,
        });
        if (joined) return joined;
      }
    }
    return this.createRoom({
      hostUid: params.uid,
      hostName: params.username,
      hostAvatar: params.avatarUrl,
      socketId: params.socketId,
      name: `Quick Match · ${params.language.toUpperCase()}`,
      mode: 'quick',
      isPublic: true,
      language: params.language,
      difficulty: params.difficulty,
      maxPlayers: 6,
    });
  }

  joinRoom(params: {
    roomCodeOrId: string;
    uid: string;
    username: string;
    avatarUrl: string;
    socketId: string;
  }): RaceRoom | null {
    const key = params.roomCodeOrId.trim();
    const roomId = this.rooms.has(key) ? key : this.codeToRoomId.get(key.toUpperCase());
    if (!roomId) return null;
    const room = this.rooms.get(roomId);
    if (!room) return null;

    room.lastActivityAt = Date.now();

    const existing = room.participants.find((p) => p.uid === params.uid);
    if (existing) {
      existing.connected = true;
      existing.username = params.username.slice(0, 24) || existing.username;
      this.socketToRoom.set(params.socketId, { roomId: room.id, uid: params.uid });
      return this.sanitizeRoom(room);
    }

    if (room.status !== 'waiting' || room.participants.length >= room.maxPlayers) {
      return null;
    }

    room.participants.push({
      id: params.uid,
      uid: params.uid,
      username: params.username.slice(0, 24) || 'Racer',
      avatarUrl: params.avatarUrl,
      isBot: false,
      ready: false,
      progress: 0,
      typedLength: 0,
      wpm: 0,
      accuracy: 100,
      mistakes: 0,
      finished: false,
      finishTimeMs: null,
      placement: null,
      connected: true,
    });
    room.participantMeta.set(params.uid, {
      cursor: 0,
      correctKeystrokes: 0,
      totalKeystrokes: 0,
      lastKeystrokeAt: 0,
      finishOrder: 0,
    });
    room.chat.push({
      id: `sys_${Date.now()}_${Math.random()}`,
      senderUid: 'system',
      senderName: 'TYPEVERSE',
      text: `${params.username} joined the grid.`,
      timestamp: new Date().toISOString(),
      isSystem: true,
    });
    this.socketToRoom.set(params.socketId, { roomId: room.id, uid: params.uid });
    return this.sanitizeRoom(room);
  }

  leaveRoom(roomId: string, uid: string, socketId?: string): { room: RaceRoom | null; deleted: boolean } {
    if (socketId) this.socketToRoom.delete(socketId);
    const room = this.rooms.get(roomId);
    if (!room) return { room: null, deleted: true };

    room.participants = room.participants.filter((p) => p.uid !== uid);
    room.participantMeta.delete(uid);

    const humanCount = room.participants.filter((p) => !p.isBot).length;
    if (humanCount === 0) {
      this.rooms.delete(room.id);
      this.codeToRoomId.delete(room.code);
      return { room: null, deleted: true };
    }

    if (room.hostUid === uid) {
      const nextHost = room.participants.find((p) => !p.isBot);
      if (nextHost) room.hostUid = nextHost.uid;
    }
    room.lastActivityAt = Date.now();
    return { room: this.sanitizeRoom(room), deleted: false };
  }

  handleDisconnect(socketId: string): { roomId: string; room: RaceRoom | null } | null {
    const binding = this.socketToRoom.get(socketId);
    if (!binding) return null;
    this.socketToRoom.delete(socketId);
    const room = this.rooms.get(binding.roomId);
    if (!room) return null;
    const p = room.participants.find((item) => item.uid === binding.uid);
    if (p) {
      p.connected = false;
    }
    return { roomId: room.id, room: this.sanitizeRoom(room) };
  }

  setReady(roomId: string, uid: string, ready: boolean): RaceRoom | null {
    const room = this.rooms.get(roomId);
    if (!room || room.status !== 'waiting') return null;
    const p = room.participants.find((item) => item.uid === uid);
    if (!p) return null;
    p.ready = ready;
    room.lastActivityAt = Date.now();
    return this.sanitizeRoom(room);
  }

  kickParticipant(roomId: string, hostUid: string, targetUid: string): RaceRoom | null {
    const room = this.rooms.get(roomId);
    if (!room || room.hostUid !== hostUid || hostUid === targetUid) return null;
    room.participants = room.participants.filter((p) => p.uid !== targetUid);
    room.participantMeta.delete(targetUid);
    return this.sanitizeRoom(room);
  }

  startCountdown(roomId: string, requesterUid: string): RaceRoom | null {
    const room = this.rooms.get(roomId);
    if (!room || room.hostUid !== requesterUid || room.status !== 'waiting') return null;
    room.status = 'countdown';
    room.countdownValue = 3;
    room.lastActivityAt = Date.now();
    return this.sanitizeRoom(room);
  }

  processKeystroke(
    roomId: string,
    uid: string,
    payload: { char?: string; isBackspace?: boolean },
    now = Date.now(),
  ): { room: RaceRoom; accepted: boolean; finishedNow: boolean } | null {
    const room = this.rooms.get(roomId);
    if (!room || room.status !== 'racing' || !room.startedAt) return null;
    const participant = room.participants.find((p) => p.uid === uid);
    const meta = room.participantMeta.get(uid);
    if (!participant || !meta || participant.finished) return null;

    room.lastActivityAt = now;

    // Anti-cheat pacing check: reject superhuman < 12ms consecutive bursts
    if (!payload.isBackspace && meta.lastKeystrokeAt > 0 && now - meta.lastKeystrokeAt < 10) {
      return { room: this.sanitizeRoom(room), accepted: false, finishedNow: false };
    }
    meta.lastKeystrokeAt = now;

    if (payload.isBackspace) {
      if (meta.cursor > 0) {
        meta.cursor -= 1;
      }
      participant.typedLength = meta.cursor;
      participant.progress = Math.round((meta.cursor / room.text.length) * 100);
      return { room: this.sanitizeRoom(room), accepted: true, finishedNow: false };
    }

    const typed = payload.char ?? '';
    if (typed.length !== 1) {
      return { room: this.sanitizeRoom(room), accepted: false, finishedNow: false };
    }

    meta.totalKeystrokes += 1;
    const expected = room.text[meta.cursor];
    const matched = isCharMatch(expected, typed, room.language);
    if (matched) {
      meta.correctKeystrokes += 1;
      meta.cursor += 1;
    } else {
      participant.mistakes += 1;
    }

    const elapsedMs = Math.max(300, now - room.startedAt);
    participant.typedLength = meta.cursor;
    participant.progress = Math.min(100, Math.round((meta.cursor / room.text.length) * 100));
    participant.wpm = calculateWPM(meta.cursor, elapsedMs);
    participant.accuracy = calculateAccuracy(meta.correctKeystrokes, meta.totalKeystrokes);

    let finishedNow = false;
    if (meta.cursor >= room.text.length) {
      participant.finished = true;
      participant.progress = 100;
      participant.finishTimeMs = elapsedMs;
      participant.placement = room.nextPlacement++;
      finishedNow = true;

      const allHumansDone = room.participants
        .filter((p) => !p.isBot && p.connected)
        .every((p) => p.finished);
      if (allHumansDone && room.participants.every((p) => p.finished || !p.connected)) {
        room.status = 'finished';
      } else if (room.participants.every((p) => p.finished || !p.connected)) {
        room.status = 'finished';
      }
    }

    return { room: this.sanitizeRoom(room), accepted: matched, finishedNow };
  }

  addChatMessage(roomId: string, uid: string, senderName: string, rawText: string): RaceRoom | null {
    const room = this.rooms.get(roomId);
    if (!room) return null;
    let text = rawText.trim().slice(0, 200);
    if (!text) return null;
    for (const banned of BANNED_CHAT_WORDS) {
      if (text.toLowerCase().includes(banned)) {
        text = '[Message moderated]';
        break;
      }
    }
    room.chat.push({
      id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      senderUid: uid,
      senderName: senderName.slice(0, 24),
      text,
      timestamp: new Date().toISOString(),
    });
    room.lastActivityAt = Date.now();
    return this.sanitizeRoom(room);
  }

  requestRematch(roomId: string, requesterUid: string): RaceRoom | null {
    const room = this.rooms.get(roomId);
    if (!room || room.hostUid !== requesterUid) return null;
    room.status = 'waiting';
    room.countdownValue = 3;
    room.startedAt = null;
    room.nextPlacement = 1;
    room.text = generateTypingText({
      language: room.language,
      mode: 'words',
      wordCount: room.difficulty === 'easy' ? 22 : room.difficulty === 'hard' ? 36 : 28,
      difficulty: room.difficulty,
      punctuation: room.difficulty === 'hard',
    });
    for (const p of room.participants) {
      p.ready = p.isBot;
      p.progress = 0;
      p.typedLength = 0;
      p.wpm = 0;
      p.accuracy = p.isBot ? 98 : 100;
      p.mistakes = 0;
      p.finished = false;
      p.finishTimeMs = null;
      p.placement = null;
      room.participantMeta.set(p.uid, {
        cursor: 0,
        correctKeystrokes: 0,
        totalKeystrokes: 0,
        lastKeystrokeAt: 0,
        finishOrder: 0,
      });
    }
    return this.sanitizeRoom(room);
  }

  /**
   * Periodic 1-second tick for countdowns, server-driven AI bots, and room timeouts
   */
  tick(now = Date.now()): RaceRoom[] {
    const updated: RaceRoom[] = [];
    for (const [id, room] of this.rooms.entries()) {
      // Cleanup stale rooms > 30 min idle
      if (now - room.lastActivityAt > 30 * 60 * 1000) {
        this.rooms.delete(id);
        this.codeToRoomId.delete(room.code);
        continue;
      }

      if (room.status === 'countdown') {
        if (room.countdownValue > 1) {
          room.countdownValue -= 1;
          updated.push(this.sanitizeRoom(room));
        } else {
          room.countdownValue = 0;
          room.status = 'racing';
          room.startedAt = now;
          updated.push(this.sanitizeRoom(room));
        }
      } else if (room.status === 'racing' && room.startedAt) {
        const elapsedMs = now - room.startedAt;
        let changed = false;

        // Advance server-controlled bot racers realistically
        for (const p of room.participants) {
          if (p.isBot && !p.finished) {
            const targetWpm = p.botTargetWpm ?? 55;
            const charsPerSecond = (targetWpm * 5) / 60;
            const jitter = 0.88 + Math.random() * 0.24;
            const expectedCursor = Math.min(
              room.text.length,
              Math.floor((elapsedMs / 1000) * charsPerSecond * jitter),
            );
            const meta = room.participantMeta.get(p.uid);
            if (meta && expectedCursor > meta.cursor) {
              meta.cursor = expectedCursor;
              p.typedLength = meta.cursor;
              p.progress = Math.min(100, Math.round((meta.cursor / room.text.length) * 100));
              p.wpm = calculateWPM(meta.cursor, Math.max(500, elapsedMs));
              if (meta.cursor >= room.text.length) {
                p.finished = true;
                p.progress = 100;
                p.finishTimeMs = elapsedMs;
                p.placement = room.nextPlacement++;
              }
              changed = true;
            }
          }
        }

        // Check if everyone active finished or 5 min race timeout reached
        const allDone = room.participants.every((p) => p.finished || !p.connected);
        if (allDone || elapsedMs > 300000) {
          room.status = 'finished';
          changed = true;
        }
        if (changed) {
          updated.push(this.sanitizeRoom(room));
        }
      }
    }
    return updated;
  }
}
