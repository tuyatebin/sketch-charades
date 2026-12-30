"""Sketch Charades - a multiplayer draw-and-guess party game.

One process serves both the web client (plain HTTP) and the game protocol
(WebSocket at /ws) on the same port.

Run:   python server.py
Then open the printed address in a browser on any phone or PC on the network.
"""

import asyncio
import json
import logging
import mimetypes
import os
import random
import re
import secrets
import traceback
from http import HTTPStatus
from pathlib import Path

from websockets.asyncio.server import broadcast, serve
from websockets.datastructures import Headers
from websockets.exceptions import ConnectionClosed
from websockets.http11 import Response

from words import WORDS

PORT = int(os.environ.get("PORT", "8000"))
STATIC_DIR = Path(__file__).parent / "static"

MAX_ROOMS = 200
MAX_PLAYERS = 12
PICK_TIME = 15          # seconds the drawer has to choose a word
REVEAL_TIME = 6         # seconds the word/score reveal stays on screen
REMOVE_GRACE = 25       # seconds a disconnected player keeps their seat
TURN_GRACE = 8          # seconds a disconnected drawer keeps their turn
HIT_COOLDOWN = 0.6      # seconds between two uses of a player's weapon
MAX_TURN_POINTS = 400_000
CANVAS_W, CANVAS_H = 800, 600

DIFFICULTIES = ("easy", "medium", "hard", "mixed")
CATEGORIES = ("general", "engineering", "both")
DEFAULT_SETTINGS = {
    "drawTime": 80,
    "rounds": 3,
    "difficulty": "mixed",
    "category": "general",
    "hints": 2,
}

COLOR_RE = re.compile(r"^#[0-9a-f]{6}$")
ROOM_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ"  # no I or O, easier to read aloud

ROOMS = {}
BACKGROUND = set()  # keeps references to fire-and-forget tasks


def spawn(coro):
    task = asyncio.create_task(coro)
    BACKGROUND.add(task)
    task.add_done_callback(BACKGROUND.discard)
    return task


def now():
    return asyncio.get_running_loop().time()


# ---------------------------------------------------------------- validation

def clean_name(value):
    name = " ".join(str(value or "").split())[:16]
    return name or "Player"


def clean_avatar(value):
    avatar = {}
    src = value if isinstance(value, dict) else {}
    for part in ("color", "eyes", "mouth", "acc", "char", "weapon"):
        v = src.get(part)
        avatar[part] = v % 32 if type(v) is int else 0
    return avatar


def clean_settings(current, incoming):
    s = dict(current)
    if not isinstance(incoming, dict):
        return s
    for key, lo, hi in (("drawTime", 20, 300), ("rounds", 1, 10), ("hints", 0, 3)):
        v = incoming.get(key)
        if type(v) is int:
            s[key] = max(lo, min(hi, v))
    if incoming.get("difficulty") in DIFFICULTIES:
        s["difficulty"] = incoming["difficulty"]
    if incoming.get("category") in CATEGORIES:
        s["category"] = incoming["category"]
    return s


def normalize(text):
    """Lowercase and keep only letters/digits so 'Op-Amp' matches 'op amp'."""
    return "".join(ch for ch in text.lower() if ch.isalnum())


def edit_distance(a, b):
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        row = [i]
        for j, cb in enumerate(b, 1):
            row.append(min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (ca != cb)))
        prev = row
    return prev[-1]


def is_close(guess, word):
    if len(word) < 4 or abs(len(guess) - len(word)) > 2:
        return False
    return edit_distance(guess, word) <= (1 if len(word) < 8 else 2)


# -------------------------------------------------------------------- models

class Player:
    def __init__(self, name, avatar):
        self.id = secrets.token_hex(4)
        self.token = secrets.token_urlsafe(16)
        self.name = name
        self.avatar = avatar
        self.ws = None
        self.online = False
        self.offline_since = 0.0
        self.last_hit = 0.0
        self.score = 0
        self.guessed = False
        self.gain = 0

    def present(self):
        """Online, or dropped so recently that they will probably be back."""
        return self.online or now() - self.offline_since < TURN_GRACE

    def public(self):
        return {
            "id": self.id,
            "name": self.name,
            "avatar": self.avatar,
            "score": self.score,
            "guessed": self.guessed,
            "online": self.online,
        }


class Room:
    def __init__(self, code):
        self.code = code
        self.players = {}  # id -> Player, in join order
        self.host_id = None
        self.settings = dict(DEFAULT_SETTINGS)
        self.phase = "lobby"  # lobby | choosing | drawing | turnEnd | gameOver
        self.round = 0
        self.queue = []
        self.drawer_id = None
        self.word = None
        self.choices = []
        self.revealed = set()
        self.result = None
        self.strokes = []
        self.npoints = 0
        self.used_words = set()
        self.deadline = 0.0
        self.total = 0
        self.task = None
        self.wake = asyncio.Event()

    # ------------------------------------------------------------ messaging

    def send(self, player, msg):
        if player.ws is not None:
            broadcast([player.ws], json.dumps(msg))

    def send_all(self, msg, skip=None, only=None):
        targets = [
            p.ws for p in self.players.values()
            if p.ws is not None and p is not skip and (only is None or only(p))
        ]
        if targets:
            broadcast(targets, json.dumps(msg))

    def system(self, text, kind="sys"):
        self.send_all({"t": "chat", "kind": kind, "text": text})

    def sync(self):
        """Send every player their own view of the room."""
        for p in self.players.values():
            self.send(p, self.state_for(p))

    def state_for(self, me):
        st = {
            "t": "state",
            "room": self.code,
            "you": me.id,
            "hostId": self.host_id,
            "phase": self.phase,
            "settings": self.settings,
            "players": [p.public() for p in self.players.values()],
            "round": self.round,
            "drawerId": self.drawer_id,
            "timeLeft": max(0, int((self.deadline - now()) * 1000)),
            "timeTotal": self.total * 1000,
        }
        if self.phase == "choosing" and me.id == self.drawer_id:
            st["choices"] = self.choices
        elif self.phase == "drawing":
            knows = me.id == self.drawer_id or me.guessed
            st["hint"] = self.word if knows else self.masked_word()
        elif self.phase == "turnEnd":
            st["result"] = self.result
        return st

    def masked_word(self):
        return "".join(
            "_" if ch.isalnum() and i not in self.revealed else ch
            for i, ch in enumerate(self.word)
        )

    # ----------------------------------------------------------- membership

    def add(self, player, ws):
        player.ws = ws
        player.online = True
        self.players[player.id] = player
        if self.host_id is None:
            self.host_id = player.id
        if self.phase not in ("lobby", "gameOver"):
            self.queue.append(player.id)  # gets a turn later this round

    def reattach(self, player, ws):
        old = player.ws
        player.ws = ws
        player.online = True
        if old is not None and old is not ws:
            spawn(old.close())

    def on_disconnect(self, player):
        player.ws = None
        player.online = False
        player.offline_since = now()
        loop = asyncio.get_running_loop()
        loop.call_later(TURN_GRACE + 0.1, self.wake.set)
        loop.call_later(REMOVE_GRACE, self.expire, player)
        self.wake.set()
        self.sync()

    def expire(self, player):
        gone_for = now() - player.offline_since
        if self.players.get(player.id) is player and not player.online \
                and gone_for >= REMOVE_GRACE - 0.5:
            self.remove(player)

    def remove(self, player):
        if self.players.pop(player.id, None) is None:
            return
        if not self.players:
            self.close()
            return
        if self.host_id == player.id:
            online = [p for p in self.players.values() if p.online]
            self.host_id = (online or list(self.players.values()))[0].id
        self.system(f"{player.name} left")
        self.wake.set()
        self.sync()

    def close(self):
        if self.task is not None:
            self.task.cancel()
        ROOMS.pop(self.code, None)

    # ------------------------------------------------------- client messages

    def handle(self, p, msg):
        t = msg.get("t")
        is_host = p.id == self.host_id
        is_drawer = p.id == self.drawer_id

        if t == "chat":
            self.on_chat(p, msg.get("text"))
        elif t == "draw":
            if is_drawer and self.phase == "drawing":
                self.on_draw(p, msg)
        elif t == "fill":
            if is_drawer and self.phase == "drawing":
                self.on_fill(p, msg)
        elif t == "undo":
            if is_drawer and self.phase == "drawing" and self.strokes:
                self.strokes.pop()
                self.send_all({"t": "strokes", "strokes": self.strokes}, skip=p)
        elif t == "clear":
            if is_drawer and self.phase == "drawing":
                self.strokes = []
                self.send_all({"t": "clear"}, skip=p)
        elif t == "pick":
            i = msg.get("i")
            if is_drawer and self.phase == "choosing" and self.word is None \
                    and type(i) is int and 0 <= i < len(self.choices):
                self.word = self.choices[i]
                self.wake.set()
        elif t == "profile":
            p.name = clean_name(msg.get("name"))
            p.avatar = clean_avatar(msg.get("avatar"))
            self.sync()
        elif t == "hit":
            self.on_hit(p, msg.get("to"))
        elif t == "settings":
            if is_host and self.phase == "lobby":
                self.settings = clean_settings(self.settings, msg.get("settings"))
                self.sync()
        elif t == "start":
            if is_host and self.phase == "lobby" and (self.task is None or self.task.done()):
                if sum(pl.online for pl in self.players.values()) < 2:
                    self.send(p, {"t": "error", "msg": "You need at least 2 players to start."})
                else:
                    self.task = spawn(self.run_game())
        elif t == "again":
            if is_host and self.phase == "gameOver":
                self.phase = "lobby"
                self.sync()
        elif t == "leave":
            self.send(p, {"t": "left"})
            p.ws = None
            p.online = False
            self.remove(p)

    def on_chat(self, p, text):
        text = " ".join(str(text or "").split())[:100]
        if not text:
            return
        msg = {"t": "chat", "name": p.name, "text": text}
        if self.phase != "drawing":
            self.send_all(msg)
            return

        if p.id == self.drawer_id or p.guessed:
            # People who know the word can only talk to each other.
            msg["kind"] = "hidden"
            self.send_all(msg, only=lambda q: q.id == self.drawer_id or q.guessed)
            return

        guess, word = normalize(text), normalize(self.word)
        if guess == word:
            left = max(0.0, self.deadline - now())
            p.guessed = True
            p.gain = 100 + round(400 * left / self.total)
            p.score += p.gain
            self.system(f"{p.name} guessed the word!", kind="correct")
            self.sync()
            self.wake.set()
            return

        self.send_all(msg)
        if is_close(guess, word):
            self.send(p, {"t": "chat", "kind": "close", "text": f"'{text}' is close!"})

    def on_hit(self, p, target_id):
        """A player uses their weapon on someone. Purely for show: everyone sees it."""
        target = self.players.get(target_id) if isinstance(target_id, str) else None
        if target is None or target is p or not target.online or not p.avatar["weapon"]:
            return
        if now() - p.last_hit < HIT_COOLDOWN:
            return
        p.last_hit = now()
        self.send_all({"t": "hit", "from": p.id, "to": target.id, "w": p.avatar["weapon"]})

    def on_draw(self, p, msg):
        sid, color, width, pts = msg.get("id"), msg.get("c"), msg.get("w"), msg.get("p")
        if type(sid) is not int or type(width) is not int or not isinstance(pts, list):
            return
        if not isinstance(color, str) or not COLOR_RE.match(color):
            return
        if not 2 <= len(pts) <= 1000 or len(pts) % 2 or any(type(v) is not int for v in pts):
            return
        if self.npoints + len(pts) > MAX_TURN_POINTS:
            return
        self.npoints += len(pts)
        pts = [max(-100, min(1000, v)) for v in pts]
        width = max(1, min(80, width))
        last = self.strokes[-1] if self.strokes else None
        if last is not None and last.get("id") == sid:
            last["p"].extend(pts)
        else:
            self.strokes.append({"id": sid, "c": color, "w": width, "p": list(pts)})
        self.send_all({"t": "draw", "id": sid, "c": color, "w": width, "p": pts}, skip=p)

    def on_fill(self, p, msg):
        x, y, color = msg.get("x"), msg.get("y"), msg.get("c")
        if type(x) is not int or type(y) is not int:
            return
        if not (0 <= x < CANVAS_W and 0 <= y < CANVAS_H):
            return
        if not isinstance(color, str) or not COLOR_RE.match(color):
            return
        if len(self.strokes) >= 5000:
            return
        op = {"k": "f", "x": x, "y": y, "c": color}
        self.strokes.append(op)
        self.send_all({"t": "fill", **op}, skip=p)

    # ------------------------------------------------------------ game loop

    def present_count(self):
        return sum(p.present() for p in self.players.values())

    def drawer_present(self):
        drawer = self.players.get(self.drawer_id)
        return drawer is not None and drawer.present()

    def all_guessed(self):
        guessers = [p for p in self.players.values() if p.online and p.id != self.drawer_id]
        return bool(guessers) and all(p.guessed for p in guessers)

    def set_timer(self, seconds):
        self.total = seconds
        self.deadline = now() + seconds

    async def wait_until(self, condition, deadline):
        """Sleep until `condition()` is true or the deadline passes."""
        while not condition():
            timeout = deadline - now()
            if timeout <= 0:
                return
            self.wake.clear()
            try:
                await asyncio.wait_for(self.wake.wait(), timeout)
            except asyncio.TimeoutError:
                return

    def word_pool(self):
        cats = ("general", "engineering") if self.settings["category"] == "both" \
            else (self.settings["category"],)
        diffs = ("easy", "medium", "hard") if self.settings["difficulty"] == "mixed" \
            else (self.settings["difficulty"],)
        return {w for c in cats for d in diffs for w in WORDS[c][d]}

    def pick_choices(self, count=3):
        pool = self.word_pool()
        fresh = pool - self.used_words
        if len(fresh) < count:
            self.used_words -= pool
            fresh = pool
        return random.sample(sorted(fresh), count)

    async def run_game(self):
        try:
            self.used_words.clear()
            for p in self.players.values():
                p.score = 0
            order = list(self.players)
            random.shuffle(order)  # a random player draws first; the order repeats each round
            for rnd in range(1, self.settings["rounds"] + 1):
                self.round = rnd
                order += [pid for pid in self.players if pid not in order]  # joined mid-game
                self.queue = [pid for pid in order if pid in self.players]
                while self.queue and self.present_count() >= 2:
                    drawer = self.players.get(self.queue.pop(0))
                    if drawer is not None and drawer.online:
                        await self.play_turn(drawer)
                if self.present_count() < 2:
                    self.system("Not enough players to keep going.")
                    break
            self.phase = "gameOver"
        except asyncio.CancelledError:
            raise
        except Exception:
            traceback.print_exc()
            self.system("Something went wrong - back to the lobby.")
            self.phase = "lobby"
        self.drawer_id = None
        self.word = None
        for p in self.players.values():
            p.guessed = False
        self.sync()

    async def play_turn(self, drawer):
        self.drawer_id = drawer.id
        self.word = None
        self.result = None
        self.revealed = set()
        self.strokes = []
        self.npoints = 0
        for p in self.players.values():
            p.guessed = False
            p.gain = 0

        # 1. The drawer chooses one of three words.
        self.choices = self.pick_choices()
        self.phase = "choosing"
        self.set_timer(PICK_TIME)
        self.send_all({"t": "clear"})
        self.sync()
        await self.wait_until(
            lambda: self.word is not None or not self.drawer_present(), self.deadline)
        if not self.drawer_present():
            self.system(f"{drawer.name} left, skipping their turn.")
            return
        if self.word is None:
            self.word = random.choice(self.choices)
        self.used_words.add(self.word)

        # 2. Drawing and guessing, with letters revealed along the way.
        draw_time = self.settings["drawTime"]
        self.phase = "drawing"
        self.set_timer(draw_time)
        start = now()
        letters = [i for i, ch in enumerate(self.word) if ch.isalnum()]
        random.shuffle(letters)
        n_hints = min(self.settings["hints"], len(letters) // 2)
        hint_times = [start + draw_time * (k + 1) / (n_hints + 1) for k in range(n_hints)]
        self.system(f"{drawer.name} is drawing now!")
        self.sync()

        def turn_over():
            return self.all_guessed() or not self.drawer_present() or self.present_count() < 2

        while True:
            await self.wait_until(turn_over, min([self.deadline] + hint_times))
            if turn_over() or now() >= self.deadline:
                break
            if hint_times and now() >= hint_times[0]:
                hint_times.pop(0)
                self.revealed.add(letters.pop())
                self.sync()

        # 3. Reveal the word and hand out points.
        if self.all_guessed():
            reason = "all"
        elif not self.drawer_present():
            reason = "left"
        else:
            reason = "time"
        # The drawer earns half of what the average guesser made, so a clear
        # drawing pays off but guessing fast is still worth more.
        others = [p for p in self.players.values() if p.id != drawer.id]
        if others and drawer.id in self.players:
            drawer.gain = round(sum(p.gain for p in others) / len(others) / 2)
            drawer.score += drawer.gain
        self.result = {
            "word": self.word,
            "reason": reason,
            "gains": {p.id: p.gain for p in self.players.values()},
        }
        self.phase = "turnEnd"
        self.set_timer(REVEAL_TIME)
        self.system(f"The word was '{self.word}'.")
        self.sync()
        await asyncio.sleep(REVEAL_TIME)


# ---------------------------------------------------------------- networking

def new_room_code():
    while True:
        code = "".join(random.choices(ROOM_ALPHABET, k=4))
        if code not in ROOMS:
            return code


def join(ws, msg):
    """Handle the first message on a connection. Returns (room, player) or None."""
    def refuse(code, text):
        broadcast([ws], json.dumps({"t": "error", "code": code, "msg": text}))

    code = str(msg.get("room") or "").strip().upper()
    if code:
        room = ROOMS.get(code)
        if room is None:
            return refuse("noroom", f"Room {code[:8]} was not found. Check the code and try again.")
    elif len(ROOMS) >= MAX_ROOMS:
        return refuse("busy", "The server is full right now. Try again later.")
    else:
        room = Room(new_room_code())
        ROOMS[room.code] = room

    token = msg.get("token")
    player = None
    if isinstance(token, str):
        player = next((p for p in room.players.values()
                       if secrets.compare_digest(p.token, token)), None)
    is_new = player is None
    if not is_new:
        room.reattach(player, ws)
    elif len(room.players) >= MAX_PLAYERS:
        return refuse("full", "That room is full.")
    else:
        player = Player(clean_name(msg.get("name")), clean_avatar(msg.get("avatar")))
        room.add(player, ws)

    room.send(player, {"t": "joined", "you": player.id, "token": player.token, "room": room.code})
    if is_new:
        room.system(f"{player.name} joined")
    room.sync()
    if room.strokes:
        room.send(player, {"t": "strokes", "strokes": room.strokes})
    return room, player


async def handler(ws):
    room = player = None
    try:
        async for raw in ws:
            try:
                msg = json.loads(raw)
            except (ValueError, TypeError):
                continue
            if not isinstance(msg, dict):
                continue
            if player is None:
                if msg.get("t") == "join":
                    joined = join(ws, msg)
                    if joined is None:
                        return
                    room, player = joined
            elif player.ws is not ws:
                return  # this seat was taken over by a newer connection
            else:
                room.handle(player, msg)
    except ConnectionClosed:
        pass
    finally:
        if player is not None and player.ws is ws:
            room.on_disconnect(player)


def process_request(connection, request):
    """Serve the static client for plain HTTP requests; let /ws upgrade."""
    path = request.path.split("?", 1)[0]
    if request.headers.get("Upgrade", "").lower() == "websocket":
        if path == "/ws":
            return None
        return connection.respond(HTTPStatus.NOT_FOUND, "Not found\n")

    name = "index.html" if path == "/" else path.lstrip("/")
    # Only files that sit directly in the static folder can be served.
    allowed = {f.name: f for f in STATIC_DIR.iterdir() if f.is_file()}
    file = allowed.get(name)
    if file is None:
        return connection.respond(HTTPStatus.NOT_FOUND, "Not found\n")
    body = file.read_bytes()
    ctype = mimetypes.guess_type(file.name)[0] or "application/octet-stream"
    if ctype.startswith("text/") or ctype.endswith("javascript"):
        ctype += "; charset=utf-8"
    headers = Headers({
        "Content-Type": ctype,
        "Content-Length": str(len(body)),
        "Cache-Control": "no-cache",
        "Connection": "close",
    })
    return Response(200, "OK", headers, body)


async def main():
    # Browsers open spare connections that never send a request; don't log those.
    logging.getLogger("websockets.server").setLevel(logging.CRITICAL)
    mimetypes.add_type("text/javascript", ".js")

    async with serve(handler, None, PORT, process_request=process_request,
                     max_size=1 << 16, ping_interval=20, ping_timeout=20) as server:
        print(f"Sketch Charades is running on port {PORT}. Press Ctrl+C to stop.")
        await server.serve_forever()


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        pass
