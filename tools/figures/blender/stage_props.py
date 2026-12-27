"""The props the armour trains on and against (props.py, all but the mat, which scene.py draws): their boxes and
cylinders as flat toon surfaces, drawn in the ground pass (render.py).
"""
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
import props as P  # noqa: E402
from scene import box_mesh, mat_ramp, to_bl  # noqa: E402


def cylinder(name, a, b, r, mat, coll):
    """A round bar or a disc from point a to point b (Blender metres), shaded round, its two flat ends' rims hard."""
    d = b - a
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=96, radius1=r, radius2=r, depth=d.length)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.shade_smooth()
    me.set_sharp_from_angle(angle=math.radians(40))
    me.materials.append(mat)
    ob = bpy.data.objects.new(name, me)
    ob.matrix_world = Matrix.Translation((a + b) / 2) @ d.to_track_quat("Z", "Y").to_matrix().to_4x4()
    coll.objects.link(ob)
    return ob


def prop_materials(style):
    s = style["props"]
    return {
        "stone": mat_ramp("qp_g_stone", s["stone_ramp"], brick=s["brick"]),
        "wood": mat_ramp("qp_g_wood", s["wood_ramp"]),
        "iron": mat_ramp("qp_g_iron", s["iron_ramp"]),
        "leather": mat_ramp("qp_g_leather", s["leather_ramp"]),
        "gold": mat_ramp("qp_g_gold", s["gold_ramp"]),
        "mat": mat_ramp("qp_g_runner", s["mat_ramp"]),
    }


def moving(pr):
    """A prop whose parts move through the loop: a scrolling flight, a belt's slats."""
    return bool(pr.get("scroll") or pr.get("belt"))


def build_props(track, coll, mats, view, style):
    """Every prop's boxes and cylinders (props.parts) but the mats' (scene.build_mats), each wall with a thin gold edge
    on its near vertical edge and along its top, as the prototype's wall had. Returns [(prop, [(object, its part's
    centre at the loop's start)])], so a moving prop's parts follow props.parts through the loop (move_props)."""
    g = style["props"]["gold_w"]
    built = []
    for k, pr in enumerate(track["props"]):
        if pr["kind"] == "mat":
            continue
        boxes, cyls = P.parts(pr)
        obs = []
        for i, (bx, mat) in enumerate(boxes):
            f0, f1, u0, u1, l0, l1 = bx
            a, b = to_bl((f0, u0, l0), view), to_bl((f1, u1, l1), view)
            lo = Vector((min(a.x, b.x), min(a.y, b.y), min(a.z, b.z)))
            hi = Vector((max(a.x, b.x), max(a.y, b.y), max(a.z, b.z)))
            obs.append((box_mesh(f"prop_{k}_{i}", lo, hi, mats[mat], coll), (lo + hi) / 2))
            if pr["kind"] == "wall":
                face = f0 if not pr.get("behind") else f1
                edge = (face - 0.5, face + 0.5 + g, 0.0, u1 + 0.5, l0 - 0.5, l0 + g)
                top = (f0 - 0.5, f1 + 0.5, u1 - g, u1 + 0.5, l0 - 0.5, l1)
                for j, e in enumerate((edge, top)):
                    a, b = to_bl(e[0::2], view), to_bl(e[1::2], view)
                    box_mesh(f"prop_{k}_{i}_gold{j}", Vector(map(min, a, b)), Vector(map(max, a, b)),
                             mats["gold"], coll)
        for i, ((a, b, r), mat) in enumerate(cyls):
            ob = cylinder(f"prop_{k}_c{i}", to_bl(a, view), to_bl(b, view), r * am.U, mats[mat], coll)
            obs.append((ob, (to_bl(a, view) + to_bl(b, view)) / 2))
        built.append((pr, obs))
    return built


def move_props(built, view, at):
    """Sets each moving prop's parts where props.parts puts them at `at` of the loop: a part keeps its shape and
    moves by its centre's offset from the loop's start."""
    for pr, obs in built:
        if not moving(pr):
            continue
        boxes, cyls = P.parts(pr, at)
        centres = [(to_bl(bx[0::2], view) + to_bl(bx[1::2], view)) / 2 for bx, _ in boxes]
        centres += [(to_bl(a, view) + to_bl(b, view)) / 2 for (a, b, _), _ in cyls]
        for (ob, start), c in zip(obs, centres):
            base = _BASE.setdefault(ob.name, ob.matrix_world.copy())
            ob.matrix_world = Matrix.Translation(c - start) @ base


_BASE = {}                    # each moving prop part's matrix at the loop's start
