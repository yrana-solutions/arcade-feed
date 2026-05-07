#!/usr/bin/env python3
"""
Anthropic API proxy — runs alongside the static file server.
The browser can't call Anthropic directly (CORS), so we proxy through here.

Usage:
    python3 proxy.py

Runs on http://localhost:8889
"""

import json
import urllib.request
import urllib.error
from http.server import HTTPServer, BaseHTTPRequestHandler

SYSTEM_PROMPT = """You are an expert HTML5 mini game and interactive art developer. Generate a complete, fun, self-contained mini game or art experience.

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
- Show a high score or personal best if achievable"""


class ProxyHandler(BaseHTTPRequestHandler):
    def do_OPTIONS(self):
        self.send_response(200)
        self._cors()
        self.end_headers()

    def do_POST(self):
        if self.path != '/generate':
            self.send_response(404)
            self.end_headers()
            return

        try:
            length = int(self.headers.get('Content-Length', 0))
            body   = json.loads(self.rfile.read(length))
        except Exception:
            self.send_response(400)
            self._cors()
            self.end_headers()
            self.wfile.write(b'Bad request')
            return

        api_key = body.get('api_key', '').strip()
        prompt  = body.get('prompt', '').strip()

        if not api_key or not prompt:
            self.send_response(400)
            self._cors()
            self.end_headers()
            self.wfile.write(b'Missing api_key or prompt')
            return

        payload = json.dumps({
            'model': 'claude-haiku-4-5-20251001',
            'max_tokens': 4096,
            'system': SYSTEM_PROMPT,
            'messages': [{'role': 'user', 'content': f'Create a mini game: {prompt}'}]
        }).encode()

        req = urllib.request.Request(
            'https://api.anthropic.com/v1/messages',
            data=payload,
            headers={
                'Content-Type': 'application/json',
                'x-api-key': api_key,
                'anthropic-version': '2023-06-01'
            }
        )

        try:
            with urllib.request.urlopen(req, timeout=45) as resp:
                result = resp.read()
            self.send_response(200)
            self._cors()
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(result)
        except urllib.error.HTTPError as e:
            error_body = e.read().decode('utf-8', errors='replace')
            self.send_response(e.code)
            self._cors()
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(error_body.encode())
        except Exception as e:
            self.send_response(500)
            self._cors()
            self.end_headers()
            self.wfile.write(str(e).encode())

    def _cors(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')

    def log_message(self, fmt, *args):
        pass  # suppress default logs


if __name__ == '__main__':
    server = HTTPServer(('localhost', 8889), ProxyHandler)
    print('Proxy running on http://localhost:8889')
    print('Ctrl+C to stop.')
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print('\nProxy stopped.')
