function createTimingBarGame() {
    let container, card, active, score, round, maxRounds, raf;
    let cursorPos, direction, speed, zoneStart, zoneEnd, bullStart, bullEnd;
    let phase; // 'moving' | 'result'

    function particles(cx, color) {
        for (let i = 0; i < 12; i++) {
            const p = document.createElement('div');
            const angle = (i / 12) * Math.PI * 2;
            const d = 28 + Math.random() * 32;
            Object.assign(p.style, {
                position:'absolute', width:'5px', height:'5px',
                background: color, borderRadius:'50%',
                left: cx + 'px', top: '50%', pointerEvents:'none', zIndex:'20'
            });
            const track = container.querySelector('.tb-track');
            track?.appendChild(p);
            p.animate([
                { transform:'translate(-50%,-50%) scale(1)', opacity:1 },
                { transform:`translate(calc(-50% + ${Math.cos(angle)*d}px),calc(-50% + ${Math.sin(angle)*d}px)) scale(0)`, opacity:0 }
            ], { duration:500, easing:'cubic-bezier(0,0,0.2,1)' }).onfinish = () => p.remove();
        }
    }

    function render() {
        container.innerHTML = `
            <div class="game-ui" style="flex-direction:column;gap:24px;padding:24px;width:100%">
                <div class="tb-rounds" style="display:flex;gap:6px;justify-content:center"></div>
                <div class="tb-track" style="
                    width:100%;height:52px;background:rgba(255,255,255,0.04);
                    border-radius:26px;position:relative;overflow:visible;
                    border:1px solid rgba(255,255,255,0.06);
                ">
                    <div class="tb-zone" style="position:absolute;top:6px;bottom:6px;
                        background:rgba(74,222,128,0.15);border:1px solid #4ade80;border-radius:18px;"></div>
                    <div class="tb-bull" style="position:absolute;top:8px;bottom:8px;
                        background:rgba(251,191,36,0.3);border:1px solid #fbbf24;border-radius:14px;"></div>
                    <div class="tb-cursor" style="
                        position:absolute;top:4px;bottom:4px;width:8px;
                        background:#f0f0f5;border-radius:4px;
                        box-shadow:0 0 10px rgba(255,255,255,0.4);
                    "></div>
                </div>
                <div class="tb-feedback" style="font-size:20px;font-weight:800;height:28px;text-align:center"></div>
                <button class="tb-btn" style="
                    width:110px;height:110px;border-radius:50%;
                    background:linear-gradient(135deg,#7c5cfc,#a78bfa);
                    border:none;color:white;font-size:15px;font-weight:800;
                    cursor:pointer;box-shadow:0 0 30px rgba(124,92,252,0.4);
                    transition:transform 0.1s;letter-spacing:0.5px;
                ">STOP</button>
                <div style="font-size:11px;color:var(--text-dim)">🟡 bullseye = 3pts &nbsp; 🟢 zone = 1pt</div>
            </div>
        `;
        container.querySelector('.tb-btn').addEventListener('pointerdown', e => {
            e.stopPropagation();
            onTap();
        });
        updateRoundDots();
    }

    function updateRoundDots() {
        const el = container.querySelector('.tb-rounds');
        if (!el) return;
        el.innerHTML = Array.from({length: maxRounds}, (_, i) => {
            const bg = i < round
                ? (score > i ? '#4ade80' : 'rgba(255,255,255,0.15)')
                : (i === round ? '#7c5cfc' : 'rgba(255,255,255,0.08)');
            return `<div style="width:10px;height:10px;border-radius:50%;background:${bg};transition:background 0.2s"></div>`;
        }).join('');
    }

    function setupRound() {
        const track = container.querySelector('.tb-track');
        if (!track) return;
        const w = track.offsetWidth;

        const zw = Math.max(28, 70 - round * 4);
        const bw = Math.max(10, Math.floor(zw * 0.3));
        zoneStart = 12 + Math.random() * (w - zw - 24);
        zoneEnd   = zoneStart + zw;
        bullStart = zoneStart + (zw - bw) / 2;
        bullEnd   = bullStart + bw;

        const zone = container.querySelector('.tb-zone');
        const bull = container.querySelector('.tb-bull');
        if (zone) { zone.style.left = zoneStart + 'px'; zone.style.width = zw + 'px'; }
        if (bull) { bull.style.left = bullStart + 'px'; bull.style.width = bw + 'px'; }

        cursorPos = 0; direction = 1;
        speed = 2.8 + round * 0.45 + Math.random() * 0.5;
        phase = 'moving';
        moveCursor();
    }

    function moveCursor() {
        if (!active || phase !== 'moving') return;
        const track = container.querySelector('.tb-track');
        if (!track) return;
        const w = track.offsetWidth;
        cursorPos += direction * speed;
        if (cursorPos >= w - 8) { cursorPos = w - 8; direction = -1; }
        if (cursorPos <= 0)     { cursorPos = 0;      direction =  1; }
        const cursor = container.querySelector('.tb-cursor');
        if (cursor) cursor.style.left = cursorPos + 'px';
        raf = requestAnimationFrame(moveCursor);
    }

    function onTap() {
        if (!active || phase !== 'moving') return;
        cancelAnimationFrame(raf);
        phase = 'result';
        round++;

        const inBull = cursorPos >= bullStart && cursorPos <= bullEnd;
        const inZone = cursorPos >= zoneStart && cursorPos <= zoneEnd;
        const pts    = inBull ? 3 : inZone ? 1 : 0;
        score += pts;

        const fb  = container.querySelector('.tb-feedback');
        const zEl = container.querySelector('.tb-zone');
        const bEl = container.querySelector('.tb-bull');
        const curEl = container.querySelector('.tb-cursor');

        if (inBull) {
            SoundFX.perfect();
            navigator.vibrate?.([30, 30, 30]);
            if (fb)   { fb.textContent = '🎯 BULLSEYE! +3'; fb.style.color = '#fbbf24'; }
            if (curEl) curEl.style.background = '#fbbf24';
            if (bEl)  bEl.style.background = 'rgba(251,191,36,0.6)';
            particles(cursorPos, '#fbbf24');
        } else if (inZone) {
            SoundFX.success();
            navigator.vibrate?.(20);
            if (fb)   { fb.textContent = '✓ Nice! +1'; fb.style.color = '#4ade80'; }
            if (curEl) curEl.style.background = '#4ade80';
            if (zEl)  zEl.style.background = 'rgba(74,222,128,0.5)';
            particles(cursorPos, '#4ade80');
        } else {
            SoundFX.miss();
            navigator.vibrate?.(60);
            if (fb)   { fb.textContent = 'Miss'; fb.style.color = '#f87171'; }
            if (curEl) curEl.style.background = '#f87171';
        }

        const hud = card.querySelector('.score-display');
        if (hud) hud.innerHTML = `Score: <span>${score}</span>`;
        updateRoundDots();

        setTimeout(() => {
            if (!active) return;
            if (curEl) curEl.style.background = '';
            if (zEl)   { zEl.style.background = ''; }
            if (bEl)   { bEl.style.background = ''; }
            if (fb)    fb.textContent = '';
            if (round >= maxRounds) { showEnd(); return; }
            setupRound();
        }, 650);
    }

    function showEnd() {
        active = false;
        cancelAnimationFrame(raf);
        const isRec = Store.submitScore('timing_bar', score);
        if (isRec) Store.addXP(50); else Store.addXP(20);
        SoundFX.gameOver();
        const ov = card.querySelector('.game-over-overlay');
        if (!ov) return;
        ov.querySelector('.final-score').textContent = `${score}/${maxRounds * 3}`;
        ov.querySelector('.final-label').textContent = 'points (3 per bullseye)';
        const rec = ov.querySelector('.new-record');
        if (rec) rec.style.display = isRec ? 'block' : 'none';
        ov.classList.add('visible');
        Analytics.track('game_completed', { game: 'Perfect Timing', score });
    }

    return {
        name: 'Perfect Timing', creator: 'Arcade Feed', category: 'Precision',

        init(_container, _card) {
            container = _container; card = _card;
            active = false; score = 0; round = 0; maxRounds = 10;
            render();
        },

        start() {
            active = true; score = 0; round = 0;
            const hud = card.querySelector('.score-display');
            if (hud) hud.innerHTML = `Score: <span>0</span>`;
            updateRoundDots();
            setupRound();
        },

        stop() { active = false; cancelAnimationFrame(raf); }
    };
}
