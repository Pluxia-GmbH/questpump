"""The held implements of a move (items.py), drawn with the armour in the figure pass (render.py)."""
import math
import os
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.dirname(HERE))
import armor_model as am  # noqa: E402
import items as I  # noqa: E402
from scene import to_bl  # noqa: E402


SHARP = math.radians(40)       # two faces that meet at more than this keep a hard edge; rounder ones shade as one
SMOOTH = 41                    # the points of a bent strap or handle
AROUND = 64                    # the sides of a turned part: at 928 px no corner of a plate's rim shows


def lathe(bm, outline, segments=AROUND):
    """A part turned about its local Z from its `outline`, (radius, z) in cm from one end on the axis to the other, each
    with its share of the material's painted light where it names one (the armour's `grad`, 0 without)."""
    light = bm.verts.layers.float.new("grad")
    rings = [[bm.verts.new((r * am.U * math.cos(a), r * am.U * math.sin(a), z * am.U)) for a in
              (2 * math.pi * k / segments for k in range(segments))] if r > 0 else [bm.verts.new((0, 0, z * am.U))]
             for r, z, *_ in outline]
    for ring, row in zip(rings, outline):
        for v in ring:
            v[light] = row[2] if len(row) > 2 else 0.0
    for a, b in zip(rings, rings[1:]):
        for k in range(segments):
            j = (k + 1) % segments
            face = [a[k % len(a)], *([a[j]] if len(a) > 1 else []), *([b[j]] if len(b) > 1 else []), b[k % len(b)]]
            bm.faces.new(face)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)


def slab(bm, size, corner, edge, at=(0.0, 0.0, 0.0)):
    """A cushion of `size` cm (x, y, z) about `at`, inside the box it stands for: its broad face (across local Y) has
    `corner` round corners, and its rims are `edge` round."""
    one = bmesh.new()
    bmesh.ops.create_cube(one, size=1.0, matrix=Matrix.Diagonal((*(x * am.U for x in size), 1)))
    for r, n, across in ((corner, 6, True), (edge, 4, False)):
        rims = [e for e in one.edges if e.calc_face_angle(0.0) > SHARP
                and (abs((e.verts[0].co - e.verts[1].co).normalized().y) > 0.5) == across]
        bmesh.ops.bevel(one, geom=rims, offset=r * am.U, segments=n, profile=0.5, affect="EDGES")
    bmesh.ops.translate(one, verts=one.verts, vec=Vector(at) * am.U)
    me = bpy.data.meshes.new("slab")
    one.to_mesh(me)
    one.free()
    bm.from_mesh(me)
    bpy.data.meshes.remove(me)


def through(rows, n):
    """`n` rows along a smooth line through `rows` (Catmull-Rom), which it meets, its two ends the first and the
    last."""
    past = lambda a, b: tuple(2 * x - y for x, y in zip(a, b))  # noqa: E731
    ends = [past(rows[0], rows[1]), *rows, past(rows[-1], rows[-2])]
    out = []
    for k in range(n):
        x = k / (n - 1) * (len(rows) - 1)
        i = min(int(x), len(rows) - 2)
        t = x - i
        out.append(tuple(b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))
                         for a, b, c, d in zip(*ends[i:i + 4])))
    return out


def ball(r, n=24):
    """A ball's outline for `lathe`."""
    return [(r * math.sin(math.pi * k / n) if 0 < k < n else 0.0, -r * math.cos(math.pi * k / n)) for k in range(n + 1)]


def disc(r, thick, chamfer=0.4):
    """A flat disc's outline, or a round bar's, its rims broken by `chamfer`."""
    h = thick / 2
    return [(0.0, -h), (r - chamfer, -h), (r, chamfer - h), (r, h - chamfer), (r - chamfer, h), (0.0, h)]


def plate(r, thick=3.5):
    """A weight plate's outline: its rim and its hub proud of the web between them and lighter, on both faces."""
    h, web, lit = thick / 2, thick / 2 - 0.9, 0.8
    face = [(0.0, h, lit), (0.24 * r, h, lit), (0.27 * r, web, 0.0), (0.78 * r, web, 0.0), (0.81 * r, h, lit),
            (r - 0.5, h, lit), (r, h - 0.5, lit)]
    return [(x, -z, tone) for x, z, tone in face] + face[::-1]


def bell():
    """A kettlebell's body, its horns' side up: a ball of items.BELL_R on a flat foot as low as the ball itself."""
    R = I.BELL_R
    foot = [(0.0, -R), (0.52 * R, -R), (0.57 * R, -0.96 * R)]
    return foot + [(x, z) for x, z in ball(R, 40) if z > -0.76 * R]


class Items:
    """The held implements of one move, built once in the figure's palette (a door towel's lines at its first pose,
    which sets their points) and placed per frame from the track's `items` (items.py poses, body space). They join the
    armour's collection, so the key light reaches them and the ground pass treats them as the armour: hidden from the
    floor's camera, held out of the prop layer. Rigid parts are meshes with the armour's outline hull; what stretches,
    swings or bends (a band, a strap, a crank, a rope, a towel, a bell's handle) is a bevelled curve."""

    def __init__(self, spec_items, view, coll):
        self.view, self.coll, self.obs = view, coll, []
        # held iron in a warm grey: the armour's steel is cool blue, so a bell or a dumbbell against the breastplate
        # still reads as its own object at 192 px (a browner tone until 2026-12-24 read as clay at 928 px). Every
        # implement keeps even its shadow bands about 2:1 against the card (its 'grad' is 0 but where an outline names a
        # tone, so mat_toon darkens it to 0.70), because the phones draw the figure lighten over a page of nearly the
        # card's colour
        steel = am.mat_toon("qp_item_iron", ("#57524c", "#4f4a45", "#6e6861", "#8f877e", "#d8cfc2"), spec_amt=0.8)
        wood = am.mat_toon("qp_item_wood", ("#6a4d34", "#604631", "#8c5c30", "#aa753f", "#c7955c"), spec_amt=0.2)
        canvas = am.mat_toon("qp_item_canvas", ("#495368", "#434b5d", "#596783", "#6f819f", "#91a0b8"),
                             spec_amt=0.0, band_amt=0.05, edge_amt=0.1, scratches=0.0)
        towel = am.mat_toon("qp_item_towel", ("#5a5246", "#514a3f", "#5e564a", "#8f8573", "#b7ad99"),
                            spec_amt=0.0, band_amt=0.0, edge_amt=0.0, scratches=0.0)
        # a bath towel shut in a door: cream cloth, so the twisted rope of it reads as fabric, never a pole, its
        # shadow bands light too, since a towel in a door hangs mostly in the shade of its own twist (2026-10-26: at
        # #5d5240 / #a89a7c it read as a grey strap against the wood)
        bath = am.mat_toon("qp_item_bathtowel", ("#8a7f68", "#7d735d", "#d9ceb3", "#efe6cf", "#fbf6ea"),
                           spec_amt=0.0, band_amt=0.0, edge_amt=0.0, scratches=0.0)
        rubber = am.mat_toon("qp_item_rubber", ("#365a51", "#335149", "#2f6b5c", "#4f9c88", "#8fd0bd"),
                             spec_amt=0.1, band_amt=0.05, edge_amt=0.1, scratches=0.0)
        hide = am.mat_toon("qp_item_hide", ("#664f3d", "#5b473a", "#855f43", "#a77554", "#c6956c"),
                           spec_amt=0.15, band_amt=0.1, edge_amt=0.2, scratches=0.0)
        self.mats = {"steel": steel, "wood": wood, "canvas": canvas, "towel": towel, "bath": bath, "rubber": rubber,
                     "hide": hide}
        for it in spec_items:
            self.obs.append(self.build(it))

    def mesh(self, name, build, mat):
        bm = bmesh.new()
        build(bm)
        me = bpy.data.meshes.new(name)
        bm.to_mesh(me)
        bm.free()
        me.shade_smooth()
        me.set_sharp_from_angle(angle=SHARP)
        me.materials.append(mat)
        ob = bpy.data.objects.new(name, me)
        self.coll.objects.link(ob)
        vg = ob.vertex_groups.new(name="hull")         # the armour's outline hull reads this group's weights
        vg.add(range(len(me.vertices)), 1.0, "REPLACE")
        am.add_hull(ob, {"outline": am.mat_outline()}, "default")
        return ob

    def curve(self, name, points, radius, mat):
        """A bevelled poly curve of `points` points (a strand, a strap, a crank), moved point by point (line, which
        runs a smooth line through fewer); a point's `radius` scales the bevel there (a towel flattened over a bar)."""
        cd = bpy.data.curves.new(name, "CURVE")
        cd.dimensions = "3D"
        cd.bevel_depth = radius * am.U
        cd.bevel_resolution = 6
        sp = cd.splines.new("POLY")
        sp.points.add(points - 1)
        ob = bpy.data.objects.new(name, cd)
        ob.data.materials.append(mat)
        self.coll.objects.link(ob)
        return ob

    def turned(self, name, outline, mat, at=0.0):
        """A part turned about its local Z (lathe), `at` cm up it."""
        return self.mesh(name, lambda bm: lathe(bm, [(r, z + at, *tone) for r, z, *tone in outline]), mat)

    def rod(self, name, r, length, mat):
        """A rigid cylinder along its local Z from 0 to `length` cm."""
        return self.turned(name, disc(r, length, 0.2), mat, length / 2)

    def dumbbell(self, name):
        """A hex dumbbell: its handle with a six-sided head at each end, the heads' edges broken."""
        M, U = self.mats, am.U

        def head(bm, z):
            bmesh.ops.create_cone(bm, cap_ends=True, segments=6, radius1=I.DB_HEAD_R * U, radius2=I.DB_HEAD_R * U,
                                  depth=7 * U, matrix=Matrix.Translation((0, 0, z * U)))
            bmesh.ops.bevel(bm, geom=list(bm.edges), offset=0.7 * U, segments=3, profile=0.5, affect="EDGES")
        handle = self.turned(name, disc(1.6, 14), M["steel"])
        for i, z in enumerate((-I.DB_HEAD_AT, I.DB_HEAD_AT)):
            self.mesh(f"{name}_head{i}", lambda bm, z=z: head(bm, z), M["steel"]).parent = handle
        return handle

    def box(self, name, size, mat, corner=0.8, edge=0.5):
        return self.mesh(name, lambda bm: slab(bm, size, corner, edge), mat)

    def pack(self, out):
        """A backpack inside items.py's box: a soft body with a pocket on the side `out` (local Y, 1 or -1) that faces
        away from what carries it."""
        w, d, h, deep = I.PACK_W, I.PACK_D, I.PACK_H, 3.0

        def build(bm):
            slab(bm, (w, d - deep, h), 6.0, 3.0, (0.0, -out * deep / 2, 0.0))
            slab(bm, (w - 8.0, 2 * deep, 0.5 * h), 4.0, 2.0, (0.0, out * (d / 2 - deep), -0.18 * h))
        return self.mesh("item_pack", build, self.mats["canvas"])

    def build(self, it):
        k, M, U = it["kind"], self.mats, am.U
        if k == "barbell":
            bar = self.turned("item_bar", disc(1.4, 2 * I.BAR_HALF), M["steel"])
            for i, z in enumerate((-I.PLATE_AT, I.PLATE_AT)):
                self.turned(f"item_plate{i}", plate(I.PLATE_R), M["canvas"], z).parent = bar
            return bar
        if k == "kettlebell":
            return {"bell": self.turned("item_bell", bell(), M["steel"]),
                    "handle": self.curve("item_bell_handle", SMOOTH, I.BELL_HANDLE_R, M["steel"])}
        if k == "backpack":
            pack = self.pack(-1.0 if it.get("on") == "back" or not it.get("on") and I.hand_of(it) == "near" else 1.0)
            if it.get("on") == "back":                  # two straps over the shoulders, as a pack is worn
                return {"pack": pack, "straps": [self.curve(f"item_pack_strap{i}", SMOOTH, 1.8, M["hide"])
                                                 for i in range(2)]}
            if not it.get("on"):                        # the top strap from the pack's top up into the fist
                return {"pack": pack, "handle": self.curve("item_pack_handle", SMOOTH, 1.3, M["hide"])}
            return {"pack": pack}
        if k == "rope":
            return self.curve("item_rope", 4 * SMOOTH, I.ROPE_THICK, M["hide"])
        if k == "wheel":
            wheel = self.turned("item_wheel", plate(I.WHEEL_R, 5), M["hide"])
            self.turned("item_axle", disc(1.5, 30), M["wood"]).parent = wheel
            return wheel
        if k == "towel":
            return self.mesh("item_towel", lambda bm: bmesh.ops.create_cube(bm, size=1.0), M["towel"])
        if k == "dumbbell":
            n = 1 if it.get("grip") == "goblet" or I.hand_of(it) != "both" else 2
            return [self.dumbbell(f"item_db{i}") for i in range(n)]
        if k == "ball":
            r = it.get("r", I.BALL_R)
            return self.turned("item_ball", ball(r, 40), M["hide"])
        if k == "vest":
            size = (I.VEST_W, I.VEST_T, I.VEST_H)
            front = self.box("item_vest_front", size, M["canvas"], 5.0, 1.6)
            back = self.box("item_vest_back", size, M["canvas"], 5.0, 1.6)
            straps = [self.curve(f"item_vest_strap{i}", SMOOTH, 1.6, M["canvas"]) for i in range(2)]
            return {"front": front, "back": back, "straps": straps}
        if k == "band":
            return [self.curve(f"item_band{i}", 2, I.BAND_R, M["rubber"]) for i in range(len(it["strands"]))]
        if k == "landmine":
            bar = self.rod("item_landmine", 1.4, it["len"] + 6.0, M["steel"])
            return {"bar": bar, "plate": self.turned("item_landmine_plate", plate(I.LANDMINE_PLATE_R), M["canvas"])}
        if k == "pedals":
            arms = [self.curve(f"item_crank{i}", 2, 1.6, M["steel"]) for i in range(2)]
            pedals = [self.box(f"item_pedal{i}", (10, 8, 2.2), M["steel"]) for i in range(2)]
            hub = self.turned("item_crank_hub", disc(11, 1.2, 0.3), M["steel"])
            return {"arms": arms, "pedals": pedals, "hub": hub}
        if k == "straps":
            lines = [self.curve(f"item_strap{i}", 2, 1.3, M["hide"]) for i in range(2)]
            rings = [self.turned(f"item_ring{i}", disc(1.6, 12), M["wood"]) for i in range(2)]
            return {"lines": lines, "rings": rings}
        if k == "doortowel":                            # its lines' curves come with the first pose (place)
            knot = self.turned("item_towel_knot", ball(I.KNOT_R), M["bath"]) if "knot" in it else None
            return {"lines": [], "knot": knot}
        if k == "chair":
            back = 1.0 if I.hand_of(it) == "both" else -1.0

            def chair(bm):
                for c, half in I.chair_boxes(back):
                    bmesh.ops.create_cube(bm, size=1.0, matrix=Matrix.Translation(Vector(c) * U) @ Matrix.Diagonal(
                        (2 * half[0] * U, 2 * half[1] * U, 2 * half[2] * U, 1)))
            return self.mesh("item_chair", chair, M["wood"])
        if k == "banner":
            return self.banner(it)
        raise ValueError(k)

    def banner(self, it):
        """A standard (items.py `banner`): the wooden pole along its local Z from its butt, the gold finial (a ball
        under a four-sided spearhead) on its top, the gold crossbar with its knobs along the fly (local X) and the
        cloth hanging from it with its device, each in the frame place_banner gives it. The cloth is the armour's own
        material (`qp_cloth`), which render.py swaps for the grey levels, so the tint carries the player's colour on it
        as on the sash; its hems (under the crossbar, its outer edge, its tails) and its device are the armour's
        gold."""
        M, U = self.mats, am.U
        cloth_mat, gold = bpy.data.materials["qp_cloth"], bpy.data.materials["qp_gold"]
        length = it.get("len", I.BANNER_LEN)
        pole = self.rod("item_banner_pole", I.BANNER_POLE_R, length, M["wood"])

        def finial(bm):
            bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=10, radius=3.4 * U,
                                      matrix=Matrix.Translation((0, 0, 3.0 * U)))
            bmesh.ops.create_cone(bm, cap_ends=True, segments=4, radius1=3.6 * U, radius2=0.0,
                                  depth=(I.BANNER_FINIAL - 5.0) * U,
                                  matrix=Matrix.Translation((0, 0, (5.0 + (I.BANNER_FINIAL - 5.0) / 2) * U)))
            bmesh.ops.create_cone(bm, cap_ends=True, segments=14, radius1=2.9 * U, radius2=2.9 * U,
                                  depth=I.BANNER_CAP * U, matrix=Matrix.Translation((0, 0, -I.BANNER_CAP / 2 * U)))
        top = self.mesh("item_banner_finial", finial, gold)
        width = it.get("width", I.BANNER_WIDTH)

        def crossbar(bm):
            bmesh.ops.create_cone(bm, cap_ends=True, segments=12, radius1=1.5 * U, radius2=1.5 * U,
                                  depth=(width + 8.0) * U, matrix=Matrix.Translation(((width / 2 + 1.0) * U, 0, 0))
                                  @ Matrix.Rotation(math.pi / 2, 4, "Y"))
            for x in (-4.0, width + 5.0):
                bmesh.ops.create_uvsphere(bm, u_segments=12, v_segments=8, radius=2.6 * U,
                                          matrix=Matrix.Translation((x * U, 0, 0)))
        bar = self.mesh("item_banner_bar", crossbar, gold)
        drop = it.get("drop", I.BANNER_DROP)
        x0 = I.BANNER_POLE_R + 0.4                     # the cloth's inner edge, at the pole's side

        def ripple(x, z):
            """The cloth's still ripple out of its plane (cm) at x along the fly and z down: nothing at the pole,
            growing toward the free edge, so it reads as cloth, never a board."""
            s = (x - x0) / (width - x0)
            return 1.9 * math.sin(2.0 * math.pi * 1.3 * s + 0.9 * z / drop) * s ** 0.8 + 1.4 * math.sin(math.pi * s)
        cloth = self.banner_cloth(width, drop, it.get("notch", I.BANNER_NOTCH), x0, ripple, cloth_mat, gold)
        emblem = self.banner_emblem(width, x0, ripple, gold)
        return {"pole": pole, "finial": top, "bar": bar, "cloth": cloth, "emblem": emblem}

    def banner_cloth(self, width, drop, notch, x0, ripple, cloth_mat, gold):
        """The cloth in its local frame (cm x U): x from the pole's edge `x0` to `width` along the fly, z down from the
        crossbar to each column's foot (the tails `drop` long, the notch between them `notch` up), its still `ripple`
        out of its plane. A gold hem `hem` cm wide runs under the crossbar, down the outer edge and along the tails."""
        U, hem = am.U, 2.6
        xs = [x0 + (width - hem - x0) * j / 12 for j in range(13)] + [width]
        rows = 22
        verts, faces, mats, grad = [], [], [], []
        for x in xs:
            s = (x - x0) / (width - x0)
            foot = drop - notch * (1.0 - abs(2.0 * s - 1.0))
            zs = [0.0, hem] + [hem + (foot - 2 * hem) * i / rows for i in range(1, rows)] + [foot - hem, foot]
            for z in zs:
                verts.append((x * U, ripple(x, z) * U, -z * U))
                grad.append(1.0 - 0.5 * z / drop)
        n = rows + 3
        for j in range(len(xs) - 1):
            for i in range(n - 1):
                a = j * n + i
                faces.append((a, a + n, a + n + 1, a + 1))
                mats.append(1 if i == 0 or i == n - 2 or j == len(xs) - 2 else 0)
        me = bpy.data.meshes.new("item_banner_cloth")
        me.from_pydata(verts, [], faces)
        me.materials.append(cloth_mat)
        me.materials.append(gold)
        me.polygons.foreach_set("material_index", mats)
        me.shade_smooth()
        at = me.attributes.new("grad", "FLOAT", "POINT")
        at.data.foreach_set("value", grad)
        ob = bpy.data.objects.new("item_banner_cloth", me)
        self.coll.objects.link(ob)
        th = ob.modifiers.new("cloth_thickness", "SOLIDIFY")
        th.thickness = 0.6 * U
        th.offset = 0.0
        vg = ob.vertex_groups.new(name="hull")
        vg.add(list(range(len(verts))), 1.0, "REPLACE")
        am.add_hull(ob, {"outline": am.mat_outline()}, "sash")
        return ob

    def banner_emblem(self, width, x0, ripple, gold):
        """The standard's device, two gold chevrons pointing up (the days a streak stacks, as a rank's stripes), in the
        cloth's upper middle on both its faces, each band 0.4 cm thick with the armour's outline, following the
        cloth's ripple OFF cm off its middle, so it reads from either side; in the cloth's local frame (place_banner).
        OFF clears the cloth's outline hull (its 0.3 cm half thickness plus the hull, 1.4 px at render.py's cell, under
        0.9 cm for a camera up to 4 m across): inside the hull the device stood in its shadow and rendered dark."""
        U, OFF = am.U, 1.4
        cx, half, slope, band = (x0 + width) / 2, 0.26 * (width - x0), 0.72, 4.2
        verts, faces = [], []
        for apex in (17.0, 28.0):                      # cm under the crossbar: the upper chevron, then the lower
            for face in (-1.0, 1.0):
                start = len(verts)
                steps = 16
                for k in range(steps + 1):
                    x = cx - half + 2 * half * k / steps
                    z = apex + slope * abs(x - cx)
                    for dz in (0.0, band):
                        verts.append((x * U, (ripple(x, z + dz) + face * OFF) * U, -(z + dz) * U))
                for k in range(steps):
                    a = start + 2 * k
                    faces.append((a, a + 2, a + 3, a + 1) if face > 0 else (a, a + 1, a + 3, a + 2))
        me = bpy.data.meshes.new("item_banner_emblem")
        me.from_pydata(verts, [], faces)
        me.materials.append(gold)
        me.shade_smooth()
        at = me.attributes.new("grad", "FLOAT", "POINT")
        at.data.foreach_set("value", [0.9] * len(verts))
        ob = bpy.data.objects.new("item_banner_emblem", me)
        self.coll.objects.link(ob)
        th = ob.modifiers.new("emblem_thickness", "SOLIDIFY")
        th.thickness = 0.4 * U
        th.offset = 0.0
        vg = ob.vertex_groups.new(name="hull")
        vg.add(list(range(len(verts))), 1.0, "REPLACE")
        am.add_hull(ob, {"outline": am.mat_outline()}, "sash")
        return ob

    def place_banner(self, ob, pose):
        """The standard in its pose: the pole and the finial along its axis, the crossbar and the cloth in the frame
        of the fly (local X), the axis (local Z) and their normal, made right-handed in Blender's axes (the side view
        swaps two of the body's), so the cloth flies where the pose says."""
        ob["pole"].matrix_world = Matrix.Translation(to_bl(pose["butt"], self.view)) @ self.along(pose["axis"])
        ob["finial"].matrix_world = Matrix.Translation(to_bl(pose["top"], self.view)) @ self.along(pose["axis"])
        x = (to_bl(pose["fly"], self.view) / am.U).normalized()
        z = (to_bl(pose["axis"], self.view) / am.U).normalized()
        R = Matrix((x, z.cross(x), z)).transposed().to_4x4()
        frame = Matrix.Translation(to_bl(pose["bar"], self.view)) @ R
        for part in ("bar", "cloth", "emblem"):
            ob[part].matrix_world = frame

    def lat(self):
        return Vector((0, 1, 0)) if self.view == "side" else Vector((1, 0, 0))

    def along(self, v):
        """The rotation that turns local Z onto the body-space direction v."""
        return (to_bl(v, self.view) / am.U).normalized().to_track_quat("Z", "Y").to_matrix().to_4x4()

    def framed(self, center, axes):
        """A box's world matrix from its centre and its three body-space axes (local X, Y, Z); a mirrored frame (the
        side view swaps two axes) flips X, which a box does not show."""
        cols = [(to_bl(a, self.view) / am.U).normalized() for a in axes]
        if cols[0].cross(cols[1]).dot(cols[2]) < 0:
            cols[0] = -cols[0]
        R = Matrix((cols[0], cols[1], cols[2])).transposed().to_4x4()
        return Matrix.Translation(to_bl(center, self.view)) @ R

    def line(self, ob, pts, radii=None, base=None):
        """Runs a curve along the points `pts` (body space), its bevel scaled by `radii` over `base` (the first)."""
        spline = ob.data.splines[0].points
        rows = [(*q, r) for q, r in zip(pts, radii or [1.0] * len(pts))]
        base = base or rows[0][3]
        for p, (*q, r) in zip(spline, rows if len(rows) == len(spline) else through(rows, len(spline)), strict=True):
            p.co = (*to_bl(q, self.view), 1.0)
            p.radius = r / base

    def place(self, poses):
        V = lambda p: to_bl(p, self.view)
        for ob, pose in zip(self.obs, poses):
            k = pose["kind"]
            if k == "barbell":
                c, ax = V(pose["center"]), (V(pose["axis"]) / am.U).normalized()
                ob.matrix_world = Matrix.Translation(c) @ ax.to_track_quat("Z", "Y").to_matrix().to_4x4()
            elif k == "kettlebell":
                up = tuple(h - b for h, b in zip(pose["handle"], pose["bell"]))
                ob["bell"].matrix_world = Matrix.Translation(V(pose["bell"])) @ self.along(up)
                n = I.BELL_POINTS - 1                   # the horns thicken toward the bell they are cast with
                self.line(ob["handle"], pose["line"], [1.0 + 0.8 * max(0.0, abs(2 * k / n - 1) - 0.6) / 0.4
                                                       for k in range(n + 1)], base=1.0)
            elif k == "backpack":
                ob["pack"].matrix_world = self.framed(pose["center"], pose["axes"])
                if "straps" in ob:
                    lat, fwd, up = pose["axes"]
                    for strap, s in zip(ob["straps"], (-1.0, 1.0)):
                        top = tuple(c + u * (I.PACK_H / 2 - 2.0) + l * s * 9.0 + f * 7.0 for c, u, l, f in
                                    zip(pose["center"], up, lat, fwd))
                        over = tuple(t + u * 8.0 + f * 16.0 for t, u, f in zip(top, up, fwd))
                        front = tuple(o + f * 18.0 - u * 16.0 for o, f, u in zip(over, fwd, up))
                        self.line(strap, [top, over, front])
                if "handle" in ob:                      # a loop across the top's width, through the fist
                    w = [x * I.PACK_LOOP for x in pose["axes"][0]]
                    self.line(ob["handle"], [tuple(t - x for t, x in zip(pose["top"], w)), pose["handle"],
                                             tuple(t + x for t, x in zip(pose["top"], w))])
            elif k == "rope":
                self.line(ob, pose["points"])
            elif k == "wheel":
                R = self.lat().to_track_quat("Z", "Y").to_matrix().to_4x4()
                ob.matrix_world = Matrix.Translation(V(pose["center"])) @ R
            elif k == "towel":
                w = 46 if pose["wide"] else 26
                sx, sy = (30, w) if self.view == "side" else (w, 30)
                ob.matrix_world = Matrix.Translation(V(pose["center"])) @ Matrix.Diagonal(
                    (sx * am.U, sy * am.U, 1.0 * am.U, 1))
            elif k == "dumbbell":
                for d, b in zip(ob, pose["bells"]):
                    d.matrix_world = Matrix.Translation(V(b["center"])) @ self.along(b["axis"])
            elif k == "ball":
                ob.matrix_world = Matrix.Translation(V(pose["center"]))
            elif k == "vest":
                lat, fwd, up = pose["axes"]
                back_up = pose["back_axes"][2]
                ob["front"].matrix_world = self.framed(pose["front"], pose["axes"])
                ob["back"].matrix_world = self.framed(pose["back"], pose["back_axes"])
                for i, s in enumerate((-1.0, 1.0)):
                    side = tuple(x * s * 9.0 for x in lat)
                    f = tuple(a + b + u * I.VEST_H / 2 for a, b, u in zip(pose["front"], side, up))
                    b = tuple(a + b + u * I.VEST_H / 2 for a, b, u in zip(pose["back"], side, back_up))
                    over = tuple((x + y) / 2 + u * 7.0 for x, y, u in zip(f, b, up))
                    self.line(ob["straps"][i], [f, over, b])
            elif k == "band":
                for c, (a, b) in zip(ob, pose["strands"]):
                    self.line(c, [a, b])
            elif k == "landmine":
                ob["bar"].matrix_world = Matrix.Translation(V(pose["pivot"])) @ self.along(pose["axis"])
                ob["plate"].matrix_world = Matrix.Translation(V(pose["plate"])) @ self.along(pose["axis"])
            elif k == "pedals":
                near = pose["cranks"][0]
                # the chainring on the near side, the cranks just outside the feet, so the circle reads in profile
                ob["hub"].matrix_world = Matrix.Translation(V(near["hub"])) @ self.lat().to_track_quat(
                    "Z", "Y").to_matrix().to_4x4()
                for arm, ped, c in zip(ob["arms"], ob["pedals"], pose["cranks"]):
                    out = c["pedal"][2] + (-3.0 if c["side"] == "near" else 3.0)
                    self.line(arm, [(c["hub"][0], c["hub"][1], out), (c["pedal"][0], c["pedal"][1], out)])
                    ped.matrix_world = Matrix.Translation(V(c["pedal"]))
            elif k == "straps":
                for ln, ring, s in zip(ob["lines"], ob["rings"], pose["lines"]):
                    self.line(ln, [s["anchor"], s["ring"]])
                    ring.matrix_world = Matrix.Translation(V(s["ring"])) @ self.lat().to_track_quat(
                        "Z", "Y").to_matrix().to_4x4()
            elif k == "doortowel":
                if not ob["lines"]:
                    ob["lines"] = [self.curve(f"item_towel_line{i}", len(pts), radii[0], self.mats["bath"])
                                   for i, (pts, radii) in enumerate(zip(pose["lines"], pose["radii"]))]
                for c, pts, radii in zip(ob["lines"], pose["lines"], pose["radii"]):
                    self.line(c, pts, radii)
                if ob["knot"]:
                    ob["knot"].matrix_world = Matrix.Translation(V(pose["knot"]))
            elif k == "chair":
                ob.matrix_world = self.framed(pose["center"], pose["axes"])
            elif k == "banner":
                self.place_banner(ob, pose)
