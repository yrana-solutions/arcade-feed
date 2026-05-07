function createMemoryMatchGame() {
    let container, card, active, flipped, matched, locked, moves, combo, timerInterval, timeLeft;

    const SYMBOLS = ['🎮','🚀','⚡','🔥','💎','🎯','✨','🌙'];

    function shuffle(arr) {
        const a = [...arr];
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
    }

    function render() {
        const pairs = shuffle([...SYMBOLS, ...SYMBOLS]);
        container.innerHTML = `
            <div class="mem-timer" style="
                position:absolute;top:10px;left:12px;right:12px;
                height:3px;background:rgba(255,255,255,0.08);border-radius:2px;
            "><div class="mem-fill" style="height:100%;background:#7c5cfc;border-radius:2px;transition:width 0.5s linear"></div></div>

            <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;width:100%;max-width:310px;padding:20px 12px 12px">
                ${pairs.map((sym, i) => `
                    <div class="mem-cell" data-index="${i}" data-sym="${sym}" style="
                        aspect-ratio:1;position:relative;cursor:pointer;
                        transform-style:preserve-3d;transition:transform 0.35s ease;
                    ">
                        <div class="mem-front" style="
                            position:absolute;inset:0;border-radius:10px;
                            background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.08);
                            backface-visibility:hidden;-webkit-backface-visibility:hidden;
                            display:flex;align-items:center;justify-content:center;
                            font-size:22px;
                        ">?</div>
                        <div class="mem-back" style="
                            position:absolute;inset:0;border-radius:10px;
                            background:#1e1b4b;border:1px solid rgba(124,92,252,0.4);
                            backface-visibility:hidden;-webkit-backface-visibility:hidden;
                            transform:rotateY(180deg);
                            display:flex;align-items:center;justify-content:center;
                            font-size:24px;
                        ">${sym}</div>
                    </div>
                `).join('')}
            </div>
        `;
        container.querySelectorAll('.mem-cell').forEach(cell => {
            cell.addEventListener('pointerdown', e => { e.stopPropagation(); flipCell(cell); });
        });
    }

    function flipCell(cell) {
        if (!active || locked) return;
        if (matched.has(cell.dataset.index) || flipped.includes(cell)) return;
        cell.style.transform = 'rotateY(180deg)';
        flipped.push(cell);
        SoundFX.tap();

        if (flipped.length === 2) {
            locked = true;
            moves++;
            updateHUD();
            const [a, b] = flipped;
            if (a.dataset.sym === b.dataset.sym) {
                // Match
                matched.add(a.dataset.index);
                matched.add(b.dataset.index);
                combo++;
                const bonus = combo >= 3 ? 3 : combo >= 2 ? 2 : 1;
                [a, b].forEach(c => {
                    c.querySelector('.mem-back').style.background = '#14532d';
                    c.querySelector('.mem-back').style.borderColor = '#4ade80';
                });
                SoundFX.success();
                if (combo >= 3) SoundFX.combo();
                updateHUD();
                flipped = []; locked = false;
                if (matched.size === 16) setTimeout(() => showEnd(), 400);
            } else {
                combo = 0;
                SoundFX.miss();
                setTimeout(() => {
                    a.style.transform = 'rotateY(0)';
                    b.style.transform = 'rotateY(0)';
                    flipped = []; locked = false;
                }, 750);
            }
        }
    }

    function updateHUD() {
        const s = card.querySelector('.score-display');
        if (s) {
            const pairs = matched.size / 2;
            s.innerHTML = `Pairs: <span>${pairs}/8</span>${combo >= 2 ? ` 🔥x${combo}` : ''}`;
        }
    }

    function startTimer() {
        timeLeft = 60;
        const fill = container.querySelector('.mem-fill');
        timerInterval = setInterval(() => {
            timeLeft--;
            if (fill) fill.style.width = (timeLeft / 60 * 100) + '%';
            if (timeLeft <= 10 && fill) fill.style.background = '#f87171';
            if (timeLeft <= 0) { clearInterval(timerInterval); active = false; showEnd(); }
        }, 1000);
    }

    function showEnd() {
        active = false;
        clearInterval(timerInterval);
        const pairs  = matched.size / 2;
        const score  = pairs * 100 + timeLeft * 5 - moves * 2;
        const isRec  = Store.submitScore('memory_match', score);
        if (isRec) Store.addXP(50); else Store.addXP(20);
        SoundFX.gameOver();
        const ov = card.querySelector('.game-over-overlay');
        if (!ov) return;
        ov.querySelector('.final-score').textContent = pairs === 8 ? '🎉' : `${pairs}/8`;
        ov.querySelector('.final-label').textContent = pairs === 8
            ? `Complete! ${moves} moves, ${timeLeft}s left` : 'pairs found (time up)';
        const rec = ov.querySelector('.new-record');
        if (rec) rec.style.display = isRec ? 'block' : 'none';
        ov.classList.add('visible');
        Analytics.track('game_completed', { game: 'Memory Match', score });
    }

    return {
        name: 'Memory Match', creator: 'Arcade Feed', category: 'Brain',

        init(_container, _card) {
            container = _container; card = _card;
            active = false; flipped = []; matched = new Set();
            locked = false; moves = 0; combo = 0; timeLeft = 60;
            render();
        },

        start() {
            active = true; flipped = []; matched = new Set();
            locked = false; moves = 0; combo = 0;
            updateHUD();
            startTimer();
        },

        stop() { active = false; clearInterval(timerInterval); }
    };
}
