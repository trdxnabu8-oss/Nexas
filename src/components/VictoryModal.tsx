import React from 'react';
import { Crown, RotateCcw, Home } from 'lucide-react';
import { COLOR_LABELS, type LudoGameState, type PlayerColor } from '../shared/ludoEngine';

interface VictoryModalProps {
  gameState: LudoGameState;
  isOnlineHostOrLocal: boolean;
  onPlayAgain: () => void;
  onBackToLobby: () => void;
}

const COLOR_DOT: Record<PlayerColor, string> = {
  red: '#D9383A',
  green: '#1F8A5B',
  yellow: '#E0A114',
  blue: '#2563EB',
};

const RANK_LABELS = ['1st Place', '2nd Place', '3rd Place', '4th Place'];

export const VictoryModal: React.FC<VictoryModalProps> = ({
  gameState,
  isOnlineHostOrLocal,
  onPlayAgain,
  onBackToLobby,
}) => {
  if (gameState.phase !== 'FINISHED') return null;

  const rankedPlayers = [...gameState.players].sort(
    (a, b) => (a.finishRank ?? 99) - (b.finishRank ?? 99)
  );
  const champion = rankedPlayers[0];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="victory-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-[#182620] border border-white/15 shadow-2xl overflow-hidden">
        <div className="px-6 pt-7 pb-5 text-center border-b border-white/10">
          <div className="mx-auto mb-3 w-12 h-12 rounded-full bg-[#E0A114]/20 border border-[#E0A114]/50 flex items-center justify-center">
            <Crown className="w-6 h-6 text-[#F5C542]" />
          </div>
          <h2 id="victory-title" className="text-2xl font-bold text-[#F4F1EA]">
            {champion?.name} Wins
          </h2>
          <p className="mt-1 text-sm text-[#A8B5AE]">
            Match completed in <span className="tabular-nums">{gameState.turnNumber}</span> turns
          </p>
        </div>

        <div className="p-6 space-y-2.5">
          {rankedPlayers.map((player, idx) => {
            const finishedCount = player.tokens.filter((t) => t.progress === 56).length;
            return (
              <div
                key={player.color}
                className="flex items-center justify-between px-4 py-3 rounded-xl bg-[#111D18] border border-white/10"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="w-3.5 h-3.5 rounded-full shrink-0 border border-white/50"
                    style={{ backgroundColor: COLOR_DOT[player.color] }}
                  />
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#F4F1EA] truncate">
                      {player.name}
                    </div>
                    <div className="text-xs text-[#9BA8A0]">
                      {COLOR_LABELS[player.color]} · {player.control === 'ai' ? 'Computer' : 'Player'}
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xs font-semibold text-[#E7C66E]">
                    {RANK_LABELS[idx] ?? `#${idx + 1}`}
                  </div>
                  <div className="text-xs font-mono tabular-nums text-[#9BA8A0]">
                    {finishedCount}/4 home
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="px-6 pb-6 flex flex-col sm:flex-row gap-3">
          {isOnlineHostOrLocal && (
            <button
              type="button"
              onClick={onPlayAgain}
              className="flex-1 min-h-[44px] px-4 py-2.5 rounded-lg bg-[#1F8A5B] hover:bg-[#176F48] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Play Again
            </button>
          )}
          <button
            type="button"
            onClick={onBackToLobby}
            className="flex-1 min-h-[44px] px-4 py-2.5 rounded-lg bg-white/10 hover:bg-white/15 text-[#F4F1EA] text-sm font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Home className="w-4 h-4" />
            New Setup
          </button>
        </div>
      </div>
    </div>
  );
};
