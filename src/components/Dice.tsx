import React from 'react';
import type { PlayerColor } from '../shared/ludoEngine';

interface DiceProps {
  value: number | null;
  isRolling: boolean;
  canRoll: boolean;
  activeColor: PlayerColor;
  onRoll: () => void;
  promptText: string;
}

const PIP_LAYOUTS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

const COLOR_STYLES: Record<PlayerColor, { ring: string; button: string; glow: string }> = {
  red: {
    ring: 'border-[#D9383A]',
    button: 'bg-[#D9383A] hover:bg-[#BE2B2D] text-white',
    glow: 'shadow-[0_0_0_3px_rgba(217,56,58,0.28)]',
  },
  green: {
    ring: 'border-[#1F8A5B]',
    button: 'bg-[#1F8A5B] hover:bg-[#176F48] text-white',
    glow: 'shadow-[0_0_0_3px_rgba(31,138,91,0.28)]',
  },
  yellow: {
    ring: 'border-[#D99B16]',
    button: 'bg-[#D99B16] hover:bg-[#B8810D] text-[#141A16]',
    glow: 'shadow-[0_0_0_3px_rgba(217,155,22,0.3)]',
  },
  blue: {
    ring: 'border-[#2563EB]',
    button: 'bg-[#2563EB] hover:bg-[#1D4ED8] text-white',
    glow: 'shadow-[0_0_0_3px_rgba(37,99,235,0.28)]',
  },
};

export const Dice: React.FC<DiceProps> = ({
  value,
  isRolling,
  canRoll,
  activeColor,
  onRoll,
  promptText,
}) => {
  const displayFace = value ?? 6;
  const pips = PIP_LAYOUTS[displayFace] || PIP_LAYOUTS[1];
  const palette = COLOR_STYLES[activeColor];

  return (
    <div className="flex flex-col items-center gap-3.5 py-4 px-4 rounded-xl bg-[#16241E] border border-white/10">
      <div className="flex items-center justify-between w-full gap-4">
        <button
          type="button"
          onClick={onRoll}
          disabled={!canRoll || isRolling}
          aria-label="Roll Dice"
          className={`relative w-[76px] h-[76px] shrink-0 rounded-2xl bg-[#FBF7EE] border-2 p-2.5 grid grid-cols-3 grid-rows-3 place-items-center transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E7C66E] ${
            palette.ring
          } ${canRoll && !isRolling ? `${palette.glow} cursor-pointer hover:scale-[1.04] active:scale-95` : 'opacity-90 cursor-default'} ${
            isRolling ? 'animate-dice-tumble' : ''
          }`}
          style={{
            boxShadow:
              'inset 0 -4px 0 rgba(185, 174, 152, 0.55), 0 8px 18px rgba(0,0,0,0.35)',
          }}
        >
          {Array.from({ length: 9 }).map((_, idx) => {
            const hasPip = pips.includes(idx);
            const isRedSingle = displayFace === 1 && idx === 4;
            return (
              <span
                key={idx}
                className={`block rounded-full transition-opacity duration-100 ${
                  hasPip ? 'opacity-100' : 'opacity-0'
                } ${isRedSingle ? 'w-4 h-4 bg-[#C92A2A]' : 'w-3 h-3 bg-[#1E2420]'}`}
              />
            );
          })}
        </button>

        <div className="flex-1 min-w-0 flex flex-col gap-2">
          <p className="text-sm font-medium text-[#EFECE4] leading-snug">
            {promptText}
          </p>
          <button
            type="button"
            onClick={onRoll}
            disabled={!canRoll || isRolling}
            className={`w-full min-h-[44px] px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E7C66E] ${
              canRoll && !isRolling
                ? `${palette.button} cursor-pointer`
                : 'bg-white/10 text-white/45 cursor-not-allowed'
            }`}
          >
            {isRolling ? 'Rolling...' : canRoll ? 'Roll Dice (Space)' : value ? `Rolled ${value}` : 'Waiting...'}
          </button>
        </div>
      </div>
    </div>
  );
};
