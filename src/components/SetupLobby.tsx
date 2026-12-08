import React, { useState } from 'react';
import { Bot, Check, Copy, Globe, Laptop, Play, User, Users } from 'lucide-react';
import {
  COLOR_LABELS,
  getColorsForPlayerCount,
  type AIDifficulty,
  type GameMode,
  type PlayerColor,
  type PlayerControl,
} from '../shared/ludoEngine';
import type { OnlineRoomSnapshot } from '../shared/protocol';

export interface SeatSetup {
  color: PlayerColor;
  name: string;
  control: PlayerControl;
}

interface SetupLobbyProps {
  mode: GameMode;
  onModeChange: (mode: GameMode) => void;
  playerCount: 2 | 3 | 4;
  onPlayerCountChange: (count: 2 | 3 | 4) => void;
  seats: SeatSetup[];
  onSeatsChange: (seats: SeatSetup[]) => void;
  aiDifficulty: AIDifficulty;
  onAiDifficultyChange: (diff: AIDifficulty) => void;
  onStartLocalMatch: () => void;
  onOpenRules: () => void;
  // Online props
  onlineRoom: OnlineRoomSnapshot | null;
  onlineClientId: string;
  onlineError: string | null;
  isConnecting: boolean;
  initialJoinCode?: string;
  onCreateOnlineRoom: (playerName: string, count: 2 | 3 | 4) => void;
  onJoinOnlineRoom: (code: string, playerName: string) => void;
  onOnlineSetCount: (count: 2 | 3 | 4) => void;
  onOnlineToggleBot: (color: PlayerColor) => void;
  onOnlineStartGame: () => void;
  onOnlineLeaveRoom: () => void;
}

const SEAT_HEX: Record<PlayerColor, string> = {
  red: '#D9383A',
  green: '#1F8A5B',
  yellow: '#E0A114',
  blue: '#2563EB',
};

export const SetupLobby: React.FC<SetupLobbyProps> = ({
  mode,
  onModeChange,
  playerCount,
  onPlayerCountChange,
  seats,
  onSeatsChange,
  aiDifficulty,
  onAiDifficultyChange,
  onStartLocalMatch,
  onOpenRules,
  onlineRoom,
  onlineClientId,
  onlineError,
  isConnecting,
  initialJoinCode = '',
  onCreateOnlineRoom,
  onJoinOnlineRoom,
  onOnlineSetCount,
  onOnlineToggleBot,
  onOnlineStartGame,
  onOnlineLeaveRoom,
}) => {
  const [nickname, setNickname] = useState<string>('Player 1');
  const [joinCode, setJoinCode] = useState<string>(initialJoinCode);
  const [copiedType, setCopiedType] = useState<'code' | 'link' | null>(null);

  const activeColors = getColorsForPlayerCount(playerCount);
  const activeSeats = activeColors.map(
    (c) =>
      seats.find((s) => s.color === c) ?? {
        color: c,
        name: `${COLOR_LABELS[c]} Player`,
        control: 'human' as PlayerControl,
      }
  );

  const updateSeat = (color: PlayerColor, patch: Partial<SeatSetup>) => {
    const next = seats.map((s) => (s.color === color ? { ...s, ...patch } : s));
    onSeatsChange(next);
  };

  const handleCopy = (kind: 'code' | 'link') => {
    if (!onlineRoom) return;
    const text =
      kind === 'code'
        ? onlineRoom.code
        : `${window.location.origin}/?room=${onlineRoom.code}`;
    navigator.clipboard.writeText(text).then(() => {
      setCopiedType(kind);
      setTimeout(() => setCopiedType(null), 1800);
    });
  };

  const isOnlineHost = onlineRoom?.hostClientId === onlineClientId;

  return (
    <div className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left Column: Editorial Overview & Visual Board Preview */}
        <div className="lg:col-span-5 flex flex-col justify-between p-6 sm:p-8 rounded-2xl bg-[#182620] border border-white/10">
          <div className="space-y-5">
            <p className="text-xs font-medium text-[#E7C66E] tracking-wide">
              Classic 15×15 Parlour Edition
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold text-[#F4F1EA] leading-tight text-balance">
              Traditional Ludo, crafted for every table.
            </h1>
            <p className="text-sm sm:text-base text-[#B6C2BC] leading-relaxed">
              Play 2, 3, or 4 players together on one screen, challenge tactical computer opponents,
              or host a live online room with an instant shareable code.
            </p>

            {/* Miniature authentic board schematic */}
            <div className="pt-2">
              <div className="w-full max-w-[260px] aspect-square mx-auto rounded-xl p-2 bg-[#3B2618] border border-[#5B3E29] shadow-lg">
                <div className="w-full h-full rounded bg-[#FAF6EC] grid grid-cols-3 grid-rows-3 border border-[#2A1A10] overflow-hidden">
                  <div className="bg-[#D9383A] p-2 border-r border-b border-[#2A1A10]">
                    <div className="w-full h-full rounded bg-[#FAF6EC] grid grid-cols-2 gap-1 p-1.5">
                      <span className="rounded-full bg-[#D9383A]" />
                      <span className="rounded-full bg-[#D9383A]" />
                      <span className="rounded-full bg-[#D9383A]" />
                      <span className="rounded-full bg-[#D9383A]" />
                    </div>
                  </div>
                  <div className="bg-[#FAF6EC] border-b border-[#2A1A10] grid grid-cols-3">
                    <div className="border-r border-[#D6CFC2]" />
                    <div className="bg-[#1F8A5B]/85 border-r border-[#D6CFC2]" />
                    <div />
                  </div>
                  <div className="bg-[#1F8A5B] p-2 border-l border-b border-[#2A1A10]">
                    <div className="w-full h-full rounded bg-[#FAF6EC] grid grid-cols-2 gap-1 p-1.5">
                      <span className="rounded-full bg-[#1F8A5B]" />
                      <span className="rounded-full bg-[#1F8A5B]" />
                      <span className="rounded-full bg-[#1F8A5B]" />
                      <span className="rounded-full bg-[#1F8A5B]" />
                    </div>
                  </div>
                  <div className="bg-[#FAF6EC] border-r border-[#2A1A10] grid grid-rows-3">
                    <div className="border-b border-[#D6CFC2]" />
                    <div className="bg-[#D9383A]/85 border-b border-[#D6CFC2]" />
                    <div />
                  </div>
                  <div className="relative">
                    <svg viewBox="0 0 100 100" className="w-full h-full block">
                      <polygon points="0,0 50,50 0,100" fill="#D9383A" />
                      <polygon points="0,0 100,0 50,50" fill="#1F8A5B" />
                      <polygon points="100,0 100,100 50,50" fill="#E0A114" />
                      <polygon points="0,100 100,100 50,50" fill="#2563EB" />
                    </svg>
                  </div>
                  <div className="bg-[#FAF6EC] border-l border-[#2A1A10] grid grid-rows-3">
                    <div className="border-b border-[#D6CFC2]" />
                    <div className="bg-[#E0A114]/85 border-b border-[#D6CFC2]" />
                    <div />
                  </div>
                  <div className="bg-[#2563EB] p-2 border-r border-t border-[#2A1A10]">
                    <div className="w-full h-full rounded bg-[#FAF6EC] grid grid-cols-2 gap-1 p-1.5">
                      <span className="rounded-full bg-[#2563EB]" />
                      <span className="rounded-full bg-[#2563EB]" />
                      <span className="rounded-full bg-[#2563EB]" />
                      <span className="rounded-full bg-[#2563EB]" />
                    </div>
                  </div>
                  <div className="bg-[#FAF6EC] border-t border-[#2A1A10] grid grid-cols-3">
                    <div className="border-r border-[#D6CFC2]" />
                    <div className="bg-[#2563EB]/85 border-r border-[#D6CFC2]" />
                    <div />
                  </div>
                  <div className="bg-[#E0A114] p-2 border-l border-t border-[#2A1A10]">
                    <div className="w-full h-full rounded bg-[#FAF6EC] grid grid-cols-2 gap-1 p-1.5">
                      <span className="rounded-full bg-[#E0A114]" />
                      <span className="rounded-full bg-[#E0A114]" />
                      <span className="rounded-full bg-[#E0A114]" />
                      <span className="rounded-full bg-[#E0A114]" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-6 mt-6 border-t border-white/10 flex items-center justify-between text-xs text-[#9BA8A0]">
            <span>Roll 6 to deploy · Safe stars · Exact center entry</span>
            <button
              type="button"
              onClick={onOpenRules}
              className="text-[#E7C66E] hover:underline font-medium cursor-pointer whitespace-nowrap shrink-0"
            >
              Read Rules
            </button>
          </div>
        </div>

        {/* Right Column: Match Setup Controls */}
        <div className="lg:col-span-7 p-6 sm:p-8 rounded-2xl bg-[#182620] border border-white/10 flex flex-col justify-between gap-6">
          <div className="space-y-6">
            {/* Mode Segmented Control */}
            <div className="space-y-2">
              <label className="block text-xs font-medium text-[#A8B5AE]">Select Play Mode</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-1.5 rounded-xl bg-[#111D18] border border-white/10">
                <button
                  type="button"
                  onClick={() => onModeChange('ai')}
                  className={`min-h-[44px] px-3 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    mode === 'ai'
                      ? 'bg-[#1F8A5B] text-white'
                      : 'text-[#B6C2BC] hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Bot className="w-4 h-4" />
                  VS Computer
                </button>
                <button
                  type="button"
                  onClick={() => onModeChange('offline')}
                  className={`min-h-[44px] px-3 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    mode === 'offline'
                      ? 'bg-[#1F8A5B] text-white'
                      : 'text-[#B6C2BC] hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Laptop className="w-4 h-4" />
                  Pass &amp; Play
                </button>
                <button
                  type="button"
                  onClick={() => onModeChange('online')}
                  className={`min-h-[44px] px-3 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    mode === 'online'
                      ? 'bg-[#1F8A5B] text-white'
                      : 'text-[#B6C2BC] hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Globe className="w-4 h-4" />
                  Online Room
                </button>
              </div>
            </div>

            {mode !== 'online' ? (
              <>
                {/* Player Count + AI Strength */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <span className="block text-xs font-medium text-[#A8B5AE]">Number of Players</span>
                    <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#111D18] border border-white/10">
                      {([2, 3, 4] as const).map((cnt) => (
                        <button
                          key={cnt}
                          type="button"
                          onClick={() => onPlayerCountChange(cnt)}
                          className={`min-h-[40px] px-2 py-1.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            playerCount === cnt
                              ? 'bg-[#E7C66E] text-[#111D18] font-semibold'
                              : 'text-[#B6C2BC] hover:text-white'
                          }`}
                        >
                          {cnt} Players
                        </button>
                      ))}
                    </div>
                  </div>

                  {mode === 'ai' && (
                    <div className="space-y-2">
                      <span className="block text-xs font-medium text-[#A8B5AE]">Computer Difficulty</span>
                      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#111D18] border border-white/10">
                        {(['casual', 'smart'] as AIDifficulty[]).map((diff) => (
                          <button
                            key={diff}
                            type="button"
                            onClick={() => onAiDifficultyChange(diff)}
                            className={`min-h-[40px] px-3 py-1.5 rounded-lg text-sm font-medium capitalize transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                              aiDifficulty === diff
                                ? 'bg-[#E7C66E] text-[#111D18] font-semibold'
                                : 'text-[#B6C2BC] hover:text-white'
                            }`}
                          >
                            {diff === 'smart' ? 'Tactical AI' : 'Casual AI'}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Seat Configuration */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-xs text-[#A8B5AE]">
                    <span>Player Seats &amp; Colors</span>
                    <span>
                      {playerCount === 2 ? 'Opposite corners for balanced play' : 'Clockwise turn order'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {activeSeats.map((seat) => (
                      <div
                        key={seat.color}
                        className="flex items-center gap-3 p-3 rounded-xl bg-[#111D18] border border-white/10"
                      >
                        <span
                          className="w-4 h-4 rounded-full shrink-0 border border-white/60"
                          style={{ backgroundColor: SEAT_HEX[seat.color] }}
                        />
                        <input
                          type="text"
                          value={seat.name}
                          maxLength={18}
                          aria-label={`${COLOR_LABELS[seat.color]} player name`}
                          onChange={(e) => updateSeat(seat.color, { name: e.target.value })}
                          className="flex-1 min-w-0 bg-transparent text-sm font-medium text-[#F4F1EA] placeholder:text-[#6E7B74] focus:outline-none border-b border-transparent focus:border-white/25 py-1"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateSeat(seat.color, {
                              control: seat.control === 'human' ? 'ai' : 'human',
                              name:
                                seat.control === 'human'
                                  ? `${COLOR_LABELS[seat.color]} Bot`
                                  : `${COLOR_LABELS[seat.color]} Player`,
                            })
                          }
                          className={`min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            seat.control === 'ai'
                              ? 'bg-white/10 text-[#E7C66E]'
                              : 'bg-[#1F8A5B]/25 text-[#6EE7B7]'
                          }`}
                        >
                          {seat.control === 'ai' ? (
                            <>
                              <Bot className="w-3.5 h-3.5" />
                              AI
                            </>
                          ) : (
                            <>
                              <User className="w-3.5 h-3.5" />
                              Human
                            </>
                          )}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            ) : !onlineRoom ? (
              /* Online Multiplayer Create or Join */
              <div className="space-y-5">
                <div className="space-y-2">
                  <label htmlFor="online-nickname" className="block text-xs font-medium text-[#A8B5AE]">
                    Your Display Name
                  </label>
                  <input
                    id="online-nickname"
                    type="text"
                    value={nickname}
                    maxLength={18}
                    onChange={(e) => setNickname(e.target.value)}
                    placeholder="Enter your name"
                    className="w-full min-h-[44px] px-4 rounded-xl bg-[#111D18] border border-white/12 text-sm text-[#F4F1EA] focus:outline-none focus:border-[#E7C66E]"
                  />
                </div>

                {onlineError && (
                  <div className="px-4 py-3 rounded-xl bg-[#D9383A]/15 border border-[#D9383A]/40 text-sm text-[#FCA5A5]">
                    {onlineError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Host a New Room */}
                  <div className="p-4 rounded-xl bg-[#111D18] border border-white/10 space-y-3">
                    <div className="text-sm font-semibold text-[#F4F1EA]">Create a Room</div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {([2, 3, 4] as const).map((cnt) => (
                        <button
                          key={cnt}
                          type="button"
                          onClick={() => onPlayerCountChange(cnt)}
                          className={`min-h-[38px] rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                            playerCount === cnt
                              ? 'bg-[#E7C66E] text-[#111D18] font-semibold'
                              : 'bg-white/5 text-[#B6C2BC] hover:text-white'
                          }`}
                        >
                          {cnt}P
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      disabled={isConnecting}
                      onClick={() => onCreateOnlineRoom(nickname, playerCount)}
                      className="w-full min-h-[44px] px-4 py-2.5 rounded-lg bg-[#1F8A5B] hover:bg-[#176F48] text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
                    >
                      {isConnecting ? 'Connecting...' : 'Create Online Room'}
                    </button>
                  </div>

                  {/* Join with Code */}
                  <div className="p-4 rounded-xl bg-[#111D18] border border-white/10 space-y-3">
                    <div className="text-sm font-semibold text-[#F4F1EA]">Join with Room Code</div>
                    <input
                      type="text"
                      value={joinCode}
                      maxLength={6}
                      onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                      placeholder="e.g. K7M2P"
                      aria-label="Room Code"
                      className="w-full min-h-[38px] px-3 rounded-lg bg-[#182620] border border-white/12 text-sm font-mono uppercase tracking-widest text-[#F4F1EA] focus:outline-none focus:border-[#E7C66E]"
                    />
                    <button
                      type="button"
                      disabled={isConnecting || joinCode.trim().length < 4}
                      onClick={() => onJoinOnlineRoom(joinCode, nickname)}
                      className="w-full min-h-[44px] px-4 py-2.5 rounded-lg bg-white/12 hover:bg-white/18 text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                    >
                      Join Room
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              /* Active Online Waiting Lobby */
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-[#111D18] border border-white/10">
                  <div>
                    <div className="text-xs text-[#9BA8A0]">Share Room Code</div>
                    <div className="text-2xl font-mono font-bold tracking-widest text-[#E7C66E]">
                      {onlineRoom.code}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopy('code')}
                      className="min-h-[40px] px-3 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium text-[#F4F1EA] flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {copiedType === 'code' ? <Check className="w-3.5 h-3.5 text-[#6EE7B7]" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedType === 'code' ? 'Copied' : 'Copy Code'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy('link')}
                      className="min-h-[40px] px-3 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium text-[#F4F1EA] flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {copiedType === 'link' ? <Check className="w-3.5 h-3.5 text-[#6EE7B7]" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedType === 'link' ? 'Link Copied' : 'Invite Link'}
                    </button>
                  </div>
                </div>

                {isOnlineHost && (
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs text-[#A8B5AE]">Table Size</span>
                    <div className="flex items-center gap-1.5">
                      {([2, 3, 4] as const).map((cnt) => (
                        <button
                          key={cnt}
                          type="button"
                          onClick={() => onOnlineSetCount(cnt)}
                          className={`min-h-[36px] px-3 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                            onlineRoom.playerCount === cnt
                              ? 'bg-[#E7C66E] text-[#111D18] font-semibold'
                              : 'bg-[#111D18] text-[#B6C2BC] hover:text-white'
                          }`}
                        >
                          {cnt} Players
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {onlineRoom.seats.map((seat) => {
                    const isOpen = seat.control === 'human' && seat.clientId === null;
                    return (
                      <div
                        key={seat.color}
                        className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#111D18] border border-white/10"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="w-3.5 h-3.5 rounded-full shrink-0 border border-white/60"
                            style={{ backgroundColor: SEAT_HEX[seat.color] }}
                          />
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-[#F4F1EA] truncate">
                              {isOpen ? 'Open Seat' : seat.name}
                            </div>
                            <div className="text-xs text-[#9BA8A0]">
                              {COLOR_LABELS[seat.color]}
                              {seat.isHost ? ' · Host' : ''}
                              {seat.control === 'ai' ? ' · AI Bot' : isOpen ? ' · Waiting' : ' · Ready'}
                            </div>
                          </div>
                        </div>

                        {isOnlineHost && !seat.isHost && (isOpen || seat.control === 'ai') && (
                          <button
                            type="button"
                            onClick={() => onOnlineToggleBot(seat.color)}
                            className="min-h-[34px] px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-medium text-[#E7C66E] whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            {seat.control === 'ai' ? 'Open Seat' : 'Add Bot'}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Primary Action Footer */}
          <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-4">
            {mode !== 'online' ? (
              <>
                <div className="flex items-center gap-2 text-xs text-[#9BA8A0]">
                  <Users className="w-4 h-4 text-[#E7C66E]" />
                  <span>
                    {activeSeats.filter((s) => s.control === 'human').length} human ·{' '}
                    {activeSeats.filter((s) => s.control === 'ai').length} computer
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onStartLocalMatch}
                  className="min-h-[46px] px-7 py-2.5 rounded-xl bg-[#1F8A5B] hover:bg-[#176F48] text-white text-sm font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Start Match
                </button>
              </>
            ) : onlineRoom ? (
              <>
                <button
                  type="button"
                  onClick={onOnlineLeaveRoom}
                  className="min-h-[44px] px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-sm font-medium text-[#E2E8F0] transition-colors cursor-pointer"
                >
                  Leave Room
                </button>
                {isOnlineHost ? (
                  <button
                    type="button"
                    onClick={onOnlineStartGame}
                    className="min-h-[46px] px-7 py-2.5 rounded-xl bg-[#1F8A5B] hover:bg-[#176F48] text-white text-sm font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    Start Online Match
                  </button>
                ) : (
                  <span className="text-sm text-[#A8B5AE]">
                    Waiting for host to start the match...
                  </span>
                )}
              </>
            ) : (
              <div className="text-xs text-[#9BA8A0]">
                Empty online seats can be filled with AI bots by the host at match start.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
