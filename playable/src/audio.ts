/** Audio sintetizado con Web Audio. El contexto nace en el primer toque (nada de audio antes). */
export class Sfx {
  muted = false;
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private last = new Map<string, number>();

  unlock(): void {
    if (this.ctx) { void this.ctx.resume(); return; }
    if (typeof AudioContext === 'undefined') return;
    try {
      this.ctx = new AudioContext();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.7;
      this.master.connect(this.ctx.destination);
    } catch { this.ctx = null; }
  }
  setMuted(m: boolean): void { this.muted = m; if (this.master) this.master.gain.value = m ? 0 : 0.7; }
  setActive(on: boolean): void { if (this.ctx) void (on ? this.ctx.resume() : this.ctx.suspend()); }

  private tone(freq: number, dur: number, type: OscillatorType, vol: number, slideTo?: number, delay = 0): void {
    if (!this.ctx || !this.master) return;
    const t = this.ctx.currentTime + delay, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master); o.start(t); o.stop(t + dur + 0.02);
  }
  private throttle(key: string, ms: number): boolean {
    const n = performance.now();
    if (n - (this.last.get(key) ?? -1e9) < ms) return false;
    this.last.set(key, n); return true;
  }

  turn(): void { if (this.throttle('turn', 40)) this.tone(220, 0.04, 'square', 0.03); }
  eat(combo: number): void { this.tone(440 * 2 ** ((combo - 1) * 2 / 12), 0.12, 'triangle', 0.25); this.tone(660 * 2 ** ((combo - 1) * 2 / 12), 0.1, 'sine', 0.12, undefined, 0.05); }
  golden(): void { [784, 988, 1175, 1568].forEach((f, i) => this.tone(f, 0.14, 'triangle', 0.22, undefined, i * 0.05)); }
  poison(): void { this.tone(300, 0.3, 'sawtooth', 0.2, 80); }
  power(): void { this.tone(300, 0.25, 'sine', 0.25, 1200); }
  shield(): void { this.tone(900, 0.2, 'square', 0.18, 200); }
  portal(): void { this.tone(500, 0.18, 'sine', 0.18, 1400); this.tone(1400, 0.18, 'sine', 0.1, 400, 0.1); }
  die(): void { this.tone(260, 0.55, 'sawtooth', 0.28, 50); this.tone(180, 0.55, 'square', 0.15, 40, 0.05); }
  win(): void { [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.26, undefined, i * 0.09)); }
  star(i: number): void { this.tone(523 * 2 ** (i * 4 / 12), 0.22, 'triangle', 0.28); }
  tick(): void { this.tone(700, 0.07, 'sine', 0.18); }
}
