function createTapTargetGame() {
    let container, card, active, score, combo, timeLeft;
    let spawner = null, countdown = null, expireTimers = [];

    function particles(el, color) {
        const cr = container.getBoundingClientRect();
        const er = el.getBoundingClientRect();
        const cx = er.left - cr.left + er.width / 2;
        const cy = er.top  - cr.top  + er.height / 2;
        for (let i = 0; i < 10; i++) {
            const p = document.createElement('div');
            const angle = (i / 10) * Math.PI * 2;
            const d = 35 + Math.random() * 35;
            Object.assign(p.style, {
                position:'absolute', width:'7px', height:'7px',
                background: color, borderRadius:'50%',
                left: cx + 'px', top: cy + 'px', pointerEvents:'none', zIndex:'30'
            });
            container.appendChild(p);
            p.animate([
                { transform:'translate(-50%,-50%) scale(1)', opacity:1 },
                { transform:`translate(calc(-50% + ${Math.cos(angle)*d}px),calc(-50% + ${Math.sin(angle)*d}px)) scale(0)`, opacity:0 }
            ], { duration:450, easing:'cubic-bezier(0,0,0.2,1)' }).onfinish = () => p.remove();
        }
    }

    function updateHUD() {
        const s = card.querySelector('.score-display');
        if (s) s.innerHTML = `Score: <span>${score}</span>`;
        const c = card.querySelector('.combo-display');
        if (c) {
            if (combo >= 3) { c.textContent = `x${combo} COMBO`; c.style.opacity = '1'; }
            else c.style.opacity = '0';
        }
    }

    function spawnTarget() {
        if (!active) return;
        const rect = container.getBoundingClientRect();
        if (!rect.width) return;

        const isGolden = Math.random() < 0.12;
        const isBomb   = score > 8 && Math.random() < 0.1;
        const baseSize = Math.max(38, 62 - Math.min(score, 24));
        const size     = isGolden ? baseSize + 4 : baseSize;
        const lifetime = Math.max(900, 2600 - score * 60);

        const el = document.createElement('div');
        el.className = 'target-obj' + (isGolden ? ' golden' : '') + (isBomb ? ' bomb' : '');
        Object.assign(el.style, {
            position:'absolute',
            width: size + 'px', height: size + 'px',
            left: (8 + Math.random() * (rect.width  - size - 16)) + 'px',
            top:  (36 + Math.random() * (rect.height - size - 60)) + 'px',
            transition: `transform ${lifetime}ms linear`
        });
        container.appendChild(el);
        requestAnimationFrame(() => el.style.transform = 'scale(0.1)');

        const expire = setTimeout(() => {
            if (!el.parentNode) return;
            combo = 0;
            updateHUD();
            SoundFX.miss();
            el.animate([{opacity:1},{opacity:0}],{duration:200}).onfinish = () => el.remove();
        }, lifetime);
        expireTimers.push(expire);

        el.addEventListener('pointerdown', e => {
            e.stopPropagation();
            if (!active) return;
            clearTimeout(expire);
            el.remove();

            if (isBomb) {
                score = Math.max(0, score - 3); combo = 0;
                SoundFX.miss();
                navigator.vibrate?.([80]);
            } else {
                const multi = combo >= 9 ? 4 : combo >= 6 ? 3 : combo >= 3 ? 2 : 1;
                const pts   = isGolden ? 5 * multi : 1 * multi;
                score += pts; combo++;
                if (combo === 5 || combo === 10) SoundFX.combo();
                else SoundFX.tap();
                particles(el, isGolden ? '#fbbf24' : '#7c5cfc');
                navigator.vibrate?.(20);
            }
            updateHUD();
        }, { once: true });
    }

    function scheduleSpawn() {
        if (!active) return;
        spawnTarget();
        const delay = Math.max(500, 1400 - Math.floor(score / 4) * 80);
        spawner = setTimeout(scheduleSpawn, delay);
    }

    function cleanup() {
        active = false;
        clearTimeout(spawner);
        clearInterval(countdown);
        expireTimers.forEach(clearTimeout);
        expireTimers = [];
        container.querySelectorAll('.target-obj').forEach(e => e.remove());
    }

    return {
        name: 'Target Blitz', creator: 'Arcade Feed', category: 'Reflexes',
        gameKey: 'tap_target',

        init(_container, _card) {
            container = _container; card = _card;
            active = false; score = 0; combo = 0; timeLeft = 20;
            expireTimers = [];
            container.innerHTML = `
                <div class="timer-bar"><div class="fill"></div></div>
                <div class="combo-display" style="opacity:0;position:absolute;top:22px;left:50%;transform:translateX(-50%);font-weight:800;font-size:13px;color:#fbbf24;z-index:10;pointer-events:none;text-shadow:0 0 12px rgba(251,191,36,0.6)"></div>
            `;
        },

        start() {
            active = true; score = 0; combo = 0; timeLeft = 20;
            let warnedDanger = false;
            updateHUD();
            scheduleSpawn();
            const fill = container.querySelector('.fill');
            countdown = setInterval(() => {
                timeLeft -= 0.1;
                if (fill) {
                    fill.style.width = (timeLeft / 20 * 100) + '%';
                    if (timeLeft < 5 && !warnedDanger) {
                        warnedDanger = true;
                        fill.classList.add('danger');
                        SoundFX.warning();
                    }
                }
                if (timeLeft <= 0) { cleanup(); this.showEnd(); }
            }, 100);
        },

        showEnd() {
            const isRecord = Store.submitScore('tap_target', score);
            if (isRecord) Store.addXP(50); else Store.addXP(20);
            Store.checkStreak();
            SoundFX.gameOver();
            const ov = card.querySelector('.game-over-overlay');
            if (!ov) return;
            ov.querySelector('.final-score').textContent = score;
            ov.querySelector('.final-label').textContent = 'targets hit';
            const rec = ov.querySelector('.new-record');
            if (rec) rec.style.display = isRecord ? 'block' : 'none';
            ov.classList.add('visible');
            Analytics.track('game_completed', { game: this.name, score });
        },

        stop() { cleanup(); }
    };
}
