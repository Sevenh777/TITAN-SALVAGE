import bpy
import bmesh
import math
import os
from mathutils import Vector, Matrix, Euler

# ==============================================================================
# TITAN SALVAGE - Alien Jaeger War Mech Builder (Blender 4.2 LTS) - v2 Polished
# Dynamic mid-battle pose: wide braced lunge, twisted torso leaning back,
# head tilted skyward toward target, right arm thrust up with glowing energy
# cannon & splayed fingers (highest point), left arm drawn back aiming a second plasma cannon forward.
# ==============================================================================

OUT_DIR = "/workspace/titan-model"
GLB_PATH = os.path.join(OUT_DIR, "titan.glb")
os.makedirs(OUT_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


# ------------------------------------------------------------------------------
# Materials (Pure Principled BSDF PBR - exports cleanly to glTF/Three.js)
# ------------------------------------------------------------------------------
def make_pbr_mat(name, base_color, metallic=0.6, roughness=0.45,
                 emission=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if emission is not None and emission_strength > 0.0:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def create_materials():
    return {
        # Primary ancient alien deep slate-blue titanium armor
        "primary": make_pbr_mat("mat_armor_primary", (0.10, 0.16, 0.21), metallic=0.78, roughness=0.42),
        # Secondary weathered desert-grey/sage layered plating
        "secondary": make_pbr_mat("mat_armor_secondary", (0.24, 0.29, 0.30), metallic=0.65, roughness=0.52),
        # Desert-dusted weathered bronze/ochre accent plates & lower dust
        "dusty": make_pbr_mat("mat_armor_dusty", (0.44, 0.34, 0.22), metallic=0.42, roughness=0.68),
        # Heavy dark gunmetal skeletal chassis & joints
        "frame": make_pbr_mat("mat_frame_dark", (0.055, 0.065, 0.080), metallic=0.88, roughness=0.38),
        # Brushed titanium hydraulic piston rods, blade body & actuator rings
        "steel": make_pbr_mat("mat_piston_steel", (0.58, 0.62, 0.66), metallic=0.94, roughness=0.22),
        # Ancient cyan-teal alien core & visor glow
        "glow_core": make_pbr_mat("mat_glow_core", (0.10, 0.78, 0.88), metallic=0.05, roughness=0.14,
                                  emission=(0.14, 0.90, 1.0), emission_strength=6.5),
        # Hot plasma-cyan weapon emitter & blade edge glow
        "glow_weapon": make_pbr_mat("mat_glow_weapon", (0.35, 0.92, 1.0), metallic=0.05, roughness=0.12,
                                    emission=(0.40, 0.96, 1.0), emission_strength=7.5),
        # Warm amber auxiliary reactor rim accent
        "glow_amber": make_pbr_mat("mat_glow_amber", (0.90, 0.48, 0.10), metallic=0.05, roughness=0.18,
                                   emission=(1.0, 0.52, 0.10), emission_strength=4.5),
    }


# ------------------------------------------------------------------------------
# Geometry & Mesh Helpers (bmesh lofting, bevels, pistons, armor plates)
# ------------------------------------------------------------------------------
def create_empty(name, location=(0, 0, 0), rotation=(0, 0, 0), parent=None):
    obj = bpy.data.objects.new(name, None)
    obj.empty_display_type = 'PLAIN_AXES'
    obj.empty_display_size = 0.5
    obj.location = Vector(location)
    obj.rotation_euler = Euler(rotation, 'XYZ')
    bpy.context.collection.objects.link(obj)
    if parent is not None:
        obj.parent = parent
    return obj


def create_mesh_obj(name, bm, mat=None, parent=None, location=(0, 0, 0),
                    rotation=(0, 0, 0), bevel_width=0.0, bevel_segments=1,
                    smooth=True):
    mesh = bpy.data.meshes.new(name + "_mesh")
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    obj.location = Vector(location)
    obj.rotation_euler = Euler(rotation, 'XYZ')
    bpy.context.collection.objects.link(obj)
    if parent is not None:
        obj.parent = parent
    if mat is not None:
        obj.data.materials.append(mat)

    if bevel_width > 0.0:
        mod = obj.modifiers.new(name="Bevel", type='BEVEL')
        mod.width = bevel_width
        mod.segments = bevel_segments
        mod.limit_method = 'ANGLE'
        mod.angle_limit = math.radians(28)
        mod.harden_normals = False
        mod.use_clamp_overlap = True

    if smooth:
        for p in obj.data.polygons:
            p.use_smooth = True

    return obj


def add_loft_to_bm(bm, rings, cap_start=True, cap_end=True, mat_idx=0):
    """Connects consecutive 3D rings into a closed-profile lofted shell."""
    n_rings = len(rings)
    n_pts = len(rings[0])
    vert_rings = []
    for ring in rings:
        vr = [bm.verts.new(Vector(p)) for p in ring]
        vert_rings.append(vr)

    bm.verts.ensure_lookup_table()
    faces = []
    for r in range(n_rings - 1):
        r0 = vert_rings[r]
        r1 = vert_rings[r + 1]
        for i in range(n_pts):
            ni = (i + 1) % n_pts
            try:
                f = bm.faces.new((r0[i], r0[ni], r1[ni], r1[i]))
                f.material_index = mat_idx
                faces.append(f)
            except ValueError:
                pass

    if cap_start and n_pts >= 3:
        try:
            f = bm.faces.new(list(reversed(vert_rings[0])))
            f.material_index = mat_idx
            faces.append(f)
        except ValueError:
            pass
    if cap_end and n_pts >= 3:
        try:
            f = bm.faces.new(vert_rings[-1])
            f.material_index = mat_idx
            faces.append(f)
        except ValueError:
            pass

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return faces


def profile_octa(rx, ry, chamfer=0.45):
    """Sleek 8-point chamfered octagonal 2D profile (not boxy)."""
    cx = rx * (1.0 - chamfer)
    cy = ry * (1.0 - chamfer)
    return [
        (cx, -ry), (rx, -cy), (rx, cy), (cx, ry),
        (-cx, ry), (-rx, cy), (-rx, -cy), (-cx, -ry)
    ]


def profile_alien_shield(rx, ry, front_peak=1.25, back_taper=0.72):
    """Sleek 8-point tapered alien armor cross-section (front is -Y, matches profile_octa)."""
    return [
        (rx * 0.26, -ry * front_peak),
        (rx * 0.86, -ry * 0.52),
        (rx, ry * 0.18),
        (rx * 0.48 * back_taper, ry),
        (-rx * 0.48 * back_taper, ry),
        (-rx, ry * 0.18),
        (-rx * 0.86, -ry * 0.52),
        (-rx * 0.26, -ry * front_peak),
    ]


def transform_profile(pts_2d, z, offset=(0.0, 0.0), scale=(1.0, 1.0), tilt_x=0.0, tilt_y=0.0):
    res = []
    ox, oy = offset
    sx, sy = scale
    cx, sx_a = math.cos(tilt_x), math.sin(tilt_x)
    cy, sy_a = math.cos(tilt_y), math.sin(tilt_y)
    for px, py in pts_2d:
        x = px * sx
        y = py * sy
        z_local = -y * sx_a + x * sy_a
        y_rot = y * cx
        x_rot = x * cy
        res.append(Vector((x_rot + ox, y_rot + oy, z + z_local)))
    return res


def add_cylinder_between(bm, p1, p2, r1, r2=None, segs=12, mat_idx=0):
    if r2 is None:
        r2 = r1
    p1 = Vector(p1)
    p2 = Vector(p2)
    vec = p2 - p1
    length = vec.length
    if length < 1e-5:
        return
    z_axis = vec.normalized()
    ref = Vector((1, 0, 0)) if abs(z_axis.x) < 0.9 else Vector((0, 1, 0))
    x_axis = z_axis.cross(ref).normalized()
    y_axis = z_axis.cross(x_axis).normalized()

    ring0 = []
    ring1 = []
    for i in range(segs):
        a = 2.0 * math.pi * i / segs
        ca, sa = math.cos(a), math.sin(a)
        d = x_axis * ca + y_axis * sa
        ring0.append(p1 + d * r1)
        ring1.append(p2 + d * r2)
    add_loft_to_bm(bm, [ring0, ring1], cap_start=True, cap_end=True, mat_idx=mat_idx)


def add_piston(bm, p1, p2, outer_r=0.18, inner_r=0.10, outer_frac=0.58,
               mat_outer=0, mat_inner=1, segs=10):
    p1 = Vector(p1)
    p2 = Vector(p2)
    mid = p1.lerp(p2, outer_frac)
    collar_a = p1.lerp(p2, outer_frac - 0.06)
    collar_b = p1.lerp(p2, outer_frac + 0.04)
    add_cylinder_between(bm, p1, mid, outer_r, outer_r, segs=segs, mat_idx=mat_outer)
    add_cylinder_between(bm, collar_a, collar_b, outer_r * 1.24, outer_r * 1.24, segs=segs, mat_idx=mat_outer)
    add_cylinder_between(bm, mid, p2, inner_r, inner_r, segs=segs, mat_idx=mat_inner)
    add_cylinder_between(bm, p1, p1.lerp(p2, 0.08), outer_r * 1.28, outer_r * 1.28, segs=segs, mat_idx=mat_outer)
    add_cylinder_between(bm, p2.lerp(p1, 0.08), p2, inner_r * 1.45, inner_r * 1.45, segs=segs, mat_idx=mat_outer)


def add_box_tapered(bm, center, size, taper_top=(1.0, 1.0), mat_idx=0, rot_euler=(0, 0, 0)):
    sx, sy, sz = size
    tx, ty = taper_top
    b0 = [
        Vector((-sx * 0.5, -sy * 0.5, -sz * 0.5)),
        Vector((sx * 0.5, -sy * 0.5, -sz * 0.5)),
        Vector((sx * 0.5, sy * 0.5, -sz * 0.5)),
        Vector((-sx * 0.5, sy * 0.5, -sz * 0.5)),
    ]
    b1 = [
        Vector((-sx * 0.5 * tx, -sy * 0.5 * ty, sz * 0.5)),
        Vector((sx * 0.5 * tx, -sy * 0.5 * ty, sz * 0.5)),
        Vector((sx * 0.5 * tx, sy * 0.5 * ty, sz * 0.5)),
        Vector((-sx * 0.5 * tx, sy * 0.5 * ty, sz * 0.5)),
    ]
    R = Euler(rot_euler, 'XYZ').to_matrix()
    c = Vector(center)
    r0 = [R @ v + c for v in b0]
    r1 = [R @ v + c for v in b1]
    add_loft_to_bm(bm, [r0, r1], cap_start=True, cap_end=True, mat_idx=mat_idx)


def add_curved_plate(bm, z_vals, radii_x, radii_y, arc_start, arc_end,
                     thickness=0.22, segs=8, y_offsets=None, mat_idx=0):
    """Builds a solid curved wrap-around armor shell along Z."""
    if y_offsets is None:
        y_offsets = [0.0] * len(z_vals)
    outer_verts = []
    inner_verts = []
    for k, z in enumerate(z_vals):
        rx = radii_x[k]
        ry = radii_y[k]
        yo = y_offsets[k]
        o_row = []
        i_row = []
        for s in range(segs + 1):
            t = s / segs
            ang = arc_start + (arc_end - arc_start) * t
            ca, sa = math.cos(ang), math.sin(ang)
            xo = ca * rx
            yo_pt = sa * ry + yo
            xi = ca * max(0.05, rx - thickness)
            yi_pt = sa * max(0.05, ry - thickness) + yo
            o_row.append(bm.verts.new(Vector((xo, yo_pt, z))))
            i_row.append(bm.verts.new(Vector((xi, yi_pt, z))))
        outer_verts.append(o_row)
        inner_verts.append(i_row)

    n_z = len(z_vals)
    for k in range(n_z - 1):
        for s in range(segs):
            f = bm.faces.new((outer_verts[k][s], outer_verts[k][s + 1],
                              outer_verts[k + 1][s + 1], outer_verts[k + 1][s]))
            f.material_index = mat_idx
            f = bm.faces.new((inner_verts[k][s + 1], inner_verts[k][s],
                              inner_verts[k + 1][s], inner_verts[k + 1][s + 1]))
            f.material_index = mat_idx

    for k in range(n_z - 1):
        f1 = bm.faces.new((inner_verts[k][0], outer_verts[k][0],
                           outer_verts[k + 1][0], inner_verts[k + 1][0]))
        f1.material_index = mat_idx
        f2 = bm.faces.new((outer_verts[k][segs], inner_verts[k][segs],
                           inner_verts[k + 1][segs], outer_verts[k + 1][segs]))
        f2.material_index = mat_idx

    for s in range(segs):
        fb = bm.faces.new((inner_verts[0][s], inner_verts[0][s + 1],
                           outer_verts[0][s + 1], outer_verts[0][s]))
        fb.material_index = mat_idx
        ft = bm.faces.new((outer_verts[-1][s], outer_verts[-1][s + 1],
                           inner_verts[-1][s + 1], inner_verts[-1][s]))
        ft.material_index = mat_idx

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)


def aim_matrix_z(direction, hint_front=Vector((0, -1, 0))):
    """Returns a 3x3 rotation matrix whose local +Z aligns with direction and local -Y aligns near hint_front."""
    z_axis = direction.normalized()
    neg_y = hint_front - z_axis * hint_front.dot(z_axis)
    if neg_y.length < 1e-4:
        neg_y = Vector((1, 0, 0)) - z_axis * z_axis.x
    y_axis = (-neg_y).normalized()
    x_axis = y_axis.cross(z_axis).normalized()
    y_axis = z_axis.cross(x_axis).normalized()
    return Matrix((x_axis, y_axis, z_axis)).transposed()


def solve_two_bone_ik(hip_pos, ankle_pos, l1, l2, pole_dir):
    """Exact 2-bone IK returning knee world position."""
    hip = Vector(hip_pos)
    ankle = Vector(ankle_pos)
    diff = ankle - hip
    d = diff.length
    d = max(abs(l1 - l2) + 0.05, min(l1 + l2 - 0.05, d))
    dir_v = diff.normalized()
    cos_a = (l1 * l1 + d * d - l2 * l2) / (2.0 * l1 * d)
    cos_a = max(-1.0, min(1.0, cos_a))
    sin_a = math.sqrt(max(0.0, 1.0 - cos_a * cos_a))
    bend_dir = pole_dir - dir_v * pole_dir.dot(dir_v)
    bend_dir.normalize()
    return hip + dir_v * (l1 * cos_a) + bend_dir * (l1 * sin_a)


def assign_materials(obj, mat_list):
    # Append without clearing so bmesh polygon material_index values are preserved!
    for m in mat_list:
        obj.data.materials.append(m)


# ------------------------------------------------------------------------------
# Part Builders
# ------------------------------------------------------------------------------
def build_pelvis(root, mats):
    """Sculpted armored pelvis with heavy waist ball-joint, codpiece chevron, and hip rotors."""
    pelvis_loc = Vector((0.0, 0.0, 13.6))
    pelvis_rot = Euler((math.radians(-4), math.radians(3), math.radians(16)), 'XYZ')

    bm = bmesh.new()
    rings = [
        transform_profile(profile_octa(2.15, 1.55, 0.35), -1.45, offset=(0, 0.1)),
        transform_profile(profile_alien_shield(3.15, 2.05, 1.25, 0.8), -0.3),
        transform_profile(profile_alien_shield(3.35, 2.15, 1.18, 0.85), 0.7),
        transform_profile(profile_octa(2.40, 1.75, 0.38), 1.65),
    ]
    add_loft_to_bm(bm, rings, mat_idx=0)
    # Armored central waist turret drum (eliminates any waist gap!)
    add_cylinder_between(bm, (0, 0, 1.1), (0, 0, 2.35), 1.85, 1.65, segs=14, mat_idx=0)

    # Hip rotary drums (L = +X, R = -X)
    add_cylinder_between(bm, (-3.15, 0.0, -0.35), (-1.7, 0.0, -0.35), 1.18, 1.18, segs=14, mat_idx=0)
    add_cylinder_between(bm, (1.7, 0.0, -0.35), (3.15, 0.0, -0.35), 1.18, 1.18, segs=14, mat_idx=0)
    add_cylinder_between(bm, (-3.40, 0.0, -0.35), (-3.05, 0.0, -0.35), 0.74, 0.74, segs=14, mat_idx=4)
    add_cylinder_between(bm, (3.05, 0.0, -0.35), (3.40, 0.0, -0.35), 0.74, 0.74, segs=14, mat_idx=4)

    for sx in (-1.45, 1.45):
        add_piston(bm, (sx, -1.25, 0.2), (sx * 0.88, -1.05, 2.2), outer_r=0.20, inner_r=0.11,
                   mat_outer=0, mat_inner=4, segs=10)
        add_piston(bm, (sx * 1.1, 1.15, 0.2), (sx * 0.92, 1.05, 2.2), outer_r=0.22, inner_r=0.12,
                   mat_outer=0, mat_inner=4, segs=10)

    pelvis = create_mesh_obj("pelvis", bm, parent=root, location=pelvis_loc,
                             rotation=pelvis_rot, bevel_width=0.06, bevel_segments=1)
    assign_materials(pelvis, [mats["frame"], mats["primary"], mats["secondary"], mats["dusty"], mats["steel"]])

    bm_f = bmesh.new()
    cod_rings = [
        transform_profile(profile_alien_shield(0.68, 0.62, 1.32, 0.6), -2.45, offset=(0, -1.35)),
        transform_profile(profile_alien_shield(1.38, 0.98, 1.35, 0.65), -0.9, offset=(0, -1.78)),
        transform_profile(profile_alien_shield(1.68, 0.88, 1.25, 0.7), 0.6, offset=(0, -1.88)),
        transform_profile(profile_alien_shield(1.15, 0.58, 1.15, 0.7), 1.45, offset=(0, -1.58)),
    ]
    add_loft_to_bm(bm_f, cod_rings, mat_idx=0)
    for sign in (-1, 1):
        skirt_rings = [
            transform_profile(profile_octa(0.32, 1.55, 0.45), -1.75, offset=(sign * 3.55, -0.15)),
            transform_profile(profile_octa(0.42, 1.85, 0.42), -0.3, offset=(sign * 3.45, -0.05)),
            transform_profile(profile_octa(0.38, 1.55, 0.45), 0.95, offset=(sign * 3.05, 0.05)),
        ]
        add_loft_to_bm(bm_f, skirt_rings, mat_idx=1)
        add_box_tapered(bm_f, (sign * 3.65, -0.25, -0.4), (0.24, 2.2, 0.45),
                        taper_top=(0.8, 0.85), mat_idx=2, rot_euler=(0, sign * 0.18, 0))
    pelvis_front = create_mesh_obj("pelvis_armor_front", bm_f, parent=pelvis,
                                   bevel_width=0.07, bevel_segments=2)
    assign_materials(pelvis_front, [mats["primary"], mats["secondary"], mats["dusty"]])

    bm_r = bmesh.new()
    rear_rings = [
        transform_profile(profile_octa(1.55, 0.68, 0.42), -1.1, offset=(0, 1.72)),
        transform_profile(profile_octa(2.35, 0.88, 0.42), 0.2, offset=(0, 1.98)),
        transform_profile(profile_octa(1.85, 0.68, 0.45), 1.35, offset=(0, 1.68)),
    ]
    add_loft_to_bm(bm_r, rear_rings, mat_idx=0)
    pelvis_rear = create_mesh_obj("pelvis_armor_rear", bm_r, parent=pelvis,
                                  bevel_width=0.06, bevel_segments=1)
    assign_materials(pelvis_rear, [mats["secondary"]])

    return pelvis


def build_torso(pelvis, mats):
    """Twisted upper torso leaning slightly BACK (-9 deg X) to aim skyward, with exposed glowing alien reactor core."""
    torso_loc = Vector((0.0, 0.0, 1.35))
    # Negative X rotation leans upper torso slightly BACK (heroic upward firing counter-lean!)
    torso_rot = Euler((math.radians(-9), math.radians(-5), math.radians(-26)), 'XYZ')

    bm = bmesh.new()
    for i, (z0, z1, rx0, rx1, ry0, ry1) in enumerate([
        (-0.15, 1.25, 2.15, 2.40, 1.55, 1.70),
        (1.18, 2.50, 2.35, 2.90, 1.65, 1.98),
        (2.42, 3.90, 2.90, 3.75, 1.98, 2.45),
    ]):
        rings = [
            transform_profile(profile_alien_shield(rx0, ry0, 1.15, 0.85), z0),
            transform_profile(profile_alien_shield(rx1, ry1, 1.18, 0.85), z1),
        ]
        add_loft_to_bm(bm, rings, mat_idx=0 if i < 2 else 1)

    chest_rings = [
        transform_profile(profile_alien_shield(3.75, 2.42, 1.10, 0.88), 3.8),
        transform_profile(profile_alien_shield(4.95, 2.85, 1.12, 0.90), 5.8, offset=(0, -0.05)),
        transform_profile(profile_alien_shield(4.70, 2.70, 1.10, 0.88), 7.6, offset=(0, 0.15)),
        transform_profile(profile_octa(3.15, 2.05, 0.42), 8.65, offset=(0, 0.35)),
    ]
    add_loft_to_bm(bm, chest_rings, mat_idx=0)

    for sx in (-1, 1):
        add_piston(bm, (sx * 1.95, -1.05, 0.0), (sx * 2.95, -1.55, 4.1),
                   outer_r=0.22, inner_r=0.12, mat_outer=0, mat_inner=3, segs=10)
        add_piston(bm, (sx * 2.35, 0.35, 0.2), (sx * 3.45, 0.45, 4.5),
                   outer_r=0.24, inner_r=0.13, mat_outer=0, mat_inner=3, segs=10)
        add_cylinder_between(bm, (sx * 4.2, 0.0, 6.6), (sx * 5.4, 0.0, 6.6),
                             1.35, 1.25, segs=14, mat_idx=0)
        add_cylinder_between(bm, (sx * 5.3, 0.0, 6.6), (sx * 5.65, 0.0, 6.6),
                             0.95, 0.95, segs=14, mat_idx=3)

    for k in range(6):
        zk = 0.7 + k * 1.25
        add_box_tapered(bm, (0, 2.35 + k * 0.08, zk), (1.35 - k * 0.05, 0.85, 0.82),
                        taper_top=(0.82, 0.80), mat_idx=2, rot_euler=(math.radians(-12), 0, 0))

    torso = create_mesh_obj("torso", bm, parent=pelvis, location=torso_loc,
                            rotation=torso_rot, bevel_width=0.07, bevel_segments=1)
    assign_materials(torso, [mats["frame"], mats["secondary"], mats["primary"], mats["steel"]])

    # Sculpted Left & Right Alien Chevron Chest Armor Plates — parted cleanly around the glowing core!
    for side, sign in (("R", -1), ("L", 1)):
        bm_c = bmesh.new()
        p_rings = [
            transform_profile(profile_octa(1.15, 0.52, 0.45), 3.6, offset=(sign * 2.45, -2.50), tilt_y=sign * 0.22),
            transform_profile(profile_octa(1.85, 0.78, 0.42), 5.4, offset=(sign * 3.10, -3.05), tilt_y=sign * 0.28),
            transform_profile(profile_octa(2.05, 0.75, 0.42), 7.1, offset=(sign * 3.15, -2.80), tilt_y=sign * 0.25),
            transform_profile(profile_octa(1.45, 0.50, 0.45), 8.2, offset=(sign * 2.35, -2.15), tilt_y=sign * 0.18),
        ]
        add_loft_to_bm(bm_c, p_rings, mat_idx=0)
        f_rings = [
            transform_profile(profile_octa(0.65, 0.35, 0.45), 4.4, offset=(sign * 3.85, -2.30), tilt_y=sign * 0.35),
            transform_profile(profile_octa(0.95, 0.48, 0.42), 6.2, offset=(sign * 4.55, -2.45), tilt_y=sign * 0.38),
            transform_profile(profile_octa(0.65, 0.32, 0.45), 7.8, offset=(sign * 4.00, -1.90), tilt_y=sign * 0.25),
        ]
        add_loft_to_bm(bm_c, f_rings, mat_idx=1)
        add_box_tapered(bm_c, (sign * 2.95, -3.38, 6.25), (1.35, 0.30, 0.44),
                        taper_top=(0.85, 0.8), mat_idx=2, rot_euler=(0.15, sign * 0.25, sign * -0.22))
        chest_plate = create_mesh_obj(f"torso_armor_chest_{side}", bm_c, parent=torso,
                                      bevel_width=0.08, bevel_segments=2)
        assign_materials(chest_plate, [mats["primary"], mats["secondary"], mats["dusty"]])

    # High Alien Collar Cowl
    bm_col = bmesh.new()
    add_curved_plate(
        bm_col,
        z_vals=[7.4, 8.3, 9.4, 10.2],
        radii_x=[3.3, 3.55, 3.2, 2.5],
        radii_y=[2.4, 2.65, 2.5, 2.1],
        arc_start=math.radians(-15),
        arc_end=math.radians(195),
        thickness=0.38,
        segs=10,
        y_offsets=[0.2, 0.35, 0.55, 0.8],
        mat_idx=0,
    )
    add_curved_plate(
        bm_col,
        z_vals=[7.2, 8.0, 8.45],
        radii_x=[2.6, 2.4, 2.0],
        radii_y=[2.3, 2.25, 2.0],
        arc_start=math.radians(215),
        arc_end=math.radians(325),
        thickness=0.30,
        segs=6,
        y_offsets=[-0.2, -0.35, -0.4],
        mat_idx=1,
    )
    collar = create_mesh_obj("torso_armor_collar", bm_col, parent=torso,
                             bevel_width=0.07, bevel_segments=2)
    assign_materials(collar, [mats["primary"], mats["dusty"]])

    # Swept Alien Dorsal Reactor Fins
    bm_back = bmesh.new()
    for sign in (-1, 1):
        fin_rings = [
            transform_profile(profile_octa(0.45, 1.35, 0.45), 4.6, offset=(sign * 1.95, 2.85)),
            transform_profile(profile_octa(0.55, 1.85, 0.45), 7.2, offset=(sign * 2.55, 3.65)),
            transform_profile(profile_octa(0.32, 1.15, 0.48), 10.4, offset=(sign * 2.95, 4.55)),
            transform_profile(profile_octa(0.12, 0.45, 0.48), 11.6, offset=(sign * 3.15, 4.95)),
        ]
        add_loft_to_bm(bm_back, fin_rings, mat_idx=0)
        add_box_tapered(bm_back, (sign * 2.55, 3.45, 7.6), (0.18, 0.65, 3.4),
                        taper_top=(0.8, 0.7), mat_idx=2, rot_euler=(math.radians(-18), sign * 0.14, 0))
    pack_rings = [
        transform_profile(profile_octa(1.55, 0.95, 0.4), 4.2, offset=(0, 2.9)),
        transform_profile(profile_octa(1.75, 1.15, 0.4), 7.4, offset=(0, 3.35)),
        transform_profile(profile_octa(1.25, 0.85, 0.42), 9.2, offset=(0, 3.15)),
    ]
    add_loft_to_bm(bm_back, pack_rings, mat_idx=1)
    back_fins = create_mesh_obj("torso_armor_back_fins", bm_back, parent=torso,
                                bevel_width=0.07, bevel_segments=2)
    assign_materials(back_fins, [mats["primary"], mats["secondary"], mats["glow_core"]])

    # Iconic Recessed Glowing Alien Chest Reactor Core (proud of chest shell so glow shines!)
    bm_core = bmesh.new()
    # Outer beveled hexagonal/cylindrical armored bezel ring
    add_cylinder_between(bm_core, (0, -2.95, 6.05), (0, -3.52, 6.14), 1.48, 1.35, segs=18, mat_idx=0)
    # Dark inner turbine cavity
    add_cylinder_between(bm_core, (0, -3.20, 6.08), (0, -3.56, 6.15), 1.18, 1.10, segs=18, mat_idx=1)
    # Bright glowing cyan-teal energy ring
    add_cylinder_between(bm_core, (0, -3.45, 6.13), (0, -3.68, 6.17), 1.06, 0.96, segs=18, mat_idx=2)
    # Hot plasma focal core lens
    add_cylinder_between(bm_core, (0, -3.64, 6.16), (0, -3.82, 6.20), 0.52, 0.40, segs=16, mat_idx=3)
    # 6 sleek radial shutter ribs framing the reactor
    for i in range(6):
        ang = math.radians(i * 60 + 30)
        vx = math.cos(ang) * 0.95
        vz = math.sin(ang) * 0.95
        add_box_tapered(bm_core, (vx, -3.72, 6.18 + vz), (0.14, 0.24, 0.62),
                        taper_top=(0.8, 0.8), mat_idx=0, rot_euler=(0, -ang + math.pi * 0.5, 0))
    chest_core = create_mesh_obj("chest_core", bm_core, parent=torso,
                                 bevel_width=0.04, bevel_segments=1)
    assign_materials(chest_core, [mats["dusty"], mats["frame"], mats["glow_core"], mats["glow_weapon"]])

    return torso


def build_neck_and_head(torso, mats):
    """Articulated cervical neck + narrow swept alien visored head tilted UPWARD toward the sky target!"""
    bm_n = bmesh.new()
    add_cylinder_between(bm_n, (0, 0.15, 0.0), (0, 0.05, 1.85), 1.05, 0.82, segs=12, mat_idx=0)
    for zk in (0.45, 0.95, 1.45):
        add_cylinder_between(bm_n, (0, 0.10, zk - 0.14), (0, 0.08, zk + 0.14),
                             1.15 - zk * 0.12, 1.10 - zk * 0.12, segs=12, mat_idx=1)
    for sx in (-0.82, 0.82):
        add_piston(bm_n, (sx, -0.55, 0.0), (sx * 0.72, -0.45, 1.8),
                   outer_r=0.14, inner_r=0.08, mat_outer=0, mat_inner=2, segs=8)
    # Negative X rotation tilts neck UPWARD toward sky!
    neck = create_mesh_obj("neck", bm_n, parent=torso, location=(0.0, 0.2, 8.35),
                           rotation=(math.radians(-6), 0, math.radians(-10)),
                           bevel_width=0.03, bevel_segments=1)
    assign_materials(neck, [mats["frame"], mats["secondary"], mats["steel"]])

    bm_h = bmesh.new()
    # Sleek elongated alien cranium & angular chin
    head_rings = [
        transform_profile(profile_alien_shield(0.60, 0.95, 1.38, 0.75), 0.0, offset=(0, -0.22)),
        transform_profile(profile_alien_shield(0.92, 1.38, 1.40, 0.78), 0.75, offset=(0, -0.15)),
        transform_profile(profile_alien_shield(1.10, 1.58, 1.28, 0.82), 1.55, offset=(0, 0.18)),
        transform_profile(profile_alien_shield(0.90, 1.50, 1.18, 0.80), 2.35, offset=(0, 0.58)),
        transform_profile(profile_alien_shield(0.45, 0.95, 1.10, 0.70), 2.85, offset=(0, 0.95)),
    ]
    add_loft_to_bm(bm_h, head_rings, mat_idx=0)

    # Swept alien brow hood & dorsal crown crest
    crest_rings = [
        transform_profile(profile_octa(0.32, 0.55, 0.45), 1.62, offset=(0, -1.68)),
        transform_profile(profile_octa(0.28, 1.25, 0.45), 2.38, offset=(0, -0.45)),
        transform_profile(profile_octa(0.18, 1.45, 0.45), 3.15, offset=(0, 1.35)),
        transform_profile(profile_octa(0.08, 0.65, 0.45), 3.65, offset=(0, 2.35)),
    ]
    add_loft_to_bm(bm_h, crest_rings, mat_idx=1)

    # Twin swept alien side cheek/ear sensor fins
    for sign in (-1, 1):
        ear_rings = [
            transform_profile(profile_octa(0.16, 0.45, 0.45), 1.1, offset=(sign * 1.05, 0.15)),
            transform_profile(profile_octa(0.14, 0.68, 0.45), 2.1, offset=(sign * 1.28, 1.05)),
            transform_profile(profile_octa(0.07, 0.32, 0.45), 3.25, offset=(sign * 1.42, 2.15)),
        ]
        add_loft_to_bm(bm_h, ear_rings, mat_idx=2)

    # Prominent Glowing Alien Wrap-Around V-Visor (proud of face shell so it shines cleanly!)
    add_curved_plate(
        bm_h,
        z_vals=[0.88, 1.22, 1.54],
        radii_x=[1.05, 1.18, 1.08],
        radii_y=[1.88, 2.08, 1.85],
        arc_start=math.radians(216),
        arc_end=math.radians(324),
        thickness=0.18,
        segs=8,
        y_offsets=[-0.22, -0.28, -0.14],
        mat_idx=3,
    )
    # Dark alien mandible / faceplate vent below visor
    add_box_tapered(bm_h, (0, -1.68, 0.46), (0.64, 0.42, 0.58),
                    taper_top=(1.15, 1.0), mat_idx=4, rot_euler=(math.radians(15), 0, 0))

    # Negative X rotation (-22 deg) tilts the head UPWARD toward the sky target!
    head = create_mesh_obj("head", bm_h, parent=neck, location=(0.0, 0.0, 1.72),
                           rotation=(math.radians(-13), math.radians(-3), math.radians(-12)),
                           bevel_width=0.05, bevel_segments=2)
    assign_materials(head, [mats["primary"], mats["secondary"], mats["dusty"], mats["glow_core"], mats["frame"]])
    return neck, head


def build_finger(parent, base_name, base_loc, base_rot, seg_lengths, seg_radii,
                 curl_angles, mats):
    """Builds a multi-segment articulated mechanical finger with named nodes."""
    cur_parent = parent
    cur_loc = Vector(base_loc)
    cur_rot = Euler(base_rot, 'XYZ')
    nodes = []
    for idx, (L, R, curl) in enumerate(zip(seg_lengths, seg_radii, curl_angles), start=1):
        bm = bmesh.new()
        add_cylinder_between(bm, (-R * 1.1, 0, 0), (R * 1.1, 0, 0), R * 0.92, R * 0.92, segs=8, mat_idx=0)
        rings = [
            transform_profile(profile_octa(R, R * 0.85, 0.40), 0.02),
            transform_profile(profile_octa(R * 0.95, R * 0.82, 0.40), L * 0.55),
            transform_profile(profile_octa(R * 0.72, R * 0.62, 0.42), L),
        ]
        add_loft_to_bm(bm, rings, mat_idx=1 if idx < len(seg_lengths) else 2)
        rot = cur_rot if idx == 1 else Euler((math.radians(curl), 0, 0), 'XYZ')
        loc = cur_loc if idx == 1 else Vector((0, 0, seg_lengths[idx - 2]))
        f_obj = create_mesh_obj(f"{base_name}_{idx}", bm, parent=cur_parent,
                                location=loc, rotation=rot,
                                bevel_width=0.02, bevel_segments=1)
        assign_materials(f_obj, [mats["frame"], mats["primary"], mats["dusty"]])
        nodes.append(f_obj)
        cur_parent = f_obj
    return nodes


def build_right_arm_cannon(torso, mats):
    """Right Arm thrust skyward with integrated glowing energy cannon emitter and 5 articulated splayed fingers."""
    bm_sh = bmesh.new()
    add_cylinder_between(bm_sh, (0.0, 0.0, -0.4), (0.0, 0.0, 0.95), 1.28, 1.18, segs=14, mat_idx=0)
    add_cylinder_between(bm_sh, (-1.15, 0.0, 0.2), (1.15, 0.0, 0.2), 0.88, 0.88, segs=12, mat_idx=1)
    shoulder_R = create_mesh_obj(
        "shoulder_R", bm_sh, parent=torso,
        location=(-5.45, -0.15, 6.75),
        rotation=(math.radians(16), math.radians(-20), math.radians(10)),
        bevel_width=0.05, bevel_segments=1,
    )
    assign_materials(shoulder_R, [mats["frame"], mats["steel"]])

    # Swept Multi-Layered Alien Pauldron sitting boldly on the outer/upper raised shoulder
    bm_pa = bmesh.new()
    add_curved_plate(
        bm_pa,
        z_vals=[-1.0, 0.4, 1.8, 3.1],
        radii_x=[2.1, 2.65, 2.35, 1.55],
        radii_y=[1.95, 2.45, 2.15, 1.40],
        arc_start=math.radians(100),
        arc_end=math.radians(270),
        thickness=0.36,
        segs=8,
        y_offsets=[0.0, -0.12, -0.05, 0.12],
        mat_idx=0,
    )
    fin_rings = [
        transform_profile(profile_octa(0.55, 1.45, 0.45), -0.4, offset=(-2.55, 0.0)),
        transform_profile(profile_octa(0.76, 1.95, 0.42), 1.3, offset=(-3.05, 0.12)),
        transform_profile(profile_octa(0.42, 1.25, 0.45), 3.1, offset=(-2.45, 0.30)),
    ]
    add_loft_to_bm(bm_pa, fin_rings, mat_idx=1)
    add_box_tapered(bm_pa, (-2.85, -0.95, 1.15), (0.35, 1.45, 1.1),
                    taper_top=(0.8, 0.85), mat_idx=2, rot_euler=(0, -0.25, 0.35))
    # Subtle glowing sensor slit on pauldron
    add_box_tapered(bm_pa, (-2.55, -1.65, 1.35), (0.18, 0.32, 1.15),
                    taper_top=(0.8, 0.8), mat_idx=3, rot_euler=(0, -0.22, 0.55))
    sh_armor_R = create_mesh_obj("shoulder_armor_R", bm_pa, parent=shoulder_R,
                                 bevel_width=0.07, bevel_segments=2)
    assign_materials(sh_armor_R, [mats["primary"], mats["secondary"], mats["dusty"], mats["glow_core"]])

    L_ua = 5.6
    bm_ua = bmesh.new()
    add_cylinder_between(bm_ua, (0, 0, 0), (0, 0, L_ua), 0.84, 0.74, segs=12, mat_idx=0)
    add_piston(bm_ua, (-0.88, -0.55, 0.5), (-0.78, -0.45, L_ua - 0.5),
               outer_r=0.18, inner_r=0.10, mat_outer=0, mat_inner=1, segs=10)
    add_piston(bm_ua, (0.78, 0.55, 0.5), (0.70, 0.45, L_ua - 0.5),
               outer_r=0.18, inner_r=0.10, mat_outer=0, mat_inner=1, segs=10)
    add_cylinder_between(bm_ua, (-1.15, 0, L_ua), (1.15, 0, L_ua), 0.88, 0.88, segs=14, mat_idx=0)
    add_cylinder_between(bm_ua, (-1.32, 0, L_ua), (-1.12, 0, L_ua), 0.58, 0.58, segs=12, mat_idx=1)
    add_cylinder_between(bm_ua, (1.12, 0, L_ua), (1.32, 0, L_ua), 0.58, 0.58, segs=12, mat_idx=1)

    upper_arm_R = create_mesh_obj("upper_arm_R", bm_ua, parent=shoulder_R,
                                  location=(0, 0, 0.65),
                                  rotation=(math.radians(4), math.radians(-6), 0),
                                  bevel_width=0.04, bevel_segments=1)
    assign_materials(upper_arm_R, [mats["frame"], mats["steel"]])

    bm_uaa = bmesh.new()
    ua_rings = [
        transform_profile(profile_alien_shield(1.18, 1.12, 1.22, 0.82), 0.7),
        transform_profile(profile_alien_shield(1.45, 1.35, 1.26, 0.85), 2.8),
        transform_profile(profile_alien_shield(1.20, 1.14, 1.20, 0.82), 4.8),
    ]
    add_loft_to_bm(bm_uaa, ua_rings, mat_idx=0)
    add_curved_plate(bm_uaa, z_vals=[1.2, 2.8, 4.4], radii_x=[1.58, 1.75, 1.50],
                     radii_y=[1.38, 1.55, 1.30], arc_start=math.radians(125),
                     arc_end=math.radians(245), thickness=0.22, segs=6, mat_idx=1)
    ua_armor_R = create_mesh_obj("upper_arm_armor_R", bm_uaa, parent=upper_arm_R,
                                 bevel_width=0.06, bevel_segments=2)
    assign_materials(ua_armor_R, [mats["primary"], mats["secondary"]])

    L_fa = 6.2
    bm_fa = bmesh.new()
    add_cylinder_between(bm_fa, (0, 0, 0), (0, 0, L_fa), 0.75, 0.62, segs=12, mat_idx=0)
    for ang in (math.radians(35), math.radians(145), math.radians(215), math.radians(325)):
        px, py = math.cos(ang) * 0.92, math.sin(ang) * 0.92
        add_piston(bm_fa, (px, py, 0.6), (px * 0.82, py * 0.82, L_fa - 0.6),
                   outer_r=0.14, inner_r=0.08, mat_outer=0, mat_inner=1, segs=8)
    forearm_R = create_mesh_obj("forearm_R", bm_fa, parent=upper_arm_R,
                                location=(0, 0, L_ua),
                                rotation=(math.radians(-8), math.radians(10), math.radians(-16)),
                                bevel_width=0.04, bevel_segments=1)
    assign_materials(forearm_R, [mats["frame"], mats["steel"]])

    bm_faa = bmesh.new()
    fa_rings = [
        transform_profile(profile_alien_shield(1.18, 1.15, 1.25, 0.85), 0.4),
        transform_profile(profile_alien_shield(1.55, 1.48, 1.32, 0.88), 2.4),
        transform_profile(profile_alien_shield(1.42, 1.35, 1.28, 0.86), 4.8),
        transform_profile(profile_alien_shield(1.12, 1.05, 1.22, 0.82), 5.9),
    ]
    add_loft_to_bm(bm_faa, fa_rings, mat_idx=0)
    spur_rings = [
        transform_profile(profile_octa(0.45, 0.65, 0.45), -0.9, offset=(0, 1.35)),
        transform_profile(profile_octa(0.62, 0.95, 0.42), 0.6, offset=(0, 1.55)),
        transform_profile(profile_octa(0.35, 0.55, 0.45), 2.2, offset=(0, 1.25)),
    ]
    add_loft_to_bm(bm_faa, spur_rings, mat_idx=1)
    fa_armor_R = create_mesh_obj("forearm_armor_R", bm_faa, parent=forearm_R,
                                 bevel_width=0.06, bevel_segments=2)
    assign_materials(fa_armor_R, [mats["primary"], mats["dusty"]])

    # Integrated Alien Energy Cannon / Plasma Accelerator (clearly visible glowing plasma rails & muzzle!)
    bm_can = bmesh.new()
    for sign in (-1, 1):
        rail_rings = [
            transform_profile(profile_octa(0.28, 0.62, 0.42), 1.3, offset=(sign * 1.52, -0.45)),
            transform_profile(profile_octa(0.36, 0.82, 0.42), 3.6, offset=(sign * 1.78, -0.58)),
            transform_profile(profile_octa(0.32, 0.72, 0.42), 5.8, offset=(sign * 1.62, -0.48)),
            transform_profile(profile_octa(0.18, 0.45, 0.45), 7.25, offset=(sign * 1.38, -0.35)),
        ]
        add_loft_to_bm(bm_can, rail_rings, mat_idx=0)
        # Exposed bright glowing plasma conduit along outer & front face of each rail!
        add_box_tapered(bm_can, (sign * 1.68, -1.25, 4.35), (0.20, 0.22, 4.9),
                        taper_top=(0.82, 0.82), mat_idx=2)
    # Central dorsal glowing plasma barrel channel along front of forearm!
    add_box_tapered(bm_can, (0, -1.78, 4.15), (0.48, 0.26, 4.6),
                    taper_top=(0.85, 0.85), mat_idx=2)
    # Capacitor cooling fins bridging the glowing plasma channel
    for k in range(4):
        zk = 2.0 + k * 0.95
        add_box_tapered(bm_can, (0, -1.88, zk), (1.42, 0.34, 0.24),
                        taper_top=(0.88, 0.85), mat_idx=1, rot_euler=(0.18, 0, 0))
    # Ringed glowing plasma muzzle cuff at wrist
    add_cylinder_between(bm_can, (0, 0, 5.75), (0, 0, 6.22), 1.36, 1.28, segs=16, mat_idx=1)
    add_cylinder_between(bm_can, (0, 0, 6.18), (0, 0, 6.50), 1.22, 1.15, segs=16, mat_idx=2)
    cannon_R = create_mesh_obj("cannon_emitter_R", bm_can, parent=forearm_R,
                               bevel_width=0.05, bevel_segments=2)
    assign_materials(cannon_R, [mats["secondary"], mats["dusty"], mats["glow_weapon"]])

    # Articulated Right Hand with glowing palm plasma emitter!
    bm_h = bmesh.new()
    palm_rings = [
        transform_profile(profile_octa(0.88, 0.52, 0.42), 0.0),
        transform_profile(profile_octa(1.18, 0.58, 0.40), 0.85),
        transform_profile(profile_octa(1.22, 0.52, 0.42), 1.65),
    ]
    add_loft_to_bm(bm_h, palm_rings, mat_idx=0)
    add_box_tapered(bm_h, (0, 0.55, 0.9), (1.75, 0.32, 1.35), taper_top=(0.88, 0.85), mat_idx=1)
    # Prominent glowing palm plasma emitter node (protruding on -Y palm face)
    add_cylinder_between(bm_h, (0, -0.45, 0.88), (0, -0.78, 0.88), 0.58, 0.46, segs=14, mat_idx=2)
    hand_R = create_mesh_obj("hand_R", bm_h, parent=forearm_R,
                             location=(0, 0, L_fa + 0.15),
                             rotation=(math.radians(-6), 0, 0),
                             bevel_width=0.04, bevel_segments=1)
    assign_materials(hand_R, [mats["frame"], mats["primary"], mats["glow_weapon"]])

    build_finger(hand_R, "finger_index_R", (0.85, -0.05, 1.65), (math.radians(-14), math.radians(12), 0),
                 [0.85, 0.68, 0.52], [0.22, 0.18, 0.14], [0, -24, -22], mats)
    build_finger(hand_R, "finger_middle_R", (0.28, -0.05, 1.72), (math.radians(-10), math.radians(3), 0),
                 [0.95, 0.74, 0.56], [0.23, 0.19, 0.15], [0, -20, -20], mats)
    build_finger(hand_R, "finger_ring_R", (-0.30, -0.05, 1.68), (math.radians(-12), math.radians(-5), 0),
                 [0.88, 0.68, 0.52], [0.22, 0.18, 0.14], [0, -24, -22], mats)
    build_finger(hand_R, "finger_pinky_R", (-0.85, -0.02, 1.55), (math.radians(-16), math.radians(-14), 0),
                 [0.72, 0.55, 0.44], [0.19, 0.16, 0.12], [0, -28, -24], mats)
    build_finger(hand_R, "finger_thumb_R", (1.12, -0.25, 0.62), (math.radians(-28), math.radians(46), math.radians(-20)),
                 [0.72, 0.62, 0.48], [0.25, 0.21, 0.16], [0, -22, -18], mats)

    return shoulder_R, upper_arm_R, forearm_R, hand_R


def build_left_arm_blade(torso, mats):
    """Left Arm drawn back defensively, aiming its integrated plasma cannon (cannon_emitter_L) forward."""
    bm_sh = bmesh.new()
    add_cylinder_between(bm_sh, (0, 0, -0.9), (0, 0, 0.4), 1.25, 1.15, segs=14, mat_idx=0)
    add_cylinder_between(bm_sh, (-1.1, 0, -0.2), (1.1, 0, -0.2), 0.85, 0.85, segs=12, mat_idx=1)
    shoulder_L = create_mesh_obj(
        "shoulder_L", bm_sh, parent=torso,
        location=(5.45, 0.15, 6.55),
        rotation=(math.radians(30), math.radians(-30), math.radians(-18)),
        bevel_width=0.05, bevel_segments=1,
    )
    assign_materials(shoulder_L, [mats["frame"], mats["steel"]])

    bm_pa = bmesh.new()
    add_curved_plate(
        bm_pa,
        z_vals=[-2.2, -0.8, 0.8, 1.9],
        radii_x=[1.65, 2.35, 2.45, 1.85],
        radii_y=[1.55, 2.25, 2.35, 1.75],
        arc_start=math.radians(-85),
        arc_end=math.radians(85),
        thickness=0.34,
        segs=8,
        mat_idx=0,
    )
    fin_rings = [
        transform_profile(profile_octa(0.45, 1.25, 0.45), -1.8, offset=(2.55, 0.1)),
        transform_profile(profile_octa(0.70, 1.85, 0.42), -0.1, offset=(2.95, 0.05)),
        transform_profile(profile_octa(0.50, 1.45, 0.45), 1.6, offset=(2.45, -0.1)),
    ]
    add_loft_to_bm(bm_pa, fin_rings, mat_idx=1)
    add_box_tapered(bm_pa, (2.75, -0.85, 0.35), (0.35, 1.4, 1.1),
                    taper_top=(0.8, 0.85), mat_idx=2, rot_euler=(0, 0.25, -0.35))
    add_box_tapered(bm_pa, (2.55, -1.55, 0.45), (0.18, 0.32, 1.15),
                    taper_top=(0.8, 0.8), mat_idx=3, rot_euler=(0, 0.22, -0.55))
    sh_armor_L = create_mesh_obj("shoulder_armor_L", bm_pa, parent=shoulder_L,
                                 bevel_width=0.07, bevel_segments=2)
    assign_materials(sh_armor_L, [mats["primary"], mats["secondary"], mats["dusty"], mats["glow_core"]])

    L_ua = 5.6
    bm_ua = bmesh.new()
    add_cylinder_between(bm_ua, (0, 0, 0), (0, 0, -L_ua), 0.82, 0.72, segs=12, mat_idx=0)
    add_piston(bm_ua, (0.85, -0.55, -0.5), (0.75, -0.45, -L_ua + 0.5),
               outer_r=0.18, inner_r=0.10, mat_outer=0, mat_inner=1, segs=10)
    add_piston(bm_ua, (-0.75, 0.55, -0.5), (-0.68, 0.45, -L_ua + 0.5),
               outer_r=0.18, inner_r=0.10, mat_outer=0, mat_inner=1, segs=10)
    add_cylinder_between(bm_ua, (-1.15, 0, -L_ua), (1.15, 0, -L_ua), 0.88, 0.88, segs=14, mat_idx=0)
    add_cylinder_between(bm_ua, (1.12, 0, -L_ua), (1.30, 0, -L_ua), 0.58, 0.58, segs=12, mat_idx=1)

    upper_arm_L = create_mesh_obj("upper_arm_L", bm_ua, parent=shoulder_L,
                                  location=(0, 0, -0.55),
                                  rotation=(math.radians(8), math.radians(-10), 0),
                                  bevel_width=0.04, bevel_segments=1)
    assign_materials(upper_arm_L, [mats["frame"], mats["steel"]])

    bm_uaa = bmesh.new()
    ua_rings = [
        transform_profile(profile_alien_shield(1.18, 1.12, 1.20, 0.82), -4.8),
        transform_profile(profile_alien_shield(1.42, 1.32, 1.26, 0.85), -2.8),
        transform_profile(profile_alien_shield(1.15, 1.10, 1.22, 0.82), -0.7),
    ]
    add_loft_to_bm(bm_uaa, ua_rings, mat_idx=0)
    add_curved_plate(bm_uaa, z_vals=[-4.4, -2.8, -1.2], radii_x=[1.48, 1.72, 1.55],
                     radii_y=[1.28, 1.52, 1.35], arc_start=math.radians(-65),
                     arc_end=math.radians(55), thickness=0.22, segs=6, mat_idx=1)
    ua_armor_L = create_mesh_obj("upper_arm_armor_L", bm_uaa, parent=upper_arm_L,
                                 bevel_width=0.06, bevel_segments=2)
    assign_materials(ua_armor_L, [mats["primary"], mats["secondary"]])

    L_fa = 5.8
    bm_fa = bmesh.new()
    add_cylinder_between(bm_fa, (0, 0, 0), (0, 0, -L_fa), 0.75, 0.62, segs=12, mat_idx=0)
    add_piston(bm_fa, (0.88, -0.45, -0.6), (0.72, -0.38, -L_fa + 0.6),
               outer_r=0.15, inner_r=0.08, mat_outer=0, mat_inner=1, segs=8)
    forearm_L = create_mesh_obj("forearm_L", bm_fa, parent=upper_arm_L,
                                location=(0, 0, -L_ua),
                                rotation=(math.radians(-64), math.radians(18), math.radians(24)),
                                bevel_width=0.04, bevel_segments=1)
    assign_materials(forearm_L, [mats["frame"], mats["steel"]])

    bm_faa = bmesh.new()
    fa_rings = [
        transform_profile(profile_alien_shield(1.08, 1.02, 1.22, 0.82), -5.5),
        transform_profile(profile_alien_shield(1.42, 1.32, 1.28, 0.86), -3.2),
        transform_profile(profile_alien_shield(1.52, 1.44, 1.30, 0.88), -1.6),
        transform_profile(profile_alien_shield(1.16, 1.12, 1.22, 0.84), -0.3),
    ]
    add_loft_to_bm(bm_faa, fa_rings, mat_idx=0)
    fa_armor_L = create_mesh_obj("forearm_armor_L", bm_faa, parent=forearm_L,
                                 bevel_width=0.06, bevel_segments=2)
    assign_materials(fa_armor_L, [mats["primary"]])

    # Integrated Alien Energy Cannon / Plasma Accelerator on the LEFT forearm (cannon_emitter_L)
    # Mirror of cannon_emitter_R: the left forearm runs along local -Z, so the right cannon's
    # +Z layout is mirrored through Z -> -Z. The drawn-back left forearm points forward, so the
    # muzzle aims forward past the left wrist.
    bm_can = bmesh.new()
    for sign in (-1, 1):
        rail_rings = [
            transform_profile(profile_octa(0.28, 0.62, 0.42), -1.3, offset=(sign * 1.52, -0.45)),
            transform_profile(profile_octa(0.36, 0.82, 0.42), -3.6, offset=(sign * 1.78, -0.58)),
            transform_profile(profile_octa(0.32, 0.72, 0.42), -5.8, offset=(sign * 1.62, -0.48)),
            transform_profile(profile_octa(0.18, 0.45, 0.45), -7.25, offset=(sign * 1.38, -0.35)),
        ]
        add_loft_to_bm(bm_can, rail_rings, mat_idx=0)
        # Exposed bright glowing plasma conduit along outer & front face of each rail
        add_box_tapered(bm_can, (sign * 1.68, -1.25, -4.35), (0.20, 0.22, 4.9),
                        taper_top=(0.82, 0.82), mat_idx=2)
    # Central glowing plasma barrel channel along front of forearm
    add_box_tapered(bm_can, (0, -1.78, -4.15), (0.48, 0.26, 4.6),
                    taper_top=(0.85, 0.85), mat_idx=2)
    # Capacitor cooling fins bridging the glowing plasma channel
    for k in range(4):
        zk = -(2.0 + k * 0.95)
        add_box_tapered(bm_can, (0, -1.88, zk), (1.42, 0.34, 0.24),
                        taper_top=(0.88, 0.85), mat_idx=1, rot_euler=(-0.18, 0, 0))
    # Ringed glowing plasma muzzle cuff at wrist
    add_cylinder_between(bm_can, (0, 0, -5.75), (0, 0, -6.22), 1.36, 1.28, segs=16, mat_idx=1)
    add_cylinder_between(bm_can, (0, 0, -6.18), (0, 0, -6.50), 1.22, 1.15, segs=16, mat_idx=2)
    # Glowing muzzle aperture disc facing forward along the barrel
    add_cylinder_between(bm_can, (0, 0, -6.46), (0, 0, -6.58), 0.78, 0.70, segs=16, mat_idx=2)
    cannon_L = create_mesh_obj("cannon_emitter_L", bm_can, parent=forearm_L,
                               bevel_width=0.05, bevel_segments=2)
    assign_materials(cannon_L, [mats["secondary"], mats["dusty"], mats["glow_weapon"]])

    bm_hl = bmesh.new()
    palm_rings = [
        transform_profile(profile_octa(1.15, 0.50, 0.42), -1.55),
        transform_profile(profile_octa(1.12, 0.56, 0.40), -0.80),
        transform_profile(profile_octa(0.85, 0.50, 0.42), 0.0),
    ]
    add_loft_to_bm(bm_hl, palm_rings, mat_idx=0)
    add_box_tapered(bm_hl, (0, 0.52, -0.82), (1.68, 0.30, 1.28), taper_top=(0.88, 0.85), mat_idx=1)
    hand_L = create_mesh_obj("hand_L", bm_hl, parent=forearm_L,
                             location=(0, 0, -L_fa - 0.1),
                             rotation=(math.radians(8), 0, 0),
                             bevel_width=0.04, bevel_segments=1)
    assign_materials(hand_L, [mats["frame"], mats["primary"]])

    for fname, xoff, lens in [
        ("finger_index_L", -0.78, [0.78, 0.62, 0.46]),
        ("finger_middle_L", -0.26, [0.86, 0.66, 0.48]),
        ("finger_ring_L", 0.26, [0.80, 0.62, 0.46]),
        ("finger_pinky_L", 0.76, [0.66, 0.52, 0.40]),
    ]:
        build_finger(hand_L, fname, (xoff, -0.1, -1.55), (math.radians(150), 0, 0),
                     lens, [0.21, 0.17, 0.13], [0, -55, -55], mats)
    build_finger(hand_L, "finger_thumb_L", (-1.05, -0.28, -0.65),
                 (math.radians(125), math.radians(-38), math.radians(25)),
                 [0.68, 0.56], [0.24, 0.19], [0, -45], mats)

    return shoulder_L, upper_arm_L, forearm_L, hand_L


def build_leg_ik(pelvis, side, hip_local, foot_world_xy, foot_yaw_deg, pole_dir, mats):
    """Builds an articulated IK-posed leg with foot planted flat on Z = 0.0."""
    bpy.context.view_layer.update()
    pelvis_mw = pelvis.matrix_world.copy()
    pelvis_mw_inv = pelvis_mw.inverted()

    hip_world = pelvis_mw @ Vector(hip_local)
    ankle_h = 1.65
    ankle_world = Vector((foot_world_xy[0], foot_world_xy[1], ankle_h))

    L_thigh = 7.75
    L_shin = 7.65
    knee_world = solve_two_bone_ik(hip_world, ankle_world, L_thigh, L_shin, Vector(pole_dir))

    sign = 1 if side == "L" else -1
    hint_front = Vector((sign * 0.25, -1.0, 0.0)).normalized()

    R_thigh_w = aim_matrix_z(knee_world - hip_world, hint_front)
    M_thigh_w = Matrix.Translation(hip_world) @ R_thigh_w.to_4x4()
    M_thigh_local = pelvis_mw_inv @ M_thigh_w
    t_loc, t_rot_q, _ = M_thigh_local.decompose()

    bm_t = bmesh.new()
    add_cylinder_between(bm_t, (0, 0, 0), (0, 0, L_thigh), 1.15, 0.92, segs=14, mat_idx=0)
    add_piston(bm_t, (sign * 1.15, -0.85, 0.7), (sign * 0.92, -0.72, L_thigh - 0.8),
               outer_r=0.24, inner_r=0.13, mat_outer=0, mat_inner=1, segs=10)
    add_piston(bm_t, (sign * 1.25, 0.65, 0.8), (sign * 1.0, 0.55, L_thigh - 0.8),
               outer_r=0.22, inner_r=0.12, mat_outer=0, mat_inner=1, segs=10)
    add_cylinder_between(bm_t, (-1.38, 0, L_thigh), (1.38, 0, L_thigh), 1.05, 1.05, segs=14, mat_idx=0)
    add_cylinder_between(bm_t, (sign * 1.35, 0, L_thigh), (sign * 1.58, 0, L_thigh), 0.72, 0.72, segs=14, mat_idx=1)

    thigh = create_mesh_obj(f"thigh_{side}", bm_t, parent=pelvis,
                            location=t_loc, rotation=t_rot_q.to_euler('XYZ'),
                            bevel_width=0.05, bevel_segments=1)
    assign_materials(thigh, [mats["frame"], mats["steel"]])

    bm_ta = bmesh.new()
    ta_rings = [
        transform_profile(profile_alien_shield(1.75, 1.72, 1.28, 0.85), 0.6),
        transform_profile(profile_alien_shield(2.05, 1.98, 1.32, 0.88), 2.8, offset=(sign * 0.12, -0.15)),
        transform_profile(profile_alien_shield(1.72, 1.65, 1.25, 0.84), 5.6, offset=(sign * 0.08, -0.10)),
        transform_profile(profile_alien_shield(1.38, 1.32, 1.20, 0.80), 6.9),
    ]
    add_loft_to_bm(bm_ta, ta_rings, mat_idx=0)
    add_curved_plate(
        bm_ta,
        z_vals=[1.0, 3.2, 5.8],
        radii_x=[2.12, 2.38, 1.92],
        radii_y=[1.85, 2.10, 1.68],
        arc_start=math.radians(-65 if side == "L" else 115),
        arc_end=math.radians(65 if side == "L" else 245),
        thickness=0.28,
        segs=6,
        mat_idx=1,
    )
    add_box_tapered(bm_ta, (sign * 2.15, -0.55, 3.2), (0.32, 1.45, 2.2),
                    taper_top=(0.82, 0.85), mat_idx=2)
    thigh_armor = create_mesh_obj(f"thigh_armor_{side}", bm_ta, parent=thigh,
                                  bevel_width=0.07, bevel_segments=2)
    assign_materials(thigh_armor, [mats["primary"], mats["secondary"], mats["dusty"]])

    R_shin_w = aim_matrix_z(ankle_world - knee_world, hint_front)
    M_shin_w = Matrix.Translation(knee_world) @ R_shin_w.to_4x4()
    M_shin_local = M_thigh_w.inverted() @ M_shin_w
    s_loc, s_rot_q, _ = M_shin_local.decompose()

    bm_s = bmesh.new()
    add_cylinder_between(bm_s, (0, 0, 0), (0, 0, L_shin), 0.96, 0.78, segs=14, mat_idx=0)
    for sx in (-0.65, 0.65):
        add_piston(bm_s, (sx, 1.15, 0.6), (sx * 0.85, 0.95, L_shin - 0.4),
                   outer_r=0.26, inner_r=0.14, mat_outer=0, mat_inner=1, segs=10)
    add_cylinder_between(bm_s, (-1.05, 0, L_shin), (1.05, 0, L_shin), 0.82, 0.82, segs=12, mat_idx=0)

    shin = create_mesh_obj(f"shin_{side}", bm_s, parent=thigh,
                           location=s_loc, rotation=s_rot_q.to_euler('XYZ'),
                           bevel_width=0.05, bevel_segments=1)
    assign_materials(shin, [mats["frame"], mats["steel"]])

    bm_k = bmesh.new()
    k_rings = [
        transform_profile(profile_alien_shield(0.95, 0.72, 1.38, 0.70), -1.1, offset=(0, -1.55)),
        transform_profile(profile_alien_shield(1.48, 0.95, 1.42, 0.72), 0.0, offset=(0, -1.92)),
        transform_profile(profile_alien_shield(1.12, 0.75, 1.35, 0.70), 1.35, offset=(0, -1.62)),
    ]
    add_loft_to_bm(bm_k, k_rings, mat_idx=0)
    add_box_tapered(bm_k, (0, -2.35, 0.0), (0.65, 0.45, 1.15), taper_top=(0.7, 0.7), mat_idx=1)
    add_box_tapered(bm_k, (0, -2.56, 0.0), (0.24, 0.14, 0.62), taper_top=(0.8, 0.8), mat_idx=2)
    knee_armor = create_mesh_obj(f"knee_armor_{side}", bm_k, parent=shin,
                                 bevel_width=0.07, bevel_segments=2)
    assign_materials(knee_armor, [mats["primary"], mats["dusty"], mats["glow_core"]])

    bm_sa = bmesh.new()
    sa_rings = [
        transform_profile(profile_alien_shield(1.52, 1.45, 1.30, 0.82), 0.9, offset=(0, -0.15)),
        transform_profile(profile_alien_shield(1.88, 1.78, 1.38, 0.86), 3.1, offset=(0, -0.25)),
        transform_profile(profile_alien_shield(1.62, 1.55, 1.32, 0.84), 5.6, offset=(0, -0.18)),
        transform_profile(profile_alien_shield(1.28, 1.25, 1.22, 0.80), 6.9, offset=(0, -0.05)),
    ]
    add_loft_to_bm(bm_sa, sa_rings, mat_idx=0)
    add_curved_plate(
        bm_sa,
        z_vals=[4.5, 5.9, 7.1],
        radii_x=[1.82, 1.98, 1.65],
        radii_y=[1.72, 1.85, 1.52],
        arc_start=math.radians(200),
        arc_end=math.radians(340),
        thickness=0.26,
        segs=6,
        mat_idx=2,
    )
    for fs in (-1, 1):
        add_box_tapered(bm_sa, (fs * 1.75, 0.25, 3.6), (0.32, 1.45, 3.4),
                        taper_top=(0.82, 0.78), mat_idx=1, rot_euler=(0, fs * 0.10, 0))
    shin_armor = create_mesh_obj(f"shin_armor_{side}", bm_sa, parent=shin,
                                 bevel_width=0.07, bevel_segments=2)
    assign_materials(shin_armor, [mats["primary"], mats["secondary"], mats["dusty"]])

    R_foot_w = Euler((0, 0, math.radians(foot_yaw_deg)), 'XYZ').to_matrix()
    M_foot_w = Matrix.Translation(Vector((foot_world_xy[0], foot_world_xy[1], 0.0))) @ R_foot_w.to_4x4()
    M_foot_local = M_shin_w.inverted() @ M_foot_w
    f_loc, f_rot_q, _ = M_foot_local.decompose()

    bm_f = bmesh.new()
    sole_rings = [
        transform_profile(profile_alien_shield(1.85, 2.55, 1.22, 0.85), 0.0, offset=(0, -0.55)),
        transform_profile(profile_alien_shield(1.75, 2.35, 1.20, 0.85), 0.65, offset=(0, -0.45)),
        transform_profile(profile_octa(1.32, 1.55, 0.42), 1.55, offset=(0, -0.05)),
    ]
    add_loft_to_bm(bm_f, sole_rings, mat_idx=2)
    for ts in (-1, 1):
        toe_rings = [
            transform_profile(profile_octa(0.68, 1.45, 0.40), 0.0, offset=(ts * 0.98, -2.55)),
            transform_profile(profile_octa(0.62, 1.32, 0.40), 0.68, offset=(ts * 0.92, -2.35)),
            transform_profile(profile_octa(0.45, 0.95, 0.42), 1.15, offset=(ts * 0.82, -1.85)),
        ]
        add_loft_to_bm(bm_f, toe_rings, mat_idx=0)
    heel_rings = [
        transform_profile(profile_octa(0.95, 1.15, 0.42), 0.0, offset=(0, 2.05)),
        transform_profile(profile_octa(0.85, 1.05, 0.42), 0.62, offset=(0, 1.85)),
        transform_profile(profile_octa(0.68, 0.72, 0.42), 1.22, offset=(0, 1.35)),
    ]
    add_loft_to_bm(bm_f, heel_rings, mat_idx=1)
    for sx in (-0.85, 0.85):
        add_piston(bm_f, (sx, -1.15, 0.75), (sx * 0.75, -0.65, 1.85),
                   outer_r=0.18, inner_r=0.10, mat_outer=3, mat_inner=4, segs=8)

    foot = create_mesh_obj(f"foot_{side}", bm_f, parent=shin,
                           location=f_loc, rotation=f_rot_q.to_euler('XYZ'),
                           bevel_width=0.06, bevel_segments=1)
    assign_materials(foot, [mats["primary"], mats["secondary"], mats["dusty"], mats["frame"], mats["steel"]])
    return thigh, shin, foot


# ------------------------------------------------------------------------------
# Modifier Application, Stats, GLB Export & Cycles Preview Renders
# ------------------------------------------------------------------------------
def apply_all_modifiers_and_measure():
    bpy.context.view_layer.update()
    total_tris = 0
    min_z = 1e9
    max_z = -1e9
    head_max_z = -1e9
    nodes = []

    for obj in bpy.data.objects:
        nodes.append(obj.name)
        if obj.type == 'MESH':
            bpy.context.view_layer.objects.active = obj
            for mod in list(obj.modifiers):
                bpy.ops.object.modifier_apply(modifier=mod.name)
            bm = bmesh.new()
            bm.from_mesh(obj.data)
            bmesh.ops.triangulate(bm, faces=bm.faces)
            total_tris += len(bm.faces)
            bm.free()
            for corner in obj.bound_box:
                wc = obj.matrix_world @ Vector(corner)
                min_z = min(min_z, wc.z)
                max_z = max(max_z, wc.z)
                if obj.name == "head":
                    head_max_z = max(head_max_z, wc.z)

    return total_tris, min_z, max_z, head_max_z, nodes


def export_glb(filepath):
    bpy.ops.export_scene.gltf(
        filepath=filepath,
        export_format='GLB',
        export_yup=True,
        export_apply=True,
        export_draco_mesh_compression_enable=False,
        export_materials='EXPORT',
        export_cameras=False,
        export_lights=False,
    )


def setup_render_studio_and_render(max_z, head_max_z):
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.samples = 44
    scene.cycles.use_denoising = True
    scene.cycles.denoising_input_passes = 'RGB_ALBEDO_NORMAL'
    scene.cycles.max_bounces = 6
    scene.render.resolution_x = 1280
    scene.render.resolution_y = 720
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'
    scene.view_settings.exposure = 0.15

    # Neutral warm desert-dusk backdrop so metallic armor & cyan glow pop!
    world = bpy.data.worlds.new("DesertStudioWorld")
    scene.world = world
    world.use_nodes = True
    nt = world.node_tree
    nt.nodes.clear()
    bg = nt.nodes.new("ShaderNodeBackground")
    bg.inputs["Color"].default_value = (0.48, 0.40, 0.30, 1.0)
    bg.inputs["Strength"].default_value = 0.55
    out = nt.nodes.new("ShaderNodeOutputWorld")
    nt.links.new(bg.outputs["Background"], out.inputs["Surface"])

    bm_g = bmesh.new()
    bmesh.ops.create_grid(bm_g, x_segments=1, y_segments=1, size=220.0)
    mat_sand = make_pbr_mat("mat_studio_sand", (0.48, 0.39, 0.28), metallic=0.0, roughness=0.92)
    create_mesh_obj("studio_ground", bm_g, mat=mat_sand, location=(0, 0, -0.02), smooth=False)

    def add_light(name, ltype, loc, rot_deg, energy, color, size=1.0):
        ldata = bpy.data.lights.new(name=name, type=ltype)
        ldata.energy = energy
        ldata.color = color
        if ltype == 'SUN':
            ldata.angle = math.radians(2.5)
        elif ltype == 'AREA':
            ldata.size = size
        lobj = bpy.data.objects.new(name=name, object_data=ldata)
        lobj.location = Vector(loc)
        lobj.rotation_euler = Euler([math.radians(a) for a in rot_deg], 'XYZ')
        bpy.context.collection.objects.link(lobj)

    add_light("key_sun", 'SUN', (28, -38, 48), (44, 14, 34), 4.0, (1.0, 0.90, 0.76))
    add_light("rim_cool", 'AREA', (-30, 34, 40), (115, 0, -140), 22000, (0.58, 0.80, 1.0), size=26.0)
    add_light("fill_sand", 'AREA', (24, -26, 10), (78, 0, 38), 6000, (0.95, 0.78, 0.58), size=22.0)

    cam_data = bpy.data.cameras.new("RenderCam")
    cam_data.clip_start = 0.2
    cam_data.clip_end = 500.0
    cam_obj = bpy.data.objects.new("RenderCam", cam_data)
    bpy.context.collection.objects.link(cam_obj)
    scene.camera = cam_obj

    def point_cam(loc, target, lens=35.0):
        cam_data.lens = lens
        cam_obj.location = Vector(loc)
        direction = Vector(target) - Vector(loc)
        cam_obj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()

    # 1. Front 3/4 Full-Body Heroic View (feet to fingertips completely in frame!)
    point_cam((28.0, -64.0, 18.0), (0.0, 0.0, max_z * 0.49), lens=32.0)
    scene.render.filepath = os.path.join(OUT_DIR, "render_front_34.png")
    bpy.ops.render.render(write_still=True)

    # 2. Side Profile Full-Body View (wide lunge, dorsal fins, upward gaze, skyward cannon)
    point_cam((-72.0, -6.0, 19.0), (0.0, 0.0, max_z * 0.49), lens=32.0)
    scene.render.filepath = os.path.join(OUT_DIR, "render_side.png")
    bpy.ops.render.render(write_still=True)

    # 3. Dramatic Close-up of Raised Right Hand / Energy Cannon, Upward Visored Head & Chest Core
    # Compute exact world positions of head and hand_R for perfect framing!
    bpy.context.view_layer.update()
    head_pos = bpy.data.objects["head"].matrix_world.translation
    hand_pos = bpy.data.objects["hand_R"].matrix_world.translation
    mid = head_pos.lerp(hand_pos, 0.48)
    point_cam((13.0, -28.0, mid.z - 2.5), (mid.x + 1.0, mid.y, mid.z - 0.8), lens=44.0)
    scene.render.filepath = os.path.join(OUT_DIR, "render_closeup_hand_head.png")
    bpy.ops.render.render(write_still=True)

    # 4. Joint close-up: right elbow, showing the locking clamp (ring, central
    # hex bolt, radial lugs), plate bolts and the dark cable/hose connector.
    elbow_pos = bpy.data.objects["forearm_R"].matrix_world.translation
    point_cam(elbow_pos + Vector((-9.0, -7.0, 2.0)), elbow_pos, lens=42.0)
    scene.render.filepath = os.path.join(OUT_DIR, "render_closeup_joint.png")
    bpy.ops.render.render(write_still=True)



# ------------------------------------------------------------------------------
# Dismantling hardware: hex bolts on armor plates, locking clamps/collars at
# joints, cable + hydraulic connectors bridging joints, panel-gap seam rings,
# and dismantle_point_<part> locators. Added after the base model is built and
# its bevel modifiers are applied, so placement can raycast the real surfaces.
# ------------------------------------------------------------------------------
from mathutils.bvhtree import BVHTree

_BVH = {}
_NEW_NODES = []


def _bvh(obj):
    b = _BVH.get(obj.name)
    if b is None:
        b = BVHTree.FromPolygons([v.co.copy() for v in obj.data.vertices],
                                 [tuple(p.vertices) for p in obj.data.polygons])
        _BVH[obj.name] = b
    return b


def _raycast(obj, origin_w, dir_w, max_dist=1e6):
    inv = obj.matrix_world.inverted()
    o = inv @ Vector(origin_w)
    d = inv.to_3x3() @ Vector(dir_w)
    scale = d.length
    if scale < 1e-9:
        return None
    d = d / scale
    loc, nrm, idx, dist = _bvh(obj).ray_cast(o, d, max_dist * scale)
    if loc is None:
        return None
    loc_w = obj.matrix_world @ loc
    n_w = (obj.matrix_world.to_3x3().inverted().transposed() @ nrm).normalized()
    return loc_w, n_w, (loc_w - Vector(origin_w)).length


def _all_meshes():
    return [o for o in bpy.data.objects if o.type == 'MESH' and not o.name.startswith("studio_")]


def _occluded(point, normal, meshes, ignore, dist=3.0):
    start = point + normal * 0.06
    for o in meshes:
        if o.name in ignore:
            continue
        hit = _raycast(o, start, normal, dist)
        if hit is not None:
            return True
    return False


def _basis(n):
    z = Vector(n).normalized()
    ref = Vector((0, 0, 1)) if abs(z.z) < 0.9 else Vector((1, 0, 0))
    x = ref.cross(z).normalized()
    y = z.cross(x).normalized()
    return x, y, z


def _ring(center, x, y, r, segs, phase=0.0):
    pts = []
    for i in range(segs):
        a = phase + 2.0 * math.pi * i / segs
        pts.append(Vector(center) + x * (math.cos(a) * r) + y * (math.sin(a) * r))
    return pts


def add_hex_bolt(bm, pos, normal, r=0.36, h=0.30, washer=1.38, mat_idx=0, sink=0.05):
    """Chunky hex bolt head on a round washer, axis along normal."""
    x, y, z = _basis(normal)
    p = Vector(pos) - z * sink
    add_loft_to_bm(bm, [_ring(p, x, y, r * washer, 6), _ring(p + z * 0.11, x, y, r * washer, 6)], mat_idx=mat_idx)
    add_loft_to_bm(bm, [_ring(p + z * 0.09, x, y, r, 6, math.pi / 6),
                       _ring(p + z * (0.09 + h), x, y, r * 0.9, 6, math.pi / 6)], mat_idx=mat_idx)


def add_collar(bm, center, axis, r_in, r_out, half_w, segs=16, mat_idx=0):
    """Solid locking collar / ring around a joint axis."""
    x, y, z = _basis(axis)
    c = Vector(center)
    a0, a1 = c - z * half_w, c + z * half_w
    rings = [
        (_ring(a0, x, y, r_in, segs), _ring(a0, x, y, r_out, segs)),
        (_ring(a1, x, y, r_in, segs), _ring(a1, x, y, r_out, segs)),
    ]
    (i0, o0), (i1, o1) = rings
    vi0 = [bm.verts.new(p) for p in i0]
    vo0 = [bm.verts.new(p) for p in o0]
    vi1 = [bm.verts.new(p) for p in i1]
    vo1 = [bm.verts.new(p) for p in o1]
    for i in range(segs):
        j = (i + 1) % segs
        for quad in ((vo0[i], vo0[j], vo1[j], vo1[i]),
                     (vi0[j], vi0[i], vi1[i], vi1[j]),
                     (vi0[i], vi0[j], vo0[j], vo0[i]),
                     (vo1[i], vo1[j], vi1[j], vi1[i])):
            f = bm.faces.new(quad)
            f.material_index = mat_idx
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)


def add_tube_path(bm, pts, radius, segs=6, mat_idx=0):
    pts = [Vector(p) for p in pts]
    rings = []
    for k, p in enumerate(pts):
        if k == 0:
            t = pts[1] - pts[0]
        elif k == len(pts) - 1:
            t = pts[-1] - pts[-2]
        else:
            t = pts[k + 1] - pts[k - 1]
        x, y, z = _basis(t)
        rings.append(_ring(p, x, y, radius, segs))
    add_loft_to_bm(bm, rings, mat_idx=mat_idx)


def _bezier(p0, p1, p2, p3, n=7):
    out = []
    for i in range(n + 1):
        t = i / n
        u = 1 - t
        out.append(p0 * u ** 3 + p1 * 3 * u * u * t + p2 * 3 * u * t * t + p3 * t ** 3)
    return out


def _world_mesh(name, bm, parent, materials, smooth=False):
    mesh = bpy.data.meshes.new(name + "_mesh")
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    for m in materials:
        obj.data.materials.append(m)
    for p in obj.data.polygons:
        p.use_smooth = smooth
    bpy.context.view_layer.update()
    obj.parent = parent
    obj.matrix_parent_inverse = parent.matrix_world.inverted()
    _NEW_NODES.append(name)
    return obj


def _world_empty(name, pos, parent, direction=None):
    obj = bpy.data.objects.new(name, None)
    obj.empty_display_type = 'SPHERE'
    obj.empty_display_size = 0.6
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.update()
    if direction is not None:
        rot = Vector(direction).normalized().to_track_quat('Z', 'Y').to_matrix().to_4x4()
    else:
        rot = Matrix.Identity(4)
    obj.parent = parent
    obj.matrix_parent_inverse = parent.matrix_world.inverted()
    obj.matrix_basis = Matrix.Translation(Vector(pos)) @ rot
    _NEW_NODES.append(name)
    return obj


def _obj(name):
    return bpy.data.objects[name]


def _wpos(name):
    return _obj(name).matrix_world.translation.copy()


def _axis_z(name):
    return (_obj(name).matrix_world.to_3x3() @ Vector((0, 0, 1))).normalized()


def _bbox_center(obj):
    cs = [obj.matrix_world @ Vector(c) for c in obj.bound_box]
    mn = Vector([min(c[i] for c in cs) for i in range(3)])
    mx = Vector([max(c[i] for c in cs) for i in range(3)])
    return (mn + mx) * 0.5, (mx - mn).length


def _fib_dirs(n):
    golden = math.pi * (3.0 - math.sqrt(5.0))
    out = []
    for i in range(n):
        zz = 1.0 - 2.0 * (i + 0.5) / n
        rr = math.sqrt(max(0.0, 1.0 - zz * zz))
        a = golden * i
        out.append(Vector((math.cos(a) * rr, math.sin(a) * rr, zz)))
    return out


def sample_plate_bolts(part, count, meshes, outward_hint=None, min_sep=1.1, ignore_extra=()):
    """Find well-spread, camera-visible surface points on a plate for bolt placement."""
    obj = _obj(part)
    center, diag = _bbox_center(obj)
    cands = []
    for d in _fib_dirs(40):
        x, y, z = _basis(d)
        for ou, ov in ((0, 0), (0.28, 0), (-0.28, 0), (0, 0.28), (0, -0.28),
                       (0.22, 0.22), (-0.22, -0.22), (0.22, -0.22), (-0.22, 0.22)):
            origin = center + d * (diag * 0.8 + 1.0) + (x * ou + y * ov) * diag * 0.5
            hit = _raycast(obj, origin, (center + (x * ou + y * ov) * diag * 0.35) - origin)
            if hit is None:
                continue
            loc, nrm, _ = hit
            if nrm.dot(d) < 0.25:
                continue
            if _occluded(loc, nrm, meshes, {part, *ignore_extra}):
                continue
            cands.append((loc, nrm))
    if not cands:
        return []
    # score: prefer outward-facing and surfaces that look toward the front (-Y)
    front = Vector((0, -1, 0))
    def score(c):
        s = c[1].dot(front) * 0.6 + c[1].z * 0.15
        if outward_hint is not None:
            s += c[1].dot(Vector(outward_hint)) * 0.8
        return s
    cands.sort(key=score, reverse=True)
    chosen = [cands[0]]
    while len(chosen) < count:
        best, best_d = None, -1
        for c in cands:
            dmin = min((c[0] - q[0]).length for q in chosen)
            if dmin < min_sep:
                continue
            val = dmin + score(c) * 0.4
            if val > best_d:
                best, best_d = c, val
        if best is None:
            break
        chosen.append(best)
    return chosen


def add_bolts_for_part(part, parent_name, count, mats, meshes, outward_hint=None,
                       min_sep=1.1, bolt_r=0.36, seam_axis=None, seam_r=None, name=None):
    parent = _obj(parent_name)
    pts = sample_plate_bolts(part, count, meshes, outward_hint, min_sep)
    bm = bmesh.new()
    for loc, nrm in pts:
        add_hex_bolt(bm, loc, nrm, r=bolt_r, h=bolt_r * 0.85, mat_idx=0)
    if seam_axis is not None:
        # dark panel-gap seam ring where the plate meets the limb
        add_seam_ring(bm, part, seam_axis, seam_r, mat_idx=1)
    node = name or f"bolts_{part}"
    _world_mesh(node, bm, parent, [mats["fastener"], mats["seam"]])
    # dismantle point: average bolt position, pushed out along average normal
    if pts:
        p = sum((q[0] for q in pts), Vector()) / len(pts)
        n = sum((q[1] for q in pts), Vector())
        n = n.normalized() if n.length > 1e-6 else Vector((0, -1, 0))
    else:
        p, _ = _bbox_center(_obj(part))
        n = Vector((0, -1, 0))
    _world_empty(f"dismantle_point_{part}", p + n * 0.45, parent, n)
    return len(pts)


def add_seam_ring(bm, part, axis_info, seam_r, mat_idx=1):
    """Dark thin ring around the limb axis at both ends of an armor plate (panel gap)."""
    obj = _obj(part)
    axis_obj, t_values = axis_info
    if t_values is None:
        return
    axis = _axis_z(axis_obj)
    origin = _wpos(axis_obj)
    x, y, z = _basis(axis)
    for t in t_values:
        c = origin + axis * t
        # measure local radius by casting outward from the axis against the plate
        rs = []
        for i in range(12):
            a = 2 * math.pi * i / 12
            d = x * math.cos(a) + y * math.sin(a)
            hit = _raycast(obj, c, d, 6.0)
            if hit is not None:
                rs.append(hit[2])
        if len(rs) < 6:
            continue
        rs.sort()
        r = rs[len(rs) // 2] + 0.05
        add_collar(bm, c, axis, r - 0.02, r + 0.07, 0.09, segs=14, mat_idx=mat_idx)


def _limb_radius(center, axis, names, fallback):
    meshes = [_obj(n) for n in names if n in bpy.data.objects]
    x, y, z = _basis(axis)
    rs = []
    for i in range(16):
        a = 2 * math.pi * i / 16
        d = x * math.cos(a) + y * math.sin(a)
        best = None
        for o in meshes:
            hit = _raycast(o, center, d, 8.0)
            if hit is not None and (best is None or hit[2] < best):
                best = hit[2]
        if best is not None:
            rs.append(best)
    if not rs:
        return fallback
    rs.sort()
    return rs[int(len(rs) * 0.6)]


HINGE_JOINTS = ("shoulder", "elbow", "hip", "knee")


def _lateral_axis(name):
    return (_obj(name).matrix_world.to_3x3() @ Vector((1, 0, 0))).normalized()


def _extent_along(center, direction, names, max_d=6.0):
    """Distance from center to the outermost surface along direction (ray from outside inward)."""
    best = None
    start = Vector(center) + Vector(direction) * max_d
    for n in names:
        if n not in bpy.data.objects:
            continue
        hit = _raycast(_obj(n), start, -Vector(direction), max_d * 2)
        if hit is not None:
            d = (hit[0] - Vector(center)).dot(Vector(direction))
            if best is None or d > best:
                best = d
    return best


def add_joint_hardware(joint, clamp_parent, axis, center, limb_names, mats,
                       connector_dir, hinge_axis=None, hinge_names=None):
    """Locking clamp hardware + cable/hydraulic connector bridging the joint."""
    parent = _obj(clamp_parent)
    bm = bmesh.new()
    kind = joint.rsplit("_", 1)[0]
    if kind in HINGE_JOINTS and hinge_axis is not None:
        # Exposed rotary drum: locking ring + radial clamp lugs on the outer drum face
        h = Vector(hinge_axis).normalized()
        names = hinge_names or limb_names
        ext = _extent_along(center, h, names)
        if ext is None or ext < 0.6:
            h = -h
            ext = _extent_along(center, h, names) or 1.3
        face = Vector(center) + h * ext
        drum_r = _limb_radius(Vector(center) + h * (ext - 0.25), h, names, 1.0)
        drum_r = max(0.75, min(drum_r, 1.6))
        # locking ring sitting proud of the drum face
        add_collar(bm, face + h * 0.10, h, drum_r * 0.50, drum_r * 0.80, 0.13, segs=12, mat_idx=0)
        # central locking bolt
        add_hex_bolt(bm, face + h * 0.05, h, r=drum_r * 0.34, h=0.30, washer=1.3, mat_idx=0)
        # 3 radial clamp lugs with bolts around the ring
        x, y, z = _basis(h)
        ref = Vector(connector_dir)
        a0 = math.atan2(ref.dot(y), ref.dot(x))
        for i in range(3):
            a = a0 + i * 2 * math.pi / 3
            d = x * math.cos(a) + y * math.sin(a)
            lc = face + d * (drum_r * 1.02) - h * 0.05
            add_box_tapered(bm, lc, (0.62, 0.50, 0.62), taper_top=(0.8, 0.8), mat_idx=0,
                            rot_euler=_rot_to(d, h))
            add_hex_bolt(bm, lc + d * 0.30, d, r=0.24, h=0.22, mat_idx=0)
        conn_base_r = drum_r + 0.35
        conn_axis = _axis_z(clamp_parent)
    else:
        # Axial joint (wrist, ankle, neck, waist): collar around the limb with two clamp lugs
        r = _limb_radius(center, axis, limb_names, 1.0)
        # probe a little above/below in case the joint centre sits in a gap
        for off in (0.45, -0.45, 0.9, -0.9):
            r2 = _limb_radius(Vector(center) + Vector(axis) * off, axis, limb_names, 0.0)
            r = max(r, r2)
        r = max(0.75, min(r, 2.3))
        x, y, z = _basis(axis)
        add_collar(bm, center, axis, r + 0.02, r + 0.30, 0.32, segs=14, mat_idx=0)
        add_collar(bm, center, axis, r + 0.26, r + 0.40, 0.11, segs=14, mat_idx=0)
        lug_dir = connector_dir - z * connector_dir.dot(z)
        if lug_dir.length < 1e-4:
            lug_dir = x
        lug_dir.normalize()
        side = z.cross(lug_dir).normalized()
        for sgn in (1, -1):
            lc = center + side * sgn * (r + 0.40)
            add_box_tapered(bm, lc, (0.62, 0.78, 0.95), taper_top=(0.85, 0.85), mat_idx=0,
                            rot_euler=_rot_to(side * sgn, z))
            add_hex_bolt(bm, lc + side * sgn * 0.40, side * sgn, r=0.28, h=0.24, mat_idx=0)
        conn_base_r = r + 0.25
        conn_axis = z
    _world_mesh(f"clamp_{joint}", bm, parent, [mats["fastener"]])

    # connector: hydraulic hose + cable looping across the joint, with chunky couplings
    bm2 = bmesh.new()
    z = Vector(conn_axis).normalized()
    cd = Vector(connector_dir) - z * Vector(connector_dir).dot(z)
    if cd.length < 1e-4:
        cd = _basis(z)[0]
    cd.normalize()
    side = z.cross(cd).normalized()
    span = 1.35 if kind in HINGE_JOINTS else 1.55
    for off, rad in ((0.0, 0.18), (0.46, 0.12)):
        base = cd * conn_base_r + side * off
        p0 = center - z * span + base * 0.95
        p3 = center + z * span + base * 0.95
        p1 = center - z * (span * 0.5) + base * 1.45
        p2 = center + z * (span * 0.5) + base * 1.45
        path = _bezier(p0, p1, p2, p3, n=6)
        add_tube_path(bm2, path, rad, segs=6, mat_idx=1)
        for end, nxt in ((path[0], path[1]), (path[-1], path[-2])):
            d = (end - nxt).normalized()
            add_cylinder_between(bm2, end - d * 0.05, end + d * 0.42, rad * 1.9, rad * 1.7, segs=6, mat_idx=0)
    _world_mesh(f"connector_{joint}", bm2, parent, [mats["fastener"], mats["hose"]])


def _rot_to(out_dir, along):
    """Euler that maps local +X to out_dir and local +Z to along (approx)."""
    xo = Vector(out_dir).normalized()
    zo = Vector(along).normalized()
    yo = zo.cross(xo).normalized()
    zo = xo.cross(yo).normalized()
    m = Matrix((xo, yo, zo)).transposed()
    e = m.to_euler('XYZ')
    return (e.x, e.y, e.z)


def add_core_lock(mats, meshes):
    """Lockable chest-core housing: heavy ring with 6 big bolts + dismantle point."""
    core = _obj("chest_core")
    torso = _obj("torso")
    # core faces roughly torso local -Y
    front = (torso.matrix_world.to_3x3() @ Vector((0, -1, 0))).normalized()
    up = _axis_z("torso")
    right = up.cross(front).normalized() * -1
    center, _ = _bbox_center(core)
    # find front face of the core bezel
    hit = _raycast(core, center + front * 6.0, -front)
    c = hit[0] if hit else center
    n = front
    bm = bmesh.new()
    x, y, z = _basis(n)
    # locking ring around the core housing
    add_collar(bm, c - n * 0.10, n, 1.52, 1.86, 0.16, segs=18, mat_idx=0)
    # 4 locking lugs with big bolts
    for i in range(6):
        a = math.radians(30 + i * 60)
        d = x * math.cos(a) + y * math.sin(a)
        p = c + d * 1.70 - n * 0.05
        add_box_tapered(bm, p - n * 0.05, (0.62, 0.62, 0.34), taper_top=(0.8, 0.8), mat_idx=0,
                        rot_euler=_rot_to(d, n))
        add_hex_bolt(bm, p + n * 0.12, n, r=0.34, h=0.30, mat_idx=0)
    _world_mesh("bolts_chest_core", bm, core, [mats["fastener"]])
    _world_empty("dismantle_point_chest_core", c + n * 0.6, core, n)


def add_dismantle_hardware(mats):
    bpy.context.view_layer.update()
    mats["fastener"] = make_pbr_mat("mat_fastener", (0.74, 0.72, 0.66), metallic=0.92, roughness=0.30)
    mats["seam"] = make_pbr_mat("mat_panel_seam", (0.025, 0.028, 0.032), metallic=0.5, roughness=0.7)
    mats["hose"] = make_pbr_mat("mat_connector_hose", (0.06, 0.06, 0.065), metallic=0.2, roughness=0.75)
    meshes = _all_meshes()
    stats = {}

    # ---- bolts on armor plates (parented to the plate they hold) ----
    plates = [
        # part, count, outward hint, seam (axis object, t offsets along its local Z)
        ("shoulder_armor_L", 5, (1, 0, 0.3), None),
        ("shoulder_armor_R", 5, (-1, 0, 0.3), None),
        ("upper_arm_armor_L", 4, (1, -0.4, 0), ("upper_arm_L", None)),
        ("upper_arm_armor_R", 4, (-1, -0.4, 0), ("upper_arm_R", None)),
        ("forearm_armor_L", 4, (0.6, -0.6, 0), ("forearm_L", None)),
        ("forearm_armor_R", 4, (-0.6, -0.6, 0), ("forearm_R", None)),
        ("thigh_armor_L", 4, (1, -0.5, 0), ("thigh_L", (0.9, 6.7))),
        ("thigh_armor_R", 4, (-1, -0.5, 0), ("thigh_R", (0.9, 6.7))),
        ("shin_armor_L", 4, (0.6, -0.8, 0), ("shin_L", (1.1, 6.8))),
        ("shin_armor_R", 4, (-0.6, -0.8, 0), ("shin_R", (1.1, 6.8))),
        ("knee_armor_L", 3, (0, -1, 0), None),
        ("knee_armor_R", 3, (0, -1, 0), None),
        ("torso_armor_chest_L", 4, (0.3, -1, 0), None),
        ("torso_armor_chest_R", 4, (-0.3, -1, 0), None),
        ("torso_armor_collar", 4, (0, 0.6, 0.6), None),
        ("torso_armor_back_fins", 4, (0, 1, 0), None),
        ("pelvis_armor_front", 4, (0, -1, 0), None),
        ("pelvis_armor_rear", 3, (0, 1, 0), None),
        ("cannon_emitter_L", 4, (0.5, -0.7, 0), None),
        ("cannon_emitter_R", 4, (-0.5, -0.7, 0), None),
        ("head", 3, (0, -0.6, 0.6), None),
        ("foot_L", 3, (0, -0.6, 0.6), None),
        ("foot_R", 3, (-0.2, -0.6, 0.6), None),
        ("hand_L", 2, (0, -1, 0), None),
        ("hand_R", 2, (0, -1, 0), None),
    ]
    for part, count, hint, seam in plates:
        n = add_bolts_for_part(part, part, count, mats, meshes, outward_hint=hint,
                               min_sep=0.95 if count <= 3 else 1.15,
                               seam_axis=seam)
        stats[part] = n

    add_core_lock(mats, meshes)

    # ---- joints: clamp + connector ----
    joints = []
    for s, sgn in (("L", 1), ("R", -1)):
        joints.append((f"shoulder_{s}", f"upper_arm_{s}", _axis_z(f"upper_arm_{s}"), _wpos(f"upper_arm_{s}"),
                       [f"shoulder_{s}", f"upper_arm_{s}", f"shoulder_armor_{s}"], Vector((sgn * 0.3, 1, 0)),
                       _lateral_axis(f"shoulder_{s}") * sgn, [f"shoulder_{s}", f"upper_arm_{s}"]))
        joints.append((f"elbow_{s}", f"forearm_{s}", _axis_z(f"forearm_{s}"), _wpos(f"forearm_{s}"),
                       [f"upper_arm_{s}", f"forearm_{s}"], Vector((sgn * 1, 0.6, 0)),
                       _lateral_axis(f"upper_arm_{s}") * sgn, [f"upper_arm_{s}", f"forearm_{s}"]))
        joints.append((f"wrist_{s}", f"hand_{s}", _axis_z(f"forearm_{s}"), _wpos(f"hand_{s}"),
                       [f"forearm_{s}", f"hand_{s}", f"forearm_armor_{s}"], Vector((sgn * 1, 0.3, 0)), None, None))
        joints.append((f"hip_{s}", f"thigh_{s}", _axis_z(f"thigh_{s}"), _wpos(f"thigh_{s}"),
                       [f"thigh_{s}", "pelvis", f"thigh_armor_{s}"], Vector((sgn * 1, 0.4, 0)),
                       _lateral_axis("pelvis") * sgn, ["pelvis", f"thigh_{s}"]))
        joints.append((f"knee_{s}", f"shin_{s}", _axis_z(f"shin_{s}"), _wpos(f"shin_{s}"),
                       [f"thigh_{s}", f"shin_{s}"], Vector((sgn * 0.8, 1, 0)),
                       _lateral_axis(f"thigh_{s}") * sgn, [f"thigh_{s}", f"shin_{s}"]))
        joints.append((f"ankle_{s}", f"foot_{s}", _axis_z(f"shin_{s}"),
                       _wpos(f"foot_{s}") + Vector((0, 0, 1.55)),
                       [f"shin_{s}", f"foot_{s}", f"shin_armor_{s}"], Vector((sgn * 0.5, 1, 0)), None, None))
    joints.append(("neck", "head", _axis_z("neck"), _wpos("head"), ["neck", "head"], Vector((0, 1, 0)), None, None))
    joints.append(("waist", "torso", _axis_z("torso"), _wpos("torso"), ["pelvis", "torso"], Vector((0, 1, 0)), None, None))

    for joint, parent, axis, center, limbs, cdir, hinge, hnames in joints:
        add_joint_hardware(joint, parent, axis, center, limbs, mats, cdir, hinge, hnames)

    # dismantle points for structural limb parts (at their joint / origin, pushed outward)
    limb_points = {
        "pelvis": (0, -1, 0), "torso": (0, -1, -0.2), "neck": (0, -1, 0),
        "shoulder_L": (1, 0, 0), "shoulder_R": (-1, 0, 0),
        "upper_arm_L": (1, -0.3, 0), "upper_arm_R": (-1, -0.3, 0),
        "forearm_L": (0.5, -1, 0), "forearm_R": (-0.5, -1, 0),
        "hand_L": (0, -1, 0), "hand_R": (0, -1, 0),
        "thigh_L": (1, -0.5, 0), "thigh_R": (-1, -0.5, 0),
        "shin_L": (0.5, -1, 0), "shin_R": (-0.5, -1, 0),
        "foot_L": (0, -1, 0.3), "foot_R": (0, -1, 0.3),
    }
    for part, hint in limb_points.items():
        if f"dismantle_point_{part}" in _NEW_NODES:
            continue
        obj = _obj(part)
        h = Vector(hint).normalized()
        c, diag = _bbox_center(obj)
        hit = _raycast(obj, c + h * (diag + 2.0), -h)
        p = hit[0] if hit else c
        n = hit[1] if hit else h
        _world_empty(f"dismantle_point_{part}", p + n * 0.5, obj, n)

    print("DISMANTLE_STATS:", stats)
    print("DISMANTLE_NEW_NODES:", len(_NEW_NODES))
    return list(_NEW_NODES)


def main():
    clear_scene()
    mats = create_materials()

    root = create_empty("titan_root", location=(0, 0, 0))
    pelvis = build_pelvis(root, mats)
    torso = build_torso(pelvis, mats)
    build_neck_and_head(torso, mats)
    build_right_arm_cannon(torso, mats)
    build_left_arm_blade(torso, mats)

    build_leg_ik(pelvis, "L", (2.55, -0.35, -0.35), (4.8, -4.3), 18.0, (0.35, -1.0, 0.15), mats)
    build_leg_ik(pelvis, "R", (-2.55, 0.35, -0.35), (-5.2, 4.0), -28.0, (-0.45, -1.0, 0.15), mats)

    total_tris, min_z, max_z, head_max_z, nodes = apply_all_modifiers_and_measure()

    # Dismantling hardware (bolts, clamps, connectors, seams, locators)
    new_nodes = add_dismantle_hardware(mats)
    total_tris, min_z, max_z, head_max_z, nodes = apply_all_modifiers_and_measure()
    print("NEW_NODES:", ", ".join(sorted(new_nodes)))

    if abs(min_z) > 0.005:
        root.location.z -= min_z
        bpy.context.view_layer.update()
        max_z -= min_z
        head_max_z -= min_z
        min_z = 0.0

    export_glb(GLB_PATH)
    glb_size = os.path.getsize(GLB_PATH)

    print("=== TITAN BUILD SUMMARY ===")
    print(f"Total triangles: {total_tris}")
    print(f"Height (total to raised fingertips): {max_z:.2f} m (min_z={min_z:.3f} m)")
    print(f"Height (to head crest): {head_max_z:.2f} m")
    print(f"GLB path: {GLB_PATH} ({glb_size / (1024*1024):.2f} MB, {glb_size} bytes)")
    print(f"Node count: {len(nodes)}")
    print("Nodes:", ", ".join(nodes))

    setup_render_studio_and_render(max_z, head_max_z)
    print("Renders complete.")


if __name__ == "__main__":
    main()
