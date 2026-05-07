const App = {
    feedEl: null,
    observer: null,
    adIntervals: new Map(),
    scrollLocked: false,

    init() {
        this.feedEl = document.getElementById('feed');
        SoundFX.init();
        Messaging.init();
        Feed.init();
        this.renderFeed(Feed.items);
        this.setupObserver();
        this.setupInfiniteScroll();
        this.setupNav();
        this.updateXPBar();
        this.updateInboxBadge();
        Analytics.track('app_loaded');
    },

    renderFeed(items) {
        items.forEach(item => {
            const card = item.type === 'ad'
                ? AdSystem.createAdCard()
                : Feed.createGameCard(item.factory);
            this.feedEl.appendChild(card);
            this.observer?.observe(card);
        });
    },

    setupObserver() {
        this.observer = new IntersectionObserver(entries => {
            entries.forEach(e => {
                if (e.isIntersecting) this.onVisible(e.target);
                else this.onHidden(e.target);
            });
        }, { threshold: 0.65 });

        this.feedEl.querySelectorAll('.feed-card').forEach(c => this.observer.observe(c));
    },

    onVisible(card) {
        if (card.dataset.type === 'game') {
            Analytics.track('game_viewed', { game: card.querySelector('.game-title')?.textContent });
        }
        if (card.dataset.type === 'ad' && !card.dataset.started) {
            card.dataset.started = 'true';
            // Soft scroll lock: prevent snapping past ad until countdown done
            this.feedEl.style.scrollSnapType = 'none';
            const iv = AdSystem.startCountdown(card, () => {
                this.feedEl.style.scrollSnapType = 'y mandatory';
            });
            this.adIntervals.set(card, iv);
        }
    },

    onHidden(card) {
        if (card._game) {
            card._game.stop();
        }
        if (card.dataset.type === 'ad') {
            const iv = this.adIntervals.get(card);
            if (iv) { clearInterval(iv); this.adIntervals.delete(card); }
            if (!card.querySelector('[style*="Free to scroll"]')) {
                Analytics.track('ad_skipped', { ad_id: card.dataset.adId });
            }
            // Re-enable snap if we leave ad without it completing
            this.feedEl.style.scrollSnapType = 'y mandatory';
        }
    },

    setupInfiniteScroll() {
        this.feedEl.addEventListener('scroll', () => {
            const { scrollTop, scrollHeight, clientHeight } = this.feedEl;
            if (scrollTop + clientHeight > scrollHeight - clientHeight * 1.5) {
                const newItems = Feed.loadMore();
                this.renderFeed(newItems);
            }
        }, { passive: true });
    },

    setupNav() {
        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const tab = btn.dataset.tab;
                document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');

                if (tab === 'create') {
                    SoundFX.pop();
                    AICreator.open();
                    // Don't mark create as "active" long-term — it's a modal trigger
                    setTimeout(() => {
                        btn.classList.remove('active');
                        document.querySelector('.nav-btn[data-tab="feed"]').classList.add('active');
                    }, 200);
                } else if (tab === 'inbox') {
                    SoundFX.tap();
                    Messaging.openInbox();
                    this.updateInboxBadge();
                }
            });
        });
    },

    updateXPBar() {
        const xp    = Store.getXP();
        const level = Store.getLevel();
        const xpForLevel  = level * level * 100;
        const xpPrev      = (level - 1) * (level - 1) * 100;
        const progress    = ((xp - xpPrev) / (xpForLevel - xpPrev)) * 100;

        const lvlEl  = document.querySelector('.xp-level');
        const barEl  = document.querySelector('.xp-fill');
        const xpEl   = document.querySelector('.xp-count');
        if (lvlEl)  lvlEl.textContent  = 'Lv ' + level;
        if (barEl)  barEl.style.width  = Math.min(100, progress) + '%';
        if (xpEl)   xpEl.textContent   = xp + ' XP';
    },

    updateInboxBadge() {
        const count = Store.getUnreadCount();
        const badge = document.querySelector('.inbox-badge');
        if (!badge) return;
        badge.textContent = count > 9 ? '9+' : count;
        badge.style.display = count > 0 ? 'flex' : 'none';
    }
};

document.addEventListener('DOMContentLoaded', () => App.init());
