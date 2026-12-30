# Sketch Charades

A multiplayer draw-and-guess party game that runs in the browser on phones and PCs.
One player draws a secret word, everyone else sees blanks and races to guess it.

## Play it

**https://sketch-charades-emmj.onrender.com**

Create a room, then share the invite link or the 4-letter room code.
The server sleeps when nobody is playing, so the first visit can take about a minute to load.

## How it plays

- Each round, every player gets one turn to draw, in a random order. The drawer picks one of three words.
- Guessers type in the chat box. Faster guesses score more; the drawer scores when people guess.
- Letters are revealed as hints while the clock runs down. Near-misses get a private "is close!" nudge.
- The host sets the draw time, number of rounds, word difficulty, word theme
  (everyday, semiconductor/electronics/engineering, or both) and the number of letter hints.
- Players pick a name and an avatar: build a face, or choose a ready-made character
  (cartoon artists and historical figures, and anime-style heroes). Both can be changed in the lobby.
- Every avatar can carry a weapon (pie, snowballs, ray blaster, banana...). Tap another player
  in the lobby or during the game to use it on them. It is just for fun and does not affect the score.
- If a phone locks or a page reloads, the player gets their seat back automatically.

## Files

| File | What it is |
| --- | --- |
| `server.py` | Game server: serves the web page and runs rooms over a WebSocket |
| `words.py` | Word lists by theme and difficulty - edit freely |
| `static/` | The web client (`index.html`, `style.css`, `app.js`) |
| `tests/smoke_test.py` | Plays a short game against a running server to check everything works |

## Updating the live game

The game is deployed by Render from the `main` branch of this repository: push a commit and it redeploys.
It runs with `pip install -r requirements.txt` and `python server.py`, listening on the port in the
`PORT` environment variable.
