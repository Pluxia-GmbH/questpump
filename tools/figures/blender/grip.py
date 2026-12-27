"""The gauntlet's fingers closed round what a hand holds (`grips.py` finds it; the track's frames carry it as `grips`).
The hand keeps its mesh, its plates and its place: its vertices bend, nothing is added.

A hand's local frame: the wrist at the origin, the fingers -Z, the back of the hand +X, the palm -X. `Fist` first
rolls the hand about its own line until its curl axis (local Y) runs along the thing held, then lays the hand's line on
a new one: straight from just inside the cuff (PIVOT) until it touches the circle round the held thing's middle, then
round it, so the palm lies on the bar and the fingers wrap it. The thumb goes round the other way. The held thing keeps
its place, and so do the wrist and the cuff.
"""
import math

import armor_model as am
import numpy as np
from mathutils import Matrix, Vector

import scene as S

PIVOT = 0.020                   # the bend starts this far inside the cuff (m)
PALM = 0.021                    # the hand's line to the palm's skin, pressed on the bar (m)
KNUCKLE, STRETCH = 0.075, 1.3   # the line's length before the fingers, and the most the palm grows to reach a handle
THUMB_AT, THUMB = 0.026, 0.094  # where the thumb begins along the hand, and its length
THUMB_FROM, THUMB_TO, THUMB_R = math.radians(-15), math.radians(-150), 0.017
EVEN = 3                        # frames the roll is evened over, either way
TURN = math.radians(12)         # and the fastest it turns, a frame
QUARTER = math.radians(60)      # a loop whose smaller roll passes this has no overhand: the palm's side decides
HEEL = 0.75                     # the palm's heel swells by this under the held thing and covers the wrist's light,
LIGHT_IN, LIGHT_LESS = 0.012, 0.35     # which is a third smaller there, 1.2 cm further in and to the back (m)
OUTER = 0.85                    # the plates' height over a curled finger: a bent lame lies closer than a flat one


def smooth(x):
    x = np.clip(x, 0.0, 1.0)
    return x * x * (3.0 - 2.0 * x)


class Fist:
    def __init__(self, parts, track):
        self.parts, self.view = parts, track["view"]
        self.frames = track["frames"]
        self.open, self.thumb, self.roll = {}, {}, {}
        for s in ("near", "far"):
            if any(s in fr.get("grips", {}) for fr in self.frames):
                me = parts[f"hand_{s}"].data
                co = np.empty(3 * len(me.vertices), np.float32)
                me.vertices.foreach_get("co", co)
                self.open[s] = co.reshape(-1, 3).astype(np.float64)
                self.thumb[s] = self.thumbs(me, self.open[s])
                self.roll[s] = self.rolls(s)

    @staticmethod
    def thumbs(me, co):
        """Which vertices are the thumb's: the mesh's loose pieces that stand beside the palm."""
        root = np.arange(len(co))
        edges = np.empty(2 * len(me.edges), np.int64)
        me.edges.foreach_get("vertices", edges)
        a, b = edges.reshape(-1, 2).T
        while True:                                  # each piece takes its lowest vertex's number
            low = np.minimum(root[a], root[b])
            new = root.copy()
            np.minimum.at(new, a, low)
            np.minimum.at(new, b, low)
            new = new[new]
            if (new == root).all():
                break
            root = new
        out = np.zeros(len(co), bool)
        for r in np.unique(root):
            piece = root == r
            low, high = co[piece].min(0), co[piece].max(0)
            if (low[1] > 0.025 or high[1] < -0.025) and high[2] - low[2] > 0.04:     # longer than a rivet
                out |= piece
        return out

    def hand_axes(self, fr, s):
        """The hand's local axes in the world, as am.place sets them before any turn past the tasset."""
        J, view = am.normalize_joints(fr["joints"], self.view), self.view
        lat = am._limb_points(J, view, "far")[0] - am._limb_points(J, view, "near")[0]
        front = am._chest_frame(J, view).col[0].xyz
        turned = am.body_turned(lat, front) if view == "front" else 1.0
        _, _, wr, tip = am._limb_points(J, view, s)[:4]
        return am.frame_axis(wr, tip, view, lat=lat, turned=turned).to_3x3()

    def rolls(self, s):
        """Each frame's grip, the roll (rad) of the hand about its own line, to lay its curl axis along what it holds,
        and how far the thing lies toward the palm (m, behind the hand below 0): [(grip, roll, off)]. A rod has two
        ends, so two rolls lay the hand along it, half a turn apart. The hand as the armour draws it holds overhand (its
        back forward as the arm hangs, its palm forward as it reaches up), so the smaller roll keeps the grip overhand.
        Where both are a quarter turn away (a pole, a handle pointing forward), the palm faces the thing, else the
        body's middle, else down. One choice for the whole loop. The curl axis follows the rod over EVEN frames, by how
        square the hand stands to it, since a rod along the hand says nothing about its roll, and never faster than
        TURN."""
        n, own, faces, rolls = len(self.frames), {}, [], {}
        lines = np.zeros((n, 3, 3))                       # the rod's share square to the hand, both ends alike (y yT)
        for i, fr in enumerate(self.frames):
            g = fr.get("grips", {}).get(s)
            if g and "like" not in g:
                M = own[i] = self.hand_axes(fr, s)
                if g["axis"]:
                    ax, along = S.to_bl(g["axis"], self.view).normalized(), M.col[2]
                    y = np.array(ax - along * ax.dot(along))
                    lines[i] = np.outer(y, y) * y.dot(y)
        last = None
        for i, M in [*sorted(own.items())] * 2:           # the second lap goes on from the loop's end
            even = sum(lines[(i + d) % n] * math.exp(-0.5 * (d / EVEN) ** 2) for d in range(-3 * EVEN, 3 * EVEN + 1))
            if np.trace(even) > 1e-6:
                y = Vector(np.linalg.eigh(even)[1][:, 2])
                if last is not None:
                    y = y if y.dot(last) > 0 else -y
                    y = last.slerp(y, min(1.0, TURN / max(last.angle(y), 1e-6)))
                last = y
            if last is not None:
                y = M.transposed() @ last
                rolls[i] = math.atan2(-y.x, y.y)
        for i, a in rolls.items():
            J, M = am.normalize_joints(self.frames[i]["joints"], self.view), own[i].transposed()
            here, there = (am._limb_points(J, self.view, q)[2] for q in (s, "far" if s == "near" else "near"))
            off = S.to_bl(self.frames[i]["grips"][s]["off"], self.view)
            for v in (off / 0.1, (there - here).normalized(), Vector((0.0, 0.0, -1.0))):
                v = M @ v
                if math.hypot(v.x, v.y) > 0.1:        # the thing 1 cm off the hand's line, a direction 6 degrees off it
                    faces.append(-(v.x * math.cos(a) + v.y * math.sin(a)))
                    break
        shift = 0.0
        if rolls:
            widest = {k: max(abs((a + k + math.pi) % (2 * math.pi) - math.pi) for a in rolls.values())
                      for k in (0.0, math.pi)}
            shift = min(widest, key=widest.get)
            if widest[shift] > QUARTER:
                shift = 0.0 if sum(faces) > 0 else math.pi
        first = rolls[min(rolls)] if rolls else 0.0
        out = [None] * n
        for i, M in own.items():
            a = (rolls.get(i, first) + shift + math.pi) % (2 * math.pi) - math.pi if rolls else 0.0
            off = M.transposed() @ S.to_bl(self.frames[i]["grips"][s]["off"], self.view)
            out[i] = self.frames[i]["grips"][s], a, -(off.x * math.cos(a) + off.y * math.sin(a))
        for i, fr in enumerate(self.frames):          # a hand on its way to a grip or from it takes that grip's shape
            g = fr.get("grips", {}).get(s)
            if g and "like" in g:
                like, a, off = out[g["like"]]
                out[i] = dict(like, close=g["close"]), a, off
        return out

    def place(self, i):
        """The hands of frame i, after am.place."""
        for s, co in self.open.items():
            g, roll, off = self.roll[s][i] or (None, 0.0, 0.0)
            me = self.parts[f"hand_{s}"].data
            new = self.bend(co, self.thumb[s], g, roll, off) if g else co
            me.vertices.foreach_set("co", new.astype(np.float32).ravel())
            me.update()
            a = float(smooth(g["close"])) if g else 0.0         # the wrist's light draws back into the closed palm's heel
            to = Vector((math.cos(roll), math.sin(roll), -1.0)) * LIGHT_IN * a
            self.parts[f"glow_wrist_{s}"].matrix_local = Matrix.Translation(to) @ Matrix.Scale(1.0 - LIGHT_LESS * a, 4)

    def release(self):
        """The hands open again, as am.build made them: for whoever poses another track with the same parts."""
        for s, co in self.open.items():
            me = self.parts[f"hand_{s}"].data
            me.vertices.foreach_set("co", co.astype(np.float32).ravel())
            me.update()
            self.parts[f"glow_wrist_{s}"].matrix_local = Matrix()

    @staticmethod
    def bend(co, thumb, g, roll, off):
        """The hand's vertices closed round a grip, rolled by `roll`, the held thing `off` toward the palm."""
        U, a = am.U, float(smooth(g["close"]))
        r, D = g["r"] * U, g["along"] * U
        R = r + PALM
        # from the pivot to the held thing's middle; the hand's line touches the circle R round it
        L = max(math.hypot(off, D + PIVOT), R * 1.02)
        head = (math.atan2(off, D + PIVOT) - math.asin(R / L)) * a
        touch = math.sqrt(L * L - R * R) - PIVOT
        grow = 1.0 + (min(STRETCH, max(1.0, touch / KNUCKLE)) - 1.0) * a
        x, y, z = co.T
        path = np.where(-z < KNUCKLE, -z * np.where(z < 0, grow, 1.0), -z + KNUCKLE * (grow - 1.0))
        bent = np.maximum(path - touch, 0.0) / R * a
        straight = path - bent * R / max(a, 1e-6)
        # the line's point and heading: straight along `head` (toward the palm, -X), then round the circle
        d, n = (-math.sin(head), -math.cos(head)), (math.cos(head), -math.sin(head))      # (x, z) along, and the back's
        Ra = R / max(a, 1e-6)
        px = (straight + PIVOT) * d[0]
        pz = PIVOT + (straight + PIVOT) * d[1]
        cx, cz = -n[0] * Ra, -n[1] * Ra                       # from the touching point to the circle's middle
        px, pz = (px + cx + Ra * (n[0] * np.cos(bent) + d[0] * np.sin(bent)),
                  pz + cz + Ra * (n[1] * np.cos(bent) + d[1] * np.sin(bent)))
        nx, nz = n[0] * np.cos(bent) + d[0] * np.sin(bent), n[1] * np.cos(bent) + d[1] * np.sin(bent)
        on = smooth((path - touch + 0.03) / 0.03) * a          # where the palm meets the thing it is pressed flat
        heel = 1.0 + HEEL * a * (1.0 - smooth(path / (0.8 * touch + 1e-6))) * (x < -0.02)
        h = np.where(x < 0, np.maximum(x * heel, x * heel * (1 - on) - PALM * on), x * (1 - on * (1 - OUTER)))
        new = np.stack([px + h * nx, y, pz + h * nz], 1)
        if thumb.any():
            t = np.clip((-z - THUMB_AT) / THUMB, -0.05, 1.05)
            at = THUMB_FROM + (THUMB_TO - THUMB_FROM) * t
            mx, mz = (touch + PIVOT) * d[0] - n[0] * R, PIVOT + (touch + PIVOT) * d[1] - n[1] * R
            rr = r + THUMB_R + (x + 0.008)
            ux, uz = n[0] * np.cos(at) + d[0] * np.sin(at), n[1] * np.cos(at) + d[1] * np.sin(at)
            closed = np.stack([mx + rr * ux, y, mz + rr * uz], 1)
            new[thumb] = (co + (closed - co) * a)[thumb]
        roll *= min(1.0, 3.0 * g["close"])                                    # an open hand lies as am.place lays it
        c, k = math.cos(roll), math.sin(roll)
        return np.stack([new[:, 0] * c - new[:, 1] * k, new[:, 0] * k + new[:, 1] * c, new[:, 2]], 1)
