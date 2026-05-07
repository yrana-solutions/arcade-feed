const AdSystem = {
    countdownSeconds: 5,

    templates: [
        { advertiser: 'HyperGear',   headline: 'Level up your setup',       desc: 'Premium peripherals that actually feel good.',    cta: 'Shop Now',          emoji: '🎧' },
        { advertiser: 'MindFuel',    headline: 'Focus beats grind',          desc: 'Nootropics for gamers. No jitters, just clarity.', cta: 'Try Free',          emoji: '⚡' },
        { advertiser: 'PixelVault',  headline: 'Indie games with taste',     desc: 'Hand-picked titles the algorithm ignores.',        cta: 'Browse Games',      emoji: '🕹' },
        { advertiser: 'LightSpeed',  headline: 'Internet so fast it hurts',  desc: 'Fiber from $35/mo. No contracts.',                 cta: 'Check Availability',emoji: '🚀' },
        { advertiser: 'TokyoBites',  headline: 'Snacks that hit different',  desc: 'Japanese candy box delivered monthly.',            cta: 'Subscribe',         emoji: '🍡' },
        { advertiser: 'ArcadePass',  headline: '500+ games. One sub.',       desc: 'Play everything. Cancel anytime.',                 cta: 'Start Free Trial',  emoji: '🎮' },
    ],

    createAdCard() {
        const ad  = this.templates[Math.floor(Math.random() * this.templates.length)];
        const id  = 'ad_' + Date.now();
        const card = document.createElement('div');
        card.className   = 'feed-card ad-card';
        card.dataset.type = 'ad';
        card.dataset.adId = id;

        card.innerHTML = `
            <div class="card-header">
                <div class="game-info">
                    <div class="game-title">${ad.advertiser}</div>
                    <div class="game-creator">Promoted Content</div>
                </div>
                <div class="ad-badge">
                    <svg width="9" height="9" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 15v-2h2v2h-2zm0-4V7h2v6h-2z"/>
                    </svg>
                    Sponsored
                </div>
            </div>

            <div class="ad-content">
                <div class="ad-emoji">${ad.emoji}</div>
                <div class="ad-headline">${ad.headline}</div>
                <div class="ad-desc">${ad.desc}</div>
                <button class="ad-cta">${ad.cta} →</button>
            </div>

            <div class="ad-footer">
                <div class="ad-skip-msg">Scroll freely in <span class="skip-secs">${this.countdownSeconds}</span>s</div>
                <svg class="ad-ring" viewBox="0 0 36 36" width="36" height="36">
                    <circle cx="18" cy="18" r="15" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="3"/>
                    <circle class="ad-ring-progress" cx="18" cy="18" r="15" fill="none"
                        stroke="#fbbf24" stroke-width="3" stroke-linecap="round"
                        stroke-dasharray="94.2" stroke-dashoffset="0"
                        transform="rotate(-90 18 18)"/>
                </svg>
            </div>
        `;
        return card;
    },

    startCountdown(card, onDone) {
        const total  = this.countdownSeconds;
        const secsEl = card.querySelector('.skip-secs');
        const ring   = card.querySelector('.ad-ring-progress');
        const circ   = 94.2;
        let remaining = total;
        Analytics.track('ad_viewed', { ad_id: card.dataset.adId });

        const iv = setInterval(() => {
            remaining--;
            if (secsEl) secsEl.textContent = Math.max(0, remaining);
            if (ring) ring.style.strokeDashoffset = ((total - remaining) / total) * circ;
            if (remaining <= 0) {
                clearInterval(iv);
                const footer = card.querySelector('.ad-footer');
                if (footer) {
                    footer.innerHTML = `<span style="color:var(--success);font-size:12px;font-weight:600">✓ Free to scroll</span>`;
                }
                Analytics.track('ad_scroll_available', { ad_id: card.dataset.adId });
                onDone?.();
            }
        }, 1000);
        return iv;
    }
};
