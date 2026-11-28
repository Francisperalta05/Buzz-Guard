/** Audio sintetizado con Web Audio. No crea el contexto hasta el primer toque. */

export function buzzParams(dist: number): { gain: number; freq: number } {
  const k = Math.max(0, Math.min(1, 1 - dist / 600)); // 0 lejos, 1 encima
  return { gain: 0.015 + 0.11 * k * k, freq: 150 + 190 * k };
}

export class Sfx {
  muted = false;
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private scribble: { osc: OscillatorNode; gain: GainNode } | null = null;
  private buzz: { osc: OscillatorNode; gain: GainNode } | null = null;
  private lastHit = 0;

  /** Llamar desde el primer gesto del usuario. */
  unlock(): void {
    if (this.ctx || typeof AudioContext === 'undefined') { void this.ctx?.resume(); return; }
    try {
      this.ctx = new AudioContext();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.8;
      this.master.connect(this.ctx.destination);
    } catch { this.ctx = null; }
  }
  setMuted(m: boolean): void { this.muted = m; if (this.master) this.master.gain.value = m ? 0 : 0.8; }
  /** Pausa/reanuda con la visibilidad de la página. */
  setActive(on: boolean): void { if (!this.ctx) return; void (on ? this.ctx.resume() : this.ctx.suspend()); }

  private tone(freq: number, dur: number, type: OscillatorType, vol: number, slideTo?: number, delay = 0): void {
    if (!this.ctx || !this.master) return;
    const t = this.ctx.currentTime + delay, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master); o.start(t); o.stop(t + dur + 0.02);
  }

  strokeStart(): void {
    if (!this.ctx || !this.master || this.scribble) return;
    const osc = this.ctx.createOscillator(), gain = this.ctx.createGain(), f = this.ctx.createBiquadFilter();
    osc.type = 'triangle'; osc.frequency.value = 300; f.type = 'lowpass'; f.frequency.value = 1400; gain.gain.value = 0.05;
    osc.connect(f).connect(gain).connect(this.master); osc.start();
    this.scribble = { osc, gain };
  }
  /** inkLeft 1→0: el tono sube al gastar tinta. */
  strokeUpdate(inkLeft: number): void {
    if (this.scribble && this.ctx) this.scribble.osc.frequency.setTargetAtTime(300 + 500 * (1 - inkLeft), this.ctx.currentTime, 0.03);
  }
  strokeStop(): void {
    if (!this.scribble) return;
    try { this.scribble.osc.stop(); } catch { /* ya parado */ }
    this.scribble = null;
  }
  drop(): void { this.tone(520, 0.18, 'sine', 0.25, 160); }
  hit(): void {
    if (!this.ctx || this.ctx.currentTime - this.lastHit < 0.06) return;
    this.lastHit = this.ctx.currentTime; this.tone(900, 0.06, 'square', 0.08, 300);
  }
  tick(final = false): void { this.tone(final ? 880 : 660, 0.09, 'sine', 0.2); }
  star(i: number): void { this.tone(523 * 2 ** (i * 4 / 12), 0.25, 'triangle', 0.3); }
  win(): void { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.28, 'triangle', 0.28, undefined, i * 0.11)); }
  lose(): void { this.tone(330, 0.5, 'sawtooth', 0.2, 110); }

  /** Zumbido continuo que sube con la cercanía. dist = Infinity apaga. */
  buzzUpdate(dist: number): void {
    if (!this.ctx || !this.master) return;
    if (!this.buzz) {
      const osc = this.ctx.createOscillator(), gain = this.ctx.createGain(), lfo = this.ctx.createOscillator(), lg = this.ctx.createGain();
      osc.type = 'sawtooth'; gain.gain.value = 0; lfo.frequency.value = 38; lg.gain.value = 14;
      lfo.connect(lg).connect(osc.frequency); osc.connect(gain).connect(this.master); osc.start(); lfo.start();
      this.buzz = { osc, gain };
    }
    const now = this.ctx.currentTime;
    if (!isFinite(dist)) { this.buzz.gain.gain.setTargetAtTime(0, now, 0.05); return; }
    const p = buzzParams(dist);
    this.buzz.osc.frequency.setTargetAtTime(p.freq, now, 0.05);
    this.buzz.gain.gain.setTargetAtTime(p.gain, now, 0.05);
  }
  buzzStop(): void { this.buzz?.gain.gain.setTargetAtTime(0, this.ctx?.currentTime ?? 0, 0.05); }
}
