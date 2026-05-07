function createReactionTapGame() {
    let container, card, active, round, times, waiting, t0, fakeout;

    const ROUNDS   = 6;
    const RATINGS  = [
        { max: 150,  label: '⚡ Inhuman',    color: '#a78bfa' },
        { max: 220,  label: '🔥 Godlike',    color: '#4ade80' },
        { max: 320,  label: '✨ Lightning',  color: '#4ade80' },
        { max: 450,  label: '👍 Solid',      color: '#fbbf24' },
        { max: 650,  label: '😐 Average',    color: '#fb923c' },
        { max: Infinity, label: '🐢 Slow',   color: '#f87171' }
    ];

    function rate(ms) {
        return RATINGS.find(r => ms < r.max);
    }

    function render() {
        container.innerHTML = `
            <div class="game-ui" style="flex-direction:column;gap:12px;padding:20px;width:100%">
                <div class="reaction-ring" style="
                    width:170px;height:170px;border-radius:50%;
                    background:rgba(255,255,255,0.04);
                    border:2px solid rgba(255,255,255,0.1);
                    display:flex;align-items:center;justify-content:center;
                    flex-direction:column;gap:6px;cursor:pointer;
                    transition:background 0.15s,border-color 0.15s,box-shadow 0.15s;
                    user-select:none;-webkit-user-select:none;
                ">
                    <span class="ring-emoji" style="font-size:36px">👁</span>
                    <span class="ring-label" style="font-size:13px;font-weight:700;color:var(--text-secondary)">Wait for it...</span>
                </div>
                <div class="rounds-display" style="display:flex;gap:6px"></div>
                <div class="last-time" style="font-size:13px;color:var(--text-dim);height:18px"></div>
            </div>
        `;
        updateDots();
        const ring = container.querySelector('.reaction-ring');
        ring.addEventListener('pointerdown', onTap);
    }

    function updateDots() {
        const el = container.querySelector('.rounds-display');
        if (!el) return;
        el.innerHTML = Array.from({length: ROUNDS}, (_, i) => {
            const t = times[i];
            const col = t ? rate(t).color : (i === round ? '#7c5cfc' : 'rgba(255,255,255,0.1)');
            return `<div style="width:10px;height:10px;border-radius:50%;background:${col};transition:background 0.3s"></div>`;
        }).join('');
    }

    function setRingState(state, label, emoji) {
        const ring  = container.querySelector('.reaction-ring');
        const lbl   = container.querySelector('.ring-label');
        const ico   = container.querySelector('.ring-emoji');
        if (!ring) return;
        if (state === 'wait') {
            ring.style.background    = 'rgba(255,255,255,0.04)';
            ring.style.borderColor   = 'rgba(255,255,255,0.1)';
            ring.style.boxShadow     = 'none';
        } else if (state === 'ready') {
            ring.style.background    = 'rgba(74,222,128,0.15)';
            ring.style.borderColor   = '#4ade80';
            ring.style.boxShadow     = '0 0 40px rgba(74,222,128,0.3)';
        } else if (state === 'fake') {
            ring.style.background    = 'rgba(248,113,113,0.15)';
            ring.style.borderColor   = '#f87171';
            ring.style.boxShadow     = 'none';
        } else if (state === 'result') {
            ring.style.background    = 'rgba(124,92,252,0.15)';
            ring.style.borderColor   = '#7c5cfc';
            ring.style.boxShadow     = 'none';
        }
        if (lbl)  lbl.textContent  = label;
        if (ico)  ico.textContent  = emoji;
    }

    function nextRound() {
        if (!active || round >= ROUNDS) { showEnd(); return; }
        waiting = true;
        fakeout = false;
        setRingState('wait', 'Wait for green...', '👁');

        const hasFake  = Math.random() < 0.3;
        const fakeDelay = 800 + Math.random() * 1000;
        const goDelay   = (hasFake ? fakeDelay + 600 : 0) + 1200 + Math.random() * 2500;

        if (hasFake) {
            setTimeout(() => {
                if (!active || !waiting) return;
                fakeout = true;
                setRingState('fake', 'NOT YET!', '🚫');
                setTimeout(() => {
                    if (!active || !waiting || !fakeout) return;
                    fakeout = false;
                    setRingState('wait', 'Wait for green...', '👁');
                }, 600);
            }, fakeDelay);
        }

        setTimeout(() => {
            if (!active || !waiting) return;
            fakeout = false;
            waiting = false;
            t0 = performance.now();
            setRingState('ready', 'TAP NOW!', '🟢');
            SoundFX.tick();
        }, goDelay);
    }

    function onTap() {
        if (!active) return;

        if (fakeout || waiting) {
            SoundFX.miss();
            setRingState('fake', 'Too early! −1', '❌');
            times[round] = 9999;
            round++;
            updateDots();
            const lt = container.querySelector('.last-time');
            if (lt) lt.textContent = 'Early tap — no time recorded';
            setTimeout(nextRound, 1000);
            return;
        }

        const ms = Math.round(performance.now() - t0);
        times[round] = ms;
        round++;
        const r = rate(ms);
        SoundFX.tap();
        if (ms < 220) SoundFX.perfect();
        setRingState('result', `${r.label}`, '⚡');
        const lt = container.querySelector('.last-time');
        if (lt) { lt.textContent = `${ms}ms`; lt.style.color = r.color; }
        updateDots();
        const s = card.querySelector('.score-display');
        if (s) {
            const best = Math.min(...times.filter(t => t < 9000));
            s.innerHTML = `Best: <span>${best}ms</span>`;
        }
        setTimeout(nextRound, 1100);
    }

    function showEnd() {
        active = false;
        const valid = times.filter(t => t < 9000);
        const best  = valid.length ? Math.min(...valid) : 9999;
        const avg   = valid.length ? Math.round(valid.reduce((a,b) => a+b,0) / valid.length) : 0;
        const isRec = Store.submitScore('reaction_tap', 10000 - best);
        if (isRec) Store.addXP(50); else Store.addXP(20);
        SoundFX.gameOver();
        const ov = card.querySelector('.game-over-overlay');
        if (!ov) return;
        ov.querySelector('.final-score').textContent = best + 'ms';
        ov.querySelector('.final-label').textContent = `best · avg ${avg}ms · ${rate(best).label}`;
        const rec = ov.querySelector('.new-record');
        if (rec) rec.style.display = isRec ? 'block' : 'none';
        ov.classList.add('visible');
        Analytics.track('game_completed', { game: 'Reaction Time', score: best });
    }

    return {
        name: 'Reaction Time', creator: 'Arcade Feed', category: 'Speed',

        init(_container, _card) {
            container = _container; card = _card;
            active = false; round = 0; times = []; waiting = false; fakeout = false;
            render();
        },

        start() {
            active = true; round = 0; times = [];
            updateDots();
            nextRound();
        },

        stop() { active = false; }
    };
}
