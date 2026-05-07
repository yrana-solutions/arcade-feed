const Messaging = {
    // Check URL on load for received shared games
    init() {
        const params = new URLSearchParams(location.search);
        const shared = params.get('game');
        if (shared) {
            try {
                const data = JSON.parse(atob(shared));
                Store.addInboxItem(data);
                Toast.show(`🎮 Game received from ${data.from || 'a friend'}!`, 'success');
                // Clean the URL without reload
                history.replaceState({}, '', location.pathname);
            } catch {}
        }
    },

    // Generate a shareable URL for a game card
    shareLink(gameData) {
        const payload = btoa(JSON.stringify({
            ...gameData,
            from: Store.getPlayerId(),
            ts: Date.now()
        }));
        return `${location.origin}${location.pathname}?game=${payload}`;
    },

    showShareSheet(gameName, gameKey, score) {
        const link = this.shareLink({ name: gameName, key: gameKey, score });

        const sheet = document.createElement('div');
        sheet.className = 'share-sheet';
        sheet.innerHTML = `
            <div class="share-backdrop"></div>
            <div class="share-panel">
                <div class="share-handle"></div>
                <h3 class="share-title">Share "${gameName}"</h3>
                <div class="share-score">Your score: <strong>${score}</strong> · Can they beat it?</div>
                <div class="share-options">
                    <button class="share-opt copy-link">
                        <span class="share-icon">🔗</span>
                        <span>Copy Link</span>
                    </button>
                    <button class="share-opt send-msg">
                        <span class="share-icon">💬</span>
                        <span>Send to Chat</span>
                    </button>
                    <button class="share-opt native-share">
                        <span class="share-icon">↑</span>
                        <span>More Options</span>
                    </button>
                </div>
                <button class="share-cancel">Cancel</button>
            </div>
        `;
        document.body.appendChild(sheet);
        requestAnimationFrame(() => sheet.classList.add('open'));

        const close = () => {
            sheet.classList.remove('open');
            setTimeout(() => sheet.remove(), 350);
        };

        sheet.querySelector('.share-backdrop').addEventListener('click', close);
        sheet.querySelector('.share-cancel').addEventListener('click', close);

        sheet.querySelector('.copy-link').addEventListener('click', () => {
            navigator.clipboard.writeText(link).then(() => {
                Toast.show('Link copied! 🔗', 'success');
                Analytics.track('game_shared', { game: gameName, method: 'copy_link' });
            }).catch(() => {
                // Fallback for non-HTTPS
                const ta = document.createElement('textarea');
                ta.value = link; document.body.appendChild(ta);
                ta.select(); document.execCommand('copy');
                ta.remove();
                Toast.show('Link copied! 🔗', 'success');
            });
            close();
        });

        sheet.querySelector('.native-share').addEventListener('click', async () => {
            if (navigator.share) {
                try {
                    await navigator.share({ title: `Beat my score on ${gameName}!`, url: link });
                    Analytics.track('game_shared', { game: gameName, method: 'native' });
                } catch {}
            } else {
                Toast.show('Native share not supported on this browser', 'info');
            }
            close();
        });

        sheet.querySelector('.send-msg').addEventListener('click', () => {
            close();
            Inbox.showComposeWith(gameName, link, score);
        });
    },

    // View all inbox items as a full-screen overlay
    openInbox() {
        const items = Store.getInbox();
        Store.markAllRead();
        App.updateInboxBadge();

        const view = document.createElement('div');
        view.className = 'inbox-view';
        view.innerHTML = `
            <div class="inbox-header">
                <button class="inbox-back">←</button>
                <h2>Inbox</h2>
                <span>${items.length} games</span>
            </div>
            <div class="inbox-list">
                ${items.length === 0 ? `
                    <div class="inbox-empty">
                        <div style="font-size:48px">📬</div>
                        <div>No games received yet</div>
                        <div style="font-size:13px;color:var(--text-dim);margin-top:6px">Share games with friends to see them here</div>
                    </div>
                ` : items.map(item => `
                    <div class="inbox-item" data-link="${item.score !== undefined ? Messaging.shareLink({ name: item.name, key: item.key, score: 0 }) : ''}">
                        <div class="inbox-item-icon">🎮</div>
                        <div class="inbox-item-body">
                            <div class="inbox-item-title">${item.name || 'Unknown Game'}</div>
                            <div class="inbox-item-sub">From <strong>${item.from || 'friend'}</strong> · Score: ${item.score ?? '—'}</div>
                        </div>
                        <div class="inbox-item-time">${timeAgo(item.ts)}</div>
                    </div>
                `).join('')}
            </div>
        `;
        document.body.appendChild(view);
        requestAnimationFrame(() => view.classList.add('open'));

        view.querySelector('.inbox-back').addEventListener('click', () => {
            view.classList.remove('open');
            setTimeout(() => view.remove(), 300);
        });
    }
};

const Inbox = {
    showComposeWith(gameName, link, score) {
        const panel = document.createElement('div');
        panel.className = 'share-sheet open';
        panel.innerHTML = `
            <div class="share-backdrop"></div>
            <div class="share-panel">
                <div class="share-handle"></div>
                <h3 class="share-title">Send Game</h3>
                <div class="compose-game-preview">🎮 ${gameName} · Score: ${score}</div>
                <input class="compose-message" placeholder="Add a message... (optional)" maxlength="100" />
                <button class="compose-send">Send Link</button>
                <button class="share-cancel">Cancel</button>
            </div>
        `;
        document.body.appendChild(panel);

        const close = () => {
            panel.classList.remove('open');
            setTimeout(() => panel.remove(), 350);
        };
        panel.querySelector('.share-backdrop').addEventListener('click', close);
        panel.querySelector('.share-cancel').addEventListener('click', close);
        panel.querySelector('.compose-send').addEventListener('click', () => {
            const msg = panel.querySelector('.compose-message').value;
            const fullLink = msg ? `${link}&msg=${encodeURIComponent(msg)}` : link;
            navigator.clipboard.writeText(fullLink).then(() => {
                Toast.show('Link ready to paste! 💬', 'success');
            }).catch(() => {});
            close();
        });
    }
};

const Toast = {
    show(msg, type = 'info', duration = 2800) {
        const el = document.createElement('div');
        el.className = `toast toast-${type}`;
        el.textContent = msg;
        document.querySelector('.toast-container')?.appendChild(el);
        requestAnimationFrame(() => el.classList.add('visible'));
        setTimeout(() => {
            el.classList.remove('visible');
            setTimeout(() => el.remove(), 400);
        }, duration);
    }
};

function timeAgo(ts) {
    const diff = Date.now() - ts;
    if (diff < 60000) return 'just now';
    if (diff < 3600000) return Math.floor(diff / 60000) + 'm ago';
    if (diff < 86400000) return Math.floor(diff / 3600000) + 'h ago';
    return Math.floor(diff / 86400000) + 'd ago';
}
