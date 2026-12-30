"""End-to-end smoke test: plays a short game against a running server.

Usage: python tests/smoke_test.py [ws://localhost:8000/ws]
"""

import asyncio
import json
import sys
import urllib.request

from websockets.asyncio.client import connect

URL = sys.argv[1] if len(sys.argv) > 1 else "ws://localhost:8000/ws"
HTTP = URL.replace("ws://", "http://").rsplit("/ws", 1)[0]


class Client:
    def __init__(self, name):
        self.name = name
        self.state = None
        self.chat = []
        self.events = []
        self.strokes = None

    async def open(self, room=None, token=None):
        self.ws = await connect(URL)
        await self.send(t="join", room=room, name=self.name,
                        avatar={"color": 1, "eyes": 2, "mouth": 3, "acc": 4}, token=token)
        self.reader = asyncio.create_task(self.read())
        await self.until(lambda: self.state is not None)
        return self

    async def read(self):
        try:
            async for raw in self.ws:
                m = json.loads(raw)
                if m["t"] == "state":
                    self.state = m
                elif m["t"] == "joined":
                    self.joined = m
                elif m["t"] == "chat":
                    self.chat.append(m)
                elif m["t"] == "strokes":
                    self.strokes = m["strokes"]
                self.events.append(m)
        except Exception:
            pass

    async def send(self, **msg):
        await self.ws.send(json.dumps(msg))

    async def until(self, cond, timeout=10):
        async with asyncio.timeout(timeout):
            while not cond():
                await asyncio.sleep(0.02)

    @property
    def phase(self):
        return self.state["phase"]


def check(cond, label):
    print(("PASS  " if cond else "FAIL  ") + label)
    if not cond:
        raise SystemExit(1)


async def main():
    for path, needle in (("/", "Sketch"), ("/app.js", "avatarSVG"), ("/style.css", ".card")):
        body = urllib.request.urlopen(HTTP + path).read().decode()
        check(needle in body, f"GET {path}")
    try:
        urllib.request.urlopen(HTTP + "/../server.py")
        check(False, "path traversal blocked")
    except Exception:
        check(True, "path traversal blocked")

    a = await Client("Alice").open()
    code = a.joined["room"]
    check(len(code) == 4 and a.phase == "lobby", f"room created ({code})")
    check(a.state["hostId"] == a.state["you"], "creator is host")

    await a.send(t="start")
    await a.until(lambda: any(e["t"] == "error" for e in a.events))
    check(a.phase == "lobby", "cannot start alone")

    b = await Client("Bob").open(code)
    await a.until(lambda: len(a.state["players"]) == 2)
    check(True, "second player joined")

    bad = Client("Nobody")
    bad.ws = await connect(URL)
    await bad.send(t="join", room="ZZZZ", name="x")
    check(json.loads(await bad.ws.recv())["code"] == "noroom", "unknown room refused")

    await b.send(t="settings", settings={"rounds": 9})
    await a.send(t="settings", settings={"rounds": 1, "drawTime": 20, "category": "engineering",
                                         "difficulty": "hard", "hints": 2})
    await b.until(lambda: b.state["settings"]["drawTime"] == 20)
    check(b.state["settings"]["rounds"] == 1, "only host can change settings")

    await a.send(t="start")
    await a.until(lambda: a.phase == "choosing")
    check(a.state["drawerId"] == a.state["you"], "first player draws first")
    check(len(a.state["choices"]) == 3 and "choices" not in b.state, "only drawer sees word choices")
    print("      choices:", a.state["choices"])

    word = a.state["choices"][1]
    await a.send(t="pick", i=1)
    await b.until(lambda: b.phase == "drawing")
    check(a.state["hint"] == word, "drawer sees the word")
    check(set(b.state["hint"]) <= set("_ ") and len(b.state["hint"]) == len(word),
          f"guesser sees blanks: {b.state['hint']!r}")

    await a.send(t="draw", id=1, c="#000000", w=10, p=[10, 10, 50, 50])
    await a.send(t="draw", id=1, c="#000000", w=10, p=[90, 90])
    await a.send(t="fill", x=400, y=300, c="#ff0000")
    await b.send(t="draw", id=7, c="#000000", w=10, p=[1, 1])  # not the drawer: ignored
    await b.until(lambda: sum(e["t"] in ("draw", "fill") for e in b.events) == 3)
    check(not any(e["t"] == "draw" for e in a.events), "guesser cannot draw")

    # A reconnecting guesser gets the drawing so far and keeps their seat.
    token = b.joined["token"]
    await b.ws.close()
    await a.until(lambda: not a.state["players"][1]["online"])
    b = await Client("Bob").open(code, token)
    await b.until(lambda: b.strokes is not None)
    check(len(b.strokes) == 2 and b.strokes[0]["p"] == [10, 10, 50, 50, 90, 90],
          "rejoin restores seat and drawing")
    check(len(b.state["players"]) == 2, "no duplicate player after rejoin")

    await a.send(t="undo")
    await b.until(lambda: len(b.strokes) == 1)
    check(True, "undo syncs")

    await b.send(t="chat", text="definitely wrong")
    await a.until(lambda: any(c.get("text") == "definitely wrong" for c in a.chat))
    check(True, "wrong guess shows in chat")

    if len(word) >= 4:
        await b.send(t="chat", text=word[:-1])
        await b.until(lambda: any(c.get("kind") == "close" for c in b.chat))
        check(not any(c.get("kind") == "close" for c in a.chat), "close guess hint is private")

    print("      waiting for a letter hint...")
    await b.until(lambda: any(ch.isalnum() for ch in b.state["hint"]), timeout=15)
    check(True, f"hint revealed: {b.state['hint']!r}")

    await b.send(t="chat", text="  " + word.upper().replace(" ", "-") + " ")
    await b.until(lambda: b.phase == "turnEnd")
    check(not any(word in c.get("text", "").lower() and c.get("name") for c in a.chat),
          "correct guess is not leaked to chat")
    gains = b.state["result"]["gains"]
    check(b.state["result"]["word"] == word and b.state["result"]["reason"] == "all",
          "turn ends when everyone guessed")
    check(gains[b.state["you"]] > 100 and gains[a.state["you"]] > 0, f"points awarded: {gains}")

    await b.until(lambda: b.phase == "choosing", timeout=10)
    check(b.state["drawerId"] == b.state["you"], "second player draws next")
    print("      letting the pick + draw timers run out (about 35s)...")
    await b.until(lambda: b.phase == "drawing", timeout=20)
    check(True, "word auto-picked when drawer does not choose")
    await a.until(lambda: a.phase == "turnEnd", timeout=25)
    check(a.state["result"]["reason"] == "time", "turn ends on timeout")
    await a.until(lambda: a.phase == "gameOver", timeout=10)
    check(True, "game over after final round")

    await a.send(t="again")
    await b.until(lambda: b.phase == "lobby")
    check(True, "host returns everyone to lobby")

    await b.send(t="leave")
    await a.until(lambda: len(a.state["players"]) == 1)
    await a.send(t="leave")
    await asyncio.sleep(0.3)
    late = Client("Late")
    late.ws = await connect(URL)
    await late.send(t="join", room=code, name="x")
    check(json.loads(await late.ws.recv())["code"] == "noroom", "empty room is deleted")
    print("\nAll checks passed.")


asyncio.run(main())
