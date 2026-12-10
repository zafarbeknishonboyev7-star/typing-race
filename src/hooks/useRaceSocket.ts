import { useEffect, useRef, useState, useCallback } from 'react';
import { io, type Socket } from 'socket.io-client';
import { useApp } from '../context/AppContext';
import type { Difficulty, Language, RaceMode, RaceRoom } from '../types/typeverse';

export function useRaceSocket() {
  const { firebaseUser, profile, pushToast, recordRaceOutcome } = useApp();
  const socketRef = useRef<Socket | null>(null);
  const recordedRacesRef = useRef<Set<string>>(new Set());

  const [connected, setConnected] = useState(false);
  const [room, setRoom] = useState<RaceRoom | null>(null);
  const [publicRooms, setPublicRooms] = useState<RaceRoom[]>([]);
  const [mySocketUid, setMySocketUid] = useState<string>(profile.uid);

  useEffect(() => {
    const socket = io({
      transports: ['websocket', 'polling'],
      autoConnect: true,
    });
    socketRef.current = socket;

    const identify = async () => {
      let token: string | undefined;
      if (firebaseUser) {
        try {
          token = await firebaseUser.getIdToken();
        } catch {
          token = undefined;
        }
      }
      socket.emit('auth:identify', {
        token,
        guestUid: profile.uid,
        username: profile.username,
        avatarUrl: profile.avatarUrl,
      });
    };

    socket.on('connect', () => {
      setConnected(true);
      identify();
      socket.emit('lobby:subscribe');
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

    socket.on('auth:identified', (data: { uid: string }) => {
      setMySocketUid(data.uid);
    });

    socket.on('lobby:rooms', (rooms: RaceRoom[]) => {
      setPublicRooms(rooms);
    });

    socket.on('race:state', (nextRoom: RaceRoom) => {
      setRoom(nextRoom);
    });

    socket.on('race:error', (err: { message: string }) => {
      pushToast('error', err.message);
    });

    socket.on('race:kicked', (payload: { targetUid: string }) => {
      if (payload.targetUid === mySocketUid || payload.targetUid === profile.uid) {
        setRoom(null);
        pushToast('info', 'You were removed from the room by the host.');
      }
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [firebaseUser, profile.uid, profile.username, profile.avatarUrl]);

  // Persist race result automatically when our participant finishes
  useEffect(() => {
    if (!room) return;
    const me = room.participants.find((p) => p.uid === mySocketUid || p.uid === profile.uid);
    if (me?.finished && me.placement && !recordedRacesRef.current.has(room.id)) {
      recordedRacesRef.current.add(room.id);
      recordRaceOutcome({
        raceId: room.id,
        mode: room.mode,
        language: room.language,
        placement: me.placement,
        totalParticipants: room.participants.length,
        wpm: me.wpm,
        accuracy: me.accuracy,
        durationSeconds: Math.max(1, Math.round((me.finishTimeMs ?? 15000) / 1000)),
      }).catch(() => {});
    }
  }, [room, mySocketUid, profile.uid, recordRaceOutcome]);

  const createRoom = useCallback(
    (params: {
      name?: string;
      mode: RaceMode;
      isPublic: boolean;
      language: Language;
      difficulty: Difficulty;
      maxPlayers?: number;
      botCount?: number;
      botWpm?: number;
    }) => {
      socketRef.current?.emit('race:create', params);
    },
    [],
  );

  const quickMatch = useCallback((language: Language, difficulty: Difficulty) => {
    socketRef.current?.emit('race:quickMatch', { language, difficulty });
  }, []);

  const joinRoom = useCallback((roomCodeOrId: string) => {
    socketRef.current?.emit('race:join', { roomCodeOrId });
  }, []);

  const leaveRoom = useCallback(() => {
    if (room) {
      socketRef.current?.emit('race:leave', { roomId: room.id });
      setRoom(null);
    }
  }, [room]);

  const toggleReady = useCallback(
    (ready: boolean) => {
      if (room) socketRef.current?.emit('race:ready', { roomId: room.id, ready });
    },
    [room],
  );

  const kickParticipant = useCallback(
    (targetUid: string) => {
      if (room) socketRef.current?.emit('race:kick', { roomId: room.id, targetUid });
    },
    [room],
  );

  const startRace = useCallback(() => {
    if (room) socketRef.current?.emit('race:start', { roomId: room.id });
  }, [room]);

  const sendKeystroke = useCallback(
    (char?: string, isBackspace = false) => {
      if (room) socketRef.current?.emit('race:keystroke', { roomId: room.id, char, isBackspace });
    },
    [room],
  );

  const sendChat = useCallback(
    (text: string) => {
      if (room && text.trim()) socketRef.current?.emit('race:chat', { roomId: room.id, text });
    },
    [room],
  );

  const requestRematch = useCallback(() => {
    if (room) {
      recordedRacesRef.current.delete(room.id);
      socketRef.current?.emit('race:rematch', { roomId: room.id });
    }
  }, [room]);

  return {
    connected,
    room,
    publicRooms,
    mySocketUid,
    createRoom,
    quickMatch,
    joinRoom,
    leaveRoom,
    toggleReady,
    kickParticipant,
    startRace,
    sendKeystroke,
    sendChat,
    requestRematch,
  };
}
