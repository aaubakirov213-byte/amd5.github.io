/* ============================================================
   Audio — everything is synthesized with WebAudio.
   No external assets, works offline.
   ============================================================ */
(function () {
  const G = window.G || (window.G = {});

  const A = {
    ctx: null,
    master: null,
    noiseBuf: null,
    muted: false,
    chainsaw: null,
    _ambientStarted: false,

    init() {
      if (this.ctx) {
        this.resume();
        return;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        this.ctx = new AC();
      } catch (e) {
        return;
      }
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.7;
      this.master.connect(this.ctx.destination);
      this.noiseBuf = this._makeNoise(2.0);
      document.addEventListener('visibilitychange', () => {
        if (!this.ctx) return;
        if (document.hidden) this.ctx.suspend();
        else this.ctx.resume();
      });
      this.resume();
    },

    resume() {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    },

    toggleMute() {
      this.muted = !this.muted;
      if (this.master) {
        this.master.gain.setTargetAtTime(this.muted ? 0 : 0.7, this.ctx.currentTime, 0.05);
      }
      return this.muted;
    },

    _makeNoise(seconds) {
      const c = this.ctx;
      const len = Math.floor(c.sampleRate * seconds);
      const buf = c.createBuffer(1, len, c.sampleRate);
      const d = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02;
        d[i] = last * 3.2;
      }
      return buf;
    },

    _ok() {
      return this.ctx && !this.muted && this.ctx.state === 'running';
    },

    _noise(dur, gain, filterType, freq, q, when) {
      const c = this.ctx;
      const t = when || c.currentTime;
      const src = c.createBufferSource();
      src.buffer = this.noiseBuf;
      src.loop = true;
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.001, gain), t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      let node = src;
      if (filterType) {
        const f = c.createBiquadFilter();
        f.type = filterType;
        f.frequency.value = freq;
        if (q) f.Q.value = q;
        node.connect(f);
        node = f;
      }
      node.connect(g);
      g.connect(this.master);
      src.start(t);
      src.stop(t + dur + 0.05);
      return { src, gain: g };
    },

    _tone(type, f0, f1, dur, gain, when) {
      const c = this.ctx;
      const t = when || c.currentTime;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f0, t);
      if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.001, gain), t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g);
      g.connect(this.master);
      o.start(t);
      o.stop(t + dur + 0.02);
      return { o, g };
    },

    /* ---------------- weapons ---------------- */
    shot(kind) {
      if (!this._ok()) return;
      if (kind === 'shotgun') {
        this._noise(0.34, 0.95, 'lowpass', 1500, 0.7);
        this._noise(0.08, 0.5, 'highpass', 2600, 0.7);
        this._tone('sine', 130, 42, 0.24, 0.9);
      } else if (kind === 'rifle' || kind === 'magnum') {
        const heavy = kind === 'magnum';
        this._noise(heavy ? 0.5 : 0.42, heavy ? 1.0 : 0.9, 'bandpass', heavy ? 620 : 900, 0.5);
        this._noise(0.12, 0.55, 'highpass', 3200, 0.8);
        this._tone('sine', heavy ? 120 : 150, heavy ? 30 : 38, heavy ? 0.4 : 0.3, heavy ? 1.0 : 0.8);
        if (heavy) this._noise(0.7, 0.3, 'lowpass', 320, 0.5);
      } else if (kind === 'smg') {
        this._noise(0.1, 0.42, 'bandpass', 2100, 1.1);
        this._noise(0.05, 0.32, 'highpass', 3400, 0.9);
        this._tone('square', 280, 110, 0.06, 0.32);
      } else if (kind === 'mine') {
        this._noise(0.22, 0.6, 'lowpass', 700, 0.6);
        this._tone('sine', 180, 60, 0.16, 0.6);
        this._tone('square', 420, 160, 0.08, 0.16);
      } else {
        this._noise(0.16, 0.55, 'bandpass', 1700, 0.9);
        this._noise(0.06, 0.4, 'highpass', 3000, 0.9);
        this._tone('triangle', 220, 70, 0.1, 0.5);
      }
    },

    explosion() {
      if (!this._ok()) return;
      const c = this.ctx;
      const t = c.currentTime;
      this._noise(0.62, 1.0, 'lowpass', 420, 0.6, t);
      this._noise(0.2, 0.55, 'bandpass', 1400, 0.7, t + 0.01);
      this._noise(0.5, 0.3, 'highpass', 2400, 0.6, t + 0.03);
      this._tone('sine', 96, 26, 0.55, 1.0, t);
      this._tone('sawtooth', 150, 40, 0.32, 0.35, t + 0.02);
    },

    dryFire() {
      if (!this._ok()) return;
      this._tone('square', 1200, 400, 0.03, 0.12);
    },

    reload() {
      if (!this._ok()) return;
      const c = this.ctx;
      const t = c.currentTime;
      this._tone('square', 820, 620, 0.035, 0.1, t);
      this._tone('square', 560, 380, 0.04, 0.11, t + 0.18);
      this._noise(0.06, 0.16, 'highpass', 2200, 1, t + 0.34);
      this._tone('square', 1300, 900, 0.03, 0.09, t + 0.46);
    },

    emptyClick() {
      if (!this._ok()) return;
      this._tone('square', 1900, 900, 0.025, 0.09);
    },

    /* ---------------- impacts ---------------- */
    hit(head) {
      if (!this._ok()) return;
      this._noise(head ? 0.14 : 0.09, head ? 0.6 : 0.38, 'lowpass', head ? 900 : 600, 0.8);
      if (head) {
        this._tone('square', 260, 70, 0.12, 0.22);
        this._noise(0.16, 0.3, 'bandpass', 1800, 1.2);
      } else {
        this._tone('sine', 150, 60, 0.08, 0.28);
      }
    },

    flesh() {
      if (!this._ok()) return;
      this._noise(0.2, 0.45, 'lowpass', 700, 0.6);
    },

    kick() {
      if (!this._ok()) return;
      this._noise(0.12, 0.4, 'lowpass', 500, 0.7);
      this._tone('sine', 110, 50, 0.16, 0.6);
    },

    hurt() {
      if (!this._ok()) return;
      this._tone('sawtooth', 170, 55, 0.32, 0.28);
      this._noise(0.22, 0.35, 'lowpass', 400, 0.5);
    },

    death() {
      if (!this._ok()) return;
      this._tone('sawtooth', 140, 32, 1.5, 0.3);
      this._noise(1.4, 0.28, 'lowpass', 500, 0.4);
    },

    growl() {
      if (!this._ok()) return;
      const c = this.ctx;
      const t = c.currentTime;
      const o = c.createOscillator();
      const g = c.createGain();
      const f = c.createBiquadFilter();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(95, t);
      o.frequency.linearRampToValueAtTime(62, t + 0.9);
      const lfo = c.createOscillator();
      const lg = c.createGain();
      lfo.frequency.value = 9;
      lg.gain.value = 16;
      lfo.connect(lg).connect(o.frequency);
      f.type = 'lowpass';
      f.frequency.value = 430;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.16, t + 0.12);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.05);
      o.connect(f).connect(g).connect(this.master);
      o.start(t);
      lfo.start(t);
      o.stop(t + 1.1);
      lfo.stop(t + 1.1);
    },

    pickup() {
      if (!this._ok()) return;
      this._tone('sine', 620, 980, 0.12, 0.18);
      this._tone('sine', 980, 1320, 0.1, 0.12, this.ctx.currentTime + 0.09);
    },

    buy() {
      if (!this._ok()) return;
      const t = this.ctx.currentTime;
      this._tone('triangle', 520, 520, 0.07, 0.14, t);
      this._tone('triangle', 780, 780, 0.09, 0.13, t + 0.07);
      this._noise(0.1, 0.12, 'highpass', 3000, 1, t + 0.05);
    },

    deny() {
      if (!this._ok()) return;
      this._tone('square', 150, 110, 0.16, 0.12);
    },

    uiClick() {
      if (!this._ok()) return;
      this._tone('triangle', 400, 300, 0.05, 0.08);
    },

    heartbeat() {
      if (!this._ok()) return;
      const t = this.ctx.currentTime;
      this._tone('sine', 62, 38, 0.18, 0.5, t);
      this._tone('sine', 58, 34, 0.22, 0.34, t + 0.22);
    },

    roar() {
      if (!this._ok()) return;
      const c = this.ctx;
      const t = c.currentTime;
      const o = c.createOscillator();
      const o2 = c.createOscillator();
      const g = c.createGain();
      const f = c.createBiquadFilter();
      o.type = 'sawtooth';
      o2.type = 'square';
      o.frequency.setValueAtTime(120, t);
      o.frequency.exponentialRampToValueAtTime(42, t + 1.4);
      o2.frequency.setValueAtTime(62, t);
      o2.frequency.exponentialRampToValueAtTime(28, t + 1.4);
      f.type = 'lowpass';
      f.frequency.setValueAtTime(900, t);
      f.frequency.exponentialRampToValueAtTime(200, t + 1.4);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.4, t + 0.1);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.7);
      o.connect(f);
      o2.connect(f);
      f.connect(g).connect(this.master);
      o.start(t); o2.start(t);
      o.stop(t + 1.8); o2.stop(t + 1.8);
    },

    /* ---------------- chainsaw loop ---------------- */
    chainsawOn() {
      if (!this._ok() || this.chainsaw) return;
      const c = this.ctx;
      const t = c.currentTime;
      const o = c.createOscillator();
      const o2 = c.createOscillator();
      const g = c.createGain();
      const f = c.createBiquadFilter();
      const src = c.createBufferSource();
      src.buffer = this.noiseBuf;
      src.loop = true;
      o.type = 'sawtooth';
      o.frequency.value = 58;
      o2.type = 'square';
      o2.frequency.value = 87;
      f.type = 'lowpass';
      f.frequency.value = 720;
      const lfo = c.createOscillator();
      const lg = c.createGain();
      lfo.frequency.value = 11;
      lg.gain.value = 0.05;
      g.gain.value = 0.0001;
      g.gain.exponentialRampToValueAtTime(0.1, t + 0.4);
      o.connect(f);
      o2.connect(f);
      f.connect(g);
      src.connect(g);
      lg.connect(g.gain);
      g.connect(this.master);
      o.start(t); o2.start(t); src.start(t); lfo.start(t);
      this.chainsaw = { nodes: [o, o2, src, lfo], gain: g };
    },

    chainsawOff() {
      if (!this.chainsaw) return;
      const cs = this.chainsaw;
      this.chainsaw = null;
      const c = this.ctx;
      const t = c.currentTime;
      try {
        cs.gain.gain.cancelScheduledValues(t);
        cs.gain.gain.setValueAtTime(cs.gain.gain.value || 0.1, t);
        cs.gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
        cs.nodes.forEach((n, i) => {
          if (n.stop) {
            if (i === 0) n.frequency.exponentialRampToValueAtTime(24, t + 0.3);
            n.stop(t + 0.4);
          }
        });
      } catch (e) { /* noop */ }
    },

    /* ---------------- ambient ---------------- */
    startAmbient() {
      if (this._ambientStarted || !this._ok()) return;
      this._ambientStarted = true;
      const c = this.ctx;
      const t = c.currentTime;

      const drone = c.createOscillator();
      const drone2 = c.createOscillator();
      const dg = c.createGain();
      const df = c.createBiquadFilter();
      drone.type = 'sawtooth';
      drone.frequency.value = 43;
      drone2.type = 'sine';
      drone2.frequency.value = 64.5;
      df.type = 'lowpass';
      df.frequency.value = 210;
      dg.gain.value = 0.034;
      drone.connect(df);
      drone2.connect(df);
      df.connect(dg).connect(this.master);
      drone.start(t); drone2.start(t);

      const lfo = c.createOscillator();
      const lg = c.createGain();
      lfo.frequency.value = 0.07;
      lg.gain.value = 0.012;
      lfo.connect(lg).connect(dg.gain);
      lfo.start(t);

      // wind: filtered noise with slow swelling
      const wind = c.createBufferSource();
      wind.buffer = this.noiseBuf;
      wind.loop = true;
      const wf = c.createBiquadFilter();
      wf.type = 'bandpass';
      wf.frequency.value = 420;
      wf.Q.value = 0.6;
      const wg = c.createGain();
      wg.gain.value = 0.02;
      const wlfo = c.createOscillator();
      const wlg = c.createGain();
      wlfo.frequency.value = 0.045;
      wlg.gain.value = 0.014;
      wlfo.connect(wlg).connect(wg.gain);
      wind.connect(wf).connect(wg).connect(this.master);
      wind.start(t);
      wlfo.start(t);

      const self = this;
      const gully = () => {
        if (!self.ctx) return;
        if (!self.muted && self.ctx.state === 'running' && Math.random() < 0.55) {
          self._noise(2.2, 0.05, 'bandpass', 240 + Math.random() * 300, 0.7);
        }
        setTimeout(gully, 5000 + Math.random() * 9000);
      };
      setTimeout(gully, 4000);
    },
  };

  G.audio = A;
})();
