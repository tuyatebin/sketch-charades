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
                        avatar={"color": 1, "eyes": 2, "mouth": 3, "acc": 4, "char": 5, "weapon": 3},
                        token=token)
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

    # Weapons are for show: everyone in the room sees who used what on whom.
    await b.send(t="hit", to=a.state["you"])
    await a.until(lambda: any(e["t"] == "hit" for e in a.events))
    hit = next(e for e in a.events if e["t"] == "hit")
    check(hit["from"] == b.state["you"] and hit["to"] == a.state["you"] and hit["w"] == 3,
          "weapon use is shown to the room")
    await b.send(t="hit", to=a.state["you"])   # too soon after the first one
    await b.send(t="hit", to=b.state["you"])   # cannot target yourself
    await b.send(t="hit", to="nobody")
    await asyncio.sleep(0.4)
    check(sum(e["t"] == "hit" for e in a.events) == 1, "weapon has a cooldown and needs a real target")
    check(a.state["players"][1]["avatar"] == {"color": 1, "eyes": 2, "mouth": 3, "acc": 4, "char": 5, "weapon": 3},
          "avatar keeps its character and weapon")

    await a.send(t="start")
    await a.until(lambda: a.phase == "choosing")
    await b.until(lambda: b.phase == "choosing")
    # The drawing order is random: d draws first, g guesses.
    d, g = (a, b) if a.state["drawerId"] == a.state["you"] else (b, a)
    check(d.state["drawerId"] == d.state["you"] == g.state["drawerId"], f"{d.name} was picked to draw first")
    check(len(d.state["choices"]) == 3 and "choices" not in g.state, "only drawer sees word choices")
    print("      choices:", d.state["choices"])

    word = d.state["choices"][1]
    await d.send(t="pick", i=1)
    await g.until(lambda: g.phase == "drawing")
    check(d.state["hint"] == word, "drawer sees the word")
    check(set(g.state["hint"]) <= set("_ ") and len(g.state["hint"]) == len(word),
          f"guesser sees blanks: {g.state['hint']!r}")

    await d.send(t="draw", id=1, c="#000000", w=10, p=[10, 10, 50, 50])
    await d.send(t="draw", id=1, c="#000000", w=10, p=[90, 90])
    await d.send(t="fill", x=400, y=300, c="#ff0000")
    await g.send(t="draw", id=7, c="#000000", w=10, p=[1, 1])  # not the drawer: ignored
    await g.until(lambda: sum(e["t"] in ("draw", "fill") for e in g.events) == 3)
    check(not any(e["t"] == "draw" for e in d.events), "guesser cannot draw")

    # A reconnecting guesser gets the drawing so far and keeps their seat.
    token, gid = g.joined["token"], g.state["you"]
    await g.ws.close()
    await d.until(lambda: not next(p for p in d.state["players"] if p["id"] == gid)["online"])
    g = await Client(g.name).open(code, token)
    await g.until(lambda: g.strokes is not None)
    check(len(g.strokes) == 2 and g.strokes[0]["p"] == [10, 10, 50, 50, 90, 90],
          "rejoin restores seat and drawing")
    check(len(g.state["players"]) == 2 and g.state["you"] == gid, "no duplicate player after rejoin")

    await d.send(t="undo")
    await g.until(lambda: len(g.strokes) == 1)
    check(True, "undo syncs")

    await g.send(t="chat", text="definitely wrong")
    await d.until(lambda: any(c.get("text") == "definitely wrong" for c in d.chat))
    check(True, "wrong guess shows in chat")

    if len(word) >= 4:
        await g.send(t="chat", text=word[:-1])
        await g.until(lambda: any(c.get("kind") == "close" for c in g.chat))
        check(not any(c.get("kind") == "close" for c in d.chat), "close guess hint is private")

    print("      waiting for a letter hint...")
    await g.until(lambda: any(ch.isalnum() for ch in g.state["hint"]), timeout=15)
    check(True, f"hint revealed: {g.state['hint']!r}")

    await g.send(t="chat", text="  " + word.upper().replace(" ", "-") + " ")
    await g.until(lambda: g.phase == "turnEnd")
    check(not any(word in c.get("text", "").lower() and c.get("name") for c in d.chat),
          "correct guess is not leaked to chat")
    gains = g.state["result"]["gains"]
    check(g.state["result"]["word"] == word and g.state["result"]["reason"] == "all",
          "turn ends when everyone guessed")
    check(gains[g.state["you"]] > 100 and gains[d.state["you"]] > 0, f"points awarded: {gains}")

    await g.until(lambda: g.phase == "choosing", timeout=10)
    check(g.state["drawerId"] == g.state["you"], "the other player draws next")
    print("      letting the pick + draw timers run out (about 35s)...")
    await g.until(lambda: g.phase == "drawing", timeout=20)
    check(True, "word auto-picked when drawer does not choose")
    await d.until(lambda: d.phase == "turnEnd", timeout=25)
    check(d.state["result"]["reason"] == "time", "turn ends on timeout")
    await d.until(lambda: d.phase == "gameOver", timeout=10)
    check(True, "game over after final round")

    a, b = (d, g) if d.state["hostId"] == d.state["you"] else (g, d)   # a is the host again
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
