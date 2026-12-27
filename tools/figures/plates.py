"""Which way round each plate of an arm or a leg sits, from the pose alone (pure Python; `blender/armor_model.py` lays
the plates).

The armour lays a limb's plate along the limb and turns it about that line by a rule: its side runs along the shoulders
(an arm) or the hips (a leg), a front view's by the camera's own axis as far as the body has not turned off it. Where a
limb comes to point along that line the rule has no answer, and past it the opposite one: the plate turned over in one
picture (an arm raised out to the side and overhead, 180 degrees; 40 moves until 2026-12-25). `layout` is that rule,
`steadied` finds the plates that turn over so and gives them a side for the whole loop that never does:

    the plate keeps the side it had in the picture before, through the turn and on
    it follows the rule's own slow turns, at a distance from it that stays the same
    where it sits, a bent elbow or knee says, whose hinge its side lies along; a straight limb's sits where the rule has
    it, a forearm's or a shin's with the plate above it, a foot's with its sole on the floor
    where the loop must close on another side than it began with, it comes round over many pictures, where its limb
    moves fastest, as good as not at all while the limb holds still (`path`)
    a front view's legs go by the hips' line alone, their feet by the shin: the camera's rule takes a body upside down
    for one that faces away, and drew its knees back to front

and a track's frame carries it as `plates`: {part: the direction of the plate's side, the renderer's coordinates}. A
move whose plates all follow the rule carries none and is drawn as it always was. `turned_over` is the check: no part
may turn by more than its limb does, all at once.

Coordinates here are the renderer's (x, the depth, up), cm: a track's own joints with each limb out on its plane
(armor_model._v, ARM_DEPTH, LEG_DEPTH).
"""
import math

from rig import SIDES, add, cross, dot, mul, norm, rotate, sub, unit

ARM_DEPTH, LEG_DEPTH = 26.0, 11.0                    # armor_model's, in cm: a side view's arms and legs on their planes
FRONT_TURN, FRONT_OPPOSE = (30.0, 60.0), math.radians(120.0)        # armor_model's
UP, BACK = (0.0, 0.0, 1.0), (0.0, 1.0, 0.0)
# part: (the limb's joints it runs between, the line its side follows)
LIMBS = {"upper_arm": ("shoulder", "elbow"), "forearm": ("elbow", "wrist"), "hand": ("wrist", "hand_tip"),
         "thigh": ("hip", "knee"), "shin": ("knee", "ankle")}
CAPS = {"elbow": ("upper_arm", "forearm"), "knee": ("thigh", "shin")}
ARM = ("upper_arm", "forearm", "hand", "elbow")
PARTS = [f"{part}_{s}" for part in (*LIMBS, *CAPS, "foot") for s in SIDES]

FLIP = ((45.0, 2.0), (75.0, 1.5))   # a part turned over: so many degrees in a tick and so many times its ticks beside
SPIN = (75.0, 2.4)                  # it, or about its limb so many in three ticks and so many times what the limb turns
SLOW, TURN = 10.0, 60.0             # the rule's own turn about a limb's line that a plate follows (degrees a tick), and
#                                     what a faster one comes to where the plate turns over
STEP, REACH = 5, 4                  # the plate's own turn: in steps of so many degrees, at most so many a tick
SMOOTH = 3.0                        # ticks its own turn is evened over (a Gaussian's width)
FAST = (3.0, 5.0)                   # a limb hides a turn the better the faster it moves: by 1 at so many degrees a
STILL = 0.12                        # tick, by at most so many times that; and by so little where it holds still
OFF = 0.6                           # what a tick on the other side than it should be costs, beside a degree's turn
HINGE = 2.0                         # how much more the bend of an elbow or a knee counts, bent square (_hinge)
SHOWS = 6.0                         # and how much more all of it for a leg and a cap: a stride hides a turn, a knee
#                                     drawn sideways or an elbow's cap in its bend shows
SEAT = 30.0                         # about how near (degrees) counts as there
GROUND = (15.0, 30.0)               # an ankle so high (cm) stands on its foot, so high it does not
LOW, SOLE = 0.2, 40.0               # and how much less where the limb points up (_low), more for a foot: it has a floor


def _smooth(x):
    x = min(1.0, max(0.0, x))
    return x * x * (3.0 - 2.0 * x)


def _at(p, depth=0.0):
    return p[0], p[2] + depth, p[1]


def _along(a, b, view, lat, turned=1.0, up=False):
    """armor_model.frame_axis: a plate's (front, side, line) from a to b."""
    d = unit(sub(b, a), UP if up else mul(UP, -1.0))
    z, by_line = d if up else mul(d, -1.0), None
    y = sub(lat, mul(z, dot(lat, z)))
    if norm(y) > 1e-4:
        y = unit(y)
        if view != "front" or turned >= 1.0:
            return cross(y, z), y, z
        by_line = cross(y, z)
    if view != "front":
        x = cross(BACK, z)
        x = unit(x) if norm(x) > 1e-6 else (1.0, 0.0, 0.0)
        return x, cross(z, x), z
    y = cross(z, BACK)
    y = unit(y) if norm(y) > 1e-6 else (-1.0, 0.0, 0.0)
    x = cross(y, z)
    if by_line and turned > 0.0:
        raw = math.atan2(dot(cross(x, by_line), z), dot(x, by_line))
        t = turned + (1.0 - turned) * _smooth((abs(raw) - FRONT_OPPOSE) / (math.pi - FRONT_OPPOSE))
        x = add(mul(x, math.cos(t * raw)), mul(cross(z, x), math.sin(t * raw)))
        y = cross(z, x)
    return x, y, z


def _body_turned(line, front):
    """armor_model.body_turned."""
    h = cross(unit(line), UP)
    h = add(h, mul((front[0], front[1], 0.0), 1.0 - norm(h)))
    off = abs(math.degrees(math.atan2(-h[0], h[1])))
    return _smooth((off - FRONT_TURN[0]) / (FRONT_TURN[1] - FRONT_TURN[0]))


def _foot(ankle, toe, view, lat):
    """armor_model.frame_foot: a foot's (along it, side, up)."""
    d = sub(toe, ankle)
    if view == "front":
        flat = (d[0], d[1], 0.0)
        if norm(d) > 1e-7 and norm(flat) > 0.35 * norm(d):
            x = unit(d)
        else:
            x = flat = (math.sin(math.radians(8)) * (1.0 if d[0] > 0 else -1.0), math.cos(math.radians(8)), 0.0)
        y = unit(cross(UP, flat))
        return x, y, cross(x, y)
    ly = unit(lat, BACK)
    x = unit(sub(d, mul(ly, dot(d, ly))), (1.0, 0.0, 0.0))
    z = unit(cross(x, ly))
    return x, cross(z, x), z


def _between(m, n):
    """armor_model._half: the frame half way from one to another, the short way round."""
    turn, axis = _turn(m, n)
    return m if axis is None else tuple(rotate(v, axis, turn / 2.0) for v in m)


def _turn(m, n):
    """How far (degrees, 0 to 180) and about what direction one frame turns into another."""
    # R = N Mt in the world; its trace and its skew part
    r = [[sum(n[k][i] * m[k][j] for k in range(3)) for j in range(3)] for i in range(3)]
    c = min(1.0, max(-1.0, (r[0][0] + r[1][1] + r[2][2] - 1.0) / 2.0))
    axis = (r[2][1] - r[1][2], r[0][2] - r[2][0], r[1][0] - r[0][1])
    s = norm(axis) / 2.0
    if s > 1e-6:
        return math.degrees(math.atan2(s, c)), unit(axis)
    if c > 0.0:
        return 0.0, None
    k = max(range(3), key=lambda i: r[i][i])            # half a turn: the axis from R + 1
    return 180.0, unit(tuple(r[i][k] + (1.0 if i == k else 0.0) for i in range(3)))


def layout(joints, view, plates=None):
    """{part: (front, side, line)} of every limb's plate, cap and foot in one frame of a track, as armor_model.place
    lays them before it turns an arm clear of its tasset; `plates` are the frame's own sides."""
    plates = plates or {}
    out = {}
    sign = {s: 0.0 if view == "front" else -1.0 if s == "near" else 1.0 for s in SIDES}
    J = {f"{j}_{s}": _at(joints[f"{j}_{s}"], sign[s] * depth) for s in SIDES
         for js, depth in ((("shoulder", "elbow", "wrist", "hand_tip"), ARM_DEPTH),
                           (("hip", "knee", "ankle", "toe"), LEG_DEPTH)) for j in js}
    lat = {k: sub(J[f"{j}_far"], J[f"{j}_near"]) for k, j in (("arm", "shoulder"), ("leg", "hip"))}
    turned = {"arm": 1.0, "leg": 1.0}
    if view == "front":
        for k, a, b in (("arm", "waist", "neck"), ("leg", "pelvis", "waist")):
            turned[k] = _body_turned(lat[k], _along(_at(joints[a]), _at(joints[b]), view, lat[k], up=True)[0])
    for s in SIDES:
        for part, (a, b) in LIMBS.items():
            k = "arm" if part in ARM else "leg"
            given = plates.get(f"{part}_{s}")
            out[f"{part}_{s}"] = _along(J[f"{a}_{s}"], J[f"{b}_{s}"], view, given or lat[k],
                                        1.0 if given else turned[k])
        for cap, (a, b) in CAPS.items():
            given = plates.get(f"{cap}_{s}")
            m, n = out[f"{a}_{s}"], out[f"{b}_{s}"]
            out[f"{cap}_{s}"] = _capped(m, n, given) if given else _between(m, n)
        given = plates.get(f"foot_{s}")
        ankle, toe = J[f"ankle_{s}"], J[f"toe_{s}"]
        out[f"foot_{s}"] = shod(ankle, toe, given) if given else _foot(ankle, toe, view, lat["leg"])
    return out


def _capped(m, n, side):
    """A cap's frame with its side given: its line half way between its two limbs'."""
    z = add(m[2], n[2])
    z = unit(z) if norm(z) > 1e-3 else unit(cross(side, m[0]))
    y = unit(sub(side, mul(z, dot(side, z))))
    return cross(y, z), y, z


def shod(ankle, toe, side):
    """A foot's frame with its side given."""
    x = unit(sub(toe, ankle))
    y = unit(sub(side, mul(x, dot(side, x))))
    return x, y, cross(x, y)


def _carried(v, a, b):
    """A direction square to `a` taken along as `a` turns into `b`, without turning about them."""
    axis = cross(a, b)
    s = norm(axis)
    return tuple(v) if s < 1e-9 else rotate(v, unit(axis), math.degrees(math.atan2(s, dot(a, b))))


def _signed(u, v, axis):
    """The turn (degrees) from u to v about `axis`."""
    return math.degrees(math.atan2(dot(cross(u, v), axis), dot(u, v)))


def given_at(frames, tick):
    """The `plates` of a loop's frames at a tick between two of them, each side part of the way from one to the next."""
    n, i, w = len(frames), math.floor(tick), tick - math.floor(tick)
    a, b = (frames[k % n].get("plates", {}) for k in (i, i + 1))
    return {part: rounded(unit(add(mul(a[part], 1.0 - w), mul(b[part], w)), a[part])) for part in a}


def given_beside(joints, given, other, view):
    """The `plates` of another pose standing where a frame does (a fault's still in its key pose's place): each side
    taken along from the frame's limb to the pose's."""
    here, there, out = layout(joints, view, given), layout(other, view), {}
    for part in given:
        line = 0 if part.startswith("foot") else 2
        out[part] = rounded(_carried(here[part][1], here[part][line], there[part][line]))
    return out


def rounded(v):
    return [round(x, 5) for x in v]


def turned_over(loop, once=False, held=()):
    """{part: [the ticks at which it turns over]} of a loop of `layout`s: FLIP. `held` are the sides whose hand closes
    round something somewhere in the loop: grip.py turns that hand to what it holds, as fast as it says there."""
    n, out = len(loop), {}
    for part in PARTS:
        if part in {f"hand_{s}" for s in held}:
            continue
        turn = [_turn(loop[i - 1][part], loop[i][part])[0] for i in range(n)]
        if once:
            turn[0] = 0.0
        at = {i for i in range(n) if any(turn[i] >= deg and turn[i] >= times * max(turn[i - 1], turn[(i + 1) % n])
                                         for deg, times in FLIP)}
        if not part.startswith(tuple(CAPS)):
            line = 0 if part.startswith("foot") else 2
            own, limb = _turns(loop, part, line, once), _swing(loop, part, line, once)
            for i in range(n):
                three = (i - 1, i, (i + 1) % n)
                if abs(sum(own[j] for j in three)) >= max(SPIN[0], SPIN[1] * sum(limb[j] for j in three)):
                    at.add(max(three, key=lambda j: abs(own[j])) % n)
        if at:
            out[part] = sorted(at)
    return out


def path(turns, speed, pulls, once=False):
    """How far (degrees) a plate stays from the rule at each tick of a loop, the cheapest of all ways to: `turns` the
    rule's own turn about the limb's line at each tick, `speed` how fast the limb moves there (degrees a tick), `pulls`
    where the plate would best sit there: [(degrees from the rule, weight)]."""
    n = len(turns)
    jumps = _jumps(turns)
    slow = [0.0 if i in jumps else r for i, r in enumerate(turns)]
    cost = [1.0 / (STILL + min(FAST[1], w / FAST[0])) for w in speed]
    bins, moves = 360 // STEP, range(-REACH, REACH + 1)
    near = [min(d, 360 - d) for d in range(360)]        # SEAT degrees off is as good as nothing, the far side the worst
    seat = [OFF * (0.8 * math.exp(-0.5 * (d / SEAT) ** 2) + 0.2 * math.cos(math.radians(d))) for d in near]
    laps = 1 if once else 3
    rule, r0 = [], 0.0
    for i in range(laps * n):
        r0 += turns[i % n] - slow[i % n]
        rule.append(r0)

    def best(ticks, start=None, end=None):
        """The cheapest way over `ticks`: its bin at each. A bin is the plate's own turn, its distance from the rule
        that turn less what the rule has jumped."""
        now = [0.0 if start is None or q == start else math.inf for q in range(bins)]
        back = []
        for i in ticks:
            g, c, r, pull = slow[i % n], cost[i % n], rule[i], pulls[i % n]
            fee = [(m, c * (abs(g + m * STEP) + 1.2 * abs(m * STEP) + 0.05 * (m * STEP) ** 2)) for m in moves]
            new, came = [], []
            for q in range(bins):
                v, m = min((now[(q - m) % bins] + f, m) for m, f in fee)
                new.append(v - sum(w * seat[round(q * STEP - r - at) % 360] for at, w in pull))
                came.append(m)
            now = new
            back.append(came)
        q = min(range(bins), key=now.__getitem__) if end is None else end % bins
        steps = []
        for came in reversed(back):
            m = came[q]
            steps.append(m)
            q = (q - m) % bins
        return q, steps[::-1]
    q, steps = best(range(laps * n))
    if not once:                                    # the middle lap, closed: the loop ends where it began
        q = (q + sum(steps[:n])) % bins
        q, steps = best(range(n, 2 * n), q, q + round((rule[2 * n - 1] - rule[n - 1]) / STEP))
    own = [m * STEP for m in steps]
    if not once:                                    # what the whole steps leave of the close goes with the turns
        lap = rule[2 * n - 1] - rule[n - 1]
        rest = (lap - sum(own) + 180.0) % 360.0 - 180.0
        own = [m + rest / n for m in own]
    even = [math.exp(-0.5 * (d / SMOOTH) ** 2) for d in range(-9, 10)]
    own = [sum(w * (own[(i + d) % n] if not once else own[i + d] if 0 <= i + d < n else 0.0)
               for d, w in zip(range(-9, 10), even)) / sum(even) for i in range(n)]
    out, at = [], q * STEP - (0.0 if once else rule[n - 1])
    for i in range(n):
        at += own[i] - (turns[i] - slow[i])
        out.append(at)
    return out


def _jumps(turns):
    """The ticks of a loop at which the rule turns a plate over: each run of ticks past SLOW, one way round, that comes
    to TURN degrees."""
    n, out = len(turns), set()
    for i in range(n):
        if abs(turns[i]) > SLOW and i not in out:
            run = [i]
            for way in (1, -1):
                j = i + way
                while abs(turns[j % n]) > SLOW and turns[j % n] * turns[i] > 0.0 and abs(j - i) < n:
                    run.append(j % n)
                    j += way
            if abs(sum(turns[j] for j in run)) >= TURN:
                out.update(run)
    return out


def _swing(loop, part, line, once):
    """How far (degrees) a part's limb turns at each tick."""
    out = [math.degrees(math.acos(min(1.0, max(-1.0, dot(loop[i - 1][part][line], loop[i][part][line])))))
           for i in range(len(loop))]
    if once:
        out[0] = 0.0
    return out


def _turns(loop, part, line, once):
    """The rule's own turn (degrees) of a part about its line at each tick, beside what its line's way gives it."""
    out = [_signed(_carried(loop[i - 1][part][1], loop[i - 1][part][line], loop[i][part][line]), loop[i][part][1],
                   loop[i][part][line]) for i in range(len(loop))]
    if once:
        out[0] = 0.0
    return out


def _hinge(fr, part):
    """Where the bend of a limb's joint would have the plate or the cap beside it sit, as `path` takes it: its side
    along the hinge, the surer the more the joint is bent; none by a straight one."""
    name, s = part.rsplit("_", 1)
    joint = next(cap for cap, two in CAPS.items() if name in (cap, *two))
    a, b = (fr[f"{q}_{s}"][2] for q in CAPS[joint])
    way = cross(b, a) if joint == "elbow" else cross(a, b)
    if norm(way) < 0.1:
        return []
    _, y, z = fr[part]
    return [(_signed(y, unit(sub(way, mul(z, dot(way, z)))), z), HINGE * norm(way))]


def _elsewhere(away):
    """Whether a plate sits elsewhere than the rule has it for most of the loop."""
    return sum(math.cos(math.radians(d)) < 0.7 for d in away) > len(away) / 2


def _low(J, name, s):
    """How surely the rule lays an upper arm or a thigh well: 1 where it hangs along the trunk, to LOW as it points up
    past the shoulders or the hips, where a limb raised out to the side and one raised forward sit half a turn apart."""
    a, b = (J[f"{j}_{s}"] for j in LIMBS[name])
    trunk = sub(J["neck"], J["pelvis"])
    return LOW + (1.0 - LOW) * _smooth((0.5 - dot(unit(sub(b, a)), unit(trunk))) / 1.0)


def _down(J, s, view):
    """How surely the rule lays a foot's sole. A front view's has every sole face the floor, a handstand's too: 1 for a
    foot that is down, 0 for one in the air. A side view's goes by the hips' line and has no answer for a foot that
    points along it (a shin laid across): 1 square to it, to 0."""
    if view == "front":
        return _smooth((GROUND[1] - J[f"ankle_{s}"][1]) / (GROUND[1] - GROUND[0]))
    foot, hips = (unit(sub(J[b], J[a])) for a, b in ((f"ankle_{s}", f"toe_{s}"), ("hip_near", "hip_far")))
    return 1.0 - dot(foot, hips) ** 2


def steadied(joints, view, once=False, held=()):
    """The `plates` of each frame of a loop of track joints: {} where every part follows the rule. A plate that turns
    over takes its whole arm with it, a shin's its knee, so they sit alike. `held` as in `turned_over`."""
    loop = [layout(J, view) for J in joints]
    sides = [{} for _ in joints]
    over = turned_over(loop, once, held)
    for s in SIDES:
        for limb in (("upper_arm", "forearm", "hand", "elbow"), ("thigh", "shin", "knee"), ("foot",)):
            if not over.keys() & {f"{q}_{s}" for q in limb}:
                continue
            if limb[0] == "thigh" and view == "front" and any(
                    _jumps(_turns(loop, f"thigh_{q}", 2, once)) for q in SIDES):
                # a front view's rule goes by the camera, which takes a body upside down for one that faces away and
                # draws its knees back to front (the wall handstand, the flags): its legs start from the hips' line
                hips = [sub(_at(J["hip_far"]), _at(J["hip_near"])) for J in joints]
                begun = [{f"{q}_{s}": y for q in ("thigh", "shin")} for y in hips]
            else:
                begun = [{}] * len(loop)
            loop = [layout(J, view, dict(b, **own)) for J, b, own in zip(joints, begun, sides)]
            away = [0.0] * len(loop)                # how far the plate before it on the limb stays from the rule
            for name in limb:
                part, line = f"{name}_{s}", 0 if name == "foot" else 2
                if name == "foot":                  # along the foot itself: the rule's own line turns over too
                    rule, from_ = [fr[part][1] for fr in loop], part if view != "front" else f"shin_{s}"
                    loop = [layout(J, view, dict(own, **{part: fr[from_][1]}))
                            for J, own, fr in zip(joints, sides, loop)]
                if name in CAPS:                    # it lies between two plates: theirs are settled by now
                    if part not in turned_over(loop, once):
                        continue
                    a, b = (f"{q}_{s}" for q in CAPS[name])
                    loop = [dict(fr, **{part: _capped(fr[a], fr[b], fr[part][1])}) for fr in loop]
                    pulls = [[(0.0, 0.3), *_hinge(fr, part)] for fr in loop]
                elif name == "hand":                # its palm says where it sits: the rule's side, not the forearm's
                    if s in held:
                        continue
                    pulls = [[(0.0, 1.0)]] * len(loop)
                elif name == "foot":
                    pulls = [[(0.0, 1.0), (_signed(fr[part][1], unit(sub(y, mul(fr[part][0], dot(y, fr[part][0])))),
                                                   fr[part][0]), SOLE * _down(J, s, view))]
                             for J, fr, y in zip(joints, loop, rule)]
                else:
                    away = away if _elsewhere(away) else [0.0] * len(loop)
                    pulls = [[(deg, _low(J, name, s) if name in ("upper_arm", "thigh") else 1.0), *_hinge(fr, part)]
                             for J, fr, deg in zip(joints, loop, away)]
                if limb[0] == "thigh" or name in CAPS:
                    pulls = [[(deg, SHOWS * weight) for deg, weight in at] for at in pulls]
                turns = _turns(loop, part, line, once)
                if name in ("thigh", "hand") and part not in begun[0] and not _jumps(turns):
                    continue                        # the rule's: a thigh's hip plate hangs on it, a palm lies as posed
                w = _swing(loop, part, line, once)
                off = path(turns, [max(w[i - 1], w[i], w[(i + 1) % len(w)]) for i in range(len(w))], pulls, once)
                for fr, own, deg in zip(loop, sides, off):
                    own[part] = rounded(rotate(fr[part][1], fr[part][line], deg))
                loop = [layout(J, view, dict(b, **own)) for J, b, own in zip(joints, begun, sides)]
                away = away if name in CAPS else off
    return sides
