import React, { useMemo } from 'react';
import { Crown, Star } from 'lucide-react';
import {
  COLOR_LABELS,
  HOME_PATH_COORDS,
  MAIN_TRACK_COORDS,
  STAR_TRACK_INDICES,
  START_SQUARE_BY_TRACK_INDEX,
  getTokenBoardCoord,
  type LudoGameState,
  type PlayerColor,
  type TokenState,
} from '../shared/ludoEngine';

export type BoardTheme = 'ivory' | 'walnut';

interface LudoBoardProps {
  gameState: LudoGameState;
  canInteract: boolean;
  onSelectToken: (tokenId: string) => void;
  boardTheme: BoardTheme;
  isAnimatingMove: boolean;
}

const PLAYER_HEX: Record<
  PlayerColor,
  { main: string; dark: string; light: string; tint: string; text: string }
> = {
  red: {
    main: '#D9383A',
    dark: '#9E1F21',
    light: '#F47173',
    tint: '#FBE5E5',
    text: '#FFFFFF',
  },
  green: {
    main: '#1F8A5B',
    dark: '#135E3D',
    light: '#4CC38A',
    tint: '#E2F4EB',
    text: '#FFFFFF',
  },
  yellow: {
    main: '#E0A114',
    dark: '#A37005',
    light: '#F7C95B',
    tint: '#FDF3D7',
    text: '#1D180A',
  },
  blue: {
    main: '#2563EB',
    dark: '#1943A8',
    light: '#6095FA',
    tint: '#E4EEFD',
    text: '#FFFFFF',
  },
};

const START_ARROWS: Record<PlayerColor, string> = {
  red: '→',
  green: '↓',
  yellow: '←',
  blue: '↑',
};

function getTrackLookup(): Map<string, number> {
  const map = new Map<string, number>();
  MAIN_TRACK_COORDS.forEach(([r, c], idx) => {
    map.set(`${r}-${c}`, idx);
  });
  return map;
}

function getHomePathLookup(): Map<string, PlayerColor> {
  const map = new Map<string, PlayerColor>();
  (Object.keys(HOME_PATH_COORDS) as PlayerColor[]).forEach((color) => {
    HOME_PATH_COORDS[color].forEach(([r, c]) => {
      map.set(`${r}-${c}`, color);
    });
  });
  return map;
}

const TRACK_LOOKUP = getTrackLookup();
const HOME_PATH_LOOKUP = getHomePathLookup();

function isInsideYard(r: number, c: number): PlayerColor | null {
  if (r <= 5 && c <= 5) return 'red';
  if (r <= 5 && c >= 9) return 'green';
  if (r >= 9 && c >= 9) return 'yellow';
  if (r >= 9 && c <= 5) return 'blue';
  return null;
}

function isInsideCenterGoal(r: number, c: number): boolean {
  return r >= 6 && r <= 8 && c >= 6 && c <= 8;
}

export const LudoBoard: React.FC<LudoBoardProps> = ({
  gameState,
  canInteract,
  onSelectToken,
  boardTheme,
  isAnimatingMove,
}) => {
  const activePlayer = gameState.players[gameState.activePlayerIndex];
  const legalSet = useMemo(() => new Set(gameState.legalTokenIds), [gameState.legalTokenIds]);

  const cellBaseBg = boardTheme === 'ivory' ? '#FAF6EC' : '#EFE7D6';
  const cellBorder = boardTheme === 'ivory' ? '#CFC7B6' : '#BBAE96';
  const starTileBg = boardTheme === 'ivory' ? '#EDE6D4' : '#E2D6BE';

  // Collect all tokens and group overlapping coordinates so clustered tokens offset cleanly
  const positionedTokens = useMemo(() => {
    const allTokens: TokenState[] = gameState.players.flatMap((p) => p.tokens);
    const groups = new Map<string, TokenState[]>();

    for (const token of allTokens) {
      const [r, c] = getTokenBoardCoord(token);
      const key = `${r.toFixed(2)},${c.toFixed(2)}`;
      const arr = groups.get(key) ?? [];
      arr.push(token);
      groups.set(key, arr);
    }

    const result: Array<{
      token: TokenState;
      row: number;
      col: number;
      offsetX: number;
      offsetY: number;
      scale: number;
    }> = [];

    for (const group of groups.values()) {
      const n = group.length;
      const [baseR, baseC] = getTokenBoardCoord(group[0]);
      group.forEach((token, idx) => {
        if (n === 1) {
          result.push({ token, row: baseR, col: baseC, offsetX: 0, offsetY: 0, scale: 1 });
        } else if (n === 2) {
          const dx = idx === 0 ? -0.18 : 0.18;
          result.push({ token, row: baseR, col: baseC, offsetX: dx, offsetY: 0, scale: 0.78 });
        } else if (n === 3) {
          const offsets: Array<[number, number]> = [
            [-0.18, -0.15],
            [0.18, -0.15],
            [0, 0.18],
          ];
          const [dx, dy] = offsets[idx];
          result.push({ token, row: baseR, col: baseC, offsetX: dx, offsetY: dy, scale: 0.74 });
        } else {
          const colIdx = idx % 2;
          const rowIdx = Math.floor(idx / 2) % 2;
          const dx = colIdx === 0 ? -0.18 : 0.18;
          const dy = rowIdx === 0 ? -0.18 : 0.18;
          result.push({ token, row: baseR, col: baseC, offsetX: dx, offsetY: dy, scale: 0.7 });
        }
      });
    }
    return result;
  }, [gameState.players]);

  const playerMap = useMemo(() => {
    const map = new Map<PlayerColor, (typeof gameState.players)[number]>();
    gameState.players.forEach((p) => map.set(p.color, p));
    return map;
  }, [gameState.players]);

  const yards: Array<{
    color: PlayerColor;
    gridArea: string;
    circleCenters: Array<[number, number]>;
  }> = [
    {
      color: 'red',
      gridArea: '1 / 1 / 7 / 7',
      circleCenters: [
        [0, 0],
        [0, 1],
        [1, 0],
        [1, 1],
      ],
    },
    {
      color: 'green',
      gridArea: '1 / 10 / 7 / 16',
      circleCenters: [
        [0, 0],
        [0, 1],
        [1, 0],
        [1, 1],
      ],
    },
    {
      color: 'yellow',
      gridArea: '10 / 10 / 16 / 16',
      circleCenters: [
        [0, 0],
        [0, 1],
        [1, 0],
        [1, 1],
      ],
    },
    {
      color: 'blue',
      gridArea: '10 / 1 / 16 / 7',
      circleCenters: [
        [0, 0],
        [0, 1],
        [1, 0],
        [1, 1],
      ],
    },
  ];

  // Build individual track/home-path cells outside the four 6x6 yards and center 3x3
  const trackCells: React.ReactNode[] = [];
  for (let r = 0; r < 15; r++) {
    for (let c = 0; c < 15; c++) {
      if (isInsideYard(r, c) || isInsideCenterGoal(r, c)) continue;

      const key = `${r}-${c}`;
      const trackIdx = TRACK_LOOKUP.get(key);
      const homeColor = HOME_PATH_LOOKUP.get(key);
      const startColor = trackIdx !== undefined ? START_SQUARE_BY_TRACK_INDEX[trackIdx] : undefined;
      const isStar = trackIdx !== undefined && STAR_TRACK_INDICES.has(trackIdx);

      let bg = cellBaseBg;
      let content: React.ReactNode = null;

      if (startColor) {
        bg = PLAYER_HEX[startColor].main;
        content = (
          <div className="flex flex-col items-center justify-center leading-none select-none">
            <span
              className="text-[11px] sm:text-xs font-bold"
              style={{ color: PLAYER_HEX[startColor].text }}
            >
              {START_ARROWS[startColor]}
            </span>
          </div>
        );
      } else if (homeColor) {
        bg = PLAYER_HEX[homeColor].main;
      } else if (isStar) {
        bg = starTileBg;
        content = (
          <Star
            className="w-[52%] h-[52%] text-[#8A7B61]"
            strokeWidth={2}
            aria-label="Safe Zone"
          />
        );
      }

      trackCells.push(
        <div
          key={key}
          style={{
            gridRowStart: r + 1,
            gridColumnStart: c + 1,
            backgroundColor: bg,
            borderColor: cellBorder,
          }}
          className="border-[0.5px] flex items-center justify-center relative"
        >
          {content}
        </div>
      );
    }
  }

  return (
    <div className="w-full max-w-[min(78vh,630px)] aspect-square p-2.5 sm:p-3.5 rounded-2xl bg-[#3B2618] border border-[#5B3E29] shadow-[0_20px_50px_rgba(0,0,0,0.45)] select-none">
      <div
        className="relative w-full h-full rounded-lg overflow-hidden border-2 border-[#2A1A10]"
        style={{ backgroundColor: cellBaseBg }}
      >
        {/* 15x15 Grid Layer */}
        <div
          className="w-full h-full grid"
          style={{
            gridTemplateColumns: 'repeat(15, minmax(0, 1fr))',
            gridTemplateRows: 'repeat(15, minmax(0, 1fr))',
          }}
        >
          {/* Four 6x6 Home Yards */}
          {yards.map(({ color, gridArea }) => {
            const seat = playerMap.get(color);
            const isActiveTurn = activePlayer?.color === color && gameState.phase !== 'FINISHED';
            const hex = PLAYER_HEX[color];
            return (
              <div
                key={color}
                style={{
                  gridArea,
                  backgroundColor: hex.main,
                  borderColor: '#2A1A10',
                }}
                className="relative p-[16.666%] border flex items-center justify-center"
              >
                {/* Active turn highlight border */}
                {isActiveTurn && (
                  <div
                    className="absolute inset-1 rounded-md border-2 border-white/85 pointer-events-none"
                    aria-hidden="true"
                  />
                )}

                {/* Yard name / seat label */}
                <span
                  className="absolute top-1 left-2 text-[10px] sm:text-[11px] font-semibold tracking-tight truncate max-w-[85%]"
                  style={{ color: hex.text }}
                >
                  {seat ? seat.name : COLOR_LABELS[color]}
                </span>

                {/* Inner 4x4 Ivory Courtyard */}
                <div
                  className="w-full h-full rounded-xl border border-black/15 grid grid-cols-2 grid-rows-2 place-items-center p-2 sm:p-3 gap-2 shadow-inner"
                  style={{ backgroundColor: cellBaseBg }}
                >
                  {[0, 1, 2, 3].map((slotIdx) => (
                    <div
                      key={slotIdx}
                      className="w-[74%] h-[74%] rounded-full border-2 shadow-inner"
                      style={{
                        backgroundColor: seat ? hex.tint : '#E6E0D2',
                        borderColor: seat ? hex.main : '#C4BCAA',
                        opacity: seat ? 1 : 0.45,
                      }}
                    />
                  ))}
                </div>
              </div>
            );
          })}

          {/* Track & Home Path Cells */}
          {trackCells}

          {/* Center 3x3 Winning Home Area */}
          <div
            style={{ gridArea: '7 / 7 / 10 / 10' }}
            className="relative border border-[#2A1A10] overflow-hidden"
          >
            <svg viewBox="0 0 100 100" className="w-full h-full block">
              {/* Left Triangle - Red */}
              <polygon
                points="0,0 50,50 0,100"
                fill={PLAYER_HEX.red.main}
                stroke="#2A1A10"
                strokeWidth="1.2"
              />
              {/* Top Triangle - Green */}
              <polygon
                points="0,0 100,0 50,50"
                fill={PLAYER_HEX.green.main}
                stroke="#2A1A10"
                strokeWidth="1.2"
              />
              {/* Right Triangle - Yellow */}
              <polygon
                points="100,0 100,100 50,50"
                fill={PLAYER_HEX.yellow.main}
                stroke="#2A1A10"
                strokeWidth="1.2"
              />
              {/* Bottom Triangle - Blue */}
              <polygon
                points="0,100 100,100 50,50"
                fill={PLAYER_HEX.blue.main}
                stroke="#2A1A10"
                strokeWidth="1.2"
              />
              {/* Center Medallion */}
              <circle
                cx="50"
                cy="50"
                r="14"
                fill="#FAF6EC"
                stroke="#2A1A10"
                strokeWidth="1.5"
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <Crown className="w-4 h-4 text-[#A37005]" strokeWidth={2.3} />
            </div>
          </div>
        </div>

        {/* Token Overlay Layer (Compositor-driven transform positioning) */}
        <div className="absolute inset-0 pointer-events-none">
          {positionedTokens.map(({ token, row, col, offsetX, offsetY, scale }) => {
            const isLegal =
              canInteract &&
              !isAnimatingMove &&
              gameState.phase === 'MOVE' &&
              legalSet.has(token.id);
            const hex = PLAYER_HEX[token.color];
            const translateX = (col + offsetX - 0.5) * 100;
            const translateY = (row + offsetY - 0.5) * 100;

            return (
              <div
                key={token.id}
                style={{
                  width: '6.666667%',
                  height: '6.666667%',
                  transform: `translate3d(${translateX}%, ${translateY}%, 0)`,
                  zIndex: isLegal ? 30 : token.progress === 56 ? 15 : 20,
                }}
                className="absolute left-0 top-0 transition-transform duration-150 ease-out flex items-center justify-center"
              >
                <button
                  type="button"
                  disabled={!isLegal}
                  onClick={() => isLegal && onSelectToken(token.id)}
                  aria-label={`${COLOR_LABELS[token.color]} token ${token.index + 1}`}
                  style={{
                    transform: `scale(${isLegal ? Math.max(scale, 0.94) : scale})`,
                  }}
                  className={`relative w-[84%] h-[84%] rounded-full flex items-center justify-center transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                    isLegal
                      ? 'pointer-events-auto cursor-pointer hover:scale-110'
                      : 'pointer-events-none'
                  }`}
                >
                  {/* Legal move pulsing halo */}
                  {isLegal && (
                    <span
                      className="absolute -inset-1.5 rounded-full border-2 border-[#111D18] bg-white/40 animate-token-ring"
                      aria-hidden="true"
                    />
                  )}

                  {/* Sculpted Pawn Base & Crown */}
                  <span
                    className="relative w-full h-full rounded-full border-2 border-white flex items-center justify-center"
                    style={{
                      backgroundColor: hex.main,
                      boxShadow: `0 3px 6px rgba(0,0,0,0.42), inset 0 -3px 0 ${hex.dark}`,
                    }}
                  >
                    <span
                      className="w-[58%] h-[58%] rounded-full border border-white/60 flex items-center justify-center text-[9px] sm:text-[10px] font-bold leading-none tabular-nums"
                      style={{
                        backgroundColor: hex.light,
                        color: token.color === 'yellow' ? '#2A1F05' : '#FFFFFF',
                      }}
                    >
                      {token.index + 1}
                    </span>
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
