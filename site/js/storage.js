const Store = {
    _k: k => 'gf_' + k,

    get(key, fallback = null) {
        try {
            const v = localStorage.getItem(this._k(key));
            return v !== null ? JSON.parse(v) : fallback;
        } catch { return fallback; }
    },

    set(key, value) {
        try { localStorage.setItem(this._k(key), JSON.stringify(value)); } catch {}
    },

    // Returns true if this is a new record
    submitScore(gameKey, score) {
        const best = this.get('hs_' + gameKey, 0);
        if (score > best) {
            this.set('hs_' + gameKey, score);
            return true;
        }
        return false;
    },

    getBest(gameKey) { return this.get('hs_' + gameKey, 0); },

    // XP and levels
    addXP(amount) {
        const xp = this.get('xp', 0) + amount;
        this.set('xp', xp);
        return xp;
    },
    getXP()    { return this.get('xp', 0); },
    getLevel() { return Math.floor(Math.sqrt(this.getXP() / 100)) + 1; },

    // Streak
    checkStreak() {
        const today = new Date().toDateString();
        const last  = this.get('streak_day', '');
        const count = this.get('streak_count', 0);
        if (last === today) return count;
        const yesterday = new Date(Date.now() - 864e5).toDateString();
        const newCount  = last === yesterday ? count + 1 : 1;
        this.set('streak_day', today);
        this.set('streak_count', newCount);
        return newCount;
    },
    getStreak() { return this.get('streak_count', 0); },

    // Inbox (received shared games)
    addInboxItem(item) {
        const inbox = this.get('inbox', []);
        inbox.unshift({ ...item, id: Date.now(), read: false });
        this.set('inbox', inbox.slice(0, 50));
    },
    getInbox()   { return this.get('inbox', []); },
    markAllRead() {
        const inbox = this.get('inbox', []).map(i => ({ ...i, read: true }));
        this.set('inbox', inbox);
    },
    getUnreadCount() { return this.get('inbox', []).filter(i => !i.read).length; },

    // API key (for AI creator)
    getApiKey() { return this.get('anthropic_key', ''); },
    setApiKey(k) { this.set('anthropic_key', k); },

    // Player ID for sharing
    getPlayerId() {
        let id = this.get('player_id', '');
        if (!id) {
            id = Math.random().toString(36).slice(2, 8).toUpperCase();
            this.set('player_id', id);
        }
        return id;
    }
};
