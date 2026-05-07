function createDodgeBlocksGame() {
    let container, card, canvas, ctx, raf, active;
    let player, blocks, orbs, lives, score, frame, targetX;
    let ro; // ResizeObserver

    function resize() {
        const r = container.getBoundingClientRect();
        if (!r.width) return;
        canvas.width  = r.width;
        canvas.height = r.height;
        if (player) {
            player.y = canvas.height - 60;
            if (!targetX) targetX = canvas.width / 2;
        }
    }

    function handleMove(e) {
        const r = container.getBoundingClientRect();
        targetX = e.clientX - r.left;
    }
    function handleTouch(e) {
        e.preventDefault();
        const r = container.getBoundingClientRect();
        targetX = e.touches[0].clientX - r.left;
    }

    function spawnBlock() {
        const speed = 2.2 + frame / 600 + Math.random() * 1.5;
        const w = 18 + Math.random() * 28;
        blocks.push({
            x: Math.random() * (canvas.width - w), y: -30,
            w, h: 16 + Math.random() * 10, speed,
            color: `hsl(${Math.random()*30 + 345},90%,62%)`
        });
    }

    function spawnOrb() {
        orbs.push({
            x: 20 + Math.random() * (canvas.width - 40),
            y: -20, speed: 1.5 + Math.random(),
            r: 9, pulse: 0
        });
    }

    function collides(a, bx, by, bw, bh) {
        return a.x < bx + bw && a.x + a.w > bx && a.y < by + bh && a.y + a.h > by;
    }

    function flash(color) {
        canvas.style.boxShadow = `inset 0 0 40px ${color}`;
        setTimeout(() => canvas.style.boxShadow = '', 200);
    }

    function drawHeart(cx, cy, sz) {
        ctx.save();
        ctx.fillStyle = '#f87171';
        ctx.beginPath();
        ctx.moveTo(cx, cy + sz * 0.3);
        ctx.bezierCurveTo(cx, cy, cx - sz, cy, cx - sz, cy + sz * 0.4);
        ctx.bezierCurveTo(cx - sz, cy + sz, cx, cy + sz * 1.4, cx, cy + sz * 1.4);
        ctx.bezierCurveTo(cx, cy + sz * 1.4, cx + sz, cy + sz, cx + sz, cy + sz * 0.4);
        ctx.bezierCurveTo(cx + sz, cy, cx, cy, cx, cy + sz * 0.3);
        ctx.fill();
        ctx.restore();
    }

    function draw() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Grid lines (subtle)
        ctx.strokeStyle = 'rgba(255,255,255,0.02)';
        ctx.lineWidth = 1;
        for (let x = 0; x < canvas.width; x += 40) {
            ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
        }

        // Orbs
        orbs.forEach(o => {
            o.pulse = (o.pulse + 0.08) % (Math.PI * 2);
            const glow = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.r * 1.8);
            glow.addColorStop(0, '#4ade80');
            glow.addColorStop(1, 'transparent');
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(o.x, o.y, o.r * 1.8, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#4ade80';
            ctx.beginPath();
            ctx.arc(o.x, o.y, o.r + Math.sin(o.pulse) * 1.5, 0, Math.PI * 2);
            ctx.fill();
        });

        // Blocks
        blocks.forEach(b => {
            ctx.fillStyle = b.color;
            ctx.shadowColor = b.color;
            ctx.shadowBlur = 8;
            ctx.beginPath();
            ctx.roundRect(b.x, b.y, b.w, b.h, 5);
            ctx.fill();
            ctx.shadowBlur = 0;
        });

        // Player
        player.x += (targetX - player.w / 2 - player.x) * 0.18;
        player.x = Math.max(0, Math.min(canvas.width - player.w, player.x));
        ctx.fillStyle = '#7c5cfc';
        ctx.shadowColor = 'rgba(124,92,252,0.6)';
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.roundRect(player.x, player.y, player.w, player.h, 8);
        ctx.fill();
        ctx.shadowBlur = 0;

        // HUD: score
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.font = 'bold 13px system-ui';
        ctx.textAlign = 'right';
        ctx.fillText(`${score}pts`, canvas.width - 12, 22);

        // HUD: lives
        for (let i = 0; i < lives; i++) drawHeart(14 + i * 22, 8, 8);
    }

    function loop() {
        if (!active) return;
        frame++;
        score = Math.floor(frame / 6);

        // Spawn blocks
        const spawnRate = Math.max(18, 55 - Math.floor(frame / 180) * 3);
        if (frame % spawnRate === 0) spawnBlock();
        if (frame % 120 === 0) spawnOrb();

        // Move
        blocks.forEach(b => b.y += b.speed);
        orbs.forEach(o => o.y += o.speed);

        // Collect orbs
        orbs = orbs.filter(o => {
            if (collides(player, o.x - o.r, o.y - o.r, o.r * 2, o.r * 2)) {
                score += 10; SoundFX.pop();
                return false;
            }
            return o.y < canvas.height + 20;
        });

        // Collision with blocks
        for (const b of blocks) {
            if (collides(player, b.x, b.y, b.w, b.h)) {
                lives--;
                blocks = blocks.filter(x => x !== b);
                flash('#f87171');
                navigator.vibrate?.([60]);
                SoundFX.miss();
                if (lives <= 0) { cleanup(); showEnd(); return; }
                break;
            }
        }

        blocks = blocks.filter(b => b.y < canvas.height + 30);
        draw();
        raf = requestAnimationFrame(loop);
    }

    function showEnd() {
        const isRecord = Store.submitScore('dodge_blocks', score);
        if (isRecord) Store.addXP(50); else Store.addXP(20);
        SoundFX.gameOver();
        const ov = card.querySelector('.game-over-overlay');
        if (!ov) return;
        ov.querySelector('.final-score').textContent = score;
        ov.querySelector('.final-label').textContent = 'points';
        const rec = ov.querySelector('.new-record');
        if (rec) rec.style.display = isRecord ? 'block' : 'none';
        ov.classList.add('visible');
        Analytics.track('game_completed', { game: 'Block Dodge', score });
    }

    function cleanup() {
        active = false;
        cancelAnimationFrame(raf);
        container.removeEventListener('pointermove', handleMove);
        container.removeEventListener('touchmove', handleTouch);
        ro?.disconnect();
    }

    return {
        name: 'Block Dodge', creator: 'Arcade Feed', category: 'Survival',
        gameKey: 'dodge_blocks',

        init(_container, _card) {
            container = _container; card = _card;
            canvas = document.createElement('canvas');
            canvas.style.cssText = 'width:100%;height:100%;display:block;border-radius:16px;';
            container.appendChild(canvas);
            ctx = canvas.getContext('2d');
            resize();
            ro = new ResizeObserver(resize);
            ro.observe(container);
        },

        start() {
            resize();
            active = true; frame = 0; lives = 3; score = 0; blocks = []; orbs = [];
            player = { x: canvas.width / 2 - 18, y: canvas.height - 60, w: 36, h: 22 };
            targetX = player.x + player.w / 2;
            container.addEventListener('pointermove', handleMove);
            container.addEventListener('touchmove', handleTouch, { passive: false });
            // Update score display every second
            const hud = setInterval(() => {
                if (!active) { clearInterval(hud); return; }
                const s = card.querySelector('.score-display');
                if (s) s.innerHTML = `Score: <span>${score}</span> &nbsp; ❤️ ${lives}`;
            }, 500);
            loop();
        },

        stop() { cleanup(); }
    };
}
