const Analytics = {
    track(event, data = {}) {
        // Replace with real analytics SDK (Amplitude, Posthog, etc.)
        console.log(`[analytics] ${event}`, data);
    }
};

const GAME_FACTORIES = [
    createTapTargetGame,
    createDodgeBlocksGame,
    createReactionTapGame,
    createMemoryMatchGame,
    createSwipeDirGame,
    createTimingBarGame,
];

const Feed = {
    items: [],
    gamesSinceAd: 0,
    nextAdIn: 0,
    _queue: [],
    _lastFactory: null,

    init() {
        this.nextAdIn = 4 + Math.floor(Math.random() * 3);
        for (let i = 0; i < 5; i++) this._addItem();
    },

    _nextFactory() {
        if (this._queue.length === 0) {
            this._queue = [...GAME_FACTORIES];
            for (let i = this._queue.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [this._queue[i], this._queue[j]] = [this._queue[j], this._queue[i]];
            }
            // Avoid back-to-back repeat across reshuffle boundary
            if (this._queue[this._queue.length - 1] === this._lastFactory && this._queue.length > 1) {
                [this._queue[0], this._queue[this._queue.length - 1]] =
                    [this._queue[this._queue.length - 1], this._queue[0]];
            }
        }
        const f = this._queue.pop();
        this._lastFactory = f;
        return f;
    },

    _addItem() {
        this.gamesSinceAd++;
        if (this.gamesSinceAd >= this.nextAdIn) {
            this.items.push({ type: 'ad' });
            this.gamesSinceAd = 0;
            this.nextAdIn = 4 + Math.floor(Math.random() * 3);
        }
        this.items.push({ type: 'game', factory: this._nextFactory() });
    },

    loadMore() {
        const prev = this.items.length;
        for (let i = 0; i < 4; i++) this._addItem();
        return this.items.slice(prev);
    },

    createGameCard(factory) {
        const game = factory();
        const card = document.createElement('div');
        card.className   = 'feed-card game-card';
        card.dataset.type = 'game';

        const likes = Math.floor(Math.random() * 9000 + 200);
        card.innerHTML = `
            <div class="card-header">
                <div class="game-info">
                    <div class="game-category">${game.category}</div>
                    <div class="game-title">${game.name}</div>
                    <div class="game-creator">by ${game.creator}</div>
                </div>
                <div class="card-best">Best: <span class="best-val">${Store.getBest(game.gameKey || '') || '—'}</span></div>
            </div>

            <div class="game-area">
                <div class="play-overlay">
                    <div class="play-btn-ring">
                        <svg viewBox="0 0 24 24"><polygon points="6 3 20 12 6 21 6 3" fill="white"/></svg>
                    </div>
                    <div class="play-label">Tap to play</div>
                </div>
                <div class="game-over-overlay">
                    <div class="new-record" style="display:none;font-size:11px;font-weight:800;color:#fbbf24;letter-spacing:1px;text-transform:uppercase">🏆 New Record!</div>
                    <div class="final-score">0</div>
                    <div class="final-label">points</div>
                    <button class="retry-btn">Play Again</button>
                </div>
            </div>

            <div class="card-status">
                <div class="score-display">Score: <span>—</span></div>
                <div class="card-actions-row">
                    <button class="action-pill like-btn" aria-label="Like">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
                        </svg>
                        <span class="like-count">${likes.toLocaleString()}</span>
                    </button>
                    <button class="action-pill share-btn" aria-label="Share">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                            <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/>
                            <polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/>
                        </svg>
                        Share
                    </button>
                </div>
            </div>
        `;

        const gameArea   = card.querySelector('.game-area');
        const playOverlay = card.querySelector('.play-overlay');
        const gameOverlay = card.querySelector('.game-over-overlay');

        const ensureOverlays = () => {
            if (!gameArea.contains(playOverlay)) gameArea.appendChild(playOverlay);
            if (!gameArea.contains(gameOverlay)) gameArea.appendChild(gameOverlay);
        };

        game.init(gameArea, card);
        ensureOverlays();

        playOverlay.addEventListener('pointerdown', e => {
            e.stopPropagation();
            SoundFX.init();
            playOverlay.classList.add('hidden');
            game.start();
            Store.checkStreak();
            Store.addXP(10);
            App.updateXPBar();
            Analytics.track('game_started', { game: game.name });
        });

        gameOverlay.querySelector('.retry-btn').addEventListener('pointerdown', e => {
            e.stopPropagation();
            gameOverlay.classList.remove('visible');
            game.init(gameArea, card);
            ensureOverlays();
            playOverlay.classList.remove('hidden');
        });

        card.querySelector('.like-btn').addEventListener('pointerdown', e => {
            e.stopPropagation();
            const btn = e.currentTarget;
            const isLiked = btn.classList.toggle('liked');
            const countEl = btn.querySelector('.like-count');
            const count = parseInt(countEl.textContent.replace(/,/g, ''));
            countEl.textContent = (isLiked ? count + 1 : count - 1).toLocaleString();
            SoundFX.init(); SoundFX.tap();
        });

        card.querySelector('.share-btn').addEventListener('pointerdown', e => {
            e.stopPropagation();
            const scoreEl = card.querySelector('.score-display span');
            const score = parseInt(scoreEl?.textContent) || 0;
            Messaging.showShareSheet(game.name, game.gameKey || game.name, score);
        });

        card._game = game;
        return card;
    },

    createAIGameCard(prompt, html) {
        const title = prompt.length > 30 ? prompt.slice(0, 30) + '...' : prompt;
        const card  = document.createElement('div');
        card.className    = 'feed-card game-card ai-game-card';
        card.dataset.type = 'game';

        card.innerHTML = `
            <div class="card-header">
                <div class="game-info">
                    <div class="game-category" style="color:#a78bfa">✨ AI Generated</div>
                    <div class="game-title">${title}</div>
                    <div class="game-creator">Made with AI</div>
                </div>
                <button class="ai-share-btn action-pill" style="font-size:11px">Share</button>
            </div>
            <div class="game-area ai-game-area">
                <iframe sandbox="allow-scripts" style="width:100%;height:100%;border:none;border-radius:14px;background:#0a0a0f"
                    srcdoc="${html.replace(/"/g, '&quot;')}"></iframe>
            </div>
            <div class="card-status">
                <div class="score-display">Score: <span class="ai-score">—</span></div>
                <div class="card-actions-row">
                    <button class="action-pill like-btn">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
                        </svg>
                        <span class="like-count">${Math.floor(Math.random()*50+1)}</span>
                    </button>
                </div>
            </div>
        `;

        // Listen for postMessage from the sandboxed iframe
        window.addEventListener('message', e => {
            if (!card.contains(e.source?.frameElement)) return;
            if (e.data?.type === 'gameStarted') {
                Analytics.track('ai_game_started', { prompt });
                Store.addXP(10); App.updateXPBar();
            }
            if (e.data?.type === 'gameOver') {
                const sc = e.data.score ?? 0;
                const scoreEl = card.querySelector('.ai-score');
                if (scoreEl) scoreEl.textContent = sc;
                Analytics.track('ai_game_completed', { prompt, score: sc });
                Store.addXP(20); App.updateXPBar();
            }
        });

        card.querySelector('.like-btn').addEventListener('pointerdown', e => {
            e.stopPropagation();
            e.currentTarget.classList.toggle('liked');
            SoundFX.init(); SoundFX.tap();
        });

        card.querySelector('.ai-share-btn').addEventListener('pointerdown', e => {
            e.stopPropagation();
            Messaging.showShareSheet(title, 'ai_' + Date.now(), 0);
        });

        return card;
    }
};
