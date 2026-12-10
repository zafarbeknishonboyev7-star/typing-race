import React, { useEffect, useRef, useState } from 'react';
import { Crosshair, Flame, Flag, Gamepad2, Heart, Pause, Play, RotateCcw, Shield, Trophy } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { WORD_BANKS } from '../data/datasets';
import { isCharMatch } from '../engine/typingMath';
import { soundEngine } from '../engine/sound';
import type { Difficulty, GameId } from '../types/typeverse';

type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

interface Entity {
  id: number;
  word: string;
  typedIndex: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  lane: number;
  color: string;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

const GAME_CARDS: Array<{
  id: GameId;
  titleKey: string;
  descKey: string;
  image?: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'space_shooter',
    titleKey: 'game_space_shooter',
    descKey: 'game_space_shooter_desc',
    image: '/src/assets/images/game_space_shooter_1796901536904.jpg',
    icon: Crosshair,
  },
  {
    id: 'typing_race',
    titleKey: 'game_typing_race',
    descKey: 'game_typing_race_desc',
    image: '/src/assets/images/game_typing_race_1796901537395.jpg',
    icon: Flag,
  },
  {
    id: 'word_attack',
    titleKey: 'game_word_attack',
    descKey: 'game_word_attack_desc',
    icon: Shield,
  },
  {
    id: 'balloon_pop',
    titleKey: 'game_balloon_pop',
    descKey: 'game_balloon_pop_desc',
    icon: Gamepad2,
  },
  {
    id: 'survival',
    titleKey: 'game_survival',
    descKey: 'game_survival_desc',
    icon: Flame,
  },
];

export const GamesView: React.FC = () => {
  const { language, settings, gameResults, recordGameResult, tr } = useApp();

  const [selectedGame, setSelectedGame] = useState<GameId | null>(() => {
    const params = new URLSearchParams(window.location.search);
    const g = params.get('game') as GameId | null;
    return g && GAME_CARDS.some((c) => c.id === g) ? g : null;
  });
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [phase, setPhase] = useState<GamePhase>('title');

  // Discrete HUD state (never updated at 60Hz—only when values change)
  const [hud, setHud] = useState({
    score: 0,
    combo: 0,
    maxCombo: 0,
    lives: 3,
    wave: 1,
    wpm: 0,
    accuracy: 100,
    progressPct: 0,
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const phaseRef = useRef<GamePhase>('title');
  const simRef = useRef<{
    entities: Entity[];
    particles: Particle[];
    activeId: number | null;
    score: number;
    combo: number;
    maxCombo: number;
    lives: number;
    wave: number;
    correctKeys: number;
    totalKeys: number;
    wordsCleared: number;
    startedAt: number;
    spawnTimer: number;
    nextId: number;
    carDistance: number;
    botDistance: number;
    raceTargetWord: string;
    raceTypedIdx: number;
    laserFlash: { x1: number; y1: number; x2: number; y2: number; ttl: number } | null;
  }>({
    entities: [],
    particles: [],
    activeId: null,
    score: 0,
    combo: 0,
    maxCombo: 0,
    lives: 3,
    wave: 1,
    correctKeys: 0,
    totalKeys: 0,
    wordsCleared: 0,
    startedAt: Date.now(),
    spawnTimer: 0,
    nextId: 1,
    carDistance: 0,
    botDistance: 0,
    raceTargetWord: '',
    raceTypedIdx: 0,
    laserFlash: null,
  });

  useEffect(() => {
    phaseRef.current = phase;
    document.body.dataset.state = phase;
    return () => {
      delete document.body.dataset.state;
    };
  }, [phase]);

  const pickWord = () => {
    const pool = WORD_BANKS[language][difficulty];
    return pool[Math.floor(Math.random() * pool.length)];
  };

  const syncHud = () => {
    const s = simRef.current;
    const elapsedMs = Math.max(500, Date.now() - s.startedAt);
    const wpm = Math.round((s.correctKeys / 5) / (elapsedMs / 60000));
    const accuracy = s.totalKeys > 0 ? Math.round((s.correctKeys / s.totalKeys) * 1000) / 10 : 100;
    setHud({
      score: s.score,
      combo: s.combo,
      maxCombo: s.maxCombo,
      lives: s.lives,
      wave: s.wave,
      wpm,
      accuracy,
      progressPct: Math.min(100, Math.round(s.carDistance)),
    });
  };

  const endGame = (won = false) => {
    if (phaseRef.current === 'gameover') return;
    phaseRef.current = 'gameover';
    setPhase('gameover');
    const s = simRef.current;
    const durationSeconds = Math.max(1, Math.round((Date.now() - s.startedAt) / 1000));
    const wpm = Math.round((s.correctKeys / 5) / (durationSeconds / 60));
    const accuracy = s.totalKeys > 0 ? Math.round((s.correctKeys / s.totalKeys) * 1000) / 10 : 100;
    if (won) s.score += 500;
    syncHud();
    if (selectedGame) {
      recordGameResult({
        gameId: selectedGame,
        difficulty,
        language,
        score: s.score,
        wpm: Math.min(250, wpm),
        accuracy,
        levelReached: s.wave,
        comboMax: s.maxCombo,
        durationSeconds,
      }).catch(() => {});
    }
  };

  const startGame = () => {
    const s = simRef.current;
    s.entities = [];
    s.particles = [];
    s.activeId = null;
    s.score = 0;
    s.combo = 0;
    s.maxCombo = 0;
    s.lives = selectedGame === 'survival' ? 3 : 5;
    s.wave = 1;
    s.correctKeys = 0;
    s.totalKeys = 0;
    s.wordsCleared = 0;
    s.startedAt = Date.now();
    s.spawnTimer = 0.2;
    s.nextId = 1;
    s.carDistance = 0;
    s.botDistance = 0;
    s.raceTargetWord = pickWord();
    s.raceTypedIdx = 0;
    s.laserFlash = null;
    syncHud();
    setPhase('playing');
  };

  // Support ?autostart=1
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (selectedGame && params.get('autostart') === '1' && phase === 'title') {
      startGame();
    }
  }, [selectedGame]);

  // Spawn helper
  const spawnEntity = (canvasW: number, canvasH: number) => {
    if (!selectedGame || selectedGame === 'typing_race') return;
    const s = simRef.current;
    const speedBase = difficulty === 'easy' ? 28 : difficulty === 'hard' ? 56 : 42;
    const ramp = 1 + (s.wave - 1) * 0.14;
    const word = pickWord();

    // Avoid duplicate starting letters when possible for crisp target locking
    const palette = ['#C8F542', '#38BDF8', '#FBBF24', '#FB7185'];
    const color = palette[s.nextId % palette.length];

    if (selectedGame === 'space_shooter' || selectedGame === 'survival') {
      s.entities.push({
        id: s.nextId++,
        word,
        typedIndex: 0,
        x: 70 + Math.random() * Math.max(120, canvasW - 180),
        y: 28,
        vx: (Math.random() - 0.5) * 14,
        vy: speedBase * ramp,
        lane: 0,
        color,
      });
    } else if (selectedGame === 'word_attack') {
      const lane = Math.floor(Math.random() * 4);
      s.entities.push({
        id: s.nextId++,
        word,
        typedIndex: 0,
        x: canvasW - 60,
        y: 75 + lane * ((canvasH - 130) / 3),
        vx: -(speedBase * 1.35 * ramp),
        vy: 0,
        lane,
        color,
      });
    } else if (selectedGame === 'balloon_pop') {
      s.entities.push({
        id: s.nextId++,
        word,
        typedIndex: 0,
        x: 70 + Math.random() * Math.max(120, canvasW - 160),
        y: canvasH - 40,
        vx: (Math.random() - 0.5) * 20,
        vy: -(speedBase * 0.95 * ramp),
        lane: 0,
        color,
      });
    }
  };

  // Global keyboard handler for active game
  useEffect(() => {
    if (!selectedGame) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (phaseRef.current === 'playing') setPhase('paused');
        else if (phaseRef.current === 'paused') setPhase('playing');
        return;
      }
      if (phaseRef.current === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        startGame();
        return;
      }
      if (phaseRef.current !== 'playing') return;
      if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault();

      const s = simRef.current;
      s.totalKeys += 1;

      if (selectedGame === 'typing_race') {
        const expected = s.raceTargetWord[s.raceTypedIdx];
        if (expected && isCharMatch(expected, e.key, language)) {
          s.correctKeys += 1;
          s.raceTypedIdx += 1;
          s.carDistance += 1.6;
          s.combo += 1;
          s.maxCombo = Math.max(s.maxCombo, s.combo);
          s.score += 15 + s.combo * 2;
          soundEngine.playKey(settings.soundEnabled, settings.soundVolume, false);
          if (s.raceTypedIdx >= s.raceTargetWord.length) {
            s.wordsCleared += 1;
            s.wave = Math.floor(s.wordsCleared / 4) + 1;
            s.raceTargetWord = pickWord();
            s.raceTypedIdx = 0;
          }
          if (s.carDistance >= 100) {
            endGame(true);
            return;
          }
        } else {
          s.combo = 0;
          soundEngine.playKey(settings.soundEnabled, settings.soundVolume, true);
        }
        syncHud();
        return;
      }

      // Word-target games (Space Shooter, Word Attack, Balloon Pop, Survival)
      let target = s.entities.find((ent) => ent.id === s.activeId);
      if (!target) {
        // Lock onto closest matching entity whose first char matches
        const candidates = s.entities.filter((ent) =>
          isCharMatch(ent.word[0], e.key, language),
        );
        if (candidates.length > 0) {
          target = candidates[0];
          s.activeId = target.id;
        }
      }

      if (target && isCharMatch(target.word[target.typedIndex], e.key, language)) {
        s.correctKeys += 1;
        target.typedIndex += 1;
        s.combo += 1;
        s.maxCombo = Math.max(s.maxCombo, s.combo);
        soundEngine.playKey(settings.soundEnabled, settings.soundVolume, false);

        if (selectedGame === 'space_shooter' && canvasRef.current) {
          s.laserFlash = {
            x1: canvasRef.current.width / 2,
            y1: canvasRef.current.height - 36,
            x2: target.x,
            y2: target.y,
            ttl: 0.1,
          };
        }

        if (target.typedIndex >= target.word.length) {
          // Burst particles
          for (let i = 0; i < 14; i++) {
            const ang = (Math.PI * 2 * i) / 14;
            const spd = 60 + Math.random() * 120;
            s.particles.push({
              x: target.x,
              y: target.y,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              life: 0.45,
              color: target.color,
            });
          }
          s.entities = s.entities.filter((ent) => ent.id !== target!.id);
          s.activeId = null;
          s.wordsCleared += 1;
          s.score += target.word.length * 20 + s.combo * 5;
          s.wave = Math.floor(s.wordsCleared / 6) + 1;
        }
      } else {
        s.combo = 0;
        soundEngine.playKey(settings.soundEnabled, settings.soundVolume, true);
        if (selectedGame === 'survival' && s.totalKeys % 6 === 0) {
          s.lives -= 1;
          if (s.lives <= 0) {
            endGame(false);
            return;
          }
        }
      }
      syncHud();
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedGame, language, difficulty, settings.soundEnabled, settings.soundVolume]);

  // 60 FPS Canvas2D Loop
  useEffect(() => {
    if (!selectedGame) return;
    let rafId = 0;
    let lastTs = performance.now();

    const frame = (ts: number) => {
      const rawDt = (ts - lastTs) / 1000;
      lastTs = ts;
      const dt = Math.min(rawDt, 0.05);

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) {
        const w = canvas.width;
        const h = canvas.height;
        const s = simRef.current;

        if (phaseRef.current === 'playing') {
          if (selectedGame === 'typing_race') {
            const botPace = difficulty === 'easy' ? 3.2 : difficulty === 'hard' ? 6.2 : 4.5;
            s.botDistance = Math.min(100, s.botDistance + botPace * dt);
            if (s.botDistance >= 100) {
              endGame(false);
            }
          } else {
            s.spawnTimer -= dt;
            if (s.spawnTimer <= 0) {
              spawnEntity(w, h);
              const baseRate = difficulty === 'easy' ? 2.1 : difficulty === 'hard' ? 1.25 : 1.65;
              s.spawnTimer = Math.max(0.65, baseRate - s.wave * 0.08);
            }

            let lostLife = false;
            const survivors: Entity[] = [];
            for (const ent of s.entities) {
              ent.x += ent.vx * dt;
              ent.y += ent.vy * dt;
              if (ent.x < 50 || ent.x > w - 50) ent.vx *= -1;

              const breached =
                (selectedGame === 'space_shooter' || selectedGame === 'survival')
                  ? ent.y >= h - 42
                  : selectedGame === 'word_attack'
                    ? ent.x <= 68
                    : ent.y <= 32;

              if (breached) {
                lostLife = true;
                if (s.activeId === ent.id) s.activeId = null;
              } else {
                survivors.push(ent);
              }
            }
            s.entities = survivors;
            if (lostLife) {
              s.lives -= 1;
              s.combo = 0;
              syncHud();
              if (s.lives <= 0) {
                endGame(false);
              }
            }
          }

          if (s.laserFlash) {
            s.laserFlash.ttl -= dt;
            if (s.laserFlash.ttl <= 0) s.laserFlash = null;
          }

          s.particles = s.particles
            .map((p) => ({ ...p, x: p.x + p.vx * dt, y: p.y + p.vy * dt, life: p.life - dt }))
            .filter((p) => p.life > 0);
        }

        // Render Scene
        ctx.fillStyle = '#0E1014';
        ctx.fillRect(0, 0, w, h);

        // Subtle grid lines
        ctx.strokeStyle = 'rgba(255,255,255,0.04)';
        ctx.lineWidth = 1;
        for (let gx = 0; gx < w; gx += 48) {
          ctx.beginPath();
          ctx.moveTo(gx, 0);
          ctx.lineTo(gx, h);
          ctx.stroke();
        }

        if (selectedGame === 'typing_race') {
          // Draw 2-lane racing circuit
          ctx.fillStyle = '#181B22';
          ctx.fillRect(36, 90, w - 72, 190);
          ctx.strokeStyle = '#C8F542';
          ctx.setLineDash([14, 12]);
          ctx.beginPath();
          ctx.moveTo(40, 185);
          ctx.lineTo(w - 40, 185);
          ctx.stroke();
          ctx.setLineDash([]);

          // Finish line
          ctx.fillStyle = '#E4E4E7';
          ctx.fillRect(w - 64, 90, 8, 190);

          const trackSpan = w - 140;
          const playerX = 56 + (s.carDistance / 100) * trackSpan;
          const botX = 56 + (s.botDistance / 100) * trackSpan;

          // Bot car
          ctx.fillStyle = '#38BDF8';
          ctx.fillRect(botX, 120, 44, 24);
          ctx.fillStyle = '#FFFFFF';
          ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
          ctx.fillText('PACE CAR', botX, 112);

          // Player car
          ctx.fillStyle = '#C8F542';
          ctx.fillRect(playerX, 215, 48, 26);
          ctx.fillStyle = '#C8F542';
          ctx.fillText('YOU', playerX, 207);

          // Prompt box
          ctx.fillStyle = '#181B22';
          ctx.fillRect(w / 2 - 190, 315, 380, 68);
          ctx.strokeStyle = '#2E323D';
          ctx.strokeRect(w / 2 - 190, 315, 380, 68);

          ctx.font = '700 26px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          const word = s.raceTargetWord;
          const typedPart = word.slice(0, s.raceTypedIdx);
          const remPart = word.slice(s.raceTypedIdx);
          ctx.fillStyle = '#C8F542';
          ctx.fillText(typedPart + remPart, w / 2, 358);
          ctx.textAlign = 'left';
        } else {
          // Defense / ceiling line
          if (selectedGame === 'word_attack') {
            ctx.strokeStyle = '#EF4444';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(68, 24);
            ctx.lineTo(68, h - 24);
            ctx.stroke();
          } else if (selectedGame === 'space_shooter' || selectedGame === 'survival') {
            ctx.fillStyle = '#C8F542';
            ctx.beginPath();
            ctx.moveTo(w / 2, h - 42);
            ctx.lineTo(w / 2 - 16, h - 18);
            ctx.lineTo(w / 2 + 16, h - 18);
            ctx.closePath();
            ctx.fill();
          }

          if (s.laserFlash) {
            ctx.strokeStyle = '#C8F542';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(s.laserFlash.x1, s.laserFlash.y1);
            ctx.lineTo(s.laserFlash.x2, s.laserFlash.y2);
            ctx.stroke();
          }

          // Entities
          for (const ent of s.entities) {
            const isLocked = ent.id === s.activeId;
            if (selectedGame === 'balloon_pop') {
              ctx.fillStyle = isLocked ? '#C8F542' : ent.color;
              ctx.beginPath();
              ctx.arc(ent.x, ent.y - 16, 20, 0, Math.PI * 2);
              ctx.fill();
            }

            ctx.font = '700 17px "JetBrains Mono", monospace';
            const textW = ctx.measureText(ent.word).width + 20;
            ctx.fillStyle = isLocked ? '#23281A' : '#191C22';
            ctx.fillRect(ent.x - textW / 2, ent.y - 14, textW, 28);
            ctx.strokeStyle = isLocked ? '#C8F542' : ent.color;
            ctx.lineWidth = isLocked ? 2 : 1;
            ctx.strokeRect(ent.x - textW / 2, ent.y - 14, textW, 28);

            const doneStr = ent.word.slice(0, ent.typedIndex);
            const restStr = ent.word.slice(ent.typedIndex);
            const startX = ent.x - ctx.measureText(ent.word).width / 2;
            ctx.fillStyle = '#C8F542';
            ctx.fillText(doneStr, startX, ent.y + 6);
            ctx.fillStyle = '#F4F4F5';
            ctx.fillText(restStr, startX + ctx.measureText(doneStr).width, ent.y + 6);
          }

          // Particles
          for (const p of s.particles) {
            ctx.globalAlpha = Math.max(0, p.life * 2);
            ctx.fillStyle = p.color;
            ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
          }
          ctx.globalAlpha = 1;
        }
      }
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [selectedGame, difficulty, language]);

  // Game Arena View
  if (selectedGame) {
    const meta = GAME_CARDS.find((g) => g.id === selectedGame)!;
    const bestForGame = gameResults
      .filter((r) => r.gameId === selectedGame)
      .reduce((max, r) => Math.max(max, r.score), 0);

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setPhase('title');
              setSelectedGame(null);
            }}
            className="text-sm font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
          >
            ← {tr('game_exit')}
          </button>

          <div className="flex items-center gap-2">
            {phase === 'playing' && (
              <button
                type="button"
                onClick={() => setPhase('paused')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-zinc-300 dark:border-zinc-700"
              >
                <Pause className="w-3.5 h-3.5" />
                <span>{tr('game_pause')}</span>
              </button>
            )}
            {phase === 'paused' && (
              <button
                type="button"
                onClick={() => setPhase('playing')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold"
                style={{ backgroundColor: 'var(--accent-color)', color: '#111215' }}
              >
                <Play className="w-3.5 h-3.5" />
                <span>{tr('game_resume')}</span>
              </button>
            )}
            <button
              type="button"
              onClick={startGame}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-zinc-300 dark:border-zinc-700"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{tr('game_restart')}</span>
            </button>
          </div>
        </div>

        {/* Full-Viewport Game Shell */}
        <div className="relative rounded-2xl overflow-hidden border border-zinc-800 bg-[#0E1014]">
          {/* Compact Corner HUD */}
          {phase !== 'title' && (
            <div className="absolute top-3 left-3 right-3 z-10 flex items-center justify-between pointer-events-none text-white">
              <div className="flex items-center gap-4 px-3.5 py-2 rounded-lg bg-[#16181D]/90 border border-zinc-800 text-xs font-mono tabular-nums">
                <span>{tr('game_score')}: <strong className="text-[#C8F542]">{hud.score}</strong></span>
                <span>{tr('game_combo')}: <strong>{hud.combo}x</strong></span>
                <span>{tr('game_level')}: <strong>{hud.wave}</strong></span>
                <span>WPM: <strong>{hud.wpm}</strong></span>
              </div>
              <div className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#16181D]/90 border border-zinc-800 text-xs font-mono tabular-nums">
                {selectedGame === 'typing_race' ? (
                  <span>{hud.progressPct}%</span>
                ) : (
                  Array.from({ length: selectedGame === 'survival' ? 3 : 5 }).map((_, i) => (
                    <Heart
                      key={i}
                      className={`w-4 h-4 ${i < hud.lives ? 'text-red-500 fill-red-500' : 'text-zinc-700'}`}
                    />
                  ))
                )}
              </div>
            </div>
          )}

          <canvas
            ref={canvasRef}
            width={960}
            height={460}
            data-testid="arcade-game-canvas"
            className="w-full h-auto block"
          />

          {/* Title / Pause / Game Over Overlay */}
          {phase !== 'playing' && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/75 p-6">
              <div className="max-w-md w-full p-6 rounded-2xl bg-[#16181D] border border-zinc-700 text-center space-y-5 text-white">
                <h2 className="text-2xl font-display font-bold">
                  {phase === 'title'
                    ? tr(meta.titleKey)
                    : phase === 'paused'
                      ? tr('game_pause')
                      : tr('game_over')}
                </h2>

                {phase === 'title' && (
                  <>
                    <p className="text-sm text-zinc-400">{tr(meta.descKey)}</p>
                    <div className="flex justify-center gap-2">
                      {(['easy', 'medium', 'hard'] as Difficulty[]).map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setDifficulty(d)}
                          className={`px-3 py-1.5 rounded-md text-xs font-semibold ${
                            difficulty === d
                              ? 'bg-[#C8F542] text-[#111215]'
                              : 'bg-zinc-800 text-zinc-300'
                          }`}
                        >
                          {tr(`diff_${d}`)}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      data-start="true"
                      onClick={startGame}
                      className="w-full py-2.5 rounded-lg text-sm font-semibold"
                      style={{ backgroundColor: 'var(--accent-color)', color: '#111215' }}
                    >
                      {tr('game_start')}
                    </button>
                    <p className="text-xs text-zinc-500">
                      Press Enter or Space to start · Esc to pause · Language: {language.toUpperCase()}
                    </p>
                  </>
                )}

                {phase === 'paused' && (
                  <div className="space-y-2.5">
                    <button
                      type="button"
                      onClick={() => setPhase('playing')}
                      className="w-full py-2.5 rounded-lg text-sm font-semibold"
                      style={{ backgroundColor: 'var(--accent-color)', color: '#111215' }}
                    >
                      {tr('game_resume')}
                    </button>
                    <button
                      type="button"
                      onClick={startGame}
                      className="w-full py-2.5 rounded-lg text-sm font-medium border border-zinc-700"
                    >
                      {tr('game_restart')}
                    </button>
                  </div>
                )}

                {phase === 'gameover' && (
                  <>
                    <div className="grid grid-cols-3 gap-3 text-center tabular-nums">
                      <div className="p-3 rounded-xl bg-[#111215] border border-zinc-800">
                        <div className="text-xs text-zinc-400">{tr('game_score')}</div>
                        <div className="text-lg font-mono font-bold text-[#C8F542]">{hud.score}</div>
                      </div>
                      <div className="p-3 rounded-xl bg-[#111215] border border-zinc-800">
                        <div className="text-xs text-zinc-400">WPM</div>
                        <div className="text-lg font-mono font-bold">{hud.wpm}</div>
                      </div>
                      <div className="p-3 rounded-xl bg-[#111215] border border-zinc-800">
                        <div className="text-xs text-zinc-400">Best</div>
                        <div className="text-lg font-mono font-bold">{Math.max(bestForGame, hud.score)}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      data-start="true"
                      onClick={startGame}
                      className="w-full py-2.5 rounded-lg text-sm font-semibold"
                      style={{ backgroundColor: 'var(--accent-color)', color: '#111215' }}
                    >
                      {tr('game_restart')}
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Games Hub
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl lg:text-3xl font-display font-bold">{tr('games_title')}</h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">{tr('games_subtitle')}</p>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {GAME_CARDS.map((card) => {
          const Icon = card.icon;
          const best = gameResults
            .filter((g) => g.gameId === card.id)
            .reduce((max, g) => Math.max(max, g.score), 0);
          return (
            <div
              key={card.id}
              className="rounded-2xl overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16181D] flex flex-col justify-between"
            >
              {card.image ? (
                <div className="h-40 bg-zinc-900 overflow-hidden">
                  <img
                    src={card.image}
                    alt={tr(card.titleKey)}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div className="h-40 bg-zinc-100 dark:bg-[#111215] flex items-center justify-center border-b border-zinc-200 dark:border-zinc-800">
                  <Icon className="w-12 h-12 text-zinc-400 dark:text-zinc-600" />
                </div>
              )}

              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-display font-semibold">{tr(card.titleKey)}</h2>
                    <span className="text-xs font-mono text-zinc-500 tabular-nums">Best: {best}</span>
                  </div>
                  <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">{tr(card.descKey)}</p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setPhase('title');
                    setSelectedGame(card.id);
                  }}
                  className="w-full py-2.5 rounded-lg text-sm font-semibold"
                  style={{ backgroundColor: 'var(--accent-color)', color: '#111215' }}
                >
                  {tr('game_play')}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Recent Game High Scores */}
      <div className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#16181D]">
        <h2 className="text-base font-display font-semibold flex items-center gap-2 mb-4">
          <Trophy className="w-4 h-4 text-amber-400" />
          <span>{tr('game_high_scores')}</span>
        </h2>
        {gameResults.length === 0 ? (
          <p className="text-sm text-zinc-500">Play any arcade typing game to record your first high score.</p>
        ) : (
          <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {gameResults.slice(0, 8).map((r) => (
              <div key={r.id} className="py-2.5 flex items-center justify-between text-sm tabular-nums">
                <div>
                  <span className="font-semibold">{tr(`game_${r.gameId}`)}</span>
                  <span className="mx-2 text-zinc-400">·</span>
                  <span className="text-xs text-zinc-500 uppercase">{r.difficulty} · {r.language}</span>
                </div>
                <div className="font-mono font-semibold">
                  {r.score} pts · {r.wpm} WPM · Wave {r.levelReached}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
