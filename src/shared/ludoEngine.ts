export type PlayerColor = 'red' | 'green' | 'yellow' | 'blue';
export type PlayerControl = 'human' | 'ai';
export type GameMode = 'offline' | 'ai' | 'online';
export type AIDifficulty = 'casual' | 'smart';
export type TurnPhase = 'ROLL' | 'MOVE' | 'FINISHED';

export interface GameRulesConfig {
  threeSixesForfeit: boolean;
  captureBonusRoll: boolean;
  safePairs: boolean;
  autoMoveSingle: boolean;
  aiDifficulty: AIDifficulty;
}

export interface TokenState {
  id: string;
  color: PlayerColor;
  index: number; // 0..3
  progress: number; // -1 = yard, 0..50 = main track, 51..55 = home path, 56 = finished
}

export interface PlayerSeat {
  color: PlayerColor;
  name: string;
  control: PlayerControl;
  connected: boolean;
  finishRank: number | null; // 1, 2, 3, 4
  tokens: TokenState[];
}

export interface MoveRecord {
  id: string;
  color: PlayerColor;
  playerName: string;
  roll: number;
  message: string;
  type: 'deploy' | 'move' | 'capture' | 'goal' | 'pass' | 'forfeit' | 'win';
  timestamp: number;
}

export interface LudoGameState {
  players: PlayerSeat[];
  activePlayerIndex: number;
  phase: TurnPhase;
  diceValue: number | null;
  consecutiveSixes: number;
  legalTokenIds: string[];
  winners: PlayerColor[];
  logs: MoveRecord[];
  rules: GameRulesConfig;
  turnNumber: number;
  lastActionNote: string;
}

export const ALL_COLORS: PlayerColor[] = ['red', 'green', 'yellow', 'blue'];

export const COLOR_LABELS: Record<PlayerColor, string> = {
  red: 'Red',
  green: 'Green',
  yellow: 'Yellow',
  blue: 'Blue',
};

export const START_OFFSETS: Record<PlayerColor, number> = {
  red: 0,
  green: 13,
  yellow: 26,
  blue: 39,
};

export const SAFE_TRACK_INDICES = new Set<number>([0, 8, 13, 21, 26, 34, 39, 47]);
export const STAR_TRACK_INDICES = new Set<number>([8, 21, 34, 47]);

export const START_SQUARE_BY_TRACK_INDEX: Record<number, PlayerColor> = {
  0: 'red',
  13: 'green',
  26: 'yellow',
  39: 'blue',
};

// 52-cell clockwise outer track in [row, col] (0..14)
export const MAIN_TRACK_COORDS: ReadonlyArray<readonly [number, number]> = [
  // 0..4: Red arm top row moving right
  [6, 1], [6, 2], [6, 3], [6, 4], [6, 5],
  // 5..10: Top arm left col moving up
  [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6],
  // 11: Top middle turn
  [0, 7],
  // 12..17: Top arm right col moving down (13 is Green start)
  [0, 8], [1, 8], [2, 8], [3, 8], [4, 8], [5, 8],
  // 18..23: Right arm top row moving right
  [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14],
  // 24: Right middle turn
  [7, 14],
  // 25..30: Right arm bottom row moving left (26 is Yellow start)
  [8, 14], [8, 13], [8, 12], [8, 11], [8, 10], [8, 9],
  // 31..36: Bottom arm right col moving down
  [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8],
  // 37: Bottom middle turn
  [14, 7],
  // 38..43: Bottom arm left col moving up (39 is Blue start)
  [14, 6], [13, 6], [12, 6], [11, 6], [10, 6], [9, 6],
  // 44..49: Left arm bottom row moving left
  [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0],
  // 50: Left middle turn
  [7, 0],
  // 51: Top-left entry cell before wrapping to 0
  [6, 0],
];

// 5-cell colored home stretch for progress 51..55
export const HOME_PATH_COORDS: Record<PlayerColor, ReadonlyArray<readonly [number, number]>> = {
  red: [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5]],
  green: [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7]],
  yellow: [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9]],
  blue: [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7]],
};

// Continuous center coordinates [row, col] in 0..15 grid space for home yards
export const YARD_SLOT_COORDS: Record<PlayerColor, ReadonlyArray<readonly [number, number]>> = {
  red: [[1.95, 1.95], [1.95, 4.05], [4.05, 1.95], [4.05, 4.05]],
  green: [[1.95, 10.95], [1.95, 13.05], [4.05, 10.95], [4.05, 13.05]],
  yellow: [[10.95, 10.95], [10.95, 13.05], [13.05, 10.95], [13.05, 13.05]],
  blue: [[10.95, 1.95], [10.95, 4.05], [13.05, 1.95], [13.05, 4.05]],
};

// Center winning triangle coordinates in 0..15 grid space
export const GOAL_COORDS: Record<PlayerColor, readonly [number, number]> = {
  red: [7.5, 6.62],
  green: [6.62, 7.5],
  yellow: [7.5, 8.38],
  blue: [8.38, 7.5],
};

export const DEFAULT_RULES: GameRulesConfig = {
  threeSixesForfeit: true,
  captureBonusRoll: true,
  safePairs: false,
  autoMoveSingle: false,
  aiDifficulty: 'smart',
};

export function getColorsForPlayerCount(count: 2 | 3 | 4): PlayerColor[] {
  if (count === 2) return ['red', 'yellow'];
  if (count === 3) return ['red', 'green', 'yellow'];
  return ['red', 'green', 'yellow', 'blue'];
}

export function getGlobalTrackIndex(color: PlayerColor, progress: number): number | null {
  if (progress < 0 || progress > 50) return null;
  return (START_OFFSETS[color] + progress) % 52;
}

export function getTokenBoardCoord(token: TokenState): readonly [number, number] {
  if (token.progress === -1) {
    return YARD_SLOT_COORDS[token.color][token.index];
  }
  if (token.progress <= 50) {
    const idx = getGlobalTrackIndex(token.color, token.progress)!;
    const [r, c] = MAIN_TRACK_COORDS[idx];
    return [r + 0.5, c + 0.5];
  }
  if (token.progress <= 55) {
    const [r, c] = HOME_PATH_COORDS[token.color][token.progress - 51];
    return [r + 0.5, c + 0.5];
  }
  return GOAL_COORDS[token.color];
}

export function createInitialGameState(
  seats: Array<{ color: PlayerColor; name: string; control: PlayerControl; connected?: boolean }>,
  rules: GameRulesConfig = DEFAULT_RULES
): LudoGameState {
  const players: PlayerSeat[] = seats.map((s) => ({
    color: s.color,
    name: s.name.trim() || `${COLOR_LABELS[s.color]} Player`,
    control: s.control,
    connected: s.connected ?? true,
    finishRank: null,
    tokens: [0, 1, 2, 3].map((idx) => ({
      id: `${s.color}-${idx}`,
      color: s.color,
      index: idx,
      progress: -1,
    })),
  }));

  return {
    players,
    activePlayerIndex: 0,
    phase: 'ROLL',
    diceValue: null,
    consecutiveSixes: 0,
    legalTokenIds: [],
    winners: [],
    logs: [
      {
        id: `init-${Date.now()}`,
        color: players[0].color,
        playerName: players[0].name,
        roll: 0,
        message: `Match started. ${players[0].name} rolls first.`,
        type: 'move',
        timestamp: Date.now(),
      },
    ],
    rules: { ...rules },
    turnNumber: 1,
    lastActionNote: `${players[0].name} to roll`,
  };
}

export function getLegalTokensForRoll(
  state: LudoGameState,
  playerIndex: number,
  roll: number
): string[] {
  const player = state.players[playerIndex];
  if (!player || player.finishRank !== null) return [];

  const legal: string[] = [];
  for (const token of player.tokens) {
    if (token.progress === 56) continue;
    if (token.progress === -1) {
      if (roll === 6) legal.push(token.id);
      continue;
    }
    const nextProgress = token.progress + roll;
    if (nextProgress <= 56) {
      // Optional blockade check if safePairs is enabled
      if (state.rules.safePairs && nextProgress <= 50) {
        const targetTrack = getGlobalTrackIndex(token.color, nextProgress)!;
        if (!SAFE_TRACK_INDICES.has(targetTrack)) {
          const blockedByPair = isSquareProtectedByOpponentPair(state, token.color, targetTrack);
          if (blockedByPair) continue;
        }
      }
      legal.push(token.id);
    }
  }
  return legal;
}

function isSquareProtectedByOpponentPair(
  state: LudoGameState,
  movingColor: PlayerColor,
  trackIdx: number
): boolean {
  for (const p of state.players) {
    if (p.color === movingColor) continue;
    let count = 0;
    for (const t of p.tokens) {
      if (t.progress >= 0 && t.progress <= 50) {
        if (getGlobalTrackIndex(t.color, t.progress) === trackIdx) {
          count++;
        }
      }
    }
    if (count >= 2) return true;
  }
  return false;
}

function findNextUnfinishedPlayerIndex(players: PlayerSeat[], fromIndex: number): number {
  const n = players.length;
  for (let offset = 1; offset <= n; offset++) {
    const idx = (fromIndex + offset) % n;
    if (players[idx].finishRank === null) {
      return idx;
    }
  }
  return fromIndex;
}

export interface RollOutcome {
  state: LudoGameState;
  rolled: number;
  autoPassed: boolean;
  forfeitedThreeSixes: boolean;
}

export function applyDiceRoll(state: LudoGameState, forcedRoll?: number): RollOutcome {
  if (state.phase !== 'ROLL') {
    return { state, rolled: state.diceValue ?? 1, autoPassed: false, forfeitedThreeSixes: false };
  }

  const roll = forcedRoll ?? (Math.floor(Math.random() * 6) + 1);
  const currentPlayer = state.players[state.activePlayerIndex];
  const nextSixCount = roll === 6 ? state.consecutiveSixes + 1 : 0;

  // Three consecutive sixes forfeit
  if (state.rules.threeSixesForfeit && nextSixCount >= 3) {
    const nextIdx = findNextUnfinishedPlayerIndex(state.players, state.activePlayerIndex);
    const nextPlayer = state.players[nextIdx];
    const logEntry: MoveRecord = {
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      color: currentPlayer.color,
      playerName: currentPlayer.name,
      roll,
      message: `${currentPlayer.name} rolled three 6s in a row — turn forfeited.`,
      type: 'forfeit',
      timestamp: Date.now(),
    };
    const nextState: LudoGameState = {
      ...state,
      diceValue: roll,
      consecutiveSixes: 0,
      legalTokenIds: [],
      activePlayerIndex: nextIdx,
      phase: 'ROLL',
      turnNumber: state.turnNumber + 1,
      lastActionNote: `Three 6s! ${nextPlayer.name}'s turn`,
      logs: [logEntry, ...state.logs].slice(0, 30),
    };
    return { state: nextState, rolled: roll, autoPassed: true, forfeitedThreeSixes: true };
  }

  const legalTokenIds = getLegalTokensForRoll(state, state.activePlayerIndex, roll);

  if (legalTokenIds.length === 0) {
    const nextIdx = findNextUnfinishedPlayerIndex(state.players, state.activePlayerIndex);
    const nextPlayer = state.players[nextIdx];
    const logEntry: MoveRecord = {
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      color: currentPlayer.color,
      playerName: currentPlayer.name,
      roll,
      message: `${currentPlayer.name} rolled ${roll} — no legal moves.`,
      type: 'pass',
      timestamp: Date.now(),
    };
    const nextState: LudoGameState = {
      ...state,
      diceValue: roll,
      consecutiveSixes: 0,
      legalTokenIds: [],
      activePlayerIndex: nextIdx,
      phase: 'ROLL',
      turnNumber: state.turnNumber + 1,
      lastActionNote: `Rolled ${roll} (no moves) · ${nextPlayer.name}'s turn`,
      logs: [logEntry, ...state.logs].slice(0, 30),
    };
    return { state: nextState, rolled: roll, autoPassed: true, forfeitedThreeSixes: false };
  }

  const nextState: LudoGameState = {
    ...state,
    diceValue: roll,
    consecutiveSixes: nextSixCount,
    legalTokenIds,
    phase: 'MOVE',
    lastActionNote: `${currentPlayer.name} rolled ${roll} — select a token`,
  };
  return { state: nextState, rolled: roll, autoPassed: false, forfeitedThreeSixes: false };
}

export interface MoveOutcome {
  state: LudoGameState;
  movedTokenId: string;
  fromProgress: number;
  toProgress: number;
  capturedTokenIds: string[];
  reachedGoal: boolean;
  bonusRoll: boolean;
  playerFinished: boolean;
  matchFinished: boolean;
}

export function applyTokenMove(state: LudoGameState, tokenId: string): MoveOutcome | null {
  if (state.phase !== 'MOVE' || state.diceValue === null) return null;
  if (!state.legalTokenIds.includes(tokenId)) return null;

  const roll = state.diceValue;
  const activeIdx = state.activePlayerIndex;
  const clonedPlayers: PlayerSeat[] = state.players.map((p) => ({
    ...p,
    tokens: p.tokens.map((t) => ({ ...t })),
  }));

  const currentPlayer = clonedPlayers[activeIdx];
  const token = currentPlayer.tokens.find((t) => t.id === tokenId);
  if (!token) return null;

  const fromProgress = token.progress;
  const toProgress = fromProgress === -1 ? 0 : fromProgress + roll;
  token.progress = toProgress;

  const capturedTokenIds: string[] = [];
  const reachedGoal = toProgress === 56;

  // Check captures on main track (0..50)
  if (toProgress >= 0 && toProgress <= 50) {
    const landingTrackIdx = getGlobalTrackIndex(currentPlayer.color, toProgress)!;
    if (!SAFE_TRACK_INDICES.has(landingTrackIdx)) {
      for (const opponent of clonedPlayers) {
        if (opponent.color === currentPlayer.color) continue;
        for (const oppToken of opponent.tokens) {
          if (oppToken.progress >= 0 && oppToken.progress <= 50) {
            const oppTrackIdx = getGlobalTrackIndex(oppToken.color, oppToken.progress);
            if (oppTrackIdx === landingTrackIdx) {
              oppToken.progress = -1;
              capturedTokenIds.push(oppToken.id);
            }
          }
        }
      }
    }
  }

  // Check if player finished all 4 tokens
  const allHome = currentPlayer.tokens.every((t) => t.progress === 56);
  const nextWinners = [...state.winners];
  let playerFinished = false;
  if (allHome && currentPlayer.finishRank === null) {
    playerFinished = true;
    nextWinners.push(currentPlayer.color);
    currentPlayer.finishRank = nextWinners.length;
  }

  // Determine if match is finished:
  // If only <= 1 unfinished player remains, assign final rank automatically and end match
  const remainingUnfinished = clonedPlayers.filter((p) => p.finishRank === null);
  let matchFinished = false;
  if (remainingUnfinished.length <= 1) {
    matchFinished = true;
    if (remainingUnfinished.length === 1) {
      nextWinners.push(remainingUnfinished[0].color);
      remainingUnfinished[0].finishRank = nextWinners.length;
    }
  }

  const grantsCaptureBonus = capturedTokenIds.length > 0 && state.rules.captureBonusRoll;
  const bonusRoll = !playerFinished && !matchFinished && (roll === 6 || reachedGoal || grantsCaptureBonus);

  let nextActiveIdx = activeIdx;
  let nextConsecutiveSixes = roll === 6 ? state.consecutiveSixes : 0;
  if (!bonusRoll && !matchFinished) {
    nextActiveIdx = findNextUnfinishedPlayerIndex(clonedPlayers, activeIdx);
    nextConsecutiveSixes = 0;
  }

  // Build log message
  let logType: MoveRecord['type'] = 'move';
  let msg = `${currentPlayer.name} moved token #${token.index + 1} by ${roll}.`;
  if (fromProgress === -1) {
    logType = 'deploy';
    msg = `${currentPlayer.name} deployed token #${token.index + 1} onto the start square.`;
  } else if (capturedTokenIds.length > 0) {
    logType = 'capture';
    msg = `${currentPlayer.name} captured ${capturedTokenIds.length} opponent token${capturedTokenIds.length > 1 ? 's' : ''}! Bonus roll earned.`;
  } else if (reachedGoal) {
    logType = 'goal';
    msg = `${currentPlayer.name}'s token #${token.index + 1} reached the center home!`;
  }

  const logs = [...state.logs];
  logs.unshift({
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    color: currentPlayer.color,
    playerName: currentPlayer.name,
    roll,
    message: msg,
    type: logType,
    timestamp: Date.now(),
  });

  if (playerFinished) {
    const rankSuffix =
      currentPlayer.finishRank === 1 ? '1st' :
      currentPlayer.finishRank === 2 ? '2nd' :
      currentPlayer.finishRank === 3 ? '3rd' : '4th';
    logs.unshift({
      id: `win-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      color: currentPlayer.color,
      playerName: currentPlayer.name,
      roll,
      message: `${currentPlayer.name} finished in ${rankSuffix} place!`,
      type: 'win',
      timestamp: Date.now(),
    });
  }

  const nextPlayer = clonedPlayers[nextActiveIdx];
  const lastActionNote = matchFinished
    ? `${clonedPlayers.find((p) => p.color === nextWinners[0])?.name ?? 'Winner'} wins the match!`
    : bonusRoll
      ? `${currentPlayer.name} gets a bonus roll!`
      : `${nextPlayer.name}'s turn`;

  const nextState: LudoGameState = {
    ...state,
    players: clonedPlayers,
    activePlayerIndex: nextActiveIdx,
    phase: matchFinished ? 'FINISHED' : 'ROLL',
    diceValue: matchFinished ? roll : null,
    consecutiveSixes: nextConsecutiveSixes,
    legalTokenIds: [],
    winners: nextWinners,
    logs: logs.slice(0, 30),
    turnNumber: bonusRoll ? state.turnNumber : state.turnNumber + 1,
    lastActionNote,
  };

  return {
    state: nextState,
    movedTokenId: tokenId,
    fromProgress,
    toProgress,
    capturedTokenIds,
    reachedGoal,
    bonusRoll,
    playerFinished,
    matchFinished,
  };
}

export function chooseBestAIMove(state: LudoGameState): string | null {
  const legal = state.legalTokenIds;
  if (legal.length === 0) return null;
  if (legal.length === 1) return legal[0];

  const activePlayer = state.players[state.activePlayerIndex];
  const roll = state.diceValue ?? 1;

  if (state.rules.aiDifficulty === 'casual') {
    // Casual AI: still takes obvious captures or deploys on 6, otherwise mixes progress
    const scored = legal.map((id) => {
      const token = activePlayer.tokens.find((t) => t.id === id)!;
      let score = Math.random() * 25;
      if (token.progress === -1 && roll === 6) score += 35;
      const nextP = token.progress === -1 ? 0 : token.progress + roll;
      if (nextP === 56) score += 50;
      if (nextP >= 0 && nextP <= 50) {
        const track = getGlobalTrackIndex(token.color, nextP)!;
        if (!SAFE_TRACK_INDICES.has(track) && hasOpponentAtTrack(state, token.color, track)) {
          score += 45;
        }
      }
      return { id, score };
    });
    scored.sort((a, b) => b.score - a.score);
    return scored[0].id;
  }

  // Tactical / Smart AI
  const scored = legal.map((id) => {
    const token = activePlayer.tokens.find((t) => t.id === id)!;
    const fromP = token.progress;
    const toP = fromP === -1 ? 0 : fromP + roll;
    let score = 0;

    // 1. Entering final goal
    if (toP === 56) score += 130;

    // 2. Deploying from yard
    if (fromP === -1) score += 72;

    // 3. Entering home stretch (safe forever)
    if (fromP <= 50 && toP >= 51 && toP < 56) score += 62;

    // 4. Capture check
    if (toP >= 0 && toP <= 50) {
      const toTrack = getGlobalTrackIndex(token.color, toP)!;
      if (!SAFE_TRACK_INDICES.has(toTrack) && hasOpponentAtTrack(state, token.color, toTrack)) {
        score += 110;
      } else if (SAFE_TRACK_INDICES.has(toTrack)) {
        score += 36;
      } else if (isThreatenedAtTrack(state, token.color, toTrack)) {
        score -= 28;
      }
    }

    // 5. Escaping danger at current position
    if (fromP >= 0 && fromP <= 50) {
      const fromTrack = getGlobalTrackIndex(token.color, fromP)!;
      if (!SAFE_TRACK_INDICES.has(fromTrack) && isThreatenedAtTrack(state, token.color, fromTrack)) {
        score += 42;
      }
      if (SAFE_TRACK_INDICES.has(fromTrack) && toP <= 50) {
        const toTrack = getGlobalTrackIndex(token.color, toP)!;
        if (!SAFE_TRACK_INDICES.has(toTrack)) {
          score -= 14;
        }
      }
    }

    // 6. Advance lead tokens subtly
    score += toP * 0.55;

    return { id, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored[0].id;
}

function hasOpponentAtTrack(state: LudoGameState, myColor: PlayerColor, trackIdx: number): boolean {
  for (const p of state.players) {
    if (p.color === myColor) continue;
    for (const t of p.tokens) {
      if (t.progress >= 0 && t.progress <= 50) {
        if (getGlobalTrackIndex(t.color, t.progress) === trackIdx) return true;
      }
    }
  }
  return false;
}

function isThreatenedAtTrack(state: LudoGameState, myColor: PlayerColor, trackIdx: number): boolean {
  for (const p of state.players) {
    if (p.color === myColor) continue;
    for (const t of p.tokens) {
      if (t.progress >= 0 && t.progress <= 50) {
        const oppTrack = getGlobalTrackIndex(t.color, t.progress)!;
        const dist = (trackIdx - oppTrack + 52) % 52;
        if (dist >= 1 && dist <= 6) return true;
      }
    }
  }
  return false;
}
