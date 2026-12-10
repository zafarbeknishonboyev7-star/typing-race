import test from 'node:test';
import assert from 'node:assert/strict';
import { RaceManager } from './raceManager';

test('RaceManager creates isolated rooms and joins by room code', () => {
  const manager = new RaceManager();
  const room = manager.createRoom({
    hostUid: 'u1',
    hostName: 'Alice',
    hostAvatar: '',
    socketId: 's1',
    mode: 'private',
    isPublic: false,
    language: 'en',
    difficulty: 'medium',
  });

  assert.equal(room.participants.length, 1);
  assert.equal(room.code.length, 6);

  const joined = manager.joinRoom({
    roomCodeOrId: room.code,
    uid: 'u2',
    username: 'Bob',
    avatarUrl: '',
    socketId: 's2',
  });
  assert.ok(joined);
  assert.equal(joined.participants.length, 2);
});

test('RaceManager validates keystrokes authoritatively and assigns placements', () => {
  const manager = new RaceManager();
  const room = manager.createRoom({
    hostUid: 'u1',
    hostName: 'Alice',
    hostAvatar: '',
    socketId: 's1',
    mode: 'public',
    isPublic: true,
    language: 'en',
    difficulty: 'easy',
  });

  manager.startCountdown(room.id, 'u1');
  let now = Date.now();
  // 3 ticks of countdown (3 -> 2 -> 1 -> racing)
  manager.tick(now + 1000);
  manager.tick(now + 2000);
  const startedRooms = manager.tick(now + 3000);
  const racingRoom = startedRooms.find((r) => r.id === room.id);
  assert.ok(racingRoom);
  assert.equal(racingRoom.status, 'racing');

  // Type first 3 chars of room text cleanly at realistic intervals
  let t = now + 3500;
  for (let i = 0; i < 3; i++) {
    t += 120;
    const res = manager.processKeystroke(room.id, 'u1', { char: racingRoom.text[i] }, t);
    assert.ok(res);
    assert.equal(res.accepted, true);
    assert.equal(res.room.participants[0].typedLength, i + 1);
  }

  // Wrong character does not advance cursor
  const badRes = manager.processKeystroke(room.id, 'u1', { char: '~' }, t + 120);
  assert.ok(badRes);
  assert.equal(badRes.accepted, false);
  assert.equal(badRes.room.participants[0].mistakes, 1);
  assert.equal(badRes.room.participants[0].typedLength, 3);
});

test('RaceManager enforces rematch reset and chat moderation', () => {
  const manager = new RaceManager();
  const room = manager.createRoom({
    hostUid: 'u1',
    hostName: 'Alice',
    hostAvatar: '',
    socketId: 's1',
    mode: 'bot',
    isPublic: false,
    language: 'uz',
    difficulty: 'medium',
    botCount: 2,
  });
  assert.equal(room.participants.length, 3);
  const chatted = manager.addChatMessage(room.id, 'u1', 'Alice', 'Visit https://spam.example');
  assert.ok(chatted);
  assert.equal(chatted.chat[chatted.chat.length - 1].text, '[Message moderated]');

  const reset = manager.requestRematch(room.id, 'u1');
  assert.ok(reset);
  assert.equal(reset.status, 'waiting');
});
