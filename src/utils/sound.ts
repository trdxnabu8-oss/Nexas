class SoundController {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private volume = 0.65;

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setEnabled(val: boolean) {
    this.enabled = val;
  }

  public setVolume(val: number) {
    this.volume = Math.max(0, Math.min(1, val));
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainPeak = 0.22,
    delay = 0,
    endFreq?: number
  ) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }

    const scaledGain = gainPeak * this.volume;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(scaledGain, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playDiceRoll() {
    if (!this.enabled) return;
    const clacks = [260, 340, 290, 380, 310];
    clacks.forEach((f, i) => {
      this.playTone(f, 0.055, 'triangle', 0.14, i * 0.055, f * 0.72);
    });
  }

  public playTokenStep(stepIdx = 0) {
    if (!this.enabled) return;
    const base = 420 + (stepIdx % 6) * 28;
    this.playTone(base, 0.065, 'sine', 0.16, 0, base * 1.12);
  }

  public playTokenDeploy() {
    if (!this.enabled) return;
    this.playTone(440, 0.11, 'triangle', 0.18, 0);
    this.playTone(659.25, 0.16, 'triangle', 0.2, 0.07);
  }

  public playCapture() {
    if (!this.enabled) return;
    this.playTone(320, 0.18, 'sawtooth', 0.16, 0, 110);
    this.playTone(180, 0.24, 'triangle', 0.24, 0.05, 75);
  }

  public playGoalReached() {
    if (!this.enabled) return;
    this.playTone(523.25, 0.14, 'triangle', 0.2, 0);
    this.playTone(659.25, 0.14, 'triangle', 0.2, 0.08);
    this.playTone(783.99, 0.24, 'triangle', 0.22, 0.16);
  }

  public playForfeit() {
    if (!this.enabled) return;
    this.playTone(260, 0.12, 'sine', 0.15, 0, 190);
    this.playTone(190, 0.16, 'sine', 0.15, 0.12, 140);
  }

  public playVictoryFanfare() {
    if (!this.enabled) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, 0.28, 'triangle', 0.22, i * 0.11);
    });
  }
}

export const soundFX = new SoundController();
