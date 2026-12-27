"""What each hand closes its fingers round, from the pose alone (pure Python; `blender/grip.py` bends the gauntlet's
fingers to it). No motion file names a grip: a hand grips whatever round thing passes through it.

`at(J, poses, rods)` gives {side: grip} of one frame, empty for a hand that holds nothing round (a ball between the
palms, a pack hugged to the chest, a desk's edge: the hand stays open). A grip, body space, cm:

    along   where on the hand's line (wrist to fingertips) the thing passes, from the wrist
    off     the vector from that point to the thing's axis: none where the pose lays it through the hand, a palm's
            depth where the pose keeps the hand beside it (a pull-up bar)
    axis    the direction of a stiff thing, which the fingers curl about; None for a soft one (a rope, a band, a towel
            leaves the fist any way it is pulled) and for a rod along the hand: the fingers curl as the hand lies
    r       its radius
    close   how far the fingers are closed, 0 to 1: a hand that comes to a bar or leaves it closes over its last cm

and `eased(loop)` spreads each closing and opening over EASE frames, so no fist snaps shut from one frame to the next:
the frames before a grip and after it carry {"like": the grip's frame, "close": how far}.
"""
import math

import items
import props
import rig
from rig import SIDES, add, dot, mul, sub, unit

NEAR, FAR = 5.0, 9.0            # a hand's line this near to a rod holds it whole, this far from it not at all (cm)
IN_LINE = 25.0                  # a rod within so many degrees of the hand's own line gives no axis to curl about
GRIPPED = ("bar", "pole", "rings", "stairs", "bike", "pad")     # the props with a rod a hand closes round
SOFT = ("rope", "band", "doortowel")
BREADTH = 9.0                   # a gauntlet's palm (cm)
EASE = 10                       # frames (30 a second) a hand takes to close or to open
STRAND_R = 1.3                  # a band's or a rope's end is wrapped or has a handle: the fist closes round this


def rods(track_props, at=0.0):
    """The rods hands can hold among a move's props, at `at` of the loop: [(points, r)]."""
    return [((a, b), r) for p in track_props if p["kind"] in GRIPPED for (a, b, r), _ in props.parts(p, at)[1]]


def held(pose):
    """What a placed item (items.place) puts into the hands: [(points along its middle, r, sides)]. A ball, a chair's
    seat, a goblet dumbbell's head and what lies on the body are held by open hands or none."""
    k = pose["kind"]

    def along(c, axis, half):
        return add(c, mul(axis, -half)), add(c, mul(axis, half))
    if k == "barbell":
        return [(along(pose["center"], pose["axis"], items.BAR_HALF), 1.4, SIDES)]
    if k == "kettlebell":
        return [(pose["line"], items.BELL_HANDLE_R, SIDES)]
    if k == "backpack" and "handle" in pose:
        return [(along(pose["handle"], pose["axes"][0], items.PACK_LOOP), 1.3, SIDES)]
    if k == "dumbbell":
        return [(along(b["center"], b["axis"], items.DB_HEAD_AT - 4.0), 1.7, SIDES) for b in pose["bells"]]
    if k == "rope":
        p = pose["points"]
        return [(p[:2], STRAND_R, ("near",)), (p[:-3:-1], STRAND_R, ("far",))]
    if k == "wheel":
        return [(along(pose["center"], (0.0, 0.0, 1.0), 15.0), 1.5, SIDES)]
    if k == "band":
        return [(strand, STRAND_R, SIDES) for strand in pose["strands"]]
    if k == "landmine":
        return [((pose["pivot"], pose["end"]), 1.4, SIDES)]
    if k == "straps":
        return [(along(ln["ring"], (0.0, 0.0, 1.0), 6.0), 1.6, (ln["side"],)) for ln in pose["lines"]]
    if k == "doortowel":
        return [(pts[:-3:-1], radii[-1], SIDES) for pts, radii in zip(pose["lines"], pose["radii"])]
    if k == "banner":
        return [((pose["butt"], pose["top"]), items.BANNER_POLE_R, SIDES)]
    return []


def crossing(w, h, reach, points):
    """Where the hand's line (from `w` along the unit vector `h`, `reach` long) passes nearest the thing whose middle
    runs through `points`: how far off, how far along the hand, the vector from there to the thing, and its direction
    over the hand's breadth there (a kettlebell's handle bends)."""
    best, before = None, 0.0
    for a, b in zip(points, points[1:]):
        d, long = unit(sub(b, a)), math.dist(a, b)
        for i in range(int(reach * 4) + 1):
            p = add(w, mul(h, i / 4))
            u = max(0.0, min(long, dot(sub(p, a), d)))
            off = sub(add(a, mul(d, u)), p)
            e = math.sqrt(dot(off, off))
            if best is None or e < best[0] - 1e-6:
                best = (e, i / 4, off, before + u)
        before += long

    def point(at):
        for a, b in zip(points, points[1:]):
            long = math.dist(a, b)
            if at <= long:
                break
            at -= long
        return add(a, mul(sub(b, a), min(1.0, max(0.0, at / long))))
    e, along, off, at = best
    return e, along, off, unit(sub(point(min(before, at + BREADTH / 2)), point(max(0.0, at - BREADTH / 2))))


def at(J, poses, prop_rods):
    """{side: its grip} at one frame, the joints `J` in body space."""
    things = [(*thing, pose["kind"] in SOFT) for pose in poses for thing in held(pose)]
    things += [(points, r, SIDES, False) for points, r in prop_rods]
    out = {}
    for s in SIDES:
        w = J[f"wrist_{s}"]
        h = unit(sub(J[f"hand_tip_{s}"], w))
        found = [(crossing(w, h, rig.dist(w, J[f"hand_tip_{s}"]), points), r, soft)
                 for points, r, sides, soft in things if s in sides]
        if not found:
            continue
        (e, along, off, axis), r, soft = min(found, key=lambda f: f[0][0])
        close = min(1.0, max(0.0, (FAR - e) / (FAR - NEAR)))
        if not close:
            continue
        if soft or math.degrees(math.acos(min(1.0, abs(dot(axis, h))))) < IN_LINE:
            axis = None
        out[s] = {"along": round(along, 2), "off": [round(x, 3) for x in off], "r": round(r, 2),
                  "axis": axis and [round(x, 4) for x in axis], "close": round(close, 3)}
    return out


def eased(loop):
    """The loop's grips (a list of `at`'s answers, the last frame next to the first) with every closing and opening
    spread over EASE frames."""
    n, out = len(loop), [dict(g) for g in loop]
    for s in SIDES:
        close = [g[s]["close"] if s in g else 0.0 for g in loop]
        for i in range(n):
            c, j = max((close[(i + d) % n] - abs(d) / EASE, -abs(d), (i + d) % n) for d in range(-EASE, EASE + 1))[::2]
            if c > close[i] + 1e-6:
                out[i][s] = {"like": j, "close": round(c, 3)}
    return out
