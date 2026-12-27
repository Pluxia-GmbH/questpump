"""The films' masters (David, 2026-12-24): the finished pictures of every move's film without loss, at the size the
renderer drew them, outside the repo in ~/.questpump/figures/masters/<move>/ (FIGURE_MASTERS names another folder). Each
film, still and pair is made from them and from nothing else, so a new size or encoding needs no Blender; a change of
the motion, the armour, its light or its signs does (README, "The masters").

    film.mkv     one picture a drawn tick (build.drawn), in their order, then the fault still where the move has one:
                 three layers over each other, each `size`, the move's crop at the render's own pixels: the base on the
                 card, the tint on black (pack.split_ends, publish.py's film layout) and the cover, how much of a pixel
                 the armour and its props fill (grey), which cuts a still from its card. H.264 in RGB, lossless, red
                 and blue stored as their distance from green (apart): 40 % smaller, bit for bit the same
    film.json    what it was drawn from (write)
"""
import hashlib
import json
import os
import shutil
import subprocess
import tempfile

import numpy as np
from PIL import Image

import pack as P

FOLDER = os.environ.get("FIGURE_MASTERS") or os.path.expanduser("~/.questpump/figures/masters")
LAYERS = 3                     # base, tint, cover
CODEC = ["-c:v", "libx264rgb", "-qp", "0", "-preset", "veryslow", "-pix_fmt", "rgb24"]


def path(move, name):
    return os.path.join(FOLDER, move, name)


def record(move):
    """film.json: `folder`, the render folder of the move's track; `geo`, its crop; `every`, whether each tick has a
    picture of its own; `ticks`, the tick each picture was drawn at; `show`, the tick whose picture each tick of the
    loop shows; `fault`, the fault still's render folder where it follows them; `size`, a layer's (width, height);
    `sha256`, film.mkv's. Empty where the move has no master."""
    try:
        with open(path(move, "film.json")) as fh:
            rec = json.load(fh)
        return rec if os.path.exists(path(move, "film.mkv")) else {}
    except (OSError, ValueError):
        return {}


def apart(a, sign):
    """Red and blue as their distance from green (`sign` -1), or back (1), in wrapping 8 bits, so without loss."""
    out = np.array(a, np.uint8)
    out[..., ::2] += np.uint8(128) + (out[..., 1:2] if sign > 0 else 0 - out[..., 1:2])
    return out


def write(move, rec, pictures):
    """Writes a move's master of `pictures` (an iterable of (base, tint, cover) in 8 bits, the ticks' and then the
    fault still's) and its record `rec`, read back and compared before it replaces the old one."""
    w, h = rec["size"]
    os.makedirs(os.path.join(FOLDER, move), exist_ok=True)
    own = tempfile.mkdtemp(prefix="part-", dir=os.path.join(FOLDER, move))
    try:
        film = os.path.join(own, "film.mkv")
        enc = subprocess.Popen(["ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
                                "-s", f"{w}x{LAYERS * h}", "-r", str(P.HZ), "-i", "-", *CODEC, film],
                               stdin=subprocess.PIPE)
        put, n = hashlib.sha256(), 0
        for base, tint, cover in pictures:
            layers = np.concatenate([base, tint, np.repeat(cover[..., None], 3, 2)])
            enc.stdin.write(apart(layers, -1).tobytes())
            put.update(layers.tobytes())
            n += 1
        enc.stdin.close()
        if enc.wait() or n != len(rec["ticks"]) + bool(rec["fault"]):
            raise RuntimeError(f"the master of {move} was not written ({n} pictures)")
        got = hashlib.sha256()
        for layers in read(film, rec["size"]):
            got.update(layers.tobytes())
        if got.digest() != put.digest():
            raise RuntimeError(f"the master of {move} does not read back as it was drawn")
        with open(os.path.join(own, "film.json"), "w") as fh:
            json.dump(dict(rec, sha256=P.sha256(film)), fh)
        for name in ("film.mkv", "film.json"):       # the record last: it names the film beside it by its sha256
            os.replace(os.path.join(own, name), path(move, name))
    finally:
        shutil.rmtree(own, ignore_errors=True)


def read(film, size):
    """Each picture of the master `film` in turn: an array (LAYERS x h, w, 3) of 8 bits."""
    w, h = size
    dec = subprocess.Popen(["ffmpeg", "-nostdin", "-v", "error", "-i", film, "-f", "rawvideo", "-pix_fmt", "rgb24",
                            "-"], stdout=subprocess.PIPE)
    try:
        while data := dec.stdout.read(LAYERS * h * w * 3):
            yield apart(np.frombuffer(data, np.uint8).reshape(LAYERS * h, w, 3), 1)
    finally:
        dec.stdout.close()
        dec.wait()


def pictures(move, rec):
    """(tick, base, tint, cover) of each of a move's pictures, the fault still's under the tick None. Raises where the
    film is not the one `rec` names."""
    film = path(move, "film.mkv")
    if P.sha256(film) != rec["sha256"]:
        raise RuntimeError(f"{film} is not its record's (make figures MOVES={move} draws it again)")
    h = rec["size"][1]
    for tick, a in zip([*rec["ticks"], *([None] if rec["fault"] else [])], read(film, rec["size"]), strict=True):
        yield tick, a[:h], a[h:2 * h], a[2 * h:, :, 0]


def cell(layer, size):
    """A layer of a master scaled (Lanczos) to `size`, the move's cell in a film's or a still's square
    (build.cell_px)."""
    return np.asarray(Image.fromarray(np.ascontiguousarray(layer)).resize(size, Image.Resampling.LANCZOS))


def square(cell, side, ground):
    """A cell centred in its `side`-px square on `ground`."""
    h, w = cell.shape[:2]
    out = np.empty((side, side, *cell.shape[2:]), np.uint8)
    out[:] = ground
    x, y = (side - w) // 2, (side - h) // 2
    out[y:y + h, x:x + w] = cell
    return out
