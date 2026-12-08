import React from 'react';
import { X } from 'lucide-react';
import type { AIDifficulty, GameRulesConfig } from '../shared/ludoEngine';
import type { BoardTheme } from './LudoBoard';

export interface AppSettings {
  soundEnabled: boolean;
  soundVolume: number;
  animationSpeed: 'normal' | 'fast';
  boardTheme: BoardTheme;
  rules: GameRulesConfig;
}

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  onChange: (next: AppSettings) => void;
  isMatchActive: boolean;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onChange,
  isMatchActive,
}) => {
  if (!isOpen) return null;

  const updateRule = <K extends keyof GameRulesConfig>(key: K, val: GameRulesConfig[K]) => {
    onChange({
      ...settings,
      rules: {
        ...settings.rules,
        [key]: val,
      },
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
    >
      <div className="w-full max-w-lg rounded-2xl bg-[#182620] border border-white/12 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <h2 id="settings-title" className="text-xl font-semibold text-[#F4F1EA]">
            Game Settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="w-10 h-10 rounded-lg flex items-center justify-center text-[#B8C2BC] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          {/* Audio & Visuals */}
          <section className="space-y-4">
            <h3 className="text-sm font-semibold text-[#E7C66E]">Audio & Table Feel</h3>

            <label className="flex items-center justify-between gap-4 cursor-pointer">
              <div>
                <div className="text-sm font-medium text-[#F4F1EA]">Sound Effects</div>
                <div className="text-xs text-[#9BA8A0]">Dice rattle, pawn hops, captures, and victory chimes</div>
              </div>
              <input
                type="checkbox"
                checked={settings.soundEnabled}
                onChange={(e) => onChange({ ...settings, soundEnabled: e.target.checked })}
                className="w-5 h-5 accent-[#1F8A5B] cursor-pointer"
              />
            </label>

            {settings.soundEnabled && (
              <div className="flex items-center justify-between gap-4">
                <span className="text-sm text-[#D0D7D2]">Effect Volume</span>
                <div className="flex items-center gap-3 w-48">
                  <input
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.05}
                    value={settings.soundVolume}
                    onChange={(e) => onChange({ ...settings, soundVolume: Number(e.target.value) })}
                    className="w-full accent-[#1F8A5B] cursor-pointer"
                  />
                  <span className="text-xs font-mono tabular-nums text-[#9BA8A0] w-9 text-right">
                    {Math.round(settings.soundVolume * 100)}%
                  </span>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between gap-4">
              <span className="text-sm font-medium text-[#F4F1EA]">Token Hop Speed</span>
              <div className="flex items-center gap-1 p-1 rounded-lg bg-[#101A16] border border-white/10">
                {(['normal', 'fast'] as const).map((speed) => (
                  <button
                    key={speed}
                    type="button"
                    onClick={() => onChange({ ...settings, animationSpeed: speed })}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      settings.animationSpeed === speed
                        ? 'bg-[#1F8A5B] text-white'
                        : 'text-[#A8B5AE] hover:text-white'
                    }`}
                  >
                    {speed}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-4">
              <span className="text-sm font-medium text-[#F4F1EA]">Board Surface</span>
              <div className="flex items-center gap-1 p-1 rounded-lg bg-[#101A16] border border-white/10">
                {(['ivory', 'walnut'] as const).map((theme) => (
                  <button
                    key={theme}
                    type="button"
                    onClick={() => onChange({ ...settings, boardTheme: theme })}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      settings.boardTheme === theme
                        ? 'bg-[#1F8A5B] text-white'
                        : 'text-[#A8B5AE] hover:text-white'
                    }`}
                  >
                    {theme === 'ivory' ? 'Classic Ivory' : 'Warm Parchment'}
                  </button>
                ))}
              </div>
            </div>
          </section>

          <hr className="border-white/10" />

          {/* Match Rules */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#E7C66E]">Gameplay Rules</h3>
              {isMatchActive && (
                <span className="text-xs text-[#9BA8A0]">Applies to next match</span>
              )}
            </div>

            <div className="flex items-center justify-between gap-4">
              <span className="text-sm font-medium text-[#F4F1EA]">Computer AI Strength</span>
              <div className="flex items-center gap-1 p-1 rounded-lg bg-[#101A16] border border-white/10">
                {(['casual', 'smart'] as AIDifficulty[]).map((diff) => (
                  <button
                    key={diff}
                    type="button"
                    onClick={() => updateRule('aiDifficulty', diff)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      settings.rules.aiDifficulty === diff
                        ? 'bg-[#1F8A5B] text-white'
                        : 'text-[#A8B5AE] hover:text-white'
                    }`}
                  >
                    {diff}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center justify-between gap-4 cursor-pointer">
              <div>
                <div className="text-sm font-medium text-[#F4F1EA]">Three Sixes Forfeit Turn</div>
                <div className="text-xs text-[#9BA8A0]">Rolling three 6s consecutively passes turn</div>
              </div>
              <input
                type="checkbox"
                checked={settings.rules.threeSixesForfeit}
                onChange={(e) => updateRule('threeSixesForfeit', e.target.checked)}
                className="w-5 h-5 accent-[#1F8A5B] cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between gap-4 cursor-pointer">
              <div>
                <div className="text-sm font-medium text-[#F4F1EA]">Capture Grants Bonus Roll</div>
                <div className="text-xs text-[#9BA8A0]">Sending an opponent token home grants another roll</div>
              </div>
              <input
                type="checkbox"
                checked={settings.rules.captureBonusRoll}
                onChange={(e) => updateRule('captureBonusRoll', e.target.checked)}
                className="w-5 h-5 accent-[#1F8A5B] cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between gap-4 cursor-pointer">
              <div>
                <div className="text-sm font-medium text-[#F4F1EA]">Safe Doubles Blockade</div>
                <div className="text-xs text-[#9BA8A0]">Two stacked tokens of the same color cannot be captured</div>
              </div>
              <input
                type="checkbox"
                checked={settings.rules.safePairs}
                onChange={(e) => updateRule('safePairs', e.target.checked)}
                className="w-5 h-5 accent-[#1F8A5B] cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between gap-4 cursor-pointer">
              <div>
                <div className="text-sm font-medium text-[#F4F1EA]">Auto-Move Single Choice</div>
                <div className="text-xs text-[#9BA8A0]">Automatically advance when only 1 token can legally move</div>
              </div>
              <input
                type="checkbox"
                checked={settings.rules.autoMoveSingle}
                onChange={(e) => updateRule('autoMoveSingle', e.target.checked)}
                className="w-5 h-5 accent-[#1F8A5B] cursor-pointer"
              />
            </label>
          </section>
        </div>

        <div className="px-6 py-4 border-t border-white/10 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-lg bg-[#1F8A5B] hover:bg-[#176F48] text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
