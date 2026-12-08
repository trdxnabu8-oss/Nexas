import React from 'react';
import { X } from 'lucide-react';

interface RulesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const RulesModal: React.FC<RulesModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rules-title"
    >
      <div className="w-full max-w-lg rounded-2xl bg-[#182620] border border-white/12 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <h2 id="rules-title" className="text-xl font-semibold text-[#F4F1EA]">
            How to Play Ludo
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close rules"
            className="w-10 h-10 rounded-lg flex items-center justify-center text-[#B8C2BC] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto text-sm text-[#D6DDD9] leading-relaxed">
          <div>
            <h3 className="font-semibold text-[#E7C66E] mb-1">01. Starting Out</h3>
            <p>
              Each player begins with 4 tokens inside their colored home yard. You must roll a{' '}
              <strong className="text-white">6</strong> to deploy a token onto your colored starting
              square.
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-[#E7C66E] mb-1">02. Movement & Bonus Rolls</h3>
            <p>
              Tokens travel clockwise around the 52-square main track before turning into their own
              colored 5-square home path. Rolling a <strong className="text-white">6</strong>, capturing
              an opponent&apos;s token, or bringing a token into the center home grants an extra roll.
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-[#E7C66E] mb-1">03. Safe Zones & Captures</h3>
            <p>
              Landing on an opponent&apos;s token on a standard square sends it back to their home yard.
              Tokens resting on <strong className="text-white">Star squares</strong> or colored{' '}
              <strong className="text-white">Start squares</strong> are protected and cannot be
              captured.
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-[#E7C66E] mb-1">04. Winning the Match</h3>
            <p>
              To enter the center winning triangle, you must roll the{' '}
              <strong className="text-white">exact number</strong> needed. The first player to move
              all 4 tokens into the center home wins 1st place.
            </p>
          </div>

          <div className="pt-2 border-t border-white/10 text-xs text-[#9BA8A0]">
            Keyboard shortcuts: press <span className="font-mono text-[#F4F1EA]">Space</span> to roll
            the dice, and <span className="font-mono text-[#F4F1EA]">1</span>–
            <span className="font-mono text-[#F4F1EA]">4</span> to move a highlighted token.
          </div>
        </div>

        <div className="px-6 py-4 border-t border-white/10 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-lg bg-[#1F8A5B] hover:bg-[#176F48] text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            Got It
          </button>
        </div>
      </div>
    </div>
  );
};
