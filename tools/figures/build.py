"""The figure build (make figures; docs/plan.md slice 10): motion files in, QuestPump_FigArmor/, the key-pose icons,
the phones' and the desktop app's films, the contact sheets and the review page out. A move is never rendered while
its motion file fails to load or fails a check, and one move's trouble never stops the others: a move that fails its
checks or its build keeps its pack entry as it was (or stays without one), a fault still the render's edge cuts is
left out of the move's sheet, and the run writes everything else, then lists those moves and exits nonzero (`run`
returns the list, `figures.py build` prints it last).

Per move, in build/render/<move>/<track sha8>/ (a changed motion or style renders into a new folder; prune deletes
the old ones):
  1. the film's layers of each tick it draws of one loop's 30 Hz frames (film_layers), and from its cloth's two ends
     every tick in crimson (crimson_ticks: the frame selection, the crop, the icon and the pair);
  2. the frame selection on those figure-only cells (pack.select, at the motion file's `fast_phase`): the stored
     frames and the run table;
  3. the stored frames at the three grey cloth levels between the film's two, and their floor and prop layers (with the
     key frame);
  4. the cells composited card -> floor -> figure -> prop -> glow per level (figures.layers: the prop layer holds
     only what the figure leaves in sight, so a prop hides the figure where it stands in front of it), split into
     base and tint (pack.split);
  5. the base sheet (the smallest palette PNG whose worst cell scores SSIMULACRA2 >= 82) and the tint sheet
     (32-colour PNG);
then the variants' tables, the manifest and pack.json, the icon sheet, the films, the contact sheets, the review page
and contract/fixtures/figure-steps.json. A gear variant (`<move>.<gear>`, motion.py) builds as a move of its own, the
gear variant of a timing variant as a timing variant of its reference's; the icon sheet holds library moves alone, so a
gear variant's key pose stays its move's icon. A build of some moves writes only theirs: the pack keeps every other
entry as it stands and the icon sheets every other cell (write_icons), read from the committed files, never from the
build folder, which holds only what this machine rendered.

The apps' films (film_master, film_frames, write_loop; slice 29) are the same split at the films' size, of every tick
of the motion since 2026-12-21, whatever cells the sheets keep. Since 2026-12-24 each move's pictures are kept first as
its master (masters.py, outside the repo): each tick's cloth at its two ends (pack.ENDS), composited at the renderer's
own pixels and split, the levels between them foretold (pack.split_ends), without loss. The film is cut from the master
at publish.SIDE px for the 192 px box, the base on the card over the tint on black, stacked in one frame with a black
band between (publish.py's SIDE, GUARD and TINT), so one decoder plays both in step and a phone adds the tint in the
class colour; its colour is tagged as what it is (FILM_COLOUR). Ticks of a quiet stretch that show the same pose share
a render (drawn). The same frames are encoded twice (ENCODINGS; slice 35): HEVC for the phones
(build/loops/<move>.mp4) and H.264 for the desktop app (build/films/<move>.mp4), whose Windows web view plays HEVC only
through an extra Windows extension. A timing variant gets films of its own (2026-10-09), its reference's motion
rendered at the variant's times (motion.retimed), written whenever its reference is built, so the apps play it at its
own tempo as the game does. A film's renders are deleted once its master is written.

A move with a fault (motion.py, `fault`; slice 22) also renders that one still, in build/render/<move>/fault.<sha8>/
(the fault pose in the key frame's place of the loop's track, so a changed fault renders one frame and never the
loop). The still is cut with the loop's crop, laid out as the last cell of both sheets, after the stored frames (the
entry's `fault`, with `fault_cap`, its caption key), and is the master's last picture. The stills the apps draw are cut
from the master too (write_stills, build/stills/): <move>.webp, the film's key pose, and the pair, <move>.key.webp and
<move>.fault.webp, each with its tint, .t.webp.

`run(films=True)` (figures.py films) writes only the films and the stills, from the masters where they stand, so a new
size or encoding needs no render, and never the pack, the icons, the fixture, the contact sheets or the review page, and
only for a move whose pack entry shows the same motion: its length, captions and counts are the motion's
(motion.table_problem), its crop the film's, and every cell of its sheet a picture of the film at a tick that plays it
(unlike_pack), with each of its timing variants whose table still gives its own. A move that fails is named, and make
figures rebuilds both. Since a move whose film already stands is passed over, the same command goes on after a stop. A
change too small for that reading (a shade in the style, the ground's) needs make figures, or the phones would show
what the pack's sheets do not.
"""
import hashlib
import itertools
import json
import math
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
from concurrent.futures import ThreadPoolExecutor

import numpy as np
from PIL import Image
from scipy import ndimage

import figures
import masters
import motion
import pack as P
import publish
import steps

HERE = figures.HERE
ROOT = figures.ROOT
BUILD = figures.BUILD
PACK_DIR = os.path.join(ROOT, "QuestPump_FigArmor")
PACK_NAME = "QuestPump_FigArmor"
# the key-pose icon sheets, 256 cells each (slice 21: the poses outgrew one); a cell's index runs on across them
ICONS_PNG = [os.path.join(ROOT, "Media", "MoveIcons.png"), os.path.join(ROOT, "Media", "MoveIcons2.png"),
             os.path.join(ROOT, "Media", "MoveIcons3.png")]                        # the third since slice 47's poses
# The files this build added to the game's folders: the client on macOS finds a new addon file only at its start, so a
# /reload shows them as the green missing-texture fill (2026-10-04, a re-rendered figure's new content-hashed name)
NEW_FILES = []
ICONS_LUA = os.path.join(ROOT, "FigureIcons.lua")
CELL = 640                    # render at twice this (1280 px), Lanczos down into the 192 px box
ICON_CELL, ICON_INNER, ICON_GRID = 64, 60, 16
CRIMSON = (0.55, 0.08, 0.08)  # blender/render.py's CRIMSON, the cloth's lit band in linear light
LOOP_PX = publish.SIDE        # the phones' film square (publish.py owns the film's layout)


# The scripts that draw what only some moves show: a move's props but the mat, its held implements, a closed hand
PROPS_LOOK, ITEMS_LOOK, GRIP_LOOK = "stage_props.py", "held_items.py", "grip.py"
# {the look of every move: the earlier ones it still draws alike}, for a change no move or only some moves show:
# 2026-12-24 render.py closes the hands (grip.py), 2026-12-25 armor_model.py takes a plate's side from the track
# (plates.py), 2026-12-26 a comment there. A move with such a plate keeps the look before the comment in its key, one
# without the look before the plates, one without a grip either the look before both, and with it what was drawn. An
# entry stands on its proof alone (README, "The masters")
SAME_AS = {"96dccca7c5d1": {"plates": "794d75748d21", "grips": "7712215a0f41", "open": "f7a1fbedc596"}}


def looks():
    """What else decides a render, by script: "" for every move (the style, the cell size and each script under
    blender/ but the three), and each of those three."""
    scripts = os.path.join(HERE, "blender")
    own = {name: hashlib.sha256() for name in ("", PROPS_LOOK, ITEMS_LOOK, GRIP_LOOK)}
    own[""].update(str(CELL).encode())
    for path in [figures.STYLE] + sorted(os.path.join(scripts, f) for f in os.listdir(scripts) if f.endswith(".py")):
        name = os.path.basename(path)
        with open(path, "rb") as fh:
            own[name if name in own else ""].update(fh.read())
    return {name: h.hexdigest()[:12] for name, h in own.items()}


LOOKS = looks()


def render_key(track):
    """The looks a track's renders come from, part of its render folder's name, so a change of the style or a script
    renders afresh the moves that show it and no other."""
    grips, given = (any(fr.get(k) for fr in track["frames"]) for k in ("grips", "plates"))
    drawn = "plates" if given else "grips" if grips else "open"
    return [SAME_AS.get(LOOKS[""], {}).get(drawn, LOOKS[""]),
            *([LOOKS[PROPS_LOOK]] if any(p["kind"] != "mat" for p in track["props"]) else []),
            *([LOOKS[ITEMS_LOOK]] if track["items"] else []), *([LOOKS[GRIP_LOOK]] if grips else [])]


LEVELS = sorted(P.LEVELS)


def sha8(data):
    return hashlib.sha256(json.dumps(data, sort_keys=True).encode()).hexdigest()[:8]


def moves_json():
    with open(os.path.join(ROOT, "contract", "moves.json")) as fh:
        return {m["key"]: int(k) for k, m in json.load(fh)["moves"].items()}


# ---------------------------------------------------------------- rendering

def render_folder(track, prefix=""):
    """build/render/<move>/<prefix><sha8>: the folder one track renders into, named by everything that decides its
    pixels (the track as the renderer reads it and the render key)."""
    return os.path.join(BUILD, "render", track["move"],
                        prefix + sha8([{k: v for k, v in track.items() if not k.startswith("_")}, render_key(track)]))


QUIET_S = 3600   # a render folder touched this recently may be another session's build at work: never pruned
SCRATCH = "cut-"   # a run's own folder in build/loops/<move>/ (scratch), deleted after use


def keep_folders(baked):
    """{move: the names of the render folders this tree renders it into}: its loop's and, where it has a fault, its
    still's (render_fault)."""
    keep = {}
    for move, (spec, track) in baked.items():
        names = {os.path.basename(render_folder(track))}
        if spec.get("fault"):
            names.add(os.path.basename(render_folder(motion.fault_track(track), "fault.")))
        keep[move] = names
    return keep


def quiet(path):
    """Untouched for QUIET_S: left by a run that stopped or finished, never another session's build at work (nor a
    path another run's prune deleted first)."""
    try:
        return time.time() - os.path.getmtime(path) >= QUIET_S
    except FileNotFoundError:
        return False


def drop(path):
    """Deletes a file or a folder; one another run's prune deleted first is gone as wanted."""
    try:
        if os.path.isdir(path):
            shutil.rmtree(path)
        else:
            os.remove(path)
    except FileNotFoundError:
        pass


def prune(baked, moves=None, dry=False):
    """Deletes the renders no motion file of this tree uses any more (David, 2026-10-06: "always make it a standing
    rule to clean up after yourself"): in build/render/<move>/ every folder but the move's current ones, the folder of
    a move no motion file names, in build/loops/<move>/ everything but its record (a stopped run's scratch, and the
    pictures kept there until the masters), and without `moves` a retired move's films (build/loops/ and build/films/)
    and its loop folder in build/loops/. The masters are never pruned.
    `moves` limits it to those (a build prunes the moves it built); a move whose file did not bake keeps its folders,
    since its current ones cannot be named. A folder or file touched in the last QUIET_S is left, as another session's
    build from another tree may be writing it. `dry` deletes nothing. Returns the render folders deleted (or, dry, that
    would be)."""
    keep = keep_folders(baked)
    root = os.path.join(BUILD, "render")
    named = {os.path.splitext(os.path.basename(p))[0] for p in figures.motion_paths()}
    gone = []
    for move in sorted(moves or os.listdir(root)):
        d = os.path.join(root, move)
        if not os.path.isdir(d) or (move in named and move not in keep):
            continue
        for name in sorted(os.listdir(d)):
            f = os.path.join(d, name)
            if not os.path.isdir(f) or name in keep.get(move, ()):
                continue
            touched = max([os.path.getmtime(f)] + [os.path.getmtime(e.path) for e in os.scandir(f) if e.is_dir()])
            if time.time() - touched < QUIET_S:
                continue
            gone.append(f)
            if not dry:
                shutil.rmtree(f)
        if dry:
            continue
        cells = os.path.join(BUILD, "loops", move)
        for path in [e.path for e in os.scandir(cells) if e.name != "film.json"] if os.path.isdir(cells) else []:
            if quiet(path):
                drop(path)
        if not os.listdir(d):
            os.rmdir(d)
    for folder in ENCODINGS:                    # a retired move's films, and in build/loops its frames' folder
        films = os.path.join(BUILD, folder)
        for e in list(os.scandir(films)) if moves is None and not dry and os.path.isdir(films) else []:
            if e.name.removesuffix(".mp4") not in named and quiet(e.path):    # a gear variant's name holds a dot
                drop(e.path)
    return gone


def whole(path):
    """A PNG Blender finished writing: it ends on its IEND chunk (a render killed by the timeout or a Ctrl-C can leave
    an empty or cut-off frame, which the next run would otherwise take as rendered)."""
    try:
        with open(path, "rb") as fh:
            fh.seek(-8, os.SEEK_END)
            return fh.read() == b"IEND\xaeB`\x82"
    except OSError:
        return False


def have(d, cloth, frames):
    return all(whole(os.path.join(d, cloth, "main", f"f{i:04d}.png")) and
               whole(os.path.join(d, cloth, "glow", f"glow_{i:04d}.png")) for i in frames)


def render_figure(tp, d, frames, cloths, log):
    todo = [c for c in cloths if not have(d, c, frames)]
    if todo:
        figures.blender([tp, figures.STYLE, d, CELL, "figure", ",".join(map(str, frames)), ",".join(todo)], log)


def render_ground(tp, d, frames, props, log, samples=None):
    """The ground layers of `frames` (render.py's ground pass, at `samples` in place of the style's), rendered unless
    every frame's floor, and with `props` (the track has some) its prop, is whole: the pass writes a frame's floor
    before its prop, so a pass cut off between the two is rendered again."""
    g = os.path.join(d, "ground")
    if not all(whole(os.path.join(g, "floor", f"g{i:04d}.png")) and
               (not props or whole(os.path.join(g, "prop", f"p{i:04d}.png"))) for i in frames):
        figures.blender([tp, figures.STYLE, g, CELL, "ground", ",".join(map(str, frames)),
                         *([str(samples)] if samples else [])], log)


# ---------------------------------------------------------------- one move

def fig_paths(d, cloth, i):
    return (os.path.join(d, cloth, "main", f"f{i:04d}.png"), os.path.join(d, cloth, "glow", f"glow_{i:04d}.png"))


def fault_box(track):
    """(the fault still's render folder, its armour's alpha box): one crimson render of frame `key` of
    motion.fault_track, in a folder of its own. The loop's crop holds the box (pack.geometry's `hold`), as the still is
    cut with that crop."""
    still = motion.fault_track(track)
    d, key = render_folder(still, "fault."), track["key"]
    render_figure(figures.write_track(still, ".fault"), d, [key], ["crimson"], os.path.join(d, "log_figure.txt"))
    return d, P.bbox(fig_paths(d, "crimson", key)[0])


def render_fault(track):
    """fault_box with the rest of the still's renders, the five grey levels and the floor and prop layers, as a stored
    frame has them."""
    tp = figures.write_track(motion.fault_track(track), ".fault")
    d, box = fault_box(track)
    key = track["key"]
    render_figure(tp, d, [key], LEVELS, os.path.join(d, "log_cloth.txt"))
    render_ground(tp, d, [key], bool(track["props"]), os.path.join(d, "log_ground.txt"))
    return d, box


def crimson_ticks(track, show):
    """Every tick of a loop in crimson in the move's render folder, for the frame selection, the crop and the icon, made
    of the film's layers (film_layers) and never rendered: each drawn tick (`show`, drawn's) from the cloth's two ends
    (pack.between_ends), the ticks that share its picture as other names of it, and a moving prop's layer in belt/ (it
    joins the selection)."""
    d = render_folder(track)
    if have(d, "crimson", range(len(show))):
        return
    film = film_layers(track, sorted(set(show)))

    def make(i):
        out, glow = fig_paths(d, "crimson", i)
        (dark, lit), (light, _) = (fig_paths(film, c, i) for c in P.ENDS)
        os.makedirs(os.path.dirname(out), exist_ok=True)
        a = P.between_ends(rgba16(dark), rgba16(light), CRIMSON)
        part = f"{out}.{os.getpid()}.part"
        subprocess.run(["magick", "-size", f"{a.shape[1]}x{a.shape[0]}", "-depth", "16", "-endian", "MSB", "rgba:-",
                        "-define", "png:compression-level=1", f"PNG64:{part}"], input=a.astype(">u2").tobytes(),
                       check=True)
        os.replace(part, out)
        link(lit, glow)
    list(P.POOL.map(make, sorted(set(show))))
    for i, j in enumerate(show):
        if i != j:
            for src, dst in zip(fig_paths(d, "crimson", j), fig_paths(d, "crimson", i)):
                link(src, dst)
        prop = os.path.join(film, "ground", "prop", f"p{i:04d}.png")
        if any(p.get("scroll") or p.get("belt") for p in track["props"]):
            link(prop, os.path.join(d, "belt", f"p{i:04d}.png"))


def build_move(move, spec, track):
    """Everything one move contributes to the game: its manifest entry, its sheets (paths) and its icon cell, and with a
    fault the still's crimson cell. The crop (`geo`, its film's
    too) holds the fault still; one whose armour still passes the crop's margin, where the render's own edge cuts it,
    is left out: the move is packed as one without a fault, its report naming the overshoot (`fault_dropped`, render
    px)."""
    tp = figures.write_track(track)
    d = render_folder(track)
    work = os.path.join(d, "work")
    os.makedirs(work, exist_ok=True)
    n = len(track["frames"])
    frames, show = list(range(n)), drawn(track)
    key = track["key"]
    crimson_ticks(track, show)
    # a moving prop (an endless flight of stairs, a belt's slats) moves every frame: its layer joins the selection, so
    # a stored frame never shows the steps where another tick has them, and it fades out at the cell's edges like the
    # floor
    scroll = any(p.get("scroll") or p.get("belt") for p in track["props"])
    render_ground(tp, d, [key], bool(track["props"]), os.path.join(d, "log_ground_key.txt"))      # the icon's prop
    fault, fault_d, still_box = spec.get("fault"), None, None
    if fault:
        fault_d, still_box = render_fault(track)
    # the crop: the figure over the whole loop and its fault still, grown toward the props as the camera holds them
    # where the cell has room
    geo = P.geometry([fig_paths(d, "crimson", i)[0] for i in frames], motion.prop_box(track, 2 * CELL),
                     room_2x=0 if track["props"] else 40,             # a few px of floor in front of the feet
                     hold=still_box)
    w, h = geo["w"], geo["h"]
    tag = sha8(geo)

    def prop_of(i, src=d):
        return os.path.join(src, "ground", "prop", f"p{i:04d}.png") if track["props"] else None
    # 2. selection on figure-only cells (the static grounding never changes which frames are kept)
    metric = list(P.POOL.map(lambda i: P.compose(os.path.join(work, f"m{i:04d}_{tag}.png"), geo, 2,
                                                 figure=fig_paths(d, "crimson", i),
                                                 prop=os.path.join(d, "belt", f"p{i:04d}.png") if scroll else None,
                                                 depth=8), frames))
    dpath = os.path.join(work, f"d_{tag}.npy")
    if os.path.exists(dpath):
        dist = np.load(dpath)
    else:
        E, D = P.edges(np.stack([P.load8(p) for p in metric]))
        dist = P.displacement(E, D)
        np.save(dpath, dist)
    glow = np.array([fr["glow"] for fr in track["frames"]], np.float32)
    over = 0
    if fault:
        x0, y0, x1, y1 = still_box
        cx, cy, cw, ch = geo["crop"]
        over = max(0, max(cx - x0, cy - y0, x1 - cx - cw, y1 - cy - ch) + P.MARGIN_2X)
        if over:
            fault = None                               # the render's edge cuts the still: packed without it
    rel = spec.get("fast_phase", P.REL)
    if fault:
        stored, assign, loose = P.select_spare(dist, glow, w, h, key, rel)
    else:
        stored, assign, loose = P.select_fit(dist, glow, P.capacity(w, h), rel)
    stored_frames = [show[s] for s in stored]          # a quiet tick by the one whose render it shares
    key_cell = assign[key]                             # the key pose: the cell shown at the key's tick
    tick_phase = [fr["phase"] for fr in track["frames"]]
    table = motion.run_table(assign, tick_phase, spec.get("breathe"))
    err = [float(dist[p, stored[assign[p]]]) for p in range(n)]
    # 3. grey cloth and ground for the stored frames; the film's layers hold the cloth's ends
    film = os.path.join(d, "film")
    for i in stored_frames:
        for c in P.ENDS:
            if have(film, c, [show[i]]) and not have(d, c, [i]):
                for src, dst in zip(fig_paths(film, c, show[i]), fig_paths(d, c, i)):
                    link(src, dst)
    render_figure(tp, d, stored_frames, LEVELS, os.path.join(d, "log_cloth.txt"))
    render_ground(tp, d, stored_frames, bool(track["props"]), os.path.join(d, "log_ground.txt"))
    cells = [(d, i) for i in stored_frames] + ([(fault_d, key)] if fault else [])
    lay = P.layout(len(cells), w, h)
    entry = dict(lay, ticks=n, **table, mirror=bool(spec.get("mirror")), key=key_cell, key_cap=track.get("key_phase"))
    entry.update(motion.rep_counts(spec.get("rep_ends"), tick_phase))
    report = {"frames": n, "stored": len(stored_frames), "runs": len(table["caps"]), "pose_err_max": round(max(err), 2),
              "pose_err_mean": round(float(np.mean(err)), 3)}
    if loose > 1:
        report["loose"] = round(loose, 2)  # the pose tolerance widened to fit one sheet
    out = {"move": move, "entry": entry, "report": report, "stored": stored_frames,
           "geo": geo, "d": d, "key": key}
    if over:
        report["fault_dropped"] = over
    if fault:
        entry.update(fault=len(stored_frames), fault_cap=fault["caption"])
        report["fault"] = fault["caption"]
        if P.grows(len(stored_frames), w, h):
            report["sheet_grew"] = lay["sheet"]        # no stored frame could make room for the still
    win = P.window_png(w, h, os.path.join(work, f"window_{w}x{h}.png"))

    def cell(cloth, i, depth=16, scale=1, src=d):
        """Frame i of render folder `src` (the loop's, or the fault still's) as a cell."""
        path = os.path.join(src, "work", f"c_{cloth}_{i:04d}_{tag}_{scale}_{depth}.png")
        os.makedirs(os.path.dirname(path), exist_ok=True)
        return P.compose(path, geo, scale, figure=fig_paths(src, cloth, i),
                         floor=os.path.join(src, "ground", "floor", f"g{i:04d}.png"), prop=prop_of(i, src),
                         window=win if scale == 1 else None, depth=depth, fade_prop=scroll,
                         lights=fig_paths(src, "crimson", i)[0])
    # 4. the split, the fault still as the last cell
    Y = {lv: np.stack(list(P.POOL.map(lambda c, lv=lv: P.load16(cell(lv, c[1], src=c[0])), cells))) for lv in LEVELS}
    base, tint = P.split(Y)
    base8, tint8 = [P.q8(c) for c in base], [P.q8(c) for c in tint]
    # 5. the sheets
    sdir = os.path.join(work, "sheets")
    os.makedirs(sdir, exist_ok=True)
    base_png, base_q = os.path.join(sdir, "base.png"), os.path.join(sdir, "base.q.png")
    Image.fromarray(P.pack_sheet(base8, lay)).save(base_png, compress_level=1)
    colours, scores = P.encode_to_target(base_png, base8, lay, base_q, os.path.join(sdir, "score"))
    tint_png, tint_q = os.path.join(sdir, "tint.png"), os.path.join(sdir, "tint.q.png")
    Image.fromarray(P.pack_sheet(tint8, lay, bg=(0, 0, 0))).save(tint_png, compress_level=1)
    P.encode_tint(tint_png, tint_q)
    report.update(colours=colours, ssim2_min=round(min(scores), 2))
    out.update(base=base_q, tint=tint_q, icon=icon(d, key, track),
               crimson=dict(zip(stored_frames, P.POOL.map(lambda i: cell("crimson", i, depth=8), stored_frames))))
    if fault:
        out["fault_cell"] = cell("crimson", key, depth=8, src=fault_d)
    return out


# ---------------------------------------------------------------- icons

def rgba16(path):
    w, h = map(int, P.sh("magick", "identify", "-format", "%w %h", path).split())
    raw = subprocess.run(["magick", path, "-depth", "16", "-endian", "MSB", "rgba:-"], capture_output=True,
                         check=True).stdout
    return np.frombuffer(raw, ">u2").reshape(h, w, 4).astype(np.uint16)


def icon(d, key, track):
    """The key pose as a 64 px icon cell: the crimson figure fitted into 60 px, no card, no floor, no glow layer; a move
    with a prop keeps the part of it within 40-80 render px of the figure (the wall face by the hands, the seat under a
    foot), laid with the figure as a cell's is (figures.layers: over it where it stands in front), so the pose reads.
    (The phones' stills are cut from their loops: publish.py.)"""
    main = fig_paths(d, "crimson", key)[0]
    fig = rgba16(main) / 65535.0
    if track["props"]:
        h, w = fig.shape[:2]
        t = np.clip((80.0 - ndimage.distance_transform_edt(fig[..., 3] < 0.05)) / 40.0, 0, 1)
        near = np.ones((h, w, 4))                     # the prop's alpha falls off with the distance from the figure
        near[..., 3] = t * t * (3 - 2 * t)
        raw = ["-size", f"{w}x{h}", "-depth", "16", "-endian", "MSB"]
        prop = [os.path.join(d, "ground", "prop", f"p{key:04d}.png"), "(", *raw, "rgba:-", ")", "-compose", "DstIn",
                "-composite"]
        laid = subprocess.run(["magick", *raw, "xc:none", *figures.layers(prop=prop, main=[main]), "rgba:-"],
                              input=(near * 65535).round().astype(">u2").tobytes(), capture_output=True,
                              check=True).stdout
        fig = np.frombuffer(laid, ">u2").reshape(h, w, 4).astype(np.float64) / 65535.0
    fig[..., :3] *= fig[..., 3:4]
    a = fig[..., 3]
    ys, xs = np.nonzero(a > 0.004)
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    s = max(x1 - x0, y1 - y0)
    bx, by = int(round((x0 + x1 - s) / 2)), int(round((y0 + y1 - s) / 2))
    sq = np.zeros((s, s, 4))
    sx0, sy0, sx1, sy1 = max(0, bx), max(0, by), min(fig.shape[1], bx + s), min(fig.shape[0], by + s)
    sq[sy0 - by:sy1 - by, sx0 - bx:sx1 - bx] = fig[sy0:sy1, sx0:sx1]
    small = np.clip(np.stack([np.asarray(Image.fromarray(sq[..., c].astype(np.float32), "F")
                                         .resize((ICON_INNER, ICON_INNER), Image.LANCZOS)) for c in range(4)], -1),
                    0, 1)
    rgb = np.where(small[..., 3:4] > 1e-4, small[..., :3] / np.maximum(small[..., 3:4], 1e-4), 0)
    out = np.zeros((ICON_CELL, ICON_CELL, 4))
    o = (ICON_CELL - ICON_INNER) // 2
    out[o:o + ICON_INNER, o:o + ICON_INNER, :3] = np.clip(rgb, 0, 1)
    out[o:o + ICON_INNER, o:o + ICON_INNER, 3] = small[..., 3]
    return (out * 255).round().astype(np.uint8)


def icon_cells(ids):
    """{move: its key-pose icon's cell} as FigureIcons.lua stands (the lines write_icons wrote), for the library's
    moves (`ids`, moves_json)."""
    if not os.path.exists(ICONS_LUA):
        return {}
    key = {i: m for m, i in ids.items()}
    with open(ICONS_LUA) as fh:
        lines = re.findall(r"^\t\[(\d+)\] = (\d+),", fh.read(), re.M)
    return {key[int(i)]: int(k) for i, k in lines if int(i) in key}


def icon_sheet(path):
    """An icon sheet as it stands: (each pixel's palette index, the palette as RGBA rows); None without the file."""
    if not os.path.exists(path):
        return None
    with Image.open(path) as im:
        im.apply_transparency()                        # the tRNS chunk's alphas into the palette
        return np.array(im), np.array(im.getpalette("RGBA"), np.uint8).reshape(-1, 4)


def to_palette(cell, pal):
    """An RGBA cell as indices into `pal` (RGBA rows): each pixel its nearest colour, the colours weighed by their
    alpha, so what a clear pixel hides counts for nothing. No dither: measured on 48 icons against their renders
    (2026-11-26), the nearest colours of their own sheet's palette lie closer to the render than pngquant's dithered
    cell (0.63 against 0.75 levels a channel on average, the worst pixel 47 against 227), another sheet's as close."""
    def weighed(c):
        c = c.astype(np.float32)
        return np.concatenate([c[..., :3] * c[..., 3:] / 255, c[..., 3:]], -1)
    return ((weighed(cell)[:, :, None] - weighed(pal)) ** 2).sum(-1).argmin(-1).astype(np.uint8)


def write_icons(cells, kept, ids):
    """Media/MoveIcons.png and, past 256 cells, Media/MoveIcons2.png, past 512 Media/MoveIcons3.png (16 x 16 cells of
    64 px each, a 256-colour palette PNG) and FigureIcons.lua, the cell of each move id, its index running on from one
    sheet into the next (generated, never hand-edited): `cells`, this build's ({move: its RGBA cell}), and `kept`,
    every other move's as the sheets stand ({move: its cell there}), never read from the build folder, which holds
    only the moves this machine rendered.

    A sheet that holds a kept cell keeps its palette, and a kept cell where it stands every pixel: the build's cells,
    and a kept cell whose index moved (a move before it left the library), are written into the sheet as that
    palette's nearest colours (to_palette, exact for a cell of the same sheet), so no kept cell is quantised again and
    a sheet nothing changed in is not written at all. Only a sheet of this build's cells alone (a build of the whole
    library, a new sheet) is composed and quantised whole by pngquant, whose versions give different bytes."""
    order = sorted(set(cells) | set(kept), key=lambda m: ids[m])
    per = ICON_GRID * ICON_GRID
    if len(order) > per * len(ICONS_PNG):
        raise SystemExit(f"{len(order)} key-pose icons: the sheets hold {per * len(ICONS_PNG)} (build.py ICONS_PNG)")
    old = [icon_sheet(path) for path in ICONS_PNG]

    def box(k):
        r, q = divmod(k % per, ICON_GRID)
        return slice(r * ICON_CELL, (r + 1) * ICON_CELL), slice(q * ICON_CELL, (q + 1) * ICON_CELL)

    def cell(m):
        if m in cells:
            return cells[m]
        index, pal = old[kept[m] // per]
        return pal[index[box(kept[m])]]

    for n, path in enumerate(ICONS_PNG):
        part = order[n * per:(n + 1) * per]
        if not part:
            break
        if old[n] and any(m in kept for m in part):
            index, pal = old[n]
            sheet = index.copy()
            for k, m in enumerate(part):
                if kept.get(m) != n * per + k:                 # this build's, or a kept cell from another place
                    sheet[box(k)] = to_palette(cell(m), pal)
            clear = to_palette(np.zeros((1, 1, 4), np.uint8), pal)
            for k in range(len(part), per):                    # past the last cell: clear, whatever stood there
                sheet[box(k)] = clear
            if np.array_equal(sheet, index):
                continue
            out = Image.frombytes("P", sheet.shape[::-1], sheet.tobytes())
            out.putpalette(pal.tobytes(), "RGBA")
            out.save(path)
            P.sh("oxipng", "-q", "-o", "4", "--nx", "--strip", "all", path)       # --nx: the palette as it is
            continue
        sheet = np.zeros((ICON_GRID * ICON_CELL, ICON_GRID * ICON_CELL, 4), np.uint8)
        for k, m in enumerate(part):
            sheet[box(k)] = cell(m)
        raw = os.path.join(BUILD, f"icons_rgba{n + 1}.png")
        Image.fromarray(sheet, "RGBA").save(raw)
        P.sh("pngquant", "--force", "--speed", "1", "256", "--output", path, raw)
        P.sh("oxipng", "-q", "-o", "4", "--strip", "all", path)
    lines = [f"\t[{ids[m]}] = {k}, -- {m}" for k, m in enumerate(order)]
    with open(ICONS_LUA, "w") as fh:
        fh.write("-- Generated by tools/figures (make figures): the key-pose icon cell of each move id in\n"
                 "-- Media/MoveIcons.png, cells 0-255, Media/MoveIcons2.png, cells 256-511, and Media/MoveIcons3.png,\n"
                 "-- cells 512-767 (16 x 16 cells of 64 px each, row-major). Never hand-edited.\n"
                 "local _, ns = ...\n\nns.FigureIcons = {\n" + "\n".join(lines) + "\n}\n")


# ---------------------------------------------------------------- variants


def variant_entry(spec, ref_entry, tick_phase, ends=None):
    """A timing variant's table on its reference move's cells: at each of its ticks the cell its reference shows at that
    tick of its own (motion.variant_ticks); 0 bytes of art. The key pose, the fault still and the phases that end a rep
    (`ends`, the reference's rep_ends) are its reference's."""
    cells = P.shown_at_ticks([ref_entry["seq"][i:i + 2] for i in range(0, len(ref_entry["seq"]), 2)])
    ticks = motion.variant_ticks(spec, tick_phase)
    shown, phase = [cells[int(t)] for t, _ in ticks], [p for _, p in ticks]
    entry = {"ref": spec["variant_of"], "ticks": len(shown), **motion.run_table(shown, phase, bool(ref_entry["fade"])),
             "mirror": bool(spec.get("mirror")), "key": ref_entry["key"], "key_cap": ref_entry["key_cap"]}
    entry.update({k: ref_entry[k] for k in ("fault", "fault_cap") if k in ref_entry})   # its reference's fault still
    entry.update(motion.rep_counts(ends, phase))
    return entry


# ---------------------------------------------------------------- the pack

def write_pack(entries, files):
    """QuestPump_FigArmor/: s/<move>.<sha8>.png and s/<move>.t.<sha8>.png, pack.json, Manifest.lua and the TOC, the
    content version raised when the moves' data changed. Sheets no entry names are listed (prune them with --prune)."""
    # QuestPump's Interface line (the packager uploads every TOC's values) and its icon (the AddOns list's row), read
    # before anything is written so a TOC without them stops the build with the pack untouched
    with open(os.path.join(ROOT, "QuestPump.toc"), encoding="utf-8") as fh:
        main = [l.strip() for l in fh]
    interface, icon = (next((l for l in main if l.startswith(k)), None) for k in ("## Interface:", "## IconTexture:"))
    if not interface or not icon:
        raise SystemExit("QuestPump.toc lacks its ## Interface: or ## IconTexture: line; the pack's TOC copies both")
    sdir = os.path.join(PACK_DIR, "s")
    os.makedirs(sdir, exist_ok=True)
    moves = {}
    for m, e in entries.items():
        e = dict(e)
        if m in files:
            for k, src, ext in (("file", files[m][0], "png"), ("tint", files[m][1], "png")):
                h = P.sha256(src)[:8]
                rel = f"s/{m}.{h}.{ext}" if k == "file" else f"s/{m}.t.{h}.{ext}"
                dst = os.path.join(PACK_DIR, rel)
                if not os.path.exists(dst):
                    shutil.copyfile(src, dst)
                    NEW_FILES.append(rel)
                e[k] = rel
        moves[m] = e
    digest = sha8(moves)
    old = {}
    pj = os.path.join(PACK_DIR, "pack.json")
    if os.path.exists(pj):
        with open(pj) as fh:
            old = json.load(fh)
    version = old.get("pack", 0) + (0 if old.get("digest") == digest else 1)
    data = {"figure": "armor", "pack": version, "digest": digest, "hz": P.HZ, "box": P.BOX, "bg": list(P.BG),
            "path": f"Interface\\AddOns\\{PACK_NAME}\\", "moves": moves}
    lua = json.loads(json.dumps(data))
    for e in lua["moves"].values():
        for k in ("file", "tint"):
            if k in e:
                e[k] = e[k].replace("/", "\\")
    with open(os.path.join(PACK_DIR, "Manifest.lua"), "w") as fh:
        fh.write("-- Generated from pack.json by tools/figures (make figures); never hand-edited. Cells are 0-based;\n"
                 "-- seq = { cell, ticks, ... } at hz ticks per second; fade lists the 1-based runs that cross-fade\n"
                 "-- into the next; caps the phase at each run's start (a phase begins a run too); mirror flips the\n"
                 "-- cell; a variant draws on its ref's sheet. key is the key pose's cell and key_cap its phase;\n"
                 "-- fault, where a move has one, is the cell of its fault still (the sheet's last, never in seq)\n"
                 "-- and fault_cap its caption's key; counts, where a loop shows more than one rep, the tick at which\n"
                 "-- each rep but the last ends.\n"
                 f"QuestPumpFigures = QuestPumpFigures or {{}}\nQuestPumpFigures.armor = {P.lua_value(lua)}\n")
    with open(pj, "w") as fh:
        json.dump(data, fh, indent=1, sort_keys=True)
        fh.write("\n")
    with open(os.path.join(PACK_DIR, f"{PACK_NAME}.toc"), "w") as fh:
        fh.write(f"{interface}\n## Title: QuestPump Figures\n"
                 "## Notes: The animated move figures for QuestPump (loaded on demand).\n"
                 f"{icon}\n"
                 "## Group: QuestPump\n## LoadOnDemand: 1\n## Dependencies: QuestPump\n"
                 f"## Version: @project-version@\n## X-QuestPump-Pack: {version}\n\nManifest.lua\n")
    named = {os.path.basename(e[k]) for e in moves.values() for k in ("file", "tint") if k in e}
    orphans = sorted(set(os.listdir(sdir)) - named)
    if orphans:
        if "--prune" in sys.argv:
            for o in orphans:
                os.remove(os.path.join(sdir, o))
            print("pruned", len(orphans), "old sheets")
        else:
            print("old sheets no move names (make figures ARGS=--prune removes them):", ", ".join(orphans))
    return data


# ---------------------------------------------------------------- films, the pairs, contact sheets

def scratch(move):
    """A folder of the calling run's own in build/loops/<move>/ (SCRATCH) for what it reads once and deletes: the
    build folder is a cache that runs share, and a run must never read a cell another is writing or deleting."""
    d = os.path.join(BUILD, "loops", move)
    os.makedirs(d, exist_ok=True)
    return tempfile.mkdtemp(prefix=SCRATCH, dir=d)


def cell_px(geo, px=LOOP_PX):
    """The move's cell (w, h) where the 192 px box is `px` square, both sides even."""
    return tuple(round(geo[k] * px / P.BOX / 2) * 2 for k in ("w", "h"))


def film_place(geo):
    """Where a film's square holds the move's cell: (left, top, width, height), centred."""
    w, h = cell_px(geo)
    return (LOOP_PX - w) // 2, (LOOP_PX - h) // 2, w, h


def master_picture(geo, src, i):
    """Frame i of render folder `src` as a picture of the master (masters.py), at the crop's own pixels: the base (the
    figure on the card, its floor under it and its prop over it, figures.layers) and the tint, split from its cloth's
    two ends (pack.split_ends), and the cover of the figure and its prop. Every picture of a move is cut with one crop
    (`geo`), so they register with each other."""
    g, own = os.path.join(src, "ground"), dict(geo, w=geo["crop"][2], h=geo["crop"][3])
    prop = os.path.join(g, "prop", f"p{i:04d}.png")
    prop = prop if os.path.exists(prop) else None
    with tempfile.TemporaryDirectory() as d:
        base, tint = P.split_ends(*(P.load16(P.compose(
            os.path.join(d, f"{end}.png"), own, figure=fig_paths(src, end, i),
            floor=os.path.join(g, "floor", f"g{i:04d}.png"), prop=prop, lights=fig_paths(src, P.ENDS[0], i)[0]))
            for end in P.ENDS))
    return P.q8(base), P.q8(tint), P.cover([fig_paths(src, P.ENDS[0], i)[0], *([prop] if prop else [])], geo["crop"])


FILM_FLOOR = 16                 # a film's floor in half the style's samples: a level off on 0.7 % of its pixels, two
#                                 thirds of the time (2026-12-21); its props keep the samples they have
FILM_JOB = 120                  # the ticks one Blender job renders for a film at most, so six at work beside other
#                                 sessions' builds stay under figures.BLENDER_TIMEOUT and a stopped run loses little
# A film's quiet stretches (drawn): how many ticks to each side, and how little (cm) everything moves in them, for a
# tick to be quiet; and how near (cm; half a pixel at LOOP_PX) two quiet ticks lie to share a picture. The ticks
# are the longest an arm eases past its tasset (armor_model.ARM_CLEAR: 25 degrees at 1.5 a tick)
QUIET_TICKS, QUIET_CM, SAME_CM = 17, 3.0, 0.1


def drawn(track):
    """The tick whose render the film shows at each tick: its own, but in a quiet stretch (a hold's breath, a pause)
    the first quiet tick of the loop that lies within SAME_CM of it at every joint, the cloth, the held items and the
    light: a breath passes each of its poses four times and more. Only quiet ticks share, since the renderer eases an
    arm past its tasset over the ticks round it (armor_model.arm_turns), so the same joints beside a move, or beside a
    hand that lands or lets go (it holds its arm's turn back), may draw another arm. A loop whose prop moves (a belt,
    stairs), or whose items change their form, draws every tick."""
    frames = track["frames"]
    n = len(frames)
    every = list(range(n))
    if n <= 2 * QUIET_TICKS or any(p.get("scroll") or p.get("belt") for p in track["props"]):
        return every

    def numbers(v):
        if isinstance(v, dict):
            for k in sorted(v):
                yield from numbers(v[k])
        elif isinstance(v, (list, tuple)):
            for x in v:
                yield from numbers(x)
        elif isinstance(v, (int, float)):
            yield float(v)
    # in cm: a helm's turn as its edge's way (30 cm from the neck), 0.01 of light as 0.1, the ribbon's lie as its edge's
    rows = [[*numbers([fr["joints"], fr["sash"], fr["items"]]), *(30 * x for x in fr["head_l"]), 10 * fr["glow"],
             *(3 * r for r in fr["sash_rest"])] for fr in frames]
    if len({len(r) for r in rows}) > 1:
        return every
    at = np.array(rows, np.float32)
    hands = np.array([[side in fr[k] for k in ("held_arms", "planted_arms") for side in ("near", "far")]
                      for fr in frames])
    quiet = np.ones(n, bool)
    for k in range(1, QUIET_TICKS + 1):
        for shift in (k, -k):
            quiet &= np.abs(at - np.roll(at, shift, 0)).max(1) <= QUIET_CM
            quiet &= (hands == np.roll(hands, shift, 0)).all(1)
    shown, kept = every, []
    for i in np.nonzero(quiet)[0].tolist():
        near = [j for j in kept if np.abs(at[i] - at[j]).max() <= SAME_CM]
        if near:
            shown[i] = near[0]
        else:
            kept.append(i)
    return shown


def film_record(move):
    """build/loops/<move>/film.json, what the move's films in the build folder were made from: `master`, its master's
    sha256, `form` (film_form), `still`, the tick its still shows, and each film's sha256 (publish.LOOPS,
    publish.FILMS); empty when there is none."""
    path = os.path.join(BUILD, "loops", move, "film.json")
    try:
        with open(path) as fh:
            return json.load(fh)
    except (OSError, ValueError):
        return {}


def record_film(move, rec):
    path = os.path.join(BUILD, "loops", move, "film.json")
    part = f"{path}.{os.getpid()}.part"
    with open(part, "w") as fh:
        json.dump(rec, fh)
    os.replace(part, path)


def film_form():
    """What decides a film's bytes, and its stills', besides its master."""
    return sha8([FILM_COLOUR, ENCODINGS, publish.SIDE, publish.TINT, publish.VERSION])


def film_stands(move, track, still, fault=False):
    """The crop of the move's films in the build folder when they and the stills beside them are this track's (its still
    at the tick `still`, with its fault still where `fault`) in this form, whole, else None: a stopped run of many films
    goes on past them."""
    rec, master = film_record(move), masters.record(move)
    if not master_stands(master, track, fault) or \
            [rec.get(k) for k in ("master", "form", "still")] != [master["sha256"], film_form(), still]:
        return None
    for folder in ENCODINGS:
        path = os.path.join(BUILD, folder, f"{move}.mp4")
        if not os.path.exists(path) or P.sha256(path) != rec.get(folder):
            return None
    return master["geo"]


def film_layers(track, ticks):
    """The folder of a film's layers, build/render/<move>/<track sha8>/film/: the cloth's two ends (pack.ENDS) and the
    ground of `ticks`, FILM_JOB of them a job, a tick whose layers are whole never again."""
    d, tp = os.path.join(render_folder(track), "film"), figures.write_track(track)
    for k in range(0, len(ticks), FILM_JOB):
        job = ticks[k:k + FILM_JOB]
        render_figure(tp, d, job, P.ENDS, os.path.join(d, f"log_figure_{k}.txt"))
        render_ground(tp, d, job, bool(track["props"]), os.path.join(d, f"log_ground_{k}.txt"), FILM_FLOOR)
    return d


def link(src, dst):
    """`dst` as another name of the render `src`, whatever stood there."""
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    part = f"{dst}.{os.getpid()}.part"
    os.link(src, part)
    os.replace(part, dst)


def fault_folder(track):
    """The name of the render folder of a track's fault still."""
    return os.path.basename(render_folder(motion.fault_track(track), "fault."))


def master_stands(rec, track, fault, every=False):
    """Whether a master's record `rec` is this track's, with its fault still where `fault` and, with `every`, a picture
    of its own for every tick."""
    return (rec.get("folder") == os.path.basename(render_folder(track)) and rec["every"] in (every, True)
            and rec["fault"] == (fault_folder(track) if fault else None))


PICTURES = 16                   # the pictures of a master held at once (about 10 MB each)


def film_master(move, track, geo=None, every=False, fault=False, only=None):
    """The record of the move's master (masters.py), drawn first where it does not stand: one picture a tick (quiet
    ticks share theirs, `drawn`, but with `every`; `only` that tick, an extra's still) and with `fault` its fault
    still, cut with `geo` where the caller has it (the pack's own of this build, a timing variant's reference's), else
    by the pack's rule over these renders and its fault still's. So a film shows each tick of its motion and never the
    game pack's few stored frames (2026-12-21: 12 different pictures a second until then, a hold still for most of its
    loop). It renders the layers of each tick it draws (film_layers) and deletes them once
    the master is written (5 MB a tick: about 500 GB over the library)."""
    rec = masters.record(move)
    if master_stands(rec, track, fault, every) and geo in (None, rec["geo"]):
        return rec
    top, n = render_folder(track), len(track["frames"])
    show = [only] if only is not None else list(range(n)) if every else drawn(track)
    ticks = sorted(set(show))
    d, props = film_layers(track, ticks), bool(track["props"])
    if geo is None:
        geo = P.geometry([fig_paths(d, P.ENDS[0], i)[0] for i in ticks], motion.prop_box(track, 2 * CELL),
                         room_2x=0 if props else 40, hold=fault_box(track)[1] if "_fault" in track else None)
    source = [(d, i) for i in ticks] + ([(render_fault(track)[0], track["key"])] if fault else [])

    def pictures():
        for k in range(0, len(source), PICTURES):
            yield from P.POOL.map(lambda s: master_picture(geo, *s), source[k:k + PICTURES])
    masters.write(move, {"folder": os.path.basename(top), "geo": geo, "every": every, "ticks": ticks, "show": show,
                         "fault": fault_folder(track) if fault else None, "size": geo["crop"][2:]}, pictures())
    shutil.rmtree(d, ignore_errors=True)
    if not os.listdir(top):
        os.rmdir(top)
    return masters.record(move)


def film_frames(move, rec, into):
    """The pictures of a move's film, cut from its master `rec` into the folder `into`, one a tick (a path each; quiet
    ticks share theirs): the base on the card in the top LOOP_PX square, the tint on black in the square from row
    publish.TINT, black between, each centred as the move's cell (film_place)."""
    size = cell_px(rec["geo"])
    paths = {i: os.path.join(into, f"f{i:04d}.png") for i in rec["ticks"]}

    def one(picture):
        tick, base, tint, _ = picture
        frame = np.zeros((publish.TINT + LOOP_PX, LOOP_PX, 3), np.uint8)
        frame[:LOOP_PX] = masters.square(masters.cell(base, size), LOOP_PX, P.BG)
        frame[publish.TINT:] = masters.square(masters.cell(tint, size), LOOP_PX, 0)
        Image.fromarray(frame).save(paths[tick], compress_level=1)
    pictures = (p for p in masters.pictures(move, rec) if p[0] is not None)
    while batch := list(itertools.islice(pictures, PICTURES)):
        list(P.POOL.map(one, batch))
    return [paths[i] for i in rec["show"]]


# The films' colour, tagged as what it is: ffmpeg's RGB to YUV with BT.601's matrix in the limited range (its own
# default, made explicit), named so in the HEVC VUI and the MP4's colr box with BT.709's primaries and transfer, so no
# decoder guesses the matrix from the frame size (AOSP ColorUtils' default takes BT.601 only up to 720 x 576, BT.709
# at the stacked film's size) and every one reads the frames back as publish.py's ffmpeg does (ffprobe, 2026-10-06:
# the tags in the stream, the pixels the untagged encode's)
FILM_COLOUR = ("scale=out_color_matrix=bt601:out_range=tv,format=yuv420p,"
               "setparams=colorspace=smpte170m:color_primaries=bt709:color_trc=bt709:range=tv")
# The two encodings of every film, by the folder each goes to (build/<folder>/<move>.mp4, publish.py's
# contract/figures/<folder>/): the phones' HEVC (hvc1) with x265's dark-biased adaptive quantisation (aq-mode 3), which
# keeps the encoder's ghosts of a moving cloth out of the tint half, where a phone would light them in the class colour
# (README, "The films"), and its 64-px coding tree blocks pinned (ctu 64, its default), on which publish.py lays the
# tint; and the desktop app's H.264 (avc1, slice 35) with x264's own aq-mode 3, its index first in the file (faststart)
# for the web view's player. The slow presets and the crf are 2026-12-21's: a picture for every tick at the size and
# the scores the few stored ones had (README, "The encoders"). One key frame a film (`-g`, longer than any loop), as the
# players' seeks assume (figure.js): the encoders' default sets a second one after 250 frames, and in a hold that frame
# flickered, the still figure's edges drawn anew (2026-12-22).
ENCODINGS = {
    publish.LOOPS: ["-c:v", "libx265", "-preset", "slower", "-crf", "37", "-g", "900", "-x265-params",
                    "aq-mode=3:ctu=64", "-tag:v", "hvc1"],
    publish.FILMS: ["-c:v", "libx264", "-preset", "veryslow", "-tune", "animation", "-crf", "31", "-g", "900",
                    "-x264-params", "aq-mode=3", "-tag:v", "avc1", "-movflags", "+faststart"],
}


def encode(frames, into):
    """The film of `frames` (a picture a tick, a path each) at P.HZ in FILM_COLOUR, once in each of ENCODINGS, into
    `into` (a folder of the caller's own): {folder: its file}. Raises when ffmpeg fails.

    The listing names one image a tick and ffmpeg stamps them itself, P.HZ a second (`-r` before the input), never
    a `duration` a tick: that is rounded into the images' own 1/25 s time base, where every sixth tick's stamp falls
    on its neighbour's, so the film shows tick 6k + 3's frame at tick 6k + 2 too and never tick 6k + 2's own (step
    jacks, each film frame matched to its stored frame, 2026-11-18)."""
    listing = os.path.join(into, "list.txt")
    with open(listing, "w") as fh:
        for path in frames:
            fh.write(f"file '{path}'\n")
    made = {}
    for folder, codec in ENCODINGS.items():
        made[folder] = os.path.join(into, f"{folder}.mp4")
        subprocess.run(["ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-r", str(P.HZ), "-f", "concat", "-safe", "0",
                        "-i", listing, "-vf", FILM_COLOUR, *codec, made[folder]], check=True)
    return made


def write_loop(move, frames, rec, still):
    """A move's films (slice 29; a crimson loop from slice 11) of its pictures `frames` (film_frames; publish.py's
    layout) from its master `rec`, in both ENCODINGS, which replace the last good pair only once both are written, and
    their record (film_stands), so its stills (write_stills, the one at the tick `still`) are written before."""
    own = scratch(move)
    try:
        made = {"master": rec["sha256"], "form": film_form(), "still": still}
        for folder, part in encode(frames, own).items():
            os.makedirs(os.path.join(BUILD, folder), exist_ok=True)
            made[folder] = P.sha256(part)
            os.replace(part, os.path.join(BUILD, folder, f"{move}.mp4"))
        record_film(move, made)
    finally:
        shutil.rmtree(own, ignore_errors=True)


# A pack cell is in a film where one of its ticks' pictures lies within PACK_MEAN levels of it in the mean over what
# the cell draws (its pixels off the card) inside the floor's faded edge: the sheet's palette and the film's second
# scaling move a cell by 3 to 4, the pose of a few ticks on by 5 (a slow press) to 40 (a jump)
PACK_MEAN = 5.0


def unlike_pack(entry, sheet, geo, frames, png=None):
    """What keeps a film from showing what the game shows, or None: its length or its crop not the pack entry's, or a
    cell of the pack (`sheet`, the owner's entry; `png` its sheet where the pack does not hold it yet) no picture of
    the ticks that play it shows (PACK_MEAN). So `figures.py films` never pairs a film with a pack built from another
    motion, style or crop; a small change of the armour's look can stay under PACK_MEAN, so that one is `make figures`.
    A timing variant's cells are its reference's, whose own film was read against them: its table shows the nearest
    whole tick where its film draws the tick itself, a few levels off in a fast phase."""
    runs = [entry["seq"][i:i + 2] for i in range(0, len(entry["seq"]), 2)]
    cell_at = P.shown_at_ticks(runs)
    if len(cell_at) != len(frames):
        return f"its motion has {len(frames)} ticks, its pack entry {len(cell_at)}"
    if [geo["w"], geo["h"]] != sheet["size"]:
        return f"its crop is {geo['w']} x {geo['h']}, its pack entry's {sheet['size'][0]} x {sheet['size'][1]}"
    if entry is not sheet:
        return None
    cells = P.unpack(P.load8(png or os.path.join(PACK_DIR, sheet["file"])), sheet)
    x, y, w, h = film_place(geo)
    e = P.FADE_PX
    seen = {}

    def small(path):
        if path not in seen:
            base = Image.open(path).convert("RGB").crop((x, y, x + w, y + h))
            seen[path] = np.asarray(base.resize((geo["w"], geo["h"]), Image.Resampling.LANCZOS)).astype(np.int16)
        return seen[path]
    card, worst = np.array(P.BG, np.int16), (0.0, 0)
    for c in sorted(set(cell_at)):
        want = cells[c].astype(np.int16)
        ink = (np.abs(want - card).max(2) > 2)[e:-e, e:-e]
        worst = max(worst, (min(float(np.abs(small(f) - want)[e:-e, e:-e][ink].mean())
                                for f in {frames[t] for t, k in enumerate(cell_at) if k == c}), c))
    return f"its pack entry's cell {worst[1]} is {worst[0]:.1f} levels from every picture of its ticks" \
        if worst[0] > PACK_MEAN else None


def write_stills(move, rec, tick, key=None, side=publish.SIDE):
    """The stills the apps draw, cut from the move's master `rec` at `side` px, in build/stills/: <move>.webp, the
    picture the film shows at `tick` with its card keyed out by its cover, and with the fault still in the master the
    right-versus-wrong pair (slice 22), <move>.key.webp, the picture at the key tick `key`, and <move>.fault.webp, both
    on the card and without the square's margins (the move's cell alone, as the apps lay the two side by side), so they
    register with each other and with the loop. Beside each its tint (slice 29; `.t.webp`),
    with which a phone draws it in the class colour as the game's View:ShowPair does. They replace the old ones only
    once all are written."""
    size, own = cell_px(rec["geo"], side), scratch(move)
    want = {rec["show"][tick]: [""]}
    if rec["fault"]:
        want.setdefault(rec["show"][key], []).append(".key")
        want[None] = [".fault"]
    out = os.path.join(BUILD, publish.STILLS)
    os.makedirs(out, exist_ok=True)
    try:
        for i, base, tint, cover in masters.pictures(move, rec):
            if i not in want:
                continue
            cells = [masters.cell(a, size) for a in (base, tint, cover)]
            for name in want[i]:
                b, t, c = cells if name else (masters.square(a, side, g) for a, g in zip(cells, (P.BG, 0, 0)))
                publish.write_still(b, t, None if name else c, os.path.join(own, move + name))
        for name in os.listdir(own):
            os.replace(os.path.join(own, name), os.path.join(out, name))
    finally:
        shutil.rmtree(own, ignore_errors=True)


def build_extra(name, track):
    """An extra (motion.py `extra`; slice 45), from its master as a move is (film_master). A reaction (`once`,
    2026-12-21) has its films, and its still is their last picture, on which it ends; any other extra its key pose
    alone, in publish.EXTRA_SIDE's square. No pack entry, icon or contact sheet. Returns its report line."""
    n = len(track["frames"])
    if not track["_once"]:
        rec = film_master(name, track, only=track["key"])
        write_stills(name, rec, 0, side=publish.EXTRA_SIDE)
        return {"move": name, "extra": True, "still": publish.EXTRA_SIDE}
    if film_stands(name, track, n - 1) is None:
        rec, own = film_master(name, track), scratch(name)
        try:
            write_stills(name, rec, n - 1)
            write_loop(name, film_frames(name, rec, own), rec, n - 1)
        finally:
            shutil.rmtree(own, ignore_errors=True)
    return {"move": name, "extra": True, "frames": n}


def contact_sheet(move, out, entry):
    """Every stored cell of a move, crimson on the card: what Claude reads before David's review. A move with a
    fault ends with a row of its own, the pair as the New-move view shows it: the key pose's cell framed green, then
    the fault still's framed red."""
    cells = [P.load8(out["crimson"][i]) for i in out["stored"]]
    w, h = entry["size"]
    cols = min(8, len(cells))
    rows = math.ceil(len(cells) / cols)
    pair = [(cells[entry["key"]], (70, 150, 70)), (P.load8(out["fault_cell"]), (190, 60, 50))] if "fault" in entry \
        else []
    img = np.empty(((rows + bool(pair)) * (h + 4), max(cols, len(pair)) * (w + 4), 3), np.uint8)
    img[:] = (40, 36, 30)
    for k, c in enumerate(cells):
        r, q = divmod(k, cols)
        img[r * (h + 4) + 2:r * (h + 4) + 2 + h, q * (w + 4) + 2:q * (w + 4) + 2 + w] = c
    for q, (c, frame) in enumerate(pair):
        img[rows * (h + 4):(rows + 1) * (h + 4), q * (w + 4):(q + 1) * (w + 4)] = frame
        img[rows * (h + 4) + 2:rows * (h + 4) + 2 + h, q * (w + 4) + 2:q * (w + 4) + 2 + w] = c
    path = os.path.join(BUILD, "contact", f"{move}.png")
    os.makedirs(os.path.dirname(path), exist_ok=True)
    Image.fromarray(img).save(path)
    return path


# ---------------------------------------------------------------- run

def film_for_pack(move, track, entry, sheet, geo=None, png=None):
    """A move's films under its pack entry, unless they already are this track's (film_stands) in this crop: the entry
    as it stands (`figures.py films`) or as this build made it, whose sheet is still `png`. `sheet` is the entry that
    owns its cells and `geo` the crop where the caller has it (this build's, a timing variant's reference's); without
    one the crop holds the fault still as the pack's does. Where sharing the quiet ticks' pictures (drawn) leaves the
    film unlike the pack, in the crop's size or in an arm the renderer already turns before its joints move (the bound
    twist's release), every tick is drawn. Returns the crop; raises, naming the difference, where a film would not show
    what the pack does (unlike_pack)."""
    fault = entry is sheet and "fault" in entry           # a timing variant's pair is its reference's
    still = publish.key_tick(entry, P.HZ)
    stands = film_stands(move, track, still, fault)
    if stands and geo in (None, stands):
        return stands
    own = scratch(move)
    try:
        for every in (False, True) if entry is sheet else (False,):
            rec = film_master(move, track, geo, every, fault)
            frames = film_frames(move, rec, own)
            wrong = unlike_pack(entry, sheet, rec["geo"], frames, png)
            if not wrong:
                break
        if wrong:
            raise ValueError(wrong if png else f"{wrong} (make figures rebuilds both)")
        write_stills(move, rec, still, track["key"])
        write_loop(move, frames, rec, still)
    finally:
        shutil.rmtree(own, ignore_errors=True)
    return rec["geo"]


def run(moves=None, films=False):
    """The build of `moves` (default: every motion file; a timing variant named builds with its reference move, whose
    cells it plays and whose crop its film takes). Returns the moves it filmed (their files in the build folder are this
    build's, publish.py takes only theirs: a rebuilt move's and each of its timing variants') and a line per move that
    needs another look: a move left unbuilt by its checks or by a failure in its build (its pack entry kept as it was),
    one packed without its fault still, one whose film or contact sheet failed, and a timing variant left out of the
    pack because its reference was rebuilt while its own file does not load, fails its check or does not fit the new
    table (an old table would point at the old cells; without an entry the game shows the key-pose icon). With `films`
    it writes only the films (the module's docstring). An extra (motion.py `extra`) builds its still, a reaction its
    films (build_extra), and is returned with the moves filmed, for publish.py to take; a run that names extras alone
    leaves the game's pack, icons, fixture and review page as they are."""
    specs, broken = figures.load_all()                    # every motion file: the variants and the pack's moves
    old = {}                                              # the pack as it stands
    pj = os.path.join(PACK_DIR, "pack.json")
    if os.path.exists(pj):
        with open(pj) as fh:
            old = json.load(fh)["moves"]
    # each timing variant's reference move (None for every other move), from its file or, where it does not load, from
    # the pack
    ref_of = {m: specs[m].get("variant_of") if m in specs else old.get(m, {}).get("ref")
              for m in set(specs) | set(broken)}
    if moves:
        named = moves.split(",")
        moves = ",".join(dict.fromkeys(named + [ref_of[m] for m in named if ref_of.get(m)]))
    baked, problems = figures.check(moves)
    todo = sorted(m for m in baked if m not in problems)
    extras = [m for m in todo if baked[m][0].get("extra")]
    todo = [m for m in todo if m not in extras]
    # a run that names extras alone never touches the game's pack, icons, fixture or review page
    game = moves is None or any(not specs.get(m, {}).get("extra") for m in moves.split(","))
    ids = moves_json()
    left = {m: f"not built, its motion check fails: {found[0]}" for m, found in problems.items()}
    results, filmed = {}, []        # filmed: whole in the build folder (a failed film may be another run's)
    stills = []                     # the extras whose stills or films this run wrote
    if films:
        left.update({m: "not built: this extra has no film (make figures MOVES=... builds its still)"
                     for m in extras if moves and not baked[m][0].get("once")})
        extras = [m for m in extras if baked[m][0].get("once")]

    def variants(ref):
        return sorted(m for m, r in ref_of.items() if r == ref)

    def table(m, ref_entry):
        """A timing variant's table on its reference's cells (variant_entry); raises when its file does not load, fails
        its check or does not fit."""
        if m in problems or m in broken:
            raise ValueError((problems.get(m) or broken[m])[0])
        ref, track = baked[ref_of[m]]
        return variant_entry(specs[m], ref_entry, [fr["phase"] for fr in track["frames"]], ref.get("rep_ends"))

    def film(move, make):
        """One move's films in a worker: `make` writes them; whatever it raises is that move's line."""
        try:
            out = make()
            filmed.append(move)
            print(json.dumps({"filmed": move, "of": len(todo)}), flush=True)
            return out
        except Exception as err:
            left[move] = f"its film failed: {type(err).__name__}: {err}"

    def variant_track(m):
        return motion.retimed(specs[m], *baked[ref_of[m]])

    def packed(m):
        """The films of a move and its timing variants under the pack as it stands (`films`)."""
        if m not in old:
            left[m] = "not filmed: the pack does not hold it (make figures builds both)"
            return
        spec, track = baked[m]
        wrong = motion.table_problem(spec, track, old[m])
        if wrong:
            left[m] = f"not filmed: {wrong} (make figures rebuilds both)"
            return
        geo = film(m, lambda: film_for_pack(m, track, old[m], old[m]))
        for v in variants(m) if geo else []:
            try:
                same = json.loads(json.dumps(table(v, old[m]))) == old.get(v)
            except Exception as err:
                left[v] = f"not filmed, its table does not fit {m}: {err}"
                continue
            if not same:
                left[v] = "not filmed: its table is not its pack entry (make figures rebuilds both)"
                continue
            film(v, lambda v=v: film_for_pack(v, variant_track(v), old[v], old[m], geo))

    def built(m):
        """One move's build and then its films, its timing variants' with them, in the build's crop: the pack takes the
        entry and the sheets whatever becomes of a film."""
        spec, track = baked[m]
        out = build_move(m, spec, track)
        film(m, lambda: film_for_pack(m, track, out["entry"], out["entry"], out["geo"], out["base"]))
        for v in variants(m):
            if v not in problems and v not in broken:
                film(v, lambda v=v: film_for_pack(v, variant_track(v), table(v, out["entry"]), out["entry"], out["geo"],
                                                  out["base"]))
        return out

    with ThreadPoolExecutor(figures.JOBS) as pool:
        running = {m: pool.submit(packed if films else built, m) for m in todo}
        posing = {m: pool.submit(build_extra, m, baked[m][1]) for m in extras}
        for m in extras:
            try:
                print(json.dumps(posing[m].result()), flush=True)
                stills.append(m)
            except Exception as err:
                left[m] = f"its still or film was not built: {type(err).__name__}: {err}"
        for move in todo:
            try:
                out = running[move].result()
            except Exception as err:
                left[move] = f"not built, its pack entry kept: {type(err).__name__}: {err}"
                continue
            if films:
                continue
            results[move] = out
            print(json.dumps({"move": move, **out["report"]}), flush=True)
            if out["report"].get("fault_dropped"):
                left[move] = (f"packed without its fault still: its armour passes the loop's crop margin by "
                              f"{out['report']['fault_dropped']} render px")
    pruned = len(prune(baked, sorted(filmed if films else results) + stills))
    if pruned:
        print(f"pruned {pruned} old render {'folder' if pruned == 1 else 'folders'}")
    if films or not game:
        return sorted(filmed + stills), [f"{m}: {line}" for m, line in sorted(left.items())]
    # the pack keeps every move already in it that this run did not rebuild
    entries = {m: e for m, e in old.items()}
    files = {}
    for m, out in results.items():
        entries[m] = out["entry"]
        files[m] = (out["base"], out["tint"])
    for m in sorted(ref_of):                              # the timing variants of the rebuilt moves
        if ref_of[m] not in results:
            continue
        try:
            entries[m] = table(m, results[ref_of[m]]["entry"])
        except Exception as err:
            entries.pop(m, None)
            if m in filmed:
                filmed.remove(m)
            left[m] = f"left out of the pack, {ref_of[m]} was rebuilt and its table could not follow: {err}"
    for m in list(entries):
        if m not in specs and m not in broken:            # its motion file is gone
            del entries[m]
    for m in files:                                       # an unchanged entry keeps its old file names
        entries[m].pop("file", None)
        entries[m].pop("tint", None)
    for m, e in old.items():
        if m in entries and m not in files and "file" in e:
            entries[m]["file"], entries[m]["tint"] = e["file"], e["tint"]
    data = write_pack(entries, files)
    # a library move's icon is its sheet owner's; the sheets keep the cell of every move this run did not rebuild
    cells = {m: results[ref_of[m] or m]["icon"] for m in ref_of if m in ids and (ref_of[m] or m) in results}
    kept = {m: k for m, k in icon_cells(ids).items() if m in ref_of and m not in cells}
    NEW_FILES.extend(os.path.relpath(p, ROOT) for p in ICONS_PNG if not os.path.exists(p))
    write_icons(cells, kept, ids)
    for m, out in results.items():
        try:
            contact_sheet(m, out, data["moves"][m])
        except Exception as err:
            left[m] = f"packed, but its contact sheet failed: {type(err).__name__}: {err}"
    steps.write_fixture(data)
    import review
    review.write(data, {m: out["report"] for m, out in results.items()}, specs)
    print(json.dumps({"pack": data["pack"], "moves": len(data["moves"]),
                      "bytes": sum(os.path.getsize(os.path.join(PACK_DIR, e[k])) for e in data["moves"].values()
                                   for k in ("file", "tint") if k in e)}))
    if NEW_FILES:
        print(f"{len(NEW_FILES)} new files in the game's folders: quit and start the game client again to see them "
              "(a /reload shows the green missing-texture fill)")
    return sorted(filmed + stills), [f"{m}: {line}" for m, line in sorted(left.items())]
