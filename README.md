# Sketch Charades

A multiplayer draw-and-guess party game that runs in the browser on phones and PCs.
One player draws a secret word, everyone else sees blanks and races to guess it.

## Run it

```
python -m pip install -r requirements.txt   (first time only)
python server.py                            (or double-click run.bat)
```

The server prints two addresses:

- `http://localhost:8000` - open this on the computer running the server.
- `http://<your-ip>:8000` - open this on phones and other PCs on the same network.

Create a room, then share the invite link or the 4-letter room code.
Set a different port with the `PORT` environment variable.

## How it plays

- Each round, every player gets one turn to draw. The drawer picks one of three words.
- Guessers type in the chat box. Faster guesses score more; the drawer scores when people guess.
- Letters are revealed as hints while the clock runs down. Near-misses get a private "is close!" nudge.
- The host sets the draw time, number of rounds, word difficulty, word theme
  (everyday, semiconductor/electronics/engineering, or both) and the number of letter hints.
- Players pick a name and build an avatar; both can be changed in the lobby.
- If a phone locks or a page reloads, the player gets their seat back automatically.

## Files

| File | What it is |
| --- | --- |
| `server.py` | Game server: serves the web page and runs rooms over a WebSocket |
| `words.py` | Word lists by theme and difficulty - edit freely |
| `static/` | The web client (`index.html`, `style.css`, `app.js`) |
| `tests/smoke_test.py` | Plays a short game against a running server to check everything works |
