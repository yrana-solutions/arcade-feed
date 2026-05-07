const SoundFX = {
    ctx: null,
    enabled: true,

    init() {
        try {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        } catch (e) { this.enabled = false; }
    },

    _resume() {
        if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    },

    _tone(freq, dur, type = 'sine', vol = 0.25, delay = 0) {
        if (!this.enabled || !this.ctx) return;
        this._resume();
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.type = type;
        osc.frequency.value = freq;
        const t = this.ctx.currentTime + delay;
        gain.gain.setValueAtTime(vol, t);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        osc.start(t);
        osc.stop(t + dur + 0.01);
    },

    tap()     { this._tone(660, 0.06, 'sine', 0.2); },
    miss()    { this._tone(180, 0.18, 'sawtooth', 0.2); },
    combo()   { this._tone(900, 0.08, 'sine', 0.22); },
    tick()    { this._tone(800, 0.03, 'sine', 0.1); },
    warning() { this._tone(300, 0.07, 'square', 0.12); },

    success() {
        this._tone(523, 0.08, 'sine', 0.22, 0.00);
        this._tone(659, 0.08, 'sine', 0.22, 0.09);
        this._tone(784, 0.14, 'sine', 0.22, 0.18);
    },

    perfect() {
        this._tone(1047, 0.06, 'sine', 0.2, 0.00);
        this._tone(1319, 0.06, 'sine', 0.2, 0.07);
        this._tone(1568, 0.08, 'sine', 0.2, 0.14);
        this._tone(2093, 0.14, 'sine', 0.2, 0.22);
    },

    gameOver() {
        this._tone(440, 0.09, 'sine', 0.2, 0.00);
        this._tone(349, 0.09, 'sine', 0.2, 0.10);
        this._tone(262, 0.22, 'sine', 0.2, 0.20);
    },

    pop() {
        this._tone(440, 0.04, 'sine', 0.15);
        this._tone(880, 0.04, 'sine', 0.1, 0.04);
    }
};
