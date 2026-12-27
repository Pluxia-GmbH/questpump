#!/usr/bin/env python3
"""The pictures of a friend's link (docs/plan.md slice 78): for every move of the library that keeps a record (its dose
reps or a hold), what a chat app shows beside the link, cut from the move's film in contract/figures/loops/:

    web/turn/<move>.jpg          1200 x 630 px, the common size of a link's preview, the armour in its key pose as large
                                 as it fits on the page's ground, with no words on it (the link's own title says them)
    web/turn/<move>.start.webp   for the push-ups on the floor (STARTS) their film's first frame, the arms straight, in
                                 the film's own square: the page's cover until the film plays, which starts there. Their
                                 previews show that frame too, since the key pose, the chest down, reads as a knight who
                                 lies on the floor (a fresh critic, 2026-12-25)
    web/turn/turns.json          what each was cut from: the move's film by its sha256 (figures.json `files`), and in one
                                 digest (`cut`) all else a cut reads: each move's key second and its owner's fade, the
                                 films' layout, the colours, the sizes, STARTS and this file's VERSION

web/build.mjs copies the pictures beside the pages it writes for the links. publish.py runs write() behind its own table,
so a film that changes brings its picture along.

    tools/figures/.venv/bin/python tools/figures/turns.py       cuts what is missing or stale, deletes what no move has
    python3 -B tools/figures/turns.py --check                   stdlib (`make assets-check`, CI): fails when a picture is
                                                                missing, stale or no move's
"""

import hashlib
import json
import os
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
FIGURES = os.path.join(ROOT, "contract", "figures")
LIBRARY = os.path.join(ROOT, "contract", "library.json")
TOKENS = os.path.join(ROOT, "contract", "design", "tokens.json")
OUT = os.path.join(ROOT, "web", "turn")
TABLE = "turns.json"
VERSION = 2            # raise it with any change to how a picture is cut
WIDE, HIGH = 1200, 630
FILL = 0.86            # the share of the picture the pose takes at most
LARGEST = 1850         # the most px the film's square is drawn at, twice its own 928: past it the picture goes soft
STRONG = 24            # a pixel this much lighter than the card is the armour's or a prop's, not the floor's light
STARTS = ("archer_pushup", "close_pushup", "feet_up_pushup", "knee_pushup", "negative_pushup", "one_arm_negative",
          "one_arm_pushup", "one_arm_pushup_close", "one_arm_pushup_hip", "pseudo_planche_pushup", "pushup",
          "pushup_slow", "sliding_one_arm_pushup", "staggered_pushup")


def load(path):
    with open(path) as fh:
        return json.load(fh)


def rgb(colour):
    return [int(colour[i:i + 2], 16) for i in (1, 3, 5)]


def wanted():
    """What the table says once every picture stands: its cut and each move's film."""
    figures, tokens = load(os.path.join(FIGURES, "figures.json")), load(TOKENS)
    films = {}
    for move in load(LIBRARY)["moves"].values():
        if move["dose"] in ("rep", "hold"):
            films[move["key"]] = figures["files"][f"loops/{figures['moves'][move['key']]['owner']}.mp4"]
    lost = sorted(set(STARTS) - set(films))
    if lost:
        sys.exit(f"turns: STARTS names {', '.join(lost)}, which no move with a record is")
    # what a cut reads beside its film: one digest, whose change cuts every picture again
    reads = [VERSION, figures["crimson"], tokens["color"]["page"], tokens["surface"]["FigureStage"]["fadeFraction"],
             figures["film"]["side"], figures["film"]["tint"], WIDE, HIGH, FILL, LARGEST, STRONG, STARTS,
             [[move, figures["moves"][move]["key"], figures["owners"][figures["moves"][move]["owner"]]["fade"]]
              for move in sorted(films)]]
    return figures, tokens, {"cut": hashlib.sha256(json.dumps(reads).encode()).hexdigest()[:16], "films": films}


def names(films):
    return {f"{move}.jpg" for move in films} | {f"{move}.start.webp" for move in STARTS}


def frame(film, second, side, tint, crimson):
    """The frame of the film `film` that shows at `second`, in crimson: (side, side, 3) floats."""
    import numpy as np
    graph = (f"[0]trim=start={max(0, second - 1e-3)},select=eq(n\\,0),format=gbrp,split[a][b];"
             f"[a]crop={side}:{side}:0:0[x];[b]crop={side}:{side}:0:{tint}[y];[x][y]vstack")
    raw = subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-i", film, "-filter_complex", graph, "-frames:v", "1",
                          "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True, check=True).stdout
    both = np.frombuffer(raw, np.uint8).reshape(2 * side, side, 3).astype(np.float32)
    return np.clip(both[:side] + both[side:] * (np.array(rgb(crimson), np.float32) / 255), 0, 255)


def clear(size, start, scale, near, far, feather):
    """How clear each of `size` pixels is by the film's cut edges `near` and `far` (shares of its side, None where the
    light fades by itself): nothing at the edge, whole `feather` of the side further in."""
    import numpy as np
    at = start + (np.arange(size) + 0.5) / scale
    out = np.ones(size, np.float32)
    if near is not None:
        out = np.minimum(out, (at - near) / feather)
    if far is not None:
        out = np.minimum(out, (far - at) / feather)
    return np.clip(out, 0, 1)


def cut(move, figures, ground, feather):
    import numpy as np
    from PIL import Image
    shown = figures["moves"][move]
    side, tint = figures["film"]["side"], figures["film"]["tint"]
    film = os.path.join(FIGURES, "loops", shown["owner"] + ".mp4")
    start = move in STARTS
    f = frame(film, 0 if start else shown["key"], side, tint, figures["crimson"])
    values, counts = np.unique(f.reshape(-1, 3), axis=0, return_counts=True)
    card = values[counts.argmax()]                       # the card as this film decodes it
    lit = f - card                                       # what the figure and its light add to it
    if start:
        Image.fromarray(np.uint8(np.clip(np.rint(lit + ground), 0, 255))).save(
            os.path.join(OUT, f"{move}.start.webp"), "WEBP", quality=88, method=6)
    ys, xs = np.nonzero(lit.max(-1) > STRONG)
    left, top, right, bottom = xs.min() / side, ys.min() / side, (xs.max() + 1) / side, (ys.max() + 1) / side
    scale = min(LARGEST, FILL * WIDE / (right - left), FILL * HIGH / (bottom - top))      # px a side of the film
    x0, y0 = (left + right) / 2 - WIDE / 2 / scale, (top + bottom) / 2 - HIGH / 2 / scale
    channels = []
    px = min(side, round(scale))                         # shrunk first: the transform alone skips pixels
    k = px / scale
    for i in range(3):
        channel = Image.fromarray(lit[..., i].astype(np.float32)).resize((px, px), Image.Resampling.BICUBIC)
        channels.append(np.asarray(channel.transform((WIDE, HIGH), Image.Transform.AFFINE,
                                                     (k, 0, x0 * px, 0, k, y0 * px), Image.Resampling.BICUBIC)))
    near, far, foot = figures["owners"][shown["owner"]]["fade"]
    light = clear(HIGH, y0, scale, None, foot, feather)[:, None] * clear(WIDE, x0, scale, near, far, feather)
    out = np.stack(channels, -1) * light[..., None] + ground
    Image.fromarray(np.uint8(np.clip(np.rint(out), 0, 255))).save(
        os.path.join(OUT, f"{move}.jpg"), "JPEG", quality=84, optimize=True, progressive=True)


def write():
    """Cuts every picture that is missing or whose film or cut changed, and deletes what no move has."""
    import numpy as np
    figures, tokens, want = wanted()
    path = os.path.join(OUT, TABLE)
    had = load(path) if os.path.exists(path) else {}
    same = had.get("cut") == want["cut"]
    os.makedirs(OUT, exist_ok=True)
    there = set(os.listdir(OUT))
    todo = [move for move, film in want["films"].items()
            if not same or had["films"].get(move) != film or f"{move}.jpg" not in there
            or (move in STARTS and f"{move}.start.webp" not in there)]
    ground = np.array(rgb(tokens["color"]["page"]), np.float32)
    feather = tokens["surface"]["FigureStage"]["fadeFraction"]
    with ThreadPoolExecutor(max(2, (os.cpu_count() or 8) // 2)) as pool:
        list(pool.map(lambda move: cut(move, figures, ground, feather), todo))
    gone = sorted(n for n in there - names(want["films"]) - {TABLE} if not n.startswith("."))
    for name in gone:
        os.remove(os.path.join(OUT, name))
    with open(path, "w") as fh:
        json.dump(want, fh, indent=1, sort_keys=True)
        fh.write("\n")
    print(json.dumps({"turns": len(want["films"]), "turns_cut": len(todo), "turns_gone": len(gone)}))


def problems():
    """What web/turn/ lacks, holds too much or cut from another film; an empty list when it stands."""
    _, _, want = wanted()
    path = os.path.join(OUT, TABLE)
    if not os.path.exists(path):
        return ["web/turn/turns.json is missing (tools/figures/turns.py)"]
    had, there = load(path), {n for n in os.listdir(OUT) if not n.startswith(".") and n != TABLE}
    found = [] if had.get("cut") == want["cut"] else [
        "web/turn/: the pictures were cut another way than turns.py cuts them now (a key second, a fade, a colour, a "
        "size: tools/figures/turns.py)"]
    films = had.get("films", {})
    found += [f"web/turn/{move}.jpg was cut from another film (tools/figures/turns.py)"
              for move in sorted(want["films"]) if films.get(move) != want["films"][move]]
    found += [f"web/turn/{n} is missing (tools/figures/turns.py)" for n in sorted(names(want["films"]) - there)]
    return found + [f"web/turn/{n}: no move with a record has it" for n in sorted(there - names(want["films"]))]


if __name__ == "__main__":
    if sys.argv[1:] == ["--check"]:
        wrong = problems()
        for line in wrong:
            print(line, file=sys.stderr)
        sys.exit(1 if wrong else 0)
    if sys.argv[1:]:
        sys.exit(__doc__)
    write()
