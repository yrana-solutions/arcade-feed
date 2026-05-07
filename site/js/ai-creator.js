const AICreator = {
    proxyUrl: 'http://localhost:8889/generate',

    SYSTEM_PROMPT: `You are an expert HTML5 mini game and interactive art developer. Generate a complete, fun, self-contained mini game or art experience.

STRICT RULES:
- Return ONLY a valid complete HTML document — no markdown, no explanation, start with <!DOCTYPE html>
- Mobile-first: support touchstart, touchend, touchmove AND mouse events
- Dark theme: body background #0a0a0f, accent #7c5cfc, text #f0f0f5, success #4ade80, danger #f87171, warning #fbbf24
- Font: system-ui, -apple-system, sans-serif
- Three states: IDLE (show title + tap/click to start), PLAYING, GAME_OVER (score + play again button)
- On game start: window.parent.postMessage({type:'gameStarted'}, '*')
- On game end:   window.parent.postMessage({type:'gameOver', score: NUMBER, title: STRING}, '*')
- Use requestAnimationFrame for animation loops, clean up with cancelAnimationFrame on game over
- Clear ALL setInterval/setTimeout on game over
- No external libraries, no imports
- Game must be immediately understandable and fun — player knows what to do in 2 seconds
- Total code under 280 lines
- Center all UI, use border-radius generously, bright colors, modern look
- Make it genuinely addictive with clear feedback (visual/score changes) on every action
- Kid and teen friendly: no violence, no gore, no adult content
- Use large tap targets (minimum 48px) for younger players
- Add satisfying visual feedback: particles, screen shake, color flashes on score events
- Show a high score or personal best if achievable`,

    open() {
        const existing = document.querySelector('.create-sheet');
        if (existing) { existing.classList.toggle('open'); return; }

        const sheet = document.createElement('div');
        sheet.className = 'create-sheet';
        sheet.innerHTML = `
            <div class="create-backdrop"></div>
            <div class="create-panel">
                <div class="create-handle"></div>
                <div class="create-header">
                    <span class="create-title">✨ AI Game Creator</span>
                    <button class="create-settings-btn" title="API Key Settings">⚙</button>
                </div>

                <div class="create-key-notice" style="display:none">
                    <div class="key-notice-text">Paste your <a href="https://console.anthropic.com/account/keys" target="_blank" style="color:#a78bfa">Anthropic API key</a> to generate games.</div>
                    <input class="key-input" type="password" placeholder="sk-ant-..." />
                    <button class="key-save-btn">Save Key</button>
                </div>

                <div class="create-form">
                    <div class="prompt-examples">
                        <span class="prompt-chip" data-prompt="snake game where you grow longer by eating glowing dots, gets faster over time">🐍 Snake</span>
                        <span class="prompt-chip" data-prompt="brick breaker game with a bouncing ball and colorful blocks to destroy">🧱 Breakout</span>
                        <span class="prompt-chip" data-prompt="whack a mole with cute animal emojis popping out of holes randomly">🔨 Whack-a-Mole</span>
                        <span class="prompt-chip" data-prompt="flappy bird style game where you tap to fly through gaps between pipes">🐦 Flappy Bird</span>
                        <span class="prompt-chip" data-prompt="2048 number sliding tile puzzle game">🔢 2048</span>
                        <span class="prompt-chip" data-prompt="space shooter where you move left and right and shoot incoming enemies">🚀 Space Shooter</span>
                        <span class="prompt-chip" data-prompt="memory card matching game with emoji pairs, flip two at a time">🃏 Memory Match</span>
                        <span class="prompt-chip" data-prompt="endless runner where you jump over obstacles coming from the right">🏃 Endless Runner</span>
                        <span class="prompt-chip" data-prompt="pixel art drawing canvas where you can paint with different colors">🎨 Pixel Art</span>
                        <span class="prompt-chip" data-prompt="bubble shooter game where you aim and launch colored bubbles to match 3 or more">🫧 Bubble Shooter</span>
                        <span class="prompt-chip" data-prompt="reaction time tester — tap the screen the instant the color changes">⚡ Reaction Test</span>
                        <span class="prompt-chip" data-prompt="generative fireworks art that explodes in colorful patterns when you tap">🎆 Fireworks Art</span>
                    </div>
                    <textarea class="create-prompt" placeholder="Describe your game... e.g. 'a fast-paced math quiz where you tap the correct answer'" rows="3" maxlength="400"></textarea>
                    <div class="prompt-chars"><span class="char-count">0</span>/400</div>
                    <button class="create-generate-btn">
                        <span class="btn-label">Generate Game ✨</span>
                        <span class="btn-spinner" style="display:none">Generating...</span>
                    </button>
                    <div class="create-error" style="display:none"></div>
                </div>
            </div>
        `;
        document.body.appendChild(sheet);
        requestAnimationFrame(() => sheet.classList.add('open'));

        this._bindEvents(sheet);
    },

    _bindEvents(sheet) {
        const close = () => {
            sheet.classList.remove('open');
            setTimeout(() => sheet.remove(), 350);
        };

        sheet.querySelector('.create-backdrop').addEventListener('click', close);

        // API key section
        const keyNotice  = sheet.querySelector('.create-key-notice');
        const settingsBtn = sheet.querySelector('.create-settings-btn');
        settingsBtn.addEventListener('click', () => {
            keyNotice.style.display = keyNotice.style.display === 'none' ? 'flex' : 'none';
        });
        if (!Store.getApiKey()) {
            keyNotice.style.display = 'flex';
        }
        const keyInput = sheet.querySelector('.key-input');
        keyInput.value = Store.getApiKey();
        sheet.querySelector('.key-save-btn').addEventListener('click', () => {
            Store.setApiKey(keyInput.value.trim());
            Toast.show('API key saved locally 🔑', 'success');
            keyNotice.style.display = 'none';
        });

        // Prompt chips
        const textarea = sheet.querySelector('.create-prompt');
        const charCount = sheet.querySelector('.char-count');
        sheet.querySelectorAll('.prompt-chip').forEach(chip => {
            chip.addEventListener('click', () => {
                textarea.value = chip.dataset.prompt;
                charCount.textContent = textarea.value.length;
                sheet.querySelectorAll('.prompt-chip').forEach(c => c.classList.remove('active'));
                chip.classList.add('active');
            });
        });
        textarea.addEventListener('input', () => {
            charCount.textContent = textarea.value.length;
        });

        // Generate
        sheet.querySelector('.create-generate-btn').addEventListener('click', () => {
            this._generate(sheet, textarea.value.trim());
        });
    },

    async _generate(sheet, prompt) {
        if (!prompt) { Toast.show('Enter a game description first', 'info'); return; }
        const key = Store.getApiKey();
        if (!key) { Toast.show('Add your Anthropic API key first ⚙', 'info'); return; }

        const btn    = sheet.querySelector('.create-generate-btn');
        const label  = sheet.querySelector('.btn-label');
        const spin   = sheet.querySelector('.btn-spinner');
        const errEl  = sheet.querySelector('.create-error');

        btn.disabled = true;
        label.style.display = 'none';
        spin.style.display  = 'inline';
        errEl.style.display = 'none';

        Analytics.track('ai_game_generate_started', { prompt_length: prompt.length });

        try {
            const res = await fetch(this.proxyUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ prompt, api_key: key })
            });

            if (!res.ok) {
                const txt = await res.text();
                throw new Error(txt.includes('invalid_api_key') ? 'Invalid API key. Check your key and try again.' : `Server error: ${res.status}`);
            }

            const data   = await res.json();
            const html   = data.content?.[0]?.text || '';
            if (!html.includes('<!DOCTYPE') && !html.includes('<html')) {
                throw new Error('AI returned unexpected content. Try a different prompt.');
            }

            // Close sheet and inject into feed
            sheet.classList.remove('open');
            setTimeout(() => sheet.remove(), 350);

            const card = Feed.createAIGameCard(prompt, html);
            const feedEl = document.getElementById('feed');
            feedEl.prepend(card);
            App.observer?.observe(card);
            feedEl.scrollTo({ top: 0, behavior: 'smooth' });
            Toast.show('Your game is ready! ✨', 'success');
            Analytics.track('ai_game_generate_success', { prompt_length: prompt.length });

        } catch (err) {
            errEl.textContent = err.message;
            errEl.style.display = 'block';
            Analytics.track('ai_game_generate_error', { error: err.message });
        } finally {
            btn.disabled = false;
            label.style.display = 'inline';
            spin.style.display  = 'none';
        }
    }
};
