import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Bot, Crown, HelpCircle, Settings, User, Volume2, VolumeX } from 'lucide-react';
import { Dice } from './components/Dice';
import { LudoBoard } from './components/LudoBoard';
import { RulesModal } from './components/RulesModal';
import { SettingsModal, type AppSettings } from './components/SettingsModal';
import { SetupLobby, type SeatSetup } from './components/SetupLobby';
import { VictoryModal } from './components/VictoryModal';
import { useOnlineRoom } from './hooks/useOnlineRoom';
import {
  COLOR_LABELS,
  DEFAULT_RULES,
  applyDiceRoll,
  applyTokenMove,
  chooseBestAIMove,
  createInitialGameState,
  getColorsForPlayerCount,
  type GameMode,
  type LudoGameState,
  type PlayerColor,
} from './shared/ludoEngine';
import type { GameSyncEvent } from './shared/protocol';
import { soundFX } from './utils/sound';

const SETTINGS_STORAGE_KEY = 'royal_ludo_settings_v1';

const DEFAULT_SETTINGS: AppSettings = {
  soundEnabled: true,
  soundVolume: 0.65,
  animationSpeed: 'normal',
  boardTheme: 'ivory',
  rules: DEFAULT_RULES,
};

function loadSettings(): AppSettings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      rules: {
        ...DEFAULT_RULES,
        ...(parsed.rules ?? {}),
      },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

const DEFAULT_SEATS: SeatSetup[] = [
  { color: 'red', name: 'Player 1', control: 'human' },
  { color: 'green', name: 'Green Bot', control: 'ai' },
  { color: 'yellow', name: 'Yellow Bot', control: 'ai' },
  { color: 'blue', name: 'Blue Bot', control: 'ai' },
];

const PLAYER_BADGE_HEX: Record<PlayerColor, string> = {
  red: '#D9383A',
  green: '#1F8A5B',
  yellow: '#E0A114',
  blue: '#2563EB',
};

function getInitialRoomCodeFromUrl(): string {
  if (typeof window === 'undefined') return '';
  const params = new URLSearchParams(window.location.search);
  return (params.get('room') ?? '').trim().toUpperCase();
}

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [mode, setMode] = useState<GameMode>(() =>
    getInitialRoomCodeFromUrl() ? 'online' : 'ai'
  );
  const [playerCount, setPlayerCount] = useState<2 | 3 | 4>(4);
  const [seats, setSeats] = useState<SeatSetup[]>(DEFAULT_SEATS);

  const [localGameState, setLocalGameState] = useState<LudoGameState | null>(null);
  const [visualState, setVisualState] = useState<LudoGameState | null>(null);
  const [isRollingAnim, setIsRollingAnim] = useState(false);
  const [isAnimatingMove, setIsAnimatingMove] = useState(false);

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isRulesOpen, setIsRulesOpen] = useState(false);

  const animTimersRef = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const initialRoomCode = useMemo(() => getInitialRoomCodeFromUrl(), []);

  // Keep sound settings synced with controller & localStorage
  useEffect(() => {
    soundFX.setEnabled(settings.soundEnabled);
    soundFX.setVolume(settings.soundVolume);
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota issues
    }
  }, [settings]);

  const clearAllAnimTimers = useCallback(() => {
    animTimersRef.current.forEach((t) => clearTimeout(t));
    animTimersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearAllAnimTimers();
  }, [clearAllAnimTimers]);

  // Step-by-step hopping animation between fromProgress and toProgress
  const animateTokenPath = useCallback(
    (
      baseState: LudoGameState,
      finalState: LudoGameState,
      tokenId: string,
      fromProgress: number,
      toProgress: number,
      capturedCount: number,
      reachedGoal: boolean,
      matchFinished: boolean
    ) => {
      clearAllAnimTimers();

      if (fromProgress === -1) {
        soundFX.playTokenDeploy();
        setVisualState(finalState);
        setIsAnimatingMove(false);
        if (matchFinished) soundFX.playVictoryFanfare();
        return;
      }

      const stepDelay = settings.animationSpeed === 'fast' ? 65 : 115;
      const steps = toProgress - fromProgress;
      if (steps <= 1) {
        soundFX.playTokenStep(0);
        if (capturedCount > 0) soundFX.playCapture();
        if (reachedGoal) soundFX.playGoalReached();
        if (matchFinished) soundFX.playVictoryFanfare();
        setVisualState(finalState);
        setIsAnimatingMove(false);
        return;
      }

      setIsAnimatingMove(true);

      for (let i = 1; i < steps; i++) {
        const timer = setTimeout(() => {
          soundFX.playTokenStep(i - 1);
          setVisualState((prev) => {
            const source = prev ?? baseState;
            return {
              ...source,
              players: source.players.map((p) => ({
                ...p,
                tokens: p.tokens.map((t) =>
                  t.id === tokenId ? { ...t, progress: fromProgress + i } : t
                ),
              })),
            };
          });
        }, (i - 1) * stepDelay);
        animTimersRef.current.push(timer);
      }

      const finishTimer = setTimeout(() => {
        soundFX.playTokenStep(steps - 1);
        if (capturedCount > 0) {
          setTimeout(() => soundFX.playCapture(), 70);
        } else if (reachedGoal) {
          setTimeout(() => soundFX.playGoalReached(), 70);
        }
        if (matchFinished) {
          setTimeout(() => soundFX.playVictoryFanfare(), 160);
        }
        setVisualState(finalState);
        setIsAnimatingMove(false);
      }, (steps - 1) * stepDelay);
      animTimersRef.current.push(finishTimer);
    },
    [clearAllAnimTimers, settings.animationSpeed]
  );

  // Handle incoming online WebSocket sync events for audio & animation
  const handleOnlineSyncEvent = useCallback(
    (event: GameSyncEvent, roomSnapshot: { gameState: LudoGameState | null }) => {
      if (!roomSnapshot.gameState) return;
      if (event.kind === 'roll') {
        soundFX.playDiceRoll();
        setIsRollingAnim(true);
        const t = setTimeout(() => {
          setIsRollingAnim(false);
          if (event.forfeitedThreeSixes) {
            soundFX.playForfeit();
          }
          setVisualState(roomSnapshot.gameState);
        }, 280);
        animTimersRef.current.push(t);
      } else if (event.kind === 'move') {
        setVisualState((prev) => {
          const base = prev ?? roomSnapshot.gameState!;
          animateTokenPath(
            base,
            roomSnapshot.gameState!,
            event.tokenId,
            event.fromProgress,
            event.toProgress,
            event.capturedTokenIds.length,
            event.reachedGoal,
            event.matchFinished
          );
          return base;
        });
      }
    },
    [animateTokenPath]
  );

  const online = useOnlineRoom(handleOnlineSyncEvent);

  // Sync visualState when online room starts or resets
  useEffect(() => {
    if (mode === 'online' && online.room?.status === 'PLAYING' && online.room.gameState) {
      if (!isAnimatingMove && !isRollingAnim) {
        setVisualState(online.room.gameState);
      }
    }
  }, [mode, online.room, isAnimatingMove, isRollingAnim]);

  const activeGameState = useMemo(() => {
    if (mode === 'online') {
      if (online.room?.status === 'PLAYING') {
        return visualState ?? online.room.gameState;
      }
      return null;
    }
    return visualState ?? localGameState;
  }, [mode, online.room, visualState, localGameState]);

  const authoritativeState =
    mode === 'online' ? online.room?.gameState ?? null : localGameState;

  const isInMatch = activeGameState !== null;

  const handleModeChange = (nextMode: GameMode) => {
    setMode(nextMode);
    if (nextMode === 'offline') {
      setSeats((prev) =>
        prev.map((s, idx) => ({
          ...s,
          control: 'human',
          name: s.name.includes('Bot') ? `Player ${idx + 1}` : s.name,
        }))
      );
    } else if (nextMode === 'ai') {
      setSeats((prev) =>
        prev.map((s, idx) => ({
          ...s,
          control: idx === 0 ? 'human' : 'ai',
          name: idx === 0 ? (s.name.includes('Bot') ? 'Player 1' : s.name) : `${COLOR_LABELS[s.color]} Bot`,
        }))
      );
    }
  };

  const handleStartLocalMatch = () => {
    clearAllAnimTimers();
    const colors = getColorsForPlayerCount(playerCount);
    const chosenSeats = colors.map((c) => {
      const found = seats.find((s) => s.color === c)!;
      return {
        color: found.color,
        name: found.name,
        control: found.control,
      };
    });
    const initial = createInitialGameState(chosenSeats, settings.rules);
    setLocalGameState(initial);
    setVisualState(initial);
    setIsRollingAnim(false);
    setIsAnimatingMove(false);
  };

  const handleReturnToLobby = () => {
    clearAllAnimTimers();
    setLocalGameState(null);
    setVisualState(null);
    setIsRollingAnim(false);
    setIsAnimatingMove(false);
    if (mode === 'online' && online.room) {
      online.leaveRoom();
    }
  };

  const executeLocalRoll = useCallback(() => {
    if (!localGameState || localGameState.phase !== 'ROLL' || isRollingAnim || isAnimatingMove) {
      return;
    }
    soundFX.playDiceRoll();
    setIsRollingAnim(true);

    const rollDelay = settings.animationSpeed === 'fast' ? 220 : 320;
    const t = setTimeout(() => {
      const outcome = applyDiceRoll(localGameState);
      setIsRollingAnim(false);
      if (outcome.forfeitedThreeSixes) {
        soundFX.playForfeit();
      }
      setLocalGameState(outcome.state);
      setVisualState(outcome.state);
    }, rollDelay);
    animTimersRef.current.push(t);
  }, [localGameState, isRollingAnim, isAnimatingMove, settings.animationSpeed]);

  const executeLocalMove = useCallback(
    (tokenId: string) => {
      if (!localGameState || localGameState.phase !== 'MOVE' || isRollingAnim || isAnimatingMove) {
        return;
      }
      const outcome = applyTokenMove(localGameState, tokenId);
      if (!outcome) return;

      const prevSnapshot = localGameState;
      setLocalGameState(outcome.state);
      animateTokenPath(
        prevSnapshot,
        outcome.state,
        outcome.movedTokenId,
        outcome.fromProgress,
        outcome.toProgress,
        outcome.capturedTokenIds.length,
        outcome.reachedGoal,
        outcome.matchFinished
      );
    },
    [localGameState, isRollingAnim, isAnimatingMove, animateTokenPath]
  );

  // Determine whether the current viewer can roll or pick a token
  const activePlayer = authoritativeState
    ? authoritativeState.players[authoritativeState.activePlayerIndex]
    : null;

  const isLocalHumanTurn = useMemo(() => {
    if (!authoritativeState || !activePlayer) return false;
    if (authoritativeState.phase === 'FINISHED') return false;
    if (isRollingAnim || isAnimatingMove) return false;

    if (mode === 'online') {
      return online.mySeat?.color === activePlayer.color && activePlayer.control === 'human';
    }
    return activePlayer.control === 'human';
  }, [authoritativeState, activePlayer, isRollingAnim, isAnimatingMove, mode, online.mySeat]);

  // Trigger AI turns automatically in local/AI mode
  useEffect(() => {
    if (mode === 'online') return;
    if (!localGameState || localGameState.phase === 'FINISHED') return;
    if (isRollingAnim || isAnimatingMove) return;

    const current = localGameState.players[localGameState.activePlayerIndex];
    if (!current || current.control !== 'ai') return;

    if (localGameState.phase === 'ROLL') {
      const delay = settings.animationSpeed === 'fast' ? 360 : 620;
      const t = setTimeout(() => {
        executeLocalRoll();
      }, delay);
      return () => clearTimeout(t);
    }

    if (localGameState.phase === 'MOVE') {
      const delay = settings.animationSpeed === 'fast' ? 320 : 580;
      const t = setTimeout(() => {
        const chosen = chooseBestAIMove(localGameState);
        if (chosen) executeLocalMove(chosen);
      }, delay);
      return () => clearTimeout(t);
    }
  }, [
    mode,
    localGameState,
    isRollingAnim,
    isAnimatingMove,
    settings.animationSpeed,
    executeLocalRoll,
    executeLocalMove,
  ]);

  // Optional Auto-Move Single Legal Choice for human turns
  useEffect(() => {
    if (!settings.rules.autoMoveSingle) return;
    if (!isLocalHumanTurn || !authoritativeState) return;
    if (authoritativeState.phase !== 'MOVE') return;
    if (authoritativeState.legalTokenIds.length !== 1) return;

    const onlyTokenId = authoritativeState.legalTokenIds[0];
    const t = setTimeout(() => {
      if (mode === 'online') {
        online.moveToken(onlyTokenId);
      } else {
        executeLocalMove(onlyTokenId);
      }
    }, 240);
    return () => clearTimeout(t);
  }, [
    settings.rules.autoMoveSingle,
    isLocalHumanTurn,
    authoritativeState,
    mode,
    online,
    executeLocalMove,
  ]);

  const handleRollAction = useCallback(() => {
    if (!isLocalHumanTurn || authoritativeState?.phase !== 'ROLL') return;
    if (mode === 'online') {
      online.rollDice();
    } else {
      executeLocalRoll();
    }
  }, [isLocalHumanTurn, authoritativeState, mode, online, executeLocalRoll]);

  const handleSelectToken = useCallback(
    (tokenId: string) => {
      if (!isLocalHumanTurn || authoritativeState?.phase !== 'MOVE') return;
      if (mode === 'online') {
        online.moveToken(tokenId);
      } else {
        executeLocalMove(tokenId);
      }
    },
    [isLocalHumanTurn, authoritativeState, mode, online, executeLocalMove]
  );

  // Keyboard shortcuts: Space to roll, 1-4 to move matching token
  useEffect(() => {
    if (!isInMatch || isSettingsOpen || isRulesOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space') {
        if (isLocalHumanTurn && authoritativeState?.phase === 'ROLL') {
          e.preventDefault();
          handleRollAction();
        }
      } else if (['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(e.code)) {
        if (isLocalHumanTurn && authoritativeState?.phase === 'MOVE' && activePlayer) {
          const idx = Number(e.code.replace('Digit', '')) - 1;
          const targetId = `${activePlayer.color}-${idx}`;
          if (authoritativeState.legalTokenIds.includes(targetId)) {
            e.preventDefault();
            handleSelectToken(targetId);
          }
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isInMatch,
    isSettingsOpen,
    isRulesOpen,
    isLocalHumanTurn,
    authoritativeState,
    activePlayer,
    handleRollAction,
    handleSelectToken,
  ]);

  const dicePrompt = useMemo(() => {
    if (!authoritativeState || !activePlayer) return '';
    if (authoritativeState.phase === 'FINISHED') return 'Match complete';
    if (mode === 'online' && online.mySeat?.color !== activePlayer.color) {
      return `Waiting for ${activePlayer.name}`;
    }
    if (activePlayer.control === 'ai') {
      return `${activePlayer.name} is thinking...`;
    }
    if (authoritativeState.phase === 'ROLL') {
      return `${activePlayer.name}'s turn to roll`;
    }
    return `Pick a highlighted token (${authoritativeState.diceValue})`;
  }, [authoritativeState, activePlayer, mode, online.mySeat]);

  return (
    <div className="min-h-screen flex flex-col bg-[#111D18] text-[#F4F1EA]">
      {/* Top Bar: Clean 3-Zone Contract */}
      <header className="w-full border-b border-white/10 bg-[#14221C]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element Brand Wordmark */}
          <button
            type="button"
            onClick={handleReturnToLobby}
            className="font-display text-xl font-bold tracking-tight text-[#F4F1EA] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Royal Ludo
          </button>

          {/* Zone 2: Clean single-line navigation links */}
          <nav className="hidden sm:flex items-center gap-6 text-sm font-medium text-[#B8C4BE]">
            <button
              type="button"
              onClick={handleReturnToLobby}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Lobby
            </button>
            <button
              type="button"
              onClick={() => setIsRulesOpen(true)}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Rules
            </button>
            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Settings
            </button>
            <button
              type="button"
              onClick={() =>
                setSettings((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))
              }
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5"
            >
              {settings.soundEnabled ? (
                <Volume2 className="w-4 h-4 text-[#E7C66E]" />
              ) : (
                <VolumeX className="w-4 h-4 text-[#87948D]" />
              )}
              <span>{settings.soundEnabled ? 'Sound On' : 'Muted'}</span>
            </button>
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsRulesOpen(true)}
              aria-label="Open Rules"
              className="sm:hidden w-10 h-10 rounded-lg flex items-center justify-center text-[#B8C4BE] hover:bg-white/10 cursor-pointer"
            >
              <HelpCircle className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              aria-label="Open Settings"
              className="sm:hidden w-10 h-10 rounded-lg flex items-center justify-center text-[#B8C4BE] hover:bg-white/10 cursor-pointer"
            >
              <Settings className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={isInMatch ? handleReturnToLobby : handleStartLocalMatch}
              className="min-h-[40px] px-4 py-2 rounded-lg bg-[#E7C66E] hover:bg-[#D8B55B] text-[#111D18] text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isInMatch ? 'New Match' : 'Quick Play'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col justify-center">
        {!isInMatch ? (
          <SetupLobby
            mode={mode}
            onModeChange={handleModeChange}
            playerCount={playerCount}
            onPlayerCountChange={setPlayerCount}
            seats={seats}
            onSeatsChange={setSeats}
            aiDifficulty={settings.rules.aiDifficulty}
            onAiDifficultyChange={(diff) =>
              setSettings((prev) => ({ ...prev, rules: { ...prev.rules, aiDifficulty: diff } }))
            }
            onStartLocalMatch={handleStartLocalMatch}
            onOpenRules={() => setIsRulesOpen(true)}
            onlineRoom={online.room}
            onlineClientId={online.clientId}
            onlineError={online.error}
            isConnecting={online.isConnecting}
            initialJoinCode={initialRoomCode}
            onCreateOnlineRoom={(name, cnt) => online.createRoom(name, cnt, settings.rules)}
            onJoinOnlineRoom={online.joinRoom}
            onOnlineSetCount={online.setPlayerCount}
            onOnlineToggleBot={online.toggleBotSeat}
            onOnlineStartGame={online.startGame}
            onOnlineLeaveRoom={online.leaveRoom}
          />
        ) : (
          <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 py-4 sm:py-6">
            <div className="flex flex-col lg:flex-row items-center lg:items-stretch justify-center gap-6 lg:gap-8">
              {/* Dominant Centerpiece: Traditional 15x15 Ludo Board */}
              <div className="flex-1 flex items-center justify-center w-full">
                <LudoBoard
                  gameState={activeGameState}
                  canInteract={isLocalHumanTurn}
                  onSelectToken={handleSelectToken}
                  boardTheme={settings.boardTheme}
                  isAnimatingMove={isAnimatingMove}
                />
              </div>

              {/* Right HUD Rail: Dice, Turn Roster, and Move Feed */}
              <aside className="w-full max-w-[min(78vh,630px)] lg:max-w-[360px] shrink-0 flex flex-col justify-between gap-4 p-5 rounded-2xl bg-[#182620] border border-white/10">
                <div className="space-y-4">
                  {/* Match Header Summary */}
                  <div className="flex items-center justify-between text-xs text-[#9BA8A0] border-b border-white/10 pb-3">
                    <span>
                      {mode === 'online'
                        ? `Online Room ${online.room?.code}`
                        : mode === 'ai'
                          ? 'VS Computer Match'
                          : 'Pass & Play Match'}
                    </span>
                    <span className="font-mono tabular-nums">
                      Turn {activeGameState.turnNumber}
                    </span>
                  </div>

                  {/* Interactive Dice Pedestal */}
                  {activePlayer && (
                    <Dice
                      value={activeGameState.diceValue}
                      isRolling={isRollingAnim}
                      canRoll={isLocalHumanTurn && authoritativeState?.phase === 'ROLL'}
                      activeColor={activePlayer.color}
                      onRoll={handleRollAction}
                      promptText={dicePrompt}
                    />
                  )}

                  {/* Player Roster */}
                  <div className="space-y-2">
                    <div className="text-xs font-medium text-[#A8B5AE]">Players</div>
                    <div className="space-y-2">
                      {activeGameState.players.map((player, idx) => {
                        const isTurn =
                          idx === activeGameState.activePlayerIndex &&
                          activeGameState.phase !== 'FINISHED';
                        const homeCount = player.tokens.filter((t) => t.progress === 56).length;
                        const isMe = mode === 'online' && online.mySeat?.color === player.color;

                        return (
                          <div
                            key={player.color}
                            className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border transition-colors ${
                              isTurn
                                ? 'bg-[#111D18] border-[#E7C66E]/65'
                                : 'bg-[#14211B] border-white/8'
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span
                                className="w-3.5 h-3.5 rounded-full shrink-0 border border-white/60"
                                style={{ backgroundColor: PLAYER_BADGE_HEX[player.color] }}
                              />
                              <div className="min-w-0">
                                <div className="text-sm font-semibold text-[#F4F1EA] truncate flex items-center gap-1.5">
                                  <span>{player.name}</span>
                                  {isMe && (
                                    <span className="text-xs font-normal text-[#E7C66E]">(You)</span>
                                  )}
                                </div>
                                <div className="text-xs text-[#9BA8A0] flex items-center gap-1.5">
                                  {player.control === 'ai' ? (
                                    <Bot className="w-3 h-3" />
                                  ) : (
                                    <User className="w-3 h-3" />
                                  )}
                                  <span>{COLOR_LABELS[player.color]}</span>
                                  <span>·</span>
                                  <span>
                                    {player.finishRank
                                      ? `Finished #${player.finishRank}`
                                      : isTurn
                                        ? 'Active Turn'
                                        : !player.connected
                                          ? 'Disconnected'
                                          : 'Waiting'}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0 text-xs font-mono tabular-nums text-[#D6DDD9]">
                              {player.finishRank === 1 && (
                                <Crown className="w-3.5 h-3.5 text-[#F5C542]" />
                              )}
                              <span>{homeCount}/4</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Compact Recent Moves Feed */}
                <div className="pt-3 border-t border-white/10 space-y-2">
                  <div className="text-xs font-medium text-[#A8B5AE]">Recent Moves</div>
                  <div className="space-y-1.5 max-h-[120px] overflow-y-auto pr-1">
                    {activeGameState.logs.slice(0, 5).map((entry) => (
                      <div
                        key={entry.id}
                        className="text-xs text-[#B6C2BC] leading-snug flex items-start gap-2"
                      >
                        <span
                          className="w-2 h-2 rounded-full mt-1 shrink-0"
                          style={{ backgroundColor: PLAYER_BADGE_HEX[entry.color] }}
                        />
                        <span>{entry.message}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </aside>
            </div>
          </div>
        )}
      </main>

      {/* Modals */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        onChange={setSettings}
        isMatchActive={isInMatch}
      />

      <RulesModal isOpen={isRulesOpen} onClose={() => setIsRulesOpen(false)} />

      {authoritativeState && (
        <VictoryModal
          gameState={authoritativeState}
          isOnlineHostOrLocal={mode !== 'online' || online.isHost}
          onPlayAgain={() => {
            if (mode === 'online') {
              online.rematch();
            } else {
              handleStartLocalMatch();
            }
          }}
          onBackToLobby={handleReturnToLobby}
        />
      )}
    </div>
  );
}
