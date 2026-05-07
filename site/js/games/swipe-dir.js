function createSwipeDirGame() {
    let container, card, active, score, chain, round, maxRounds, current;
    let startX, startY, startT, phase;

    const DIRS = ['up','down','left','right'];
    const ARROWS = {
        up:    '↑', down: '↓', left: '←', right: '→'
    };
    const KEYS = {
        ArrowUp:'up', ArrowDown:'down', ArrowLeft:'left', ArrowRight:'right',
        w:'up', s:'down', a:'left', d:'right'
    };

    function render() {
        container.innerHTML = `
            <div class="game-ui" style="flex-direction:column;gap:20px;padding:20px;width:100%">
                <div class="sw-feedback" style="
                    font-size:48px;opacity:0;position:absolute;top:50%;left:50%;
                    transform:translate(-50%,-50%);pointer-events:none;transition:none;
                "></div>
                <div class="sw-chain" style="
                    font-size:12px;font-weight:800;color:#fbbf24;opacity:0;
                    letter-spacing:1px;text-transform:uppercase;
                "></div>
                <div class="sw-arrow" style="
                    width:120px;height:120px;border-radius:50%;
                    background:rgba(124,92,252,0.15);border:2px solid #7c5cfc;
                    display:flex;align-items:center;justify-content:center;
                    font-size:52px;color:#f0f0f5;
                    box-shadow:0 0 30px rgba(124,92,252,0.2);
                    transition:background 0.12s,border-color 0.12s;
                    user-select:none;
                "></div>
                <div class="sw-instruction" style="
                    font-size:15px;font-weight:700;color:var(--text-secondary);
                ">Swipe or use arrow keys</div>
                <div class="sw-progress" style="
                    display:flex;gap:5px;flex-wrap:wrap;justify-content:center;max-width:240px;
                "></div>
            </div>
        `;
        updateProgress();
    }

    function updateProgress() {
        const el = container.querySelector('.sw-progress');
        if (!el) return;
        el.innerHTML = Array.from({length: maxRounds}, (_, i) => {
            const state = i < round ? (score > i ? 'hit' : 'miss') : (i === round ? 'cur' : 'todo');
            const bg = state === 'hit' ? '#4ade80' : state === 'miss' ? '#f87171' : state === 'cur' ? '#7c5cfc' : 'rgba(255,255,255,0.1)';
            return `<div style="width:10px;height:10px;border-radius:50%;background:${bg};transition:background 0.2s"></div>`;
        }).join('');
    }

    function nextDir() {
        current = DIRS[Math.floor(Math.random() * 4)];
        const arrow = container.querySelector('.sw-arrow');
        if (arrow) {
            arrow.textContent = ARROWS[current];
            arrow.style.background  = 'rgba(124,92,252,0.15)';
            arrow.style.borderColor = '#7c5cfc';
        }
        phase = 'waiting';
    }

    function attempt(dir) {
        if (!active || phase !== 'waiting' || round >= maxRounds) return;
        phase = 'result';
        const ok = dir === current;
        round++;
        if (ok) score++;

        const arrow = container.querySelector('.sw-arrow');
        const fb    = container.querySelector('.sw-feedback');
        const chainEl = container.querySelector('.sw-chain');

        if (ok) {
            chain++;
            SoundFX.tap();
            if (chain >= 3) SoundFX.combo();
            if (arrow) {
                arrow.style.background  = 'rgba(74,222,128,0.2)';
                arrow.style.borderColor = '#4ade80';
            }
            if (fb) { fb.textContent = '✓'; fb.style.color = '#4ade80'; }
            if (chainEl && chain >= 3) {
                chainEl.textContent = `${chain} CHAIN!`;
                chainEl.style.opacity = '1';
            }
            navigator.vibrate?.(15);
        } else {
            chain = 0;
            SoundFX.miss();
            if (arrow) {
                arrow.style.background  = 'rgba(248,113,113,0.2)';
                arrow.style.borderColor = '#f87171';
            }
            if (fb) { fb.textContent = ARROWS[current]; fb.style.color = '#f87171'; }
            if (chainEl) chainEl.style.opacity = '0';
            navigator.vibrate?.(60);
        }

        if (fb) {
            fb.style.opacity = '1';
            fb.style.transition = 'none';
            setTimeout(() => {
                if (fb) { fb.style.transition = 'opacity 0.3s'; fb.style.opacity = '0'; }
            }, 400);
        }

        const hud = card.querySelector('.score-display');
        if (hud) hud.innerHTML = `Score: <span>${score}/${round}</span>${chain >= 3 ? ` 🔥` : ''}`;
        updateProgress();

        const delay = Math.max(380, 700 - round * 18);
        setTimeout(() => {
            if (!active) return;
            if (round >= maxRounds) { showEnd(); return; }
            nextDir();
        }, delay);
    }

    function onKeyDown(e) {
        const dir = KEYS[e.key];
        if (dir) { e.preventDefault(); attempt(dir); }
    }
    function onPointerDown(e) {
        e.preventDefault();
        startX = e.clientX; startY = e.clientY; startT = Date.now();
        try { container.setPointerCapture(e.pointerId); } catch (_) {}
    }
    function onPointerUp(e) {
        if (startT == null) return;
        const dt = Date.now() - startT;
        startT = null;
        if (dt > 600) return;
        const dx = e.clientX - startX, dy = e.clientY - startY;
        if (Math.abs(dx) < 18 && Math.abs(dy) < 18) return;
        if (Math.abs(dx) > Math.abs(dy)) attempt(dx > 0 ? 'right' : 'left');
        else attempt(dy > 0 ? 'down' : 'up');
    }
    function onPointerCancel() { startT = null; }

    function showEnd() {
        active = false;
        container.style.touchAction = '';
        document.removeEventListener('keydown', onKeyDown);
        container.removeEventListener('pointerdown', onPointerDown);
        container.removeEventListener('pointerup', onPointerUp);
        container.removeEventListener('pointercancel', onPointerCancel);
        const isRec = Store.submitScore('swipe_dir', score);
        if (isRec) Store.addXP(50); else Store.addXP(20);
        SoundFX.gameOver();
        const ov = card.querySelector('.game-over-overlay');
        if (!ov) return;
        ov.querySelector('.final-score').textContent = `${score}/${maxRounds}`;
        ov.querySelector('.final-label').textContent = 'correct swipes';
        const rec = ov.querySelector('.new-record');
        if (rec) rec.style.display = isRec ? 'block' : 'none';
        ov.classList.add('visible');
        Analytics.track('game_completed', { game: 'Swipe It', score });
    }

    return {
        name: 'Swipe It', creator: 'Arcade Feed', category: 'Reflexes',

        init(_container, _card) {
            container = _container; card = _card;
            active = false; score = 0; chain = 0; round = 0; maxRounds = 20;
            render();
        },

        start() {
            active = true; score = 0; chain = 0; round = 0; phase = 'waiting';
            const hud = card.querySelector('.score-display');
            if (hud) hud.innerHTML = `Score: <span>0/${maxRounds}</span>`;
            // Stop the feed from hijacking vertical swipes for scroll-snap
            container.style.touchAction = 'none';
            document.addEventListener('keydown', onKeyDown);
            container.addEventListener('pointerdown', onPointerDown);
            container.addEventListener('pointerup', onPointerUp);
            container.addEventListener('pointercancel', onPointerCancel);
            nextDir();
        },

        stop() {
            active = false;
            container.style.touchAction = '';
            document.removeEventListener('keydown', onKeyDown);
            container.removeEventListener('pointerdown', onPointerDown);
            container.removeEventListener('pointerup', onPointerUp);
            container.removeEventListener('pointercancel', onPointerCancel);
        }
    };
}
