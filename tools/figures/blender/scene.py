"""The scene around the armour (Blender 5.2 LTS, headless): the floor pool and its contact shadow and the exercise mat
(docs/plan.md slice 2, "Grounding"; ported from the scratchpad prototype's v4/props/render_ground.py on 2026-09-28),
with what the other props (stage_props.py) and the held implements (held_items.py) are drawn with. Those two files are
in a move's render key only where the move shows a prop but the mat, or an implement (build.py render_key), so a change
of how they look draws no other move again: nothing here may lean on them.

Body space (cm; f forward, u up, l lateral, far side positive) maps to Blender metres per view: the side view looks from
the near side (X = f, Y = l, Z = u), the front view from behind (X = -l, Y = f, Z = u).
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

GROUND = "qp_ground"


def to_bl(v, view):
    f, u, l = v
    return Vector((f, l, u)) * am.U if view == "side" else Vector((-l, f, u)) * am.U


def srgb_to_lin(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def hexlin(h):
    h = h.lstrip("#")
    return tuple(srgb_to_lin(int(h[i:i + 2], 16) / 255.0) for i in (0, 2, 4))


# ---------------------------------------------------------------- node helpers

def node(nt, kind, **inputs):
    n = nt.nodes.new(kind)
    for k, v in inputs.items():
        am._sock(n, k).default_value = v
    return n


def out(n, key):
    return am._sock(n, key, True)


def inp(n, key):
    return am._sock(n, key)


def vmath(nt, op, b=None):
    n = nt.nodes.new("ShaderNodeVectorMath")
    n.operation = op
    if b is not None:
        n.inputs[1].default_value = b
    return n


def fmath(nt, op, a=None, b=None, clamp=False):
    return am._math(nt, op, a, b, clamp=clamp)


def lit_value(nt):
    """Shader to RGB of a white Lambert: the light reaching this point from the lights linked to it, shadows included
    (the world is black in these passes, so nothing else adds)."""
    return am._lit_value(nt, nt.nodes.new, nt.links.new)


def blank_material(name, blended=False):
    m = bpy.data.materials.new(name)
    if blended:
        m.surface_render_method = "BLENDED"
        m.use_transparency_overlap = False
    nt = m.node_tree
    for n in list(nt.nodes):
        if n.type != "OUTPUT_MATERIAL":
            nt.nodes.remove(n)
    return m, nt, next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")


# ---------------------------------------------------------------- floor

def mat_floor(st, centre, uax, vax, ru, rv, norm):
    """The implied floor as one blended surface over the card:
        pool   = pool_alpha * (1 - e)^pool_power, e = (u/ru)^2 + (v/rv)^2  (a soft pool of floor light)
        shadow = shadow_alpha * (1 - lit) * clamp(pool shape * shadow_reach)
                 lit = the floor sun's light / its unshadowed value
    drawn as the shadow colour at `shadow` over the pool colour at `pool` over nothing (transparent)."""
    m, nt, mo = blank_material("qp_g_floor", blended=True)
    L = nt.links.new
    geo = nt.nodes.new("ShaderNodeNewGeometry")
    rel = vmath(nt, "SUBTRACT", b=centre)
    L(out(geo, "Position"), rel.inputs[0])
    shape = None
    for ax, r in ((uax, ru), (vax, rv)):
        d = vmath(nt, "DOT_PRODUCT", b=ax)
        L(rel.outputs[0], d.inputs[0])
        s = fmath(nt, "DIVIDE", b=r)
        L(out(d, "Value"), s.inputs[0])
        q = fmath(nt, "POWER", b=2.0)
        L(s.outputs[0], q.inputs[0])
        if shape is None:
            shape = q
        else:
            e = fmath(nt, "ADD")
            L(shape.outputs[0], e.inputs[0])
            L(q.outputs[0], e.inputs[1])
            shape = e
    one_m = fmath(nt, "SUBTRACT", a=1.0, clamp=True)
    L(shape.outputs[0], one_m.inputs[1])
    pw = fmath(nt, "POWER", b=st["pool_power"])
    L(one_m.outputs[0], pw.inputs[0])
    pool = fmath(nt, "MULTIPLY", b=st["pool_alpha"], clamp=True)
    L(pw.outputs[0], pool.inputs[0])
    lit = fmath(nt, "MULTIPLY", b=norm, clamp=True)
    L(lit_value(nt), lit.inputs[0])
    sh = fmath(nt, "SUBTRACT", a=1.0, clamp=True)
    L(lit.outputs[0], sh.inputs[1])
    sha = fmath(nt, "MULTIPLY", b=st["shadow_alpha"], clamp=True)
    L(sh.outputs[0], sha.inputs[0])
    reach = fmath(nt, "MULTIPLY", b=st["shadow_reach"], clamp=True)
    L(pw.outputs[0], reach.inputs[0])
    conf = fmath(nt, "MULTIPLY", clamp=True)
    L(sha.outputs[0], conf.inputs[0])
    L(reach.outputs[0], conf.inputs[1])
    tr = nt.nodes.new("ShaderNodeBsdfTransparent")
    ep = node(nt, "ShaderNodeEmission", Color=(*hexlin(st["pool_rgb"]), 1.0), Strength=1.0)
    es = node(nt, "ShaderNodeEmission", Color=(*hexlin(st["shadow_rgb"]), 1.0), Strength=1.0)
    m1 = nt.nodes.new("ShaderNodeMixShader")
    L(pool.outputs[0], m1.inputs[0])
    L(out(tr, "BSDF"), m1.inputs[1])
    L(out(ep, "Emission"), m1.inputs[2])
    m2 = nt.nodes.new("ShaderNodeMixShader")
    L(conf.outputs[0], m2.inputs[0])
    L(m1.outputs[0], m2.inputs[1])
    L(out(es, "Emission"), m2.inputs[2])
    L(m2.outputs[0], inp(mo, "Surface"))
    return m


def floor_plane(coll, mat, size=14.0):
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=size / 2)
    me = bpy.data.meshes.new("qp_g_floor")
    bm.to_mesh(me)
    bm.free()
    me.materials.append(mat)
    ob = bpy.data.objects.new("qp_g_floor", me)
    coll.objects.link(ob)
    ob.visible_shadow = False
    return ob


def pool_geometry(track, contacts, st, view):
    """Pool centre and axes on the floor from the contact joints over the whole loop (and the props' feet): u along
    the camera's right, v along the view direction; the radii span the contacts plus a margin."""
    yaw = math.radians(track["camera"]["yaw_deg"])
    uax = Vector((math.cos(yaw), math.sin(yaw), 0.0))
    vax = Vector((-math.sin(yaw), math.cos(yaw), 0.0))
    pts = []
    for fr in track["frames"]:
        for j in contacts:
            p = am._v(fr["joints"][j], 0.0)
            if view == "side":
                side = j.rsplit("_", 1)[-1] if j.endswith(("_near", "_far")) else None
                if side:
                    limb = j[: -len(side) - 1]
                    sg = -1.0 if side == "near" else 1.0
                    p.y += sg * (am.ARM_DEPTH if limb in ("shoulder", "elbow", "wrist", "hand_tip") else am.LEG_DEPTH)
            pts.append(Vector((p.x, p.y, 0.0)))
    for pr in track["props"]:
        for v in P.frame_points(pr):
            if v[1] < 1.0:
                b = to_bl(v, view)
                pts.append(Vector((b.x, b.y, 0.0)))
    if not pts:
        pts = [Vector((0.0, 0.0, 0.0))]
    us = [p.dot(uax) for p in pts]
    vs = [p.dot(vax) for p in pts]
    cu, cv = (min(us) + max(us)) / 2, (min(vs) + max(vs)) / 2
    ru = (max(us) - min(us)) / 2 + st["pool_margin_m"]
    rv = (max(vs) - min(vs)) / 2 + st["pool_depth_m"]
    return uax * cu + vax * cv, uax, vax, ru, rv


# ---------------------------------------------------------------- mats

def mat_ramp(name, stops, brick=None):
    """A flat toon surface: the lit value through a colour ramp, with optional brick courses on a wall face (the
    plane X = const in the side view)."""
    m, nt, mo = blank_material(name)
    L = nt.links.new
    rp = am._ramp(nt, [(p, hexlin(c)) for p, c in stops], interp="LINEAR")
    L(lit_value(nt), inp(rp, "Fac"))
    col = out(rp, "Color")
    if brick:
        tc = nt.nodes.new("ShaderNodeTexCoord")
        sep = nt.nodes.new("ShaderNodeSeparateXYZ")
        L(out(tc, "Object"), inp(sep, "Vector"))
        comb = nt.nodes.new("ShaderNodeCombineXYZ")
        L(out(sep, "Y"), inp(comb, "X"))
        L(out(sep, "Z"), inp(comb, "Y"))
        L(out(sep, "X"), inp(comb, "Z"))
        bt = nt.nodes.new("ShaderNodeTexBrick")
        bt.offset = 0.5
        bt.offset_frequency = 2
        inp(bt, "Scale").default_value = 1.0
        inp(bt, "Mortar Size").default_value = brick["mortar"]
        inp(bt, "Mortar Smooth").default_value = 0.0
        inp(bt, "Brick Width").default_value = brick["width"]
        inp(bt, "Row Height").default_value = brick["height"]
        inp(bt, "Color1").default_value = (1.0, 1.0, 1.0, 1)
        k = brick["block_var"]
        inp(bt, "Color2").default_value = (1.0 - k, 1.0 - k, 1.0 - k, 1)
        inp(bt, "Mortar").default_value = (brick["joint"], brick["joint"], brick["joint"], 1)
        inp(bt, "Bias").default_value = 0.0
        L(out(comb, "Vector"), inp(bt, "Vector"))
        mul = am._mix(nt, "MULTIPLY")
        L(col, inp(mul, "A"))
        L(out(bt, "Color"), inp(mul, "B"))
        col = out(mul, "Result")
    em = node(nt, "ShaderNodeEmission", Strength=1.0)
    L(col, inp(em, "Color"))
    L(out(em, "Emission"), inp(mo, "Surface"))
    return m


def box_mesh(name, lo, hi, mat, coll):
    bm = bmesh.new()
    c = (lo + hi) / 2
    bmesh.ops.create_cube(bm, size=1.0, matrix=Matrix.Translation(c) @ Matrix.Diagonal((*(hi - lo), 1)))
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(mat)
    me.shade_flat()
    ob = bpy.data.objects.new(name, me)
    coll.objects.link(ob)
    return ob


def body_box(name, bx, mat, coll, view):
    """box_mesh of a box in body space (props.py: f0, f1, u0, u1, l0, l1)."""
    a, b = to_bl(bx[0::2], view), to_bl(bx[1::2], view)
    return box_mesh(name, Vector(map(min, a, b)), Vector(map(max, a, b)), mat, coll)


def build_mats(track, coll, view, style):
    """The exercise mats of a move (props.py `mat`), the one prop drawn here (stage_props.py, the others)."""
    mat = None
    for k, pr in enumerate(track["props"]):
        if pr["kind"] == "mat":
            mat = mat or mat_ramp("qp_g_mat", style["props"]["mat_ramp"])
            for i, (bx, _) in enumerate(P.parts(pr)[0]):
                body_box(f"prop_{k}_{i}", bx, mat, coll, view)


# ---------------------------------------------------------------- lights

def sun(scene, name, src, energy, angle_deg, coll):
    ld = bpy.data.lights.new(name, "SUN")
    ld.energy = energy
    ld.angle = math.radians(angle_deg)
    ld.use_shadow = True
    ld.use_shadow_jitter = True
    ld.shadow_jitter_overblur = 0.0
    ld.shadow_filter_radius = 1.0
    ob = bpy.data.objects.new(name, ld)
    scene.collection.objects.link(ob)
    ob.rotation_euler = (-Vector(src)).normalized().to_track_quat("-Z", "Y").to_euler()
    ob.light_linking.receiver_collection = coll
    return ob


def cam_basis(scene):
    R = scene.camera.matrix_world.to_3x3()
    return R.col[0].copy(), R.col[1].copy(), R.col[2].copy()      # right, up, back (toward the camera)
