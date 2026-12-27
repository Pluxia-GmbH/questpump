"""The move figures outside the game: the phones' (design v3 §11, 2026-10-04: bundled in both phone apps, never
downloaded), the watches' (their own pack, 2026-10-21), the desktop app's (slice 35) and questpump.com's. The one
committed source of them all is `contract/figures/`, which the iPhone app bundles as folder references
(apple/project.yml) and the Android phone app as its assets (android/phone figureAssets, a FolderAssets task), both
without `films/`, the desktop app's alone, and `watch/`, the watch apps' alone, and whose films and stills the site's
pages import at build time (since 2026-10-09, sharper than the pack's sheets the site's hero played before); written
and pruned here and checked by `--check`.

    contract/figures/loops/<owner>.mp4    each owner's film of the current build (HEVC hvc1, one rep at 30 fps), the
                                          bytes build.py wrote from the move's master (masters.py); every library move
                                          is its own owner (2026-10-09: a timing variant's film is its reference's
                                          motion at the variant's times, so it plays at the variant's tempo), a picture
                                          of its own for every tick that moves (2026-12-21); since slice 29 a stacked
                                          film, SIDE wide and TINT + SIDE high: the base (the sash and the crest a very
                                          dark indigo, the cloth's light removed) on the card in rows 0 to SIDE - 1, a
                                          GUARD-px black band, the tint (the cloth's light on black) in rows TINT to
                                          TINT + SIDE - 1, which a phone shows as clamp(base + tint x colour / 255) per
                                          channel on the stored sRGB values, as the pack's sheets and Figure.lua's ADD
                                          tint draw it in the game
    contract/figures/films/<owner>.mp4    the same film in H.264 (avc1; build.py ENCODINGS), encoded from the same
                                          frames and listing, so its layout, frames and colour tags are the loop's:
                                          the desktop app's, whose Windows web view (WebView2) plays HEVC only through
                                          an extra Windows extension (slice 35). The test builds bundle the folder;
                                          from the public repository's first release (docs/tasks.md) the desktop app
                                          downloads it once as figures-<films_digest>.zip (`--zip`) from the release
                                          feed and keeps it
    contract/figures/stills/<owner>.webp  each film's key-pose picture in crimson (the base plus the tint in
                                          `figureCrimson`), cut from the same master in the same SIDE-px square, so it
                                          stands where the film shows it (2026-10-05, QA finding F1: a still framed
                                          apart from its loop jumped when the loop started), its card keyed out to
                                          transparency (keyed: the armour and its props whole, the floor's light as far
                                          as it lies off the card), so it draws over the card as the film's frame and
                                          keeps its dark lines over a tile's well; WebP. The tiles show it as it is, in
                                          crimson
    contract/figures/stills/<owner>.t.webp that picture's tint half, the cloth's light on black, with which a phone
                                          turns the still drawn over the card (S) into the class colour as clamp(S -
                                          tint x crimson + tint x colour)
    contract/figures/tiles/<owner>.webp   the still's tile square (`tile`, below) alone, TILE_PX px a side: what every
                                          app's tiles draw, since a web view and ImageIO decode a whole still for each,
                                          whatever size it is shown at (600 in the Book: 2.5 GB in WebKit at 928 px,
                                          2026-12-24)
    contract/figures/stills/<extra>.webp and <extra>.t.webp
                                          an extra's still and its tint (slice 45: a figure that is no library move,
                                          tools/figures/motion.py `extra`; the streak card's standard-bearer,
                                          `streak_banner`): its key pose as an owner's still is, in an EXTRA_SIDE-px
                                          square (no film: the share cards draw it larger than a move's), written by
                                          build.py `build_extra`; a reaction (`once`, 2026-12-21: `react_record`,
                                          `react_level`, `react_color`, `react_done`) has both films as an owner does,
                                          played once, and its SIDE-px still is their last picture, on which it ends
    contract/figures/pairs/<owner>.key.webp and <owner>.fault.webp
                                          the right-versus-wrong pair of an owner with a fault (slice 22): the key pose
                                          and the fault still, each the move's cell of that square, without its
                                          margins, on its card (build.py write_stills), so the two register with each
                                          other and with the loop, in crimson; beside each its tint,
                                          <owner>.key.t.webp and <owner>.fault.t.webp (slice 29), which takes the pair
                                          into the class colour the same way, as the
                                          game's View:ShowPair tints it; a timing variant's pair is its reference
                                          move's files under its own name, as the pack gives a variant its reference's
                                          fault cell
    contract/figures/figures.json         the table the apps read: per library move its owner (the move itself), the key
                                          pose's second in that film, whether the pack mirrors the move, with a pair,
                                          its fault's caption key (`fault`, its words in contract/moves.json
                                          `faults`), where its loop shows more than one rep, the second at which each
                                          rep but the last ends (`counts`, the pack's ticks over hz, from the motion's
                                          `rep_ends`), and where the pack has gear variants of it (`<move>.<gear>`,
                                          tools/figures/motion.py; 2026-10-09) `gear`, the same for each equipment key
                                          whose implement they draw, which a player whose load that implement carries
                                          is shown (the core's implement with the player's gear; any other is shown the
                                          move's own); per owner the box its figure and props fill over the whole loop
                                          (`box`, its bottom where the figure stands: the plinth's line, and the timer
                                          ring fits the box in its circle, QA finding N6 of 2026-10-05), which edges of
                                          the square cut the loop's floor light (`fade`, so the apps feather them: QA
                                          findings F8 and F10, "a lighter square box"), and the square a tile shows of
                                          its still (`tile`), each as shares of the side, unmirrored, read off the
                                          crimson frames, and the film's own length (`loop`, in seconds: its video
                                          track's samples' durations, its frames / 30, which both encodings share), one
                                          loop at real tempo, the beat the apps count reps by (2026-10-09); the card
                                          colour, the crimson (`crimson`, tokens.json `figureCrimson`) and the films'
                                          layout (`film`: `side`, the square, and `tint`, the tint half's first row);
                                          per extra (`extras`) its still's box, fade and tile, read off the still drawn
                                          over the card (no loop: it has no film), a reaction's `loop` its film's
                                          length; every file's sha256; and
                                          `films_digest`, the H.264 films' set (films_digest():
                                          the first 16 hex digits of the sha256 over each films/ name and its sha256),
                                          which names the desktop app's download and its folder
    contract/figures/watch/pack.json      the watches' run tables (2026-10-21: the game's sheets made the watchOS
                                          variant 104 MB, over App Store Connect's 75 MB, ITMS-90389 on build 17),
                                          which both watch apps bundle in place of QuestPump_FigArmor/pack.json at the
                                          same paths (pack.json, s/), cut from it by watch_tables, stdlib: per move
                                          only what the watches read (seq, ticks, fade, mirror, key; a variant its ref;
                                          an owner its sheet's layout, file and tint, and `from`, the game sheets and
                                          cells it is cut from), each owner with only the cells a watch shows (the runs
                                          its own and its variants' tables start in WATCH_PLAY_S, each such run's
                                          cross-fade partner, the key cells), a longer loop cut to those runs; with
                                          `source`, the game pack's digest, `hz` and `height`, WATCH_HEIGHT
    contract/figures/watch/s/<owner>.<sha8>.png and s/<owner>.t.<sha8>.png
                                          each owner's watch sheets, its base on the card and its tint on black: its
                                          kept cells cut from the game's sheets and shrunk to at most WATCH_HEIGHT px
                                          high, in a tight grid (write_watch); the base the smallest palette PNG whose
                                          worst cell meets the game's bar in the game's box at the watch's scale, the
                                          tint the game's 32 colours; named by their content as the game's are
    contract/figures/watch/react_done.png and react_done.t.png
                                          the suit at rest over the watches' one press (WATCH_REST) and its tint, cut
                                          from the phones' still of that name to WATCH_REST_SIDE px as PNG: watchOS
                                          reads no WebP. The table's `rest` holds the sha256 of the two stills they
                                          were cut from
    site/src/scripts/player.js            player.js as it stands, the site's copy (its pages composite the films with
                                          `addTint`; a processed module, so Vite hashes it; `--player` and `publish`
                                          write it)
    helper/dist/lib/player.js             player.js as it stands, the desktop app's copy (its figures' tint and
                                          still recolour, helper/dist/lib/figure.js; `--player` and `publish` write
                                          it)

`figures.py publish` runs it, and `make figures` or `figures.py films` after the build (the figures venv: numpy,
Pillow, ffmpeg): a film, still or pair of this build (`build/loops/<owner>.mp4` with `build/films/<owner>.mp4`,
`build/stills/<owner>.webp`, `.key.webp` and `.fault.webp`, each with its `.t.webp`) replaces the committed one, a move
or extra the build did not render keeps its committed files (after a build only the moves it rendered: the build folder
is a cache other trees and runs share), an owner's numbers are read off its film only where the committed ones are not
that film's (the table names another film, key second, crimson, layout or VERSION for them), a file the table no longer
names is deleted (git keeps the history), player.js is copied again to the site and the desktop app, and then the
watches' pack is brought up to the game's (write_watch, as `--watch` does). Names carry no hash but the watches'
sheets: the app version is the cache key, and an unchanged file keeps its blob.

    python3 -B tools/figures/publish.py --check   stdlib (`make check`, CI): fails when a library move
                                                  (contract/moves.json) has no entry, film (both encodings), still or
                                                  tint still, an owner with a fault no pair or no pair tints, an extra
                                                  (a motion file with "extra": true) no entry, numbers, or still and
                                                  tint of EXTRA_SIDE square, a reaction ("once": true) no films or
                                                  loop, or stills not of SIDE, or a name a library move or owner holds,
                                                  when an entry differs from what QuestPump_FigArmor/pack.json gives, when an
                                                  owner's numbers are missing or out of the square, when the crimson
                                                  differs from tokens.json's `figureCrimson` or the film layout from
                                                  this file's, when a film's track is not SIDE x (TINT + SIDE), not its
                                                  folder's codec (loops/ hvc1, films/ avc1) or not as many frames and
                                                  seconds as its owner's other film, when an owner's `loop` is not its
                                                  film's length, when a timing variant's pair is not its reference
                                                  move's, when `films_digest` is not the films', when a
                                                  file is missing or its sha256 differs from the table, when the folder
                                                  holds a file the table does not name, when watch/pack.json is not
                                                  what watch_tables gives from the game's pack (its source that pack's
                                                  digest), a watch sheet is missing, not named by its sha256 or not its
                                                  table's size, watch/ holds a file its table does not name or passes
                                                  WATCH_BUDGET bytes, or when the site's site/src/scripts/player.js or
                                                  the desktop app's helper/dist/lib/player.js is not player.js. The pictures of the
                                                  friends' links (web/turn/), which every publish cuts again from the
                                                  films that changed, have turns.py's own --check: the public tree,
                                                  which runs this one, holds no web/
    python3 -B tools/figures/publish.py --player  stdlib: player.js's two copies (the files above)
    tools/figures/.venv/bin/python -B tools/figures/publish.py --watch
                                                  the figures venv (numpy, Pillow, pngquant, oxipng, ssimulacra2): the
                                                  watches' pack alone, from QuestPump_FigArmor (every publish runs it
                                                  last); an owner whose table is unchanged and whose sheets exist keeps
                                                  them, and a file no table names is deleted
    python3 -B tools/figures/publish.py --zip <folder>
                                                  stdlib: <folder>/figures-<films_digest>.zip, the desktop app's
                                                  download (helper-release.yml): each films/ file under its table name,
                                                  stored, in name order with a fixed date, so a set gives the same
                                                  bytes; refused unless --check passes
"""
import hashlib
import json
import math
import os
import re
import shutil
import struct
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor

import turns

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
BUILD = os.path.join(HERE, "build")
PACK = os.path.join(ROOT, "QuestPump_FigArmor", "pack.json")
MOVES = os.path.join(ROOT, "contract", "moves.json")
ART = os.path.join(ROOT, "contract", "art")          # the motion files: an extra's says "extra": true
TOKENS = os.path.join(ROOT, "contract", "design", "tokens.json")
OUT = os.path.join(ROOT, "contract", "figures")
TABLE = "figures.json"
# The table's version. Raise it with the table's form and with any change to how a still is cut (write_still) or an
# owner's numbers are read (owner_numbers and their constants): the build keeps a film and its stills (build.py
# film_form) and publish an owner's numbers under the same VERSION, so without a new one neither follows the change
VERSION = 7
LOOPS, FILMS, STILLS, PAIRS, TILES = "loops", "films", "stills", "pairs", "tiles"
# Each film folder's codec, as its MP4's sample entry names it: the phones' HEVC, the desktop app's H.264 (slice 35)
CODECS = {LOOPS: b"hvc1", FILMS: b"avc1"}
SIDES = ("key", "fault")       # a pair's two files, pairs/<owner>.<side>.webp, each with its tint (.t.webp) beside it
# A still and its tint beside it, stills/<owner>.webp and .t.webp (WebP since 2026-12-24: at 928 px a palette PNG takes
# two and a half times the 480-px one's bytes), and how hard they are compressed
STILL, TINTED, STILL_QUALITY = ".webp", ".t.webp", 80
# A tile's side (px): the largest tile of the phones (60 pt) at 3x and of the desktop app (68 CSS px) at 2.5x, with a
# little over
TILE_PX = 192
# The stacked film (slice 29): a SIDE-px square of base over a GUARD-px black band over a square of tint, so one
# decoder keeps the two in step. TINT is a multiple of x265's 64-px coding tree block (build.py pins ctu 64), so no
# block, nor its SAO parameters, holds both the card and the tint, where a phone would add the card in the class
# colour; the band ends the block row above the tint, so the deblocking filter across row TINT (3 px each side) mixes
# in only its black. The H.264 film keeps the layout: TINT is a multiple of its 16-px macroblock (and of the 8-px
# chroma block at half the height), and its deblocking filter also reaches 3 px across an edge
# 928 since 2026-12-24 (480 until then, which a large phone enlarged 2.4 times and the desktop app's window 3.3): the
# largest side with TINT on such a row whose film stays inside full HD's 1920, turned upright, which every decoder plays
SIDE, GUARD = 928, 32
TINT = SIDE + GUARD            # the tint half's first row
# An extra's still (slice 45: the streak card's standard-bearer) is drawn 1080 px wide on the share cards; about the
# crop's own pixels (build.py CELL), so it is never enlarged here
EXTRA_SIDE = 960
MP4_BOX, PNG_SIGNATURE = b"ftyp", b"\x89PNG\r\n\x1a\n"
READ = SIDE // 2               # the size an owner's numbers are read at (frames)
PLAYER = os.path.join(HERE, "player.js")
# player.js's copies, each byte for byte: the site's (a module its pages import) and the desktop app's
COPIES = (os.path.join(ROOT, "site", "src", "scripts", "player.js"),
          os.path.join(ROOT, "helper", "dist", "lib", "player.js"))
ZIP_DATE = (1980, 1, 1, 0, 0, 0)   # the zip format's first day, every entry's: one film set gives one zip's bytes
ABOUT = ("The move figures of the phones (design v3 §11) and the desktop app (slice 35), written by "
         "tools/figures/publish.py, never by hand: per library move the owner whose loops/<owner>.mp4 (HEVC, the "
         "phones'; films/<owner>.mp4, the same film in H.264, the desktop app's) and stills/<owner>.webp it shows, the "
         "move itself (a timing variant's film is its own run table over its reference move's frames), the key pose's "
         "second in that film, whether the pack mirrors the move, where the owner has a fault, its caption key "
         "(`fault`: pairs/<owner>.key.webp and pairs/<owner>.fault.webp are its right-versus-wrong pair, slice 22; a "
         "timing variant's are its reference move's), where its loop shows more than one rep (a dead bug's two "
         "sides), the second in the film at which each rep but the last ends (counts; the last ends with the loop), "
         "and where the move has gear variants, `gear`: by equipment key the same for the figure drawn with that "
         "implement (its owner `<move>.<gear>`), which a player whose load the implement carries is shown (the core's "
         "implement with the player's gear), any other the move's own; "
         "per owner, as shares of the film's square and unmirrored, the "
         "box its figure and props fill over the whole loop (box: left, top, right, bottom, the bottom where it "
         "stands), the edges that cut its floor light (fade: left, right, bottom, null where none does) and the square "
         f"a tile shows of its still (tile: x, y, side; tiles/<owner>.webp is that square alone, {TILE_PX} px a side, "
         "which the apps' tiles draw), and the film's own length in seconds (loop: its video track's "
         "samples' durations summed, its frames / 30, the same in both encodings), one loop at real tempo, the beat a "
         "rep count follows; the card the films are drawn on; the crimson (tokens.json figureCrimson) the stills are "
         "drawn in; the films' layout (film, slice 29): each film is side wide and tint + side high, the base in its "
         "top square, the tint (the cloth's light on black) in the square from row tint, shown as clamp(base + tint x "
         "colour / 255) per channel on the stored values, crimson where no game sheet names a colour; each still's and "
         "pair still's tint beside it (<name>.t.webp), which takes the still drawn over the card (S; a pair still is "
         "opaque already) into a colour as clamp(S - tint x crimson + tint x colour); each file's sha256; and "
         "films_digest, the first 16 hex digits of the sha256 over a `<name> <sha256>` line per films/ file in name "
         "order, which names the desktop app's download, figures-<films_digest>.zip (each films/ file under its name "
         "here), and the folder it keeps it in. Beside the moves, `extras` names each figure that is no library "
         "move (tools/figures/motion.py `extra`; the streak card's standard-bearer, streak_banner) with its still's "
         "box, fade and tile as an owner's, read off its still: stills/<extra>.webp, " + str(EXTRA_SIDE) + " px "
         "square, its key pose in crimson keyed as an owner's still is, with its tint stills/<extra>.t.webp; it has no "
         "film and no loop. An extra with a `loop` is a reaction to a win (motion.py `once`): it has both films, played "
         "once and never as a loop, loop seconds long, and its still, in the films' square, is their last frame, on "
         "which it can stand still.")
# Reading a loop's frames (8-bit RGB as ffmpeg decodes them): the card itself decodes within NOISE levels of its mode;
# the figure and its props are more than STRONG levels lighter than the card; a floor's light is FLOOR to STRONG
# levels lighter and warm (red at least WARM above blue: the dark armour is blue); an edge cuts it where at least CUT
# such pixels lie within EDGE px inside it in one frame, in the floor's band (BAND of the side above the feet).
NOISE, STRONG, FLOOR, WARM, CUT, EDGE, BAND = 2, 40, 6, 3, 10, 3, 0.125
TILE_MARGIN = 0.06     # a tile's square: the key pose's figure and props, with this share of their side round them
PLACES = 4             # the decimals of the shares and the seconds
NUMBERS = {"box", "fade", "tile", "loop"}   # an owner's numbers in the table (an extra's: these but the loop)
# The watches' own pack, contract/figures/watch/ (2026-10-21): pack.json and s/, cut from the game's pack (write_watch)
WATCH, WATCH_TABLE, WATCH_SHEETS = "watch", "pack.json", "s"
# A watch plays a figure this many seconds at most, then holds its key pose (apple/Watch/Views/FigureView.swift
# playLimit, android/wear ui/FigureView.kt PLAY_LIMIT; with Reduce Motion min(loop, this)): a run that starts later
# never shows there
WATCH_PLAY_S = 5
# A watch cell's height at most (px): the countdown draws the figure 44 pt high (88 px at 2x) and the legend unlock 96
# pt (192 px), each fitted to that height, so 128 px serves the countdown with room and the unlock at 1.5x
WATCH_HEIGHT = 128
# A watch sheet's longest side: 16 MiB decoded at most, the game's largest sheet (pack.MAX_SHEET), as each watch keeps
# six sheets decoded (WatchFigures keptImages, KEPT_IMAGES)
WATCH_MAX_SIDE = 2048
# The palettes a watch sheet tries before the game's (pack.PALETTES), smallest first: a cell at under half the game's
# area holds fewer colours, and most sheets meet the bar at 24 to 48
WATCH_PALETTES = (16, 24, 32, 48)
# The watches' pack in bytes at most (its sheets and pack.json): App Store Connect refuses a watchOS variant over 75 MB
# after app thinning (ITMS-90389 on build 17, 2026-10-21, 104 MB with the game's sheets), less about 20 MB kept for the
# rest of the thinned watch app (one binary slice about 5 MB, the fonts, the asset catalog, the JSON it bundles)
WATCH_BUDGET = 55_000_000
# The suit at rest on both watches (the start screen and between pumps, 2026-12-22): this reaction's still and its tint
# as PNGs of their own, since watchOS 27.2 lists no WebP decoder and returned no image for the phones' (2026-12-24)
WATCH_REST, WATCH_REST_SIDE = "react_done", 480


def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def key_tick(entry, hz):
    """The tick of an owner's film a player shows when it seeks to its key second: the last that starts by then."""
    return min(int(key_seconds(entry, hz) * hz + 1e-6), entry["ticks"] - 1)


def joined(entry):
    """A run table's (seq, fade) with the runs cut for a caption (motion.run_table) whole again: a run goes on into the
    next while the cell stays, as the ones who show no caption read it."""
    seq, fade = [], []
    for run in range(1, len(entry["seq"]) // 2 + 1):
        cell, ticks = entry["seq"][2 * run - 2:2 * run]
        if seq and seq[-2] == cell:
            seq[-1] += ticks
        else:
            seq += [cell, ticks]
        if run in entry["fade"]:
            fade.append(len(seq) // 2)
    return seq, fade


def key_seconds(owner, hz):
    """Where the key pose shows in the owner's loop, in seconds: the middle of the first stretch on its key cell (the
    loop plays the stored frames by the run table at `hz`, build.py write_loop)."""
    (seq, _), cell, ticks = joined(owner), owner.get("key", 0), 0
    for i in range(0, len(seq) - 1, 2):
        if seq[i] == cell:
            return round((ticks + seq[i + 1] / 2) / hz, PLACES)
        ticks += seq[i + 1]
    raise SystemExit(f"publish: the key cell {cell} is not in the run table")


def entries(pack):
    """{move: {owner, key, mirror[, fault][, counts][, gear]}} from the pack's run tables, every move of the pack, each
    its own owner (a timing variant's film plays its own table, build.py write_loop; its fault is its reference's, as
    the pack gives it); `counts`, where its loop shows more than one rep, the second in the film at which each rep but
    the last ends (the pack's ticks over hz; the last ends with the film, at its owner's `loop`); a gear variant's (its
    key `<move>.<gear>`, tools/figures/motion.py) under its move's `gear`, by the gear."""
    out, geared = {}, {}
    for name, entry in sorted(pack["moves"].items()):
        e = {"owner": name, "key": key_seconds(entry, pack["hz"]), "mirror": bool(entry.get("mirror"))}
        if entry.get("fault_cap"):
            e["fault"] = entry["fault_cap"]
        if entry.get("counts"):
            e["counts"] = [round(t / pack["hz"], PLACES) for t in entry["counts"]]
        move, _, gear = name.partition(".")
        if gear:
            geared.setdefault(move, {})[gear] = e
        else:
            out[move] = e
    for move, gear in geared.items():
        if move not in out:
            sys.exit(f"publish: the pack holds gear variants of {move}, which it does not hold")
        out[move]["gear"] = gear
    return out


def shown(moves):
    """Every figure the table's moves show: each move's own entry and its gear variants'."""
    for e in moves.values():
        yield e
        yield from e.get("gear", {}).values()


def pair_files(owner):
    """An owner's pair files: pairs/<owner>.<side>.webp and their tints (an owner's name may hold a dot: a gear
    variant's `<move>.<gear>`)."""
    return [f"{PAIRS}/{owner}.{side}{ext}" for side in SIDES for ext in (STILL, TINTED)]


def pair_owner(name):
    """A pair file's owner and the rest of its name ("key.webp", "fault.t.webp"), read from the end, since an owner's
    name may hold a dot."""
    base = name[len(PAIRS) + 1:]
    for side in SIDES:
        for ext in (TINTED, STILL):                  # the tint first: ".t.webp" ends with ".webp" too
            tail = f".{side}{ext}"
            if base.endswith(tail):
                return base[:-len(tail)], tail[1:]
    raise ValueError(f"{name}: no pair file")


def drawn_from(pack, owner):
    """The move whose cells an owner's pack entry plays: a timing variant's reference, else the owner itself; its pair
    files are that move's (build.py writes a pair per rendered move)."""
    return pack["moves"][owner].get("ref", owner)


def pair_names(moves):
    """The pair files the table's moves show: those of each owner with a fault."""
    return {n for e in shown(moves) if e.get("fault") for n in pair_files(e["owner"])}


def library():
    with open(MOVES) as fh:
        return {m["key"] for m in json.load(fh)["moves"].values()}


def extras():
    """The extras by name in order, each with whether it is a reaction (`"once": true`: it has films and its still is
    cut from them): every motion file in contract/art that says `"extra": true` (motion.py; its `move`, else its file's
    name). A file that does not read is left to `figures.py check`, which fails on it."""
    out = {}
    for name in sorted(os.listdir(ART)):
        if not name.endswith(".json") or name == "approvals.json":
            continue
        try:
            spec = load(os.path.join(ART, name))
        except (OSError, ValueError):
            continue
        if isinstance(spec, dict) and spec.get("extra") is True:
            out[spec.get("move", name[:-len(".json")])] = spec.get("once") is True
    return dict(sorted(out.items()))


def still_files(name):
    """An owner's or an extra's still and its tint in the table."""
    return [f"{STILLS}/{name}{ext}" for ext in (STILL, TINTED)]


def tile_file(owner):
    """An owner's tile in the table."""
    return f"{TILES}/{owner}{STILL}"


def film_files(name):
    """An owner's or a reaction's two films in the table."""
    return [f"{folder}/{name}.mp4" for folder in CODECS]


def png_size(path):
    """A PNG's (width, height) from its IHDR chunk (stdlib), or None for a file that is no PNG."""
    with open(path, "rb") as fh:
        head = fh.read(24)
    if not head.startswith(PNG_SIGNATURE) or head[12:16] != b"IHDR":
        return None
    return struct.unpack(">II", head[16:24])


def webp_size(path):
    """A WebP's (width, height) from its first chunk (stdlib; RFC 9649), or None for a file that is no WebP."""
    with open(path, "rb") as fh:
        head = fh.read(30)
    if head[:4] != b"RIFF" or head[8:12] != b"WEBP" or len(head) < 30:
        return None
    if head[12:16] == b"VP8X":                                   # extended (it has alpha): 24-bit sizes less one
        return tuple(int.from_bytes(head[i:i + 3], "little") + 1 for i in (24, 27))
    if head[12:16] == b"VP8 " and head[23:26] == b"\x9d\x01\x2a":  # lossy: 14-bit sizes after the start code
        return tuple(v & 0x3FFF for v in struct.unpack("<HH", head[26:30]))
    return None


def load(path):
    with open(path) as fh:
        return json.load(fh)


def crimson():
    """The figure's default colour as #RRGGBB: tokens.json `figureCrimson`, Figure.lua's CRIMSON to the byte."""
    return load(TOKENS)["color"]["figureCrimson"]


def film_track(path):
    """An MP4's video track as its boxes declare it (stdlib: a walk of moov to the trak whose tkhd has a width):
    (width, height, its sample entry's codec, its frame count, its length in seconds), or None when it has none."""
    with open(path, "rb") as fh:
        data = fh.read()

    def boxes(start, end):
        while start + 8 <= end:
            size, kind = struct.unpack(">I4s", data[start:start + 8])
            head = 8
            if size == 1:                                    # a 64-bit size follows the type
                size, head = struct.unpack(">Q", data[start + 8:start + 16])[0], 16
            elif size == 0:                                  # the box runs to the end of its parent
                size = end - start
            if size < head:
                return
            yield kind, start + head, start + size
            start += size

    def child(start, end, path):
        """The payload (start, end) of the box at `path`, a list of box types, under start..end; None without it."""
        for kind, a, b in boxes(start, end):
            if kind == path[0]:
                return (a, b) if len(path) == 1 else child(a, b, path[1:])
        return None

    for kind, a, b in boxes(0, len(data)):
        for trak, c, d in boxes(a, b) if kind == b"moov" else ():
            tkhd = child(c, d, [b"tkhd"]) if trak == b"trak" else None
            if not tkhd:
                continue
            at = tkhd[0] + (88 if data[tkhd[0]] == 1 else 76)    # version 1 widens the times and the duration
            w, h = struct.unpack(">II", data[at:at + 8])
            if not w:                                            # 16.16 fixed point; an audio track declares 0
                continue
            mdhd = child(c, d, [b"mdia", b"mdhd"])
            stbl = child(c, d, [b"mdia", b"minf", b"stbl"])
            stsd, stsz, stts = (child(*stbl, [box]) if stbl else None for box in (b"stsd", b"stsz", b"stts"))
            # stsd: version and flags, the entry count, then the first entry's size and type; stsz: version and flags,
            # one size for every sample (or 0), the sample count; mdhd (ISO/IEC 14496-12 8.4.2): version and flags,
            # the creation and modification times (64-bit in version 1), then the timescale (units a second); stts:
            # version and flags, the entry count, then each run's sample count and sample duration in those units
            codec = data[stsd[0] + 12:stsd[0] + 16] if stsd else None
            count = struct.unpack(">I", data[stsz[0] + 8:stsz[0] + 12])[0] if stsz else None
            # the length is the samples' durations summed (its frames / 30), never mdhd's duration, which the H.264
            # muxer lengthens by its B-frame delay on some films (12 of the desktop app's, 2026-10-09)
            seconds = None
            if mdhd and stts:
                scale = struct.unpack_from(">I", data, mdhd[0] + (20 if data[mdhd[0]] == 1 else 12))[0]
                runs = struct.unpack_from(">I", data, stts[0] + 4)[0]
                table = data[stts[0] + 8:stts[0] + 8 + 8 * runs]
                ticks = sum(n * delta for n, delta in struct.iter_unpack(">II", table))
                seconds = ticks / scale if scale else None
            return w >> 16, h >> 16, codec, count, seconds
    return None


# ---------------------------------------------------------------- the stills and the owners' numbers (the venv)

def frames(path):
    """Every frame of a film as ffmpeg decodes it, split into its halves: (base, tint), each (n, READ, READ, 3) uint8,
    half the film's size, which gives an owner's numbers to within a pixel of it and keeps a long flow in memory. A
    film of another size (one from before 2026-12-24) stops the run."""
    import numpy as np
    track = film_track(path)
    size = track and track[:2]
    if size != (SIDE, TINT + SIDE):
        sys.exit(f"publish: {os.path.relpath(path, ROOT)} is {size}, not the {SIDE} x {TINT + SIDE} film "
                 f"(figures.py films rebuilds it)")
    half = f"crop={SIDE}:{SIDE}:0:{{}},scale={READ}:{READ}:flags=area"
    raw = subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-i", path, "-filter_complex",
                          f"[0]format=gbrp,split[a][b];[a]{half.format(0)}[x];[b]{half.format(TINT)}[y];[x][y]vstack",
                          "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True, check=True).stdout
    f = np.frombuffer(raw, np.uint8).reshape(-1, 2 * READ, READ, 3)
    return f[:, :READ], f[:, READ:]


def composite(base, tint, colour):
    """The frames as a phone shows them in `colour` (#RRGGBB): clamp(base + tint x colour / 255) per channel,
    rounded."""
    import numpy as np
    c = np.array([int(colour[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255
    out = np.empty_like(base)
    for s in range(0, len(base), 32):           # a long flow's frames as floats at once would take gigabytes
        out[s:s + 32] = np.clip(np.rint(base[s:s + 32] + tint[s:s + 32] * c), 0, 255)
    return out


def keyed(frame, cover):
    """A frame drawn on the card with the card keyed out: what its `cover` fills (the armour, its props) stands as it
    is, and the light round it (the floor's, a visor's glow) by how far it lies off the card, alpha the most any channel
    moved as a share of the room it had to move; within NOISE of the card is clear."""
    import numpy as np
    import pack as P
    p, c, m = frame.astype(np.float64), np.array(P.BG, np.float64), cover[..., None] / 255
    d = p - c
    off = np.sign(d) * np.maximum(np.abs(d) - NOISE, 0)
    light = np.where(off > 0, off / (255 - c), -off / c).max(-1, keepdims=True)
    a = m + (1 - m) * light
    rgb = np.where(a > 0, c + np.where(m > 0, d, off) / np.maximum(a, 1e-9), 0)
    return np.round(np.concatenate([np.clip(rgb, 0, 255), a * 255], -1)).astype(np.uint8)


def write_still(base, tint, cover, out):
    """Writes a still, <out>.webp: the picture of `base` and `tint` in crimson, its card keyed out by its `cover`
    (keyed) or, without one, on the card (a pair's); and its tint beside it, <out>.t.webp."""
    from PIL import Image
    shown = composite(base[None], tint[None], crimson())[0]
    for a, ext in ((shown if cover is None else keyed(shown, cover), STILL), (tint, TINTED)):
        Image.fromarray(a).save(out + ext, "WEBP", quality=STILL_QUALITY, method=6)


def share(px, side, down=False):
    """`px` as a share of the side, to PLACES decimals; rounded down for a tile, which must stay inside the square."""
    if down:
        return math.floor(px / side * 10 ** PLACES) / 10 ** PLACES
    return round(px / side, PLACES)


def owner_numbers(f, card, key):
    """An owner's numbers from its loop's frames `f`: box, fade and tile as shares of the side."""
    import numpy as np
    n, side = f.shape[0], f.shape[1]
    lift = (f.astype(np.int16) - card).max(-1)                   # how much lighter than the card, per pixel
    strong = lift > STRONG
    sy, sx = np.nonzero(strong.any(0))
    left, top, right, feet = int(sx.min()), int(sy.min()), int(sx.max()) + 1, int(sy.max()) + 1
    ys, xs = np.nonzero((lift > NOISE + 1).any(0))
    x0, x1, y1 = int(xs.min()), int(xs.max()) + 1, int(ys.max()) + 1
    floor = (lift >= FLOOR) & (lift <= STRONG) & ((f[..., 0].astype(np.int16) - f[..., 2]) >= WARM)
    band = slice(max(0, feet - round(BAND * side)), side)

    def cut(region):
        return int(region.reshape(n, -1).sum(1).max()) >= CUT

    fade = [share(x0, side) if cut(floor[:, band, x0:x0 + EDGE]) else None,
            share(x1, side) if cut(floor[:, band, x1 - EDGE:x1]) else None,
            share(y1, side) if cut(floor[:, y1 - EDGE:y1, :]) else None]
    ky, kx = np.nonzero(strong[key])
    bx0, bx1, by0, by1 = int(kx.min()), int(kx.max()) + 1, int(ky.min()), int(ky.max()) + 1
    s = min(side, round(max(bx1 - bx0, by1 - by0) * (1 + 2 * TILE_MARGIN)))
    tx = min(max(0, round((bx0 + bx1 - s) / 2)), side - s)
    ty = min(max(0, round((by0 + by1 - s) / 2)), side - s)
    box = [share(left, side), share(top, side), share(right, side), share(feet, side)]
    return {"box": box, "fade": fade, "tile": [share(tx, side, True), share(ty, side, True), share(s, side, True)]}


def write_tile(owner, square):
    """Writes an owner's tile (tile_file): the `square` ([x, y, side] as shares) of its still, TILE_PX px a side
    (Lanczos, each pixel weighed by its alpha)."""
    from PIL import Image
    x, y, side = (v * SIDE for v in square)
    still = Image.open(os.path.join(OUT, STILLS, owner + STILL)).convert("RGBA").convert("RGBa")
    tile = still.resize((TILE_PX,) * 2, Image.Resampling.LANCZOS, box=(x, y, x + side, y + side)).convert("RGBA")
    tile.save(os.path.join(OUT, tile_file(owner)), "WEBP", quality=STILL_QUALITY, method=6)


def film_numbers(owner, key_s, hz, colour):
    """An owner's numbers, read off its film's frames in `colour`, the crimson."""
    import numpy as np
    f = composite(*frames(os.path.join(OUT, LOOPS, owner + ".mp4")), colour)
    values, counts = np.unique(f[0].reshape(-1, 3), axis=0, return_counts=True)
    card = values[counts.argmax()].astype(np.int16)              # the card as this film decodes it
    return owner_numbers(f, card, min(int(key_s * hz + 1e-6), f.shape[0] - 1))


def still_numbers(path, card):
    """An extra's numbers (an owner's but the loop: it has no film), read off its still drawn over the card `card`
    (#RRGGBB), which gives the frame it was cut from to within the palette's error (`keyed`)."""
    import numpy as np
    from PIL import Image
    rgba = np.asarray(Image.open(path).convert("RGBA")).astype(np.float64)
    bg = np.array([int(card[i:i + 2], 16) for i in (1, 3, 5)], np.float64)
    a = rgba[..., 3:4] / 255
    shown = np.clip(np.rint(rgba[..., :3] * a + bg * (1 - a)), 0, 255).astype(np.uint8)
    return owner_numbers(shown[None], bg.astype(np.int16), 0)


def take(src, dst):
    """Copies the build's `src` over the committed `dst` where they differ."""
    if not os.path.exists(dst) or sha256(src) != sha256(dst):
        shutil.copyfile(src, dst)


def films_digest(files):
    """The H.264 films' set (the table's `files`): the first 16 hex digits of the sha256 over a `<name> <sha256>` line
    per films/ file in name order."""
    lines = "".join(f"{n} {files[n]}\n" for n in sorted(files) if n.startswith(FILMS + "/"))
    return hashlib.sha256(lines.encode()).hexdigest()[:16]


def publish(built=None):
    """Brings the build's films (both encodings), stills and pairs into contract/figures, every owner's, or with `built`
    (the moves a build filmed) only theirs, the other owners keeping their committed files (the build folder is a cache
    that may hold renders of other trees and runs). A timing variant's pair is its reference move's build stills under
    its own name (drawn_from). Then reads each owner's numbers off its film, but keeps the committed ones where they
    stand (`stands`), writes the table and copies player.js again (players()). A reaction (an extra's `once`)
    is taken and read as an owner is; any other extra has no film, and its numbers are read off its still."""
    import pack as P
    pack = load(PACK)
    moves = entries(pack)
    owners = sorted({e["owner"] for e in shown(moves)})
    extra = extras()
    path = os.path.join(OUT, TABLE)
    old = load(path) if os.path.exists(path) else {}       # the table as it stands, the committed stills' record
    fresh = set(owners) | set(extra) if built is None else set(built)
    colour = crimson()
    files, missing = {}, []
    for folder in (LOOPS, FILMS, STILLS, PAIRS):
        os.makedirs(os.path.join(OUT, folder), exist_ok=True)
    reactions = [name for name, once in extra.items() if once]
    owners += reactions
    for owner in owners:
        for name in film_files(owner):
            src, dst = os.path.join(BUILD, name), os.path.join(OUT, name)
            if owner in fresh and os.path.exists(src):
                take(src, dst)
            elif not os.path.exists(dst):
                missing.append(name)
                continue
            files[name] = sha256(dst)
    for name in sorted(pair_names(moves)):
        owner, rest = pair_owner(name)
        src, dst = os.path.join(BUILD, STILLS, f"{drawn_from(pack, owner)}.{rest}"), os.path.join(OUT, name)
        if owner in fresh and os.path.exists(src):
            take(src, dst)
        elif not os.path.exists(dst):
            missing.append(name)
            continue
        files[name] = sha256(dst)
    for name in [*owners, *(e for e in extra if e not in reactions)]:
        for rel in still_files(name):
            src, dst = os.path.join(BUILD, rel), os.path.join(OUT, rel)
            if name in fresh and os.path.exists(src):
                take(src, dst)
            elif not os.path.exists(dst):
                missing.append(rel)
                continue
            files[rel] = sha256(dst)
    if missing:
        sys.exit(f"publish: {len(missing)} files neither built nor committed (make figures MOVES=...): {missing}")
    lengths = {owner: round(film_track(os.path.join(OUT, LOOPS, owner + ".mp4"))[4], PLACES) for owner in owners}
    # a reaction's still is its film's last frame, the one a player seeking to its end shows
    key_of = {**{e["owner"]: e["key"] for e in shown(moves)}, **{name: lengths[name] for name in reactions}}
    film = {"side": SIDE, "tint": TINT}
    was_extra = {name: n for name, n in old.get("extras", {}).items() if "loop" in n}
    was_key = {**{e["owner"]: e["key"] for e in shown(old.get("moves", {}))},
               **{name: n["loop"] for name, n in was_extra.items()}}
    had, was = {**old.get("owners", {}), **was_extra}, old.get("files", {})
    same = (old.get("version"), old.get("crimson"), old.get("film")) == (VERSION, colour, film)

    def stands(owner):
        """Whether the owner's committed numbers are its film's as it now stands: the table as it was names this film
        (its sha256) and this key second for it."""
        loop = f"{LOOPS}/{owner}.mp4"
        return same and owner in had and was_key.get(owner) == key_of[owner] and was.get(loop) == files[loop]

    numbers = {owner: had[owner] for owner in owners if stands(owner)}
    todo = [owner for owner in owners if owner not in numbers]
    with ThreadPoolExecutor(6) as pool:                          # a long flow's frames take about 1 GB
        for owner, found in zip(todo, pool.map(lambda o: film_numbers(o, key_of[o], pack["hz"], colour), todo)):
            numbers[owner] = dict(found, loop=lengths[owner])
    os.makedirs(os.path.join(OUT, TILES), exist_ok=True)
    for owner in (o for o in owners if o not in extra):          # a reaction is shown whole, never in a tile
        name, still = tile_file(owner), f"{STILLS}/{owner}{STILL}"
        out = os.path.join(OUT, name)
        if not (os.path.isfile(out) and same and was.get(still) == files[still]
                and had.get(owner, {}).get("tile") == numbers[owner]["tile"]):
            write_tile(owner, numbers[owner]["tile"])
        files[name] = sha256(out)
    pruned = []
    for folder in (LOOPS, FILMS, STILLS, PAIRS, TILES):
        for name in sorted(os.listdir(os.path.join(OUT, folder))):
            if not name.startswith(".") and f"{folder}/{name}" not in files:
                os.remove(os.path.join(OUT, folder, name))
                pruned.append(f"{folder}/{name}")
    table = {"about": ABOUT, "version": VERSION, "card": P.BG_HEX, "crimson": colour,
             "film": film, "moves": moves, "owners": {o: n for o, n in numbers.items() if o not in extra},
             "extras": {name: numbers[name] if once else still_numbers(os.path.join(OUT, STILLS, name + STILL),
                                                                       P.BG_HEX) for name, once in extra.items()},
             "files": files, "films_digest": films_digest(files)}
    with open(path, "w") as fh:
        json.dump(table, fh, indent=1, sort_keys=True, ensure_ascii=False)
        fh.write("\n")
    players()
    size = {kind: sum(os.path.getsize(os.path.join(OUT, n)) for n in files if n.startswith(kind + "/"))
            for kind in (LOOPS, FILMS, STILLS, PAIRS, TILES)}
    tints = sum(os.path.getsize(os.path.join(OUT, n)) for n in files if n.endswith(TINTED))
    print(json.dumps({"moves": len(moves), "owners": len(owners) - len(reactions), "extras": len(extra),
                      "film_bytes": size[LOOPS],
                      "desktop_film_bytes": size[FILMS], "still_bytes": size[STILLS], "pair_bytes": size[PAIRS],
                      "tint_still_bytes": tints, "tile_bytes": size[TILES],
                      "numbers_read": len(todo), "pruned": pruned}))
    write_watch()
    turns.write()
    return table


# ---------------------------------------------------------------- the watches' pack (tables stdlib, sheets the venv)

def watch_runs(entry, until):
    """The runs (1-based, a prefix) of a run table a watch plays in its first `until` ticks: each run that starts
    before then (every run of a loop no longer than that), and after the last of them the next run where it
    cross-fades into it, its blend partner."""
    seq, kept, start = entry["seq"], [], 0
    runs = len(seq) // 2
    for run in range(1, runs + 1):
        if start >= until:
            break
        kept.append(run)
        start += seq[2 * run - 1]
    if kept[-1] in entry["fade"] and kept[-1] < runs:
        kept.append(kept[-1] + 1)
    return kept


def watch_size(size):
    """An owner's drawn size (w, h) on the watch, scaled to at most WATCH_HEIGHT high (never up), and that scale."""
    w, h = size
    s = min(1.0, WATCH_HEIGHT / h)
    return [round(w * s), round(h * s)], s


def watch_layout(n, size, pad):
    """A watch sheet's layout for n cells of `size` with `pad` px of card round each: a tight grid (no power of two,
    which would only add decoded memory on the watch) of the columns that give the shortest longest side, then the
    least area, no side over WATCH_MAX_SIDE."""
    cw, ch = size[0] + 2 * pad, size[1] + 2 * pad
    best = None
    for cols in range(1, n + 1):
        W, H = cols * cw, -(-n // cols) * ch
        if W <= WATCH_MAX_SIDE and H <= WATCH_MAX_SIDE and (best is None or (max(W, H), W * H) < best[0]):
            best = ((max(W, H), W * H), [W, H], cols)
    if best is None:
        sys.exit(f"publish: {n} watch cells of {size[0]} x {size[1]} fit no sheet of {WATCH_MAX_SIDE} px a side")
    return {"sheet": best[1], "cell": [cw, ch], "cols": best[2], "pad": pad, "size": size, "n": n}


def watch_tables(pack):
    """The watches' pack.json from the game's pack (its file and tint names aside, which the encoded sheets give):
    per move only what the watches read (seq, ticks, fade, mirror, key; a variant its ref; an owner its sheet's layout
    at the watch's size, `n` and `from`, the game sheets and cells it is cut from), its runs whole (joined: a watch
    shows no caption). Each owner keeps the cells its own
    and its variants' tables show in a watch's play (watch_runs) and their key cells, renumbered in their order; a table
    whose loop runs longer is cut to its kept runs, its ticks their sum (WATCH_PLAY_S or more: the play and Reduce
    Motion's one rep run as before), its fade those runs' but a cut table's last, whose partner the cut dropped."""
    hz, moves = pack["hz"], {}
    for name, e in pack["moves"].items():
        seq, fade = joined(e)
        moves[name] = dict(e, seq=seq, fade=fade)
    until = WATCH_PLAY_S * hz
    kept = {name: watch_runs(e, until) for name, e in moves.items()}
    used = {}
    for name, e in moves.items():
        owner = e.get("ref", name)
        used.setdefault(owner, set()).update([e["seq"][2 * r - 2] for r in kept[name]] + [e.get("key", 0)])
    out = {}
    for name, e in sorted(moves.items()):
        owner = e.get("ref", name)
        number = {c: i for i, c in enumerate(sorted(used[owner]))}
        runs, cut = kept[name], len(kept[name]) < len(e["seq"]) // 2
        seq = e["seq"]
        t = {"seq": [v for r in runs for v in (number[seq[2 * r - 2]], seq[2 * r - 1])],
             "ticks": sum(seq[2 * r - 1] for r in runs) if cut else e["ticks"],
             "fade": [r for r in e["fade"] if r < len(runs) or (r == len(runs) and not cut)],
             "mirror": bool(e.get("mirror")), "key": number[e.get("key", 0)]}
        if "ref" in e:
            t["ref"] = e["ref"]
        else:
            size, _ = watch_size(e["size"])
            t.update(watch_layout(len(number), size, e["pad"]))
            t["from"] = {"file": e["file"], "tint": e["tint"], "cells": sorted(number)}
        out[name] = t
    return {"hz": hz, "source": pack["digest"], "height": WATCH_HEIGHT, "moves": out}


def watch_file(owner, kind, path):
    """The table's name for an owner's watch sheet `kind` ("file" or "tint") holding the bytes at `path`:
    s/<owner>.<sha8>.png and s/<owner>.t.<sha8>.png, each sha8 the first 8 hex digits of the file's sha256, as the
    game's sheets are named."""
    return f"{WATCH_SHEETS}/{owner}.{'t.' if kind == 'tint' else ''}{sha256(path)[:8]}.png"


def watch_rest():
    """The suit at rest for the watches: each PNG's name in watch/ and the sha256 of the still it is cut from (None
    where that is missing)."""
    paths = {WATCH_REST + png: os.path.join(OUT, STILLS, WATCH_REST + ext)
             for png, ext in ((".png", STILL), (".t.png", TINTED))}
    return {name: sha256(p) if os.path.isfile(p) else None for name, p in paths.items()}


def write_rest(folder, was):
    """Cuts the suit at rest (watch_rest) into `folder` where a still is not the one its table was written from
    (`was`), WATCH_REST_SIDE px a side (Lanczos, the light round the armour weighed by its alpha), and returns them. The
    cloth's crimson comes out of the base, as in the pack's sheets: the watches add the tint in the sheet's colour to
    what they draw and take nothing out."""
    import numpy as np
    from PIL import Image
    rest = watch_rest()
    base, light = (os.path.join(folder, name) for name in rest)
    if was == rest and os.path.isfile(base) and os.path.isfile(light):
        return rest
    still, tint = (Image.open(os.path.join(OUT, STILLS, WATCH_REST + ext)) for ext in (STILL, TINTED))
    colour = np.array([int(crimson()[i:i + 2], 16) for i in (1, 3, 5)]) / 255
    px, cloth = np.asarray(still.convert("RGBA").convert("RGBa")).copy(), np.asarray(tint.convert("RGB"))
    px[..., :3] = np.clip(np.rint(px[..., :3] - cloth * colour), 0, 255)
    side = (WATCH_REST_SIDE,) * 2
    Image.fromarray(px, "RGBa").resize(side, Image.Resampling.LANCZOS).convert("RGBA").save(base)
    subprocess.run(["pngquant", "--force", "--speed", "1", "256", "--output", base, base], check=True)
    tint.convert("RGB").resize(side, Image.Resampling.LANCZOS).save(light)
    for out in (base, light):
        subprocess.run(["oxipng", "-q", "-o", "4", "--strip", "all", out], check=True)
    return rest


def write_watch():
    """Writes contract/figures/watch/ from the game's pack (the figures venv: numpy, Pillow, pngquant, oxipng,
    ssimulacra2) and the suit at rest from the phones' still (write_rest): pack.json (watch_tables) and each owner's
    sheets, its kept cells cut from the game's sheets and shrunk to the watch's size (Lanczos on RGB), packed on the
    card (the tint on black), the base the smallest of WATCH_PALETTES and then the game's palettes whose worst cell
    scores pack.TARGET in the game's box at the watch's scale (no smaller than the cell), the tint as the game's
    (pack.encode_tint). An owner whose table (its `from` among it) is unchanged and whose sheets exist keeps them; a
    file no table names is deleted."""
    import numpy as np
    from PIL import Image
    import pack as P
    game = load(PACK)
    table = watch_tables(game)
    folder = os.path.join(OUT, WATCH)
    os.makedirs(os.path.join(folder, WATCH_SHEETS), exist_ok=True)
    path = os.path.join(folder, WATCH_TABLE)
    was = load(path) if os.path.exists(path) else {}
    old, table["rest"] = was.get("moves", {}), write_rest(folder, was.get("rest", {}))
    os.makedirs(BUILD, exist_ok=True)
    tmp = tempfile.mkdtemp(prefix="watch-", dir=BUILD)       # this run's own: two runs at once never share a cut

    def one(owner):
        entry, was = table["moves"][owner], old.get(owner, {})
        if ({k: v for k, v in was.items() if k not in ("file", "tint")} == entry
                and all(os.path.isfile(os.path.join(folder, was.get(k, ""))) for k in ("file", "tint"))):
            return owner, {k: was[k] for k in ("file", "tint")}, None
        src = game["moves"][owner]
        lay = {k: entry[k] for k in ("sheet", "cell", "cols", "pad", "size", "n")}
        scale = watch_size(src["size"])[1]
        work = os.path.join(tmp, owner)
        os.makedirs(work)
        names, result = {}, None
        for kind, bg in (("file", P.BG), ("tint", (0, 0, 0))):
            cells = P.unpack(P.load8(os.path.join(os.path.dirname(PACK), src[kind])),
                             {k: src[k] for k in ("sheet", "cell", "cols", "pad", "size", "n")})
            if scale < 1:
                cells = [np.asarray(Image.fromarray(np.ascontiguousarray(cells[c])).resize(
                    tuple(entry["size"]), Image.Resampling.LANCZOS)) for c in entry["from"]["cells"]]
            else:
                cells = [cells[c] for c in entry["from"]["cells"]]
            raw, out = os.path.join(work, f"{kind}.src.png"), os.path.join(work, f"{kind}.png")
            Image.fromarray(P.pack_sheet(cells, lay, bg)).save(raw, compress_level=1)
            if kind == "file":
                box = max(*entry["size"], round(game["box"] * scale))
                colours, scores = P.encode_to_target(raw, cells, lay, out, os.path.join(work, "score"),
                                                     palettes=WATCH_PALETTES + P.PALETTES, box=box)
                result = (colours, min(scores))
            else:
                P.encode_tint(raw, out)
            names[kind] = watch_file(owner, kind, out)
            dst = os.path.join(folder, names[kind])
            if not os.path.exists(dst):
                os.replace(out, dst)
        shutil.rmtree(work, ignore_errors=True)
        return owner, names, result

    owners = sorted(n for n, e in table["moves"].items() if "ref" not in e)
    try:
        with ThreadPoolExecutor(max(2, (os.cpu_count() or 8) // 4)) as pool:
            done = list(pool.map(one, owners))
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    encoded = {}
    for owner, names, result in done:
        table["moves"][owner].update(names)
        if result:
            encoded[owner] = result
    with open(path, "w") as fh:
        json.dump(table, fh, sort_keys=True, separators=(",", ":"))
        fh.write("\n")
    named = {WATCH_TABLE} | set(table["rest"]) \
        | {e[k] for e in table["moves"].values() for k in ("file", "tint") if k in e}
    pruned = []
    for base, _, files in os.walk(folder):
        for n in sorted(files):
            rel = os.path.relpath(os.path.join(base, n), folder)
            if not n.startswith(".") and rel not in named:
                os.remove(os.path.join(base, n))
                pruned.append(rel)
    sheets = sum(os.path.getsize(os.path.join(folder, n)) for n in named if n != WATCH_TABLE)
    palettes = {}
    for colours, _ in encoded.values():
        palettes[colours] = palettes.get(colours, 0) + 1
    largest = max((e["sheet"] for e in table["moves"].values() if "sheet" in e), key=lambda s: s[0] * s[1])
    print(json.dumps({"watch_owners": len(owners), "watch_encoded": len(encoded),
                      "watch_kept": len(owners) - len(encoded),
                      "watch_cells": sum(e["n"] for e in table["moves"].values() if "n" in e),
                      "watch_sheet_bytes": sheets, "watch_table_bytes": os.path.getsize(path),
                      "watch_bytes": sheets + os.path.getsize(path), "watch_budget": WATCH_BUDGET,
                      "watch_palettes": dict(sorted(palettes.items())),
                      "watch_worst": min((s for _, s in encoded.values()), default=None),
                      "watch_largest_sheet": largest, "watch_pruned": pruned}))


def watch_problems():
    """The problems of contract/figures/watch/ (stdlib): its pack.json not what watch_tables gives from the game's
    pack (its source the game pack's digest), a sheet missing, misnamed (its sha8) or not its `sheet` size, the suit
    at rest missing or not cut from the phones' still (watch_rest), a file no table names, or the folder over
    WATCH_BUDGET."""
    folder = os.path.join(OUT, WATCH)
    path = os.path.join(folder, WATCH_TABLE)
    if not os.path.exists(path):
        return [f"{WATCH}/{WATCH_TABLE} is missing (publish.py --watch)"]
    have, game = load(path), load(PACK)
    want, problems = watch_tables(game), []
    if have.get("source") != game["digest"]:
        problems.append(f"{WATCH}/{WATCH_TABLE}: source {have.get('source')!r}, the game's pack is "
                        f"{game['digest']!r} (publish.py --watch)")
    for key in ("hz", "height"):
        if have.get(key) != want[key]:
            problems.append(f"{WATCH}/{WATCH_TABLE}: {key} {have.get(key)!r}, not {want[key]!r}")
    moves, derived = have.get("moves", {}), want["moves"]
    at = f"{WATCH}/{WATCH_TABLE}"
    problems += [f"{at}: no entry for {m} (publish.py --watch)" for m in sorted(set(derived) - set(moves))]
    problems += [f"{at}: {m} is no move of the game's pack" for m in sorted(set(moves) - set(derived))]
    if have.get("rest") != watch_rest():
        problems.append(f"{at}: rest is not cut from {STILLS}/{WATCH_REST}{STILL} and its tint (publish.py --watch)")
    named = {WATCH_TABLE} | set(watch_rest())
    for name in sorted(watch_rest()):
        full = os.path.join(folder, name)
        if (png_size(full) if os.path.isfile(full) else None) != (WATCH_REST_SIDE,) * 2:
            problems.append(f"{WATCH}/{name}: missing or not a PNG {WATCH_REST_SIDE} px a side (publish.py --watch)")
    for name in sorted(set(moves) & set(derived)):
        entry = moves[name]
        if {k: v for k, v in entry.items() if k not in ("file", "tint")} != derived[name]:
            problems.append(f"{at}: {name} differs from what the game's pack gives (publish.py --watch)")
        if "ref" in derived[name]:
            continue
        for kind in ("file", "tint"):
            rel = entry.get(kind)
            full = os.path.join(folder, rel) if isinstance(rel, str) else None
            if not (full and os.path.isfile(full)):
                problems.append(f"{at}: {name}.{kind} {rel!r} is missing")
                continue
            named.add(rel)
            if rel != watch_file(name, kind, full):
                problems.append(f"{WATCH}/{rel}: its name is not {name}'s and its sha256's first 8 hex digits")
            if png_size(full) != tuple(derived[name]["sheet"]):
                problems.append(f"{WATCH}/{rel}: {png_size(full)}, its table's sheet {tuple(derived[name]['sheet'])}")
    total = 0
    for base, dirs, files in os.walk(folder):
        dirs[:] = [d for d in dirs if not d.startswith(".")]
        for n in (n for n in files if not n.startswith(".")):
            rel = os.path.relpath(os.path.join(base, n), folder)
            total += os.path.getsize(os.path.join(base, n))
            if rel not in named:
                problems.append(f"{WATCH}/{rel}: a stray file (publish.py --watch prunes it)")
    if total > WATCH_BUDGET:
        problems.append(f"{WATCH}/: {total:,} bytes, over its budget of {WATCH_BUDGET:,} (App Store Connect's 75 MB "
                        f"for a thinned watchOS variant, less the rest of the watch app; publish.py WATCH_BUDGET)")
    return problems


# ---------------------------------------------------------------- player.js's copies and the desktop app's download

def players():
    """Writes player.js's copies (COPIES) where they differ."""
    for copy in COPIES:
        os.makedirs(os.path.dirname(copy), exist_ok=True)
        take(PLAYER, copy)


def player_problems():
    """A copy of player.js that is missing or differs from it; an empty list when both are it."""
    return [f"{os.path.relpath(copy, ROOT)} is not tools/figures/player.js (publish.py --player)" for copy in COPIES
            if not os.path.isfile(copy) or sha256(copy) != sha256(PLAYER)]


def write_zip(folder):
    """The desktop app's download, <folder>/figures-<films_digest>.zip: every films/ file under its name in the table,
    stored (the films are compressed already), in name order, each dated ZIP_DATE with fixed attributes, so one set
    gives the same bytes on every system. Refused while --check finds a problem. Returns its path."""
    import zipfile
    found = check()
    if found:
        sys.exit(f"publish: no zip while --check fails ({len(found)} problems, the first: {found[0]})")
    table = load(os.path.join(OUT, TABLE))
    os.makedirs(folder, exist_ok=True)
    path = os.path.join(folder, f"figures-{table['films_digest']}.zip")
    part = path + ".part"
    with zipfile.ZipFile(part, "w", zipfile.ZIP_STORED) as z:
        for name in sorted(n for n in table["files"] if n.startswith(FILMS + "/")):
            info = zipfile.ZipInfo(name, ZIP_DATE)
            info.create_system, info.external_attr = 3, 0o644 << 16    # Unix, rw-r--r--, on every system
            with open(os.path.join(OUT, name), "rb") as fh:
                z.writestr(info, fh.read())
    os.replace(part, path)
    return path


# ---------------------------------------------------------------- the check (stdlib)

def number_problems(owner, numbers, where="owners"):
    """What is wrong with an owner's numbers: each a share of the side, the box a rectangle and the tile a square
    inside it, and the loop a length in seconds (check() holds it to the film); an extra's (`where` "extras") are the
    same but the loop, as it has no film (a reaction has one, and is read as "reactions")."""
    def is_share(v):
        return isinstance(v, (int, float)) and not isinstance(v, bool) and 0 <= v <= 1

    out = []
    at = f"{TABLE}: {'owners' if where == 'owners' else 'extras'}.{owner}"
    box, fade, tile = numbers.get("box"), numbers.get("fade"), numbers.get("tile")
    if not (isinstance(box, list) and len(box) == 4 and all(is_share(v) for v in box) and box[0] < box[2]
            and box[1] < box[3]):
        out.append(f"{at}.box is {box!r}, not [left, top, right, bottom] inside the still")
    if not (isinstance(fade, list) and len(fade) == 3 and all(v is None or is_share(v) for v in fade)):
        out.append(f"{at}.fade is {fade!r}, not [left, right, bottom] (shares or null)")
    if not (isinstance(tile, list) and len(tile) == 3 and all(is_share(v) for v in tile) and tile[2] > 0
            and tile[0] + tile[2] <= 1 and tile[1] + tile[2] <= 1):
        out.append(f"{at}.tile is {tile!r}, not a square [x, y, side] inside the still")
    allowed = NUMBERS - {"loop"} if where == "extras" else NUMBERS
    loop = numbers.get("loop")
    if "loop" in allowed and not (isinstance(loop, (int, float)) and not isinstance(loop, bool) and loop > 0):
        out.append(f"{at}.loop is {loop!r}, not the film's length in seconds")
    if set(numbers) - allowed:
        out.append(f"{at} holds {sorted(set(numbers) - allowed)}")
    return out


def check():
    """The problems of contract/figures against the library, the pack and its own table; an empty list when sound."""
    path = os.path.join(OUT, TABLE)
    if not os.path.exists(path):
        return [f"{os.path.relpath(path, ROOT)} is missing: run python3 tools/figures/figures.py publish"]
    table, problems = load(path), []
    if table.get("version") != VERSION:
        problems.append(f"{TABLE}: version {table.get('version')}, publish.py writes {VERSION}")
    if not re.fullmatch(r"#[0-9A-Fa-f]{6}", str(table.get("card"))):
        problems.append(f"{TABLE}: card is {table.get('card')!r}, not #RRGGBB")
    if table.get("crimson") != crimson():
        problems.append(f"{TABLE}: crimson is {table.get('crimson')!r}, tokens.json figureCrimson {crimson()} (the "
                        f"stills are drawn in it: republish)")
    if table.get("film") != {"side": SIDE, "tint": TINT}:
        problems.append(f"{TABLE}: film is {table.get('film')!r}, publish.py's layout {{'side': {SIDE}, 'tint': "
                        f"{TINT}}}")
    moves, owners, files = table.get("moves", {}), table.get("owners", {}), table.get("files", {})
    lib = library()
    problems += [f"{TABLE}: no entry for the library move {m}" for m in sorted(lib - set(moves))]
    problems += [f"{TABLE}: {m} is not a library move" for m in sorted(set(moves) - lib)]
    pack = load(PACK)
    want = entries(pack)
    for move in sorted(set(moves) & set(want)):
        if moves[move] != want[move]:
            problems.append(f"{TABLE}: {move} is {moves[move]}, the pack gives {want[move]} (republish)")
    seen = {e["owner"] for e in shown(moves)}
    problems += [f"{TABLE}: no numbers for the owner {o}" for o in sorted(seen - set(owners))]
    problems += [f"{TABLE}: numbers for {o}, which no move shows" for o in sorted(set(owners) - seen)]
    for owner in sorted(seen & set(owners)):
        problems += number_problems(owner, owners[owner])
    named_extras, table_extras = extras(), table.get("extras", {})
    reactions = [e for e in table_extras if named_extras.get(e)]
    problems += [f"{TABLE}: no entry for the extra {e} (republish)" for e in sorted(set(named_extras) - set(table_extras))]
    problems += [f"{TABLE}: extras.{e} is no extra (a motion file in contract/art with \"extra\": true)"
                 for e in sorted(set(table_extras) - set(named_extras))]
    problems += [f"{TABLE}: the extra {e} has the name of a library move or an owner (its still would be theirs)"
                 for e in sorted(set(table_extras) & (lib | seen))]
    for e in sorted(set(table_extras) & set(named_extras)):
        problems += number_problems(e, table_extras[e], "reactions" if e in reactions else "extras")
    named = {n for o in seen | set(reactions) for n in film_files(o)} | pair_names(moves) \
        | {n for o in seen | set(table_extras) for n in still_files(o)} | {tile_file(o) for o in seen}
    problems += [f"{TABLE}: no sha256 for {n}" for n in sorted(named - set(files))]
    problems += [f"{TABLE}: names {n}, which no move or extra shows" for n in sorted(set(files) - named)]
    for name in sorted(pair_names(moves)):              # a timing variant's pair is its reference's, byte for byte
        owner, rest = pair_owner(name)
        twin = f"{PAIRS}/{drawn_from(pack, owner)}.{rest}" if owner in pack["moves"] else name
        if twin != name and twin in files and files.get(name) != files[twin]:
            problems.append(f"{name}: not {twin}, the pair of the move whose cells it plays (republish)")
    alone = {n for e in set(table_extras) - set(reactions) for n in still_files(e)}
    lengths = {}                                     # (owner, folder): the film's frames and seconds (PLACES)
    for name in sorted(files):
        p = os.path.join(OUT, name)
        if not os.path.isfile(p):
            problems.append(f"{name}: missing")
            continue
        if sha256(p) != files[name]:
            problems.append(f"{name}: its sha256 differs from {TABLE} (republish)")
        with open(p, "rb") as fh:
            head = fh.read(12)
        if name.startswith(TILES + "/"):
            if webp_size(p) != (TILE_PX,) * 2:
                problems.append(f"{name}: {webp_size(p) or 'no WebP'}, not a WebP {TILE_PX} px a side (republish)")
            continue
        if name.startswith((STILLS + "/", PAIRS + "/")):
            size, side = webp_size(p), EXTRA_SIDE if name in alone else SIDE
            if not size or (max(size) if name.startswith(PAIRS) else min(size)) != side or max(size) != side:
                problems.append(f"{name}: {size or 'no WebP'}, not a WebP {side} px on its longest side, a still on "
                                f"both (make figures MOVES=... draws it again)")
            continue
        if head[4:8] != MP4_BOX:
            problems.append(f"{name}: not an MP4 file")
            continue
        folder, owner = name.split("/", 1)
        track = film_track(p) or (None,) * 5
        if track[:2] != (SIDE, TINT + SIDE):
            problems.append(f"{name}: its track is {track[:2]}, not the {SIDE} x {TINT + SIDE} film (base, band, tint)")
        if track[2] != CODECS.get(folder):
            problems.append(f"{name}: its codec is {track[2]!r}, {folder}/ holds {CODECS.get(folder)!r}")
        lengths[(owner[:-len(".mp4")], folder)] = (track[3], track[4] and round(track[4], PLACES))
    for owner, folder in sorted(lengths):
        if folder != LOOPS:
            continue
        (frames, seconds), other = lengths[(owner, LOOPS)], lengths.get((owner, FILMS))
        if other and other != (frames, seconds):
            problems.append(f"{FILMS}/{owner}.mp4 has {other[0]} frames in {other[1]} s, {LOOPS}/{owner}.mp4 {frames} "
                            f"in {seconds} s: both encode the same frames (make figures MOVES=...)")
        loop = (table_extras if owner in table_extras else owners).get(owner, {}).get("loop")
        if seconds is None:
            problems.append(f"{LOOPS}/{owner}.mp4: its track declares no length (mdhd, stts)")
        elif loop is not None and loop != seconds:                      # a missing loop: number_problems
            problems.append(f"{TABLE}: {owner}'s loop is {loop!r}, its film runs {seconds} s (republish)")
    if table.get("films_digest") != films_digest(files):
        problems.append(f"{TABLE}: films_digest is {table.get('films_digest')!r}, the films' is {films_digest(files)} "
                        f"(republish)")
    for base, dirs, names in os.walk(OUT):
        # the watches' pack holds its own files, which watch_problems checks
        dirs[:] = [d for d in dirs if not d.startswith(".") and not (base == OUT and d == WATCH)]
        for n in names:
            rel = os.path.relpath(os.path.join(base, n), OUT)
            if not n.startswith(".") and rel != TABLE and rel not in files:
                problems.append(f"{rel}: a stray file in contract/figures (publish prunes it)")
    return problems + watch_problems() + player_problems()


def main():
    args = sys.argv[1:]
    if args == ["--player"]:
        players()
        print("site/src/scripts/player.js and helper/dist/lib/player.js are tools/figures/player.js")
    elif args[:1] == ["--zip"] and len(args) == 2:
        print(write_zip(args[1]))
    elif args == ["--watch"]:
        write_watch()
    elif args == ["--check"]:
        found = check()
        for line in found:
            print(f"contract/figures: {line}", file=sys.stderr)
        if found:
            sys.exit(1)
        print("contract/figures: every library move has its two films, still, tint still and numbers (its loop the "
              "film's length), each fault its pair with its tints, each extra its still, tint and numbers, a reaction "
              "its two films too, the table "
              "matches the files, the watches' pack is the game pack's cut within its budget, and the site's and the "
              "desktop app's player.js are tools/figures/player.js")
    else:
        sys.exit(__doc__)


if __name__ == "__main__":
    main()
