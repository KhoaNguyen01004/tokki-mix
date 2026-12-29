"""Khối dựng hình dùng chung: mọi vật thể là một lưới duy nhất, màu nằm ở đỉnh, 2 vật liệu (mờ, bóng)."""
import bpy, bmesh, math, random
from mathutils import Vector, Matrix, Euler, noise

def lin(h, k=1):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return [min(1, k * (((x + .055) / 1.055) ** 2.4 if x > .04045 else x / 12.92)) for x in c] + [1]

def mix(a, b, t): return [p + (q - p) * t for p, q in zip(a, b)]
def smooth(a, b, x): t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t)

def materials():
    out = []
    for name, rough, coat in (("matte", .62, 0), ("gloss", .28, .35)):
        m = bpy.data.materials.get(name)
        if not m:
            m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree
            p = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
            col = nt.nodes.new("ShaderNodeVertexColor"); col.layer_name = "Col"
            nt.links.new(col.outputs[0], p.inputs["Base Color"])
            p.inputs["Roughness"].default_value = rough; p.inputs["Coat Weight"].default_value = coat
            p.inputs["Coat Roughness"].default_value = .15
        out.append(m)
    return out

class Part:
    """Gom nhiều khối con thành một lưới."""
    def __init__(self): self.bm = bmesh.new(); self.col = self.bm.loops.layers.float_color.new("Col")
    def add(self, bm, color, loc=(0, 0, 0), rot=(0, 0, 0), scale=1, gloss=False, sharp=.95):
        """color: mã hex, hoặc hàm (tọa độ gốc) -> màu để tô chuyển sắc."""
        s = (scale,) * 3 if isinstance(scale, (int, float)) else scale
        M = Matrix.Translation(loc) @ (rot if isinstance(rot, Matrix) else Euler(rot).to_matrix().to_4x4()) @ Matrix.Diagonal((*s, 1))
        fix = None if callable(color) else lin(color); new = {}
        bm.normal_update()
        for v in bm.verts: new[v] = self.bm.verts.new(M @ v.co)
        for f in bm.faces:
            try: g = self.bm.faces.new([new[v] for v in f.verts])
            except ValueError: continue
            g.smooth, g.material_index = True, int(gloss)
            for lo, src in zip(g.loops, f.verts): lo[self.col] = fix or color(src.co)
        for e in bm.edges:
            if len(e.link_faces) == 2 and e.calc_face_angle(0) > sharp:
                g = self.bm.edges.get((new[e.verts[0]], new[e.verts[1]]))
                if g: g.smooth = False
        bm.free(); return self
    def obj(self, name, pivot=(0, 0, 0), parent=None):
        for v in self.bm.verts: v.co -= Vector(pivot)
        me = bpy.data.meshes.new(name); self.bm.to_mesh(me); self.bm.free()
        for m in materials(): me.materials.append(m)
        me.color_attributes.active_color = me.color_attributes["Col"]; me.color_attributes.render_color_index = 0
        o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
        if parent:
            o.parent = parent; o.location = Vector(pivot) - Vector(parent["pivot"])
        else: o.location = pivot
        o["pivot"] = tuple(pivot); return o

# ---- khối cơ bản -> bmesh
def ball(r=(1, 1, 1), seg=16, rings=None, bump=0, rnd=None):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=rings or max(4, seg // 2), radius=1)
    off = Vector([rnd.uniform(0, 50) for _ in range(3)]) if rnd else Vector()
    r = (r,) * 3 if isinstance(r, (int, float)) else r
    for v in bm.verts:
        k = 1 + bump * noise.noise(v.co * 1.7 + off) if bump else 1
        v.co = Vector([a * b * k for a, b in zip(v.co, r)])
    return bm

def block(x, y, z, bev=.05, seg=3):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = Vector((v.co.x * x, v.co.y * y, v.co.z * z))
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bev, segments=seg, affect="EDGES", profile=.5); return bm

def disc(r, h, bev=.02, seg=28, r2=None):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r2 or r, depth=h)
    if bev:
        ed = [e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-5]
        bmesh.ops.bevel(bm, geom=ed, offset=bev, segments=3, affect="EDGES", profile=.5)
    return bm

def sheet(w, d, rnd, amp=.05, th=.03, n=7, soft=.35):
    bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=n, y_segments=n, size=.5)
    a, b, c = (rnd.uniform(0, 6.3) for _ in range(3))
    for v in bm.verts:
        x, y = v.co.x * 2, v.co.y * 2; k = 1 - soft * x * x * y * y
        v.co = Vector((x * k * w / 2, y * k * d / 2, amp * (math.sin(3.2 * x + a) + .7 * math.sin(2.6 * y + b) + .4 * math.sin(4 * (x + y) + c))))
    r = bmesh.ops.extrude_face_region(bm, geom=bm.faces[:])
    for v in r["geom"]:
        if isinstance(v, bmesh.types.BMVert): v.co.z += th
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); return bm

def tube(pts, r, seg=8, steps=0, ends=True):
    """Ống tròn hai đầu theo đường cong Catmull-Rom. r là số hoặc hàm t -> bán kính."""
    P = [Vector(p) for p in pts]
    if steps:
        Q = [2 * P[0] - P[1], *P, 2 * P[-1] - P[-2]]; S = []
        for i in range(1, len(Q) - 2):
            for k in range(steps):
                t = k / steps; a, b, c, d = Q[i - 1:i + 3]
                S.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
        P = S + [P[-1]]
    R = r if callable(r) else lambda t: r
    bm = bmesh.new(); rings = []; n = len(P); up = Vector((0, 0, 1))
    def ring(c, tan, rad):
        s = tan.cross(up); s = s.normalized() if s.length > 1e-4 else Vector((1, 0, 0)); u = s.cross(tan).normalized()
        rings.append([bm.verts.new(c + rad * (math.cos(6.28318 * j / seg) * s + math.sin(6.28318 * j / seg) * u)) for j in range(seg)])
    T = [(P[min(i + 1, n - 1)] - P[max(i - 1, 0)]).normalized() for i in range(n)]
    if ends:
        for a in (80, 50, 22): ring(P[0] - T[0] * R(0) * math.sin(math.radians(a)), T[0], R(0) * math.cos(math.radians(a)))
    for i in range(n): ring(P[i], T[i], R(i / (n - 1)))
    if ends:
        for a in (22, 50, 80): ring(P[-1] + T[-1] * R(1) * math.sin(math.radians(a)), T[-1], R(1) * math.cos(math.radians(a)))
    for a, b in zip(rings, rings[1:]):
        for j in range(seg): bm.faces.new((a[j], a[(j + 1) % seg], b[(j + 1) % seg], b[j]))
    bm.faces.new(rings[0]); bm.faces.new(rings[-1][::-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); return bm

def ringt(R, r, seg=16, sub=7):
    bm = bmesh.new(); V = [[bm.verts.new(((R + r * math.cos(b)) * math.cos(a), (R + r * math.cos(b)) * math.sin(a), r * math.sin(b))) for b in [6.28318 * j / sub for j in range(sub)]] for a in [6.28318 * i / seg for i in range(seg)]]
    for i in range(seg):
        for j in range(sub): bm.faces.new((V[i][j], V[(i + 1) % seg][j], V[(i + 1) % seg][(j + 1) % sub], V[i][(j + 1) % sub]))
    return bm

def lathe(profile, seg=40, sx=1, sy=1):
    bm = bmesh.new(); V = [[bm.verts.new((r * sx * math.cos(6.28318 * i / seg), r * sy * math.sin(6.28318 * i / seg), z)) for i in range(seg)] for r, z in profile]
    for a, b in zip(V, V[1:]):
        for i in range(seg): bm.faces.new((a[i], a[(i + 1) % seg], b[(i + 1) % seg], b[i]))
    for r in (V[0][::-1], V[-1]): bm.faces.new(r)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); return bm

def rounded(poly, h, inset=0, r=.2, wall=0, floor=.08, seg=6, lip=.03):
    """Khối đùn từ đa giác, bo góc đứng; wall > 0 thì khoét lòng thành khay."""
    bm = bmesh.new(); bm.faces.new([bm.verts.new((*p, 0)) for p in poly])
    if inset:
        bmesh.ops.inset_region(bm, faces=bm.faces[:], thickness=inset, use_even_offset=True)
        big = max(bm.faces, key=lambda f: f.calc_area()); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f is not big], context="FACES")
    bmesh.ops.bevel(bm, geom=bm.verts[:], offset=r, segments=seg, affect="VERTICES", profile=.5)
    def up(faces, dz):
        g = bmesh.ops.extrude_face_region(bm, geom=faces)["geom"]
        for v in g:
            if isinstance(v, bmesh.types.BMVert): v.co.z += dz
        return [f for f in g if isinstance(f, bmesh.types.BMFace)]
    top = up(bm.faces[:], h); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    if wall:
        bmesh.ops.inset_region(bm, faces=top, thickness=wall, use_even_offset=True); top = up(top, floor - h)
        # extrude giữ mặt cũ ở miệng khay: xóa
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if len(f.verts) > 4 and f not in top and abs(f.calc_center_median().z - h) < 1e-4], context="FACES_ONLY")
    if lip:
        ed = [e for e in bm.edges if len(e.link_faces) == 2 and all(abs(v.co.z - h) < 1e-4 for v in e.verts) and e.calc_face_angle(0) > .6]
        bmesh.ops.bevel(bm, geom=ed, offset=lip, segments=3, affect="EDGES", profile=.5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); return bm

def rect(w, d): return [(-w / 2, -d / 2), (w / 2, -d / 2), (w / 2, d / 2), (-w / 2, d / 2)]

def bunny(p, loc, rot, k=1):
    """Biểu tượng mặt thỏ trắng nổi, dùng trên hộp và tạp dề. Mặt hướng +Z trong hệ của nó."""
    M = Matrix.Translation(loc) @ Euler(rot).to_matrix().to_4x4() @ Matrix.Scale(k, 4)
    def a(bm, c, l, r=0, gloss=False):
        bmesh.ops.transform(bm, matrix=M @ Matrix.Translation(l) @ Matrix.Rotation(r, 4, "Z"), verts=bm.verts); p.add(bm, c, gloss=gloss)
    for s in (-1, 1):
        a(ball((.19, .44, .1), 18), "#fffaf6", (s * .25, .6, 0), -s * .16); a(ball((.09, .27, .06), 14), "#ffb3b3", (s * .255, .6, .07), -s * .16)
        a(ball((.055, .075, .05), 12), "#5b2a24", (s * .23, .03, .1)); a(ball((.1, .06, .03), 12), "#ffa9a9", (s * .38, -.13, .085))
    a(ball((.6, .48, .13), 28), "#fffaf6", (0, 0, 0)); a(ball((.045, .032, .03), 10), "#5b2a24", (0, -.08, .125))

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def stage(px_w, px_h, exposure=0):
    """Ánh sáng phòng chụp mềm, nền trong suốt."""
    s = bpy.context.scene; r = s.render
    r.engine = "BLENDER_EEVEE"; r.film_transparent = True; s.eevee.taa_render_samples = 48
    r.resolution_x, r.resolution_y = px_w, px_h
    for vt in ("Khronos PBR Neutral", "Standard"):
        try: s.view_settings.view_transform = vt; break
        except TypeError: pass
    s.view_settings.exposure = exposure
    w = bpy.data.worlds.new("w"); s.world = w; w.use_nodes = True
    bg = next(n for n in w.node_tree.nodes if n.type == "BACKGROUND"); bg.inputs[0].default_value = lin("#fff3f2"); bg.inputs[1].default_value = .95
    for loc, e, size, col in (((-5, -6, 9), 1000, 6, "#fffaf5"), ((7, -3, 5), 320, 5, "#ffe6e6"), ((1, 8, 6), 420, 5, "#ffffff")):
        L = bpy.data.lights.new("a", "AREA"); L.energy, L.size, L.color = e, size, lin(col)[:3]
        o = bpy.data.objects.new("a", L); s.collection.objects.link(o); o.location = loc
        o.rotation_euler = (-Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    c = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); s.collection.objects.link(c); s.camera = c; c.data.lens = 60
    return s

def aim(target, elev, azim, dist):
    c = bpy.context.scene.camera; e, a = math.radians(elev), math.radians(azim); t = Vector(target)
    c.location = t + dist * Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)))
    c.rotation_euler = (t - c.location).to_track_quat("-Z", "Y").to_euler()

def shoot(path):
    bpy.context.scene.render.filepath = path; bpy.ops.render.render(write_still=True); print("DONE", path)
