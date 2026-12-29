"""Tokki 3D dựng theo bảng nhận diện: đầu to bầu, tai dài, mũ bếp chữ K, tạp dề đỏ, khăn cổ."""
from lib3d import *
from mathutils.bvhtree import BVHTree

WHITE, BROWN, RED = "#fffaf6", "#5b2a24", "#e5484d"

def deg(*a): return tuple(math.radians(x) for x in a)
HOLD, CARRY, CALL = (-35, 85), (-30, 60), (-62, 34)  # góc tay khi giơ đạo cụ, khi bưng đồ

def fused(balls, voxel=.045):
    """Hòa các khối cầu thành một khối mềm (mũ bếp)."""
    mb = bpy.data.metaballs.new("mb"); mb.resolution = voxel; mb.threshold = .3
    for loc, r in balls: e = mb.elements.new(); e.co, e.radius = loc, r * 1.32
    o = bpy.data.objects.new("mb", mb); bpy.context.collection.objects.link(o)
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(o); bm = bmesh.new(); bm.from_mesh(me); return bm

def head_shape():
    bm = ball(1, 72, 48)
    for v in bm.verts:
        x, y, z = v.co
        w = 1.16 * (1 + .07 * smooth(.35, -.55, z))  # má phính
        v.co = Vector((x * w, y * .93, z * (.88 if z > 0 else .80)))
    return bm

def build():
    HEAD, C = Vector((0, 0, 1.18)), Vector((0, 0, 2.02))  # khớp cổ, tâm đầu
    root = bpy.data.objects.new("root", None); bpy.context.collection.objects.link(root); root["pivot"] = (0, 0, 0)
    P = {"root": root}

    # thân + tạp dề
    p = Part()
    p.add(lathe([(.02, .34), (.44, .36), (.56, .5), (.56, .74), (.46, 1.05), (.34, 1.24), (.02, 1.26)], sy=.86), WHITE)
    p.add(lathe([(.60, .40), (.66, .39), (.70, .42), (.68, .5), (.61, .78), (.49, 1.06), (.40, 1.2), (.34, 1.24), (.3, 1.24), (.3, .6)], sy=.9), RED)
    bunny(p, (0, -.575, .74), (math.radians(76), 0, 0), .24)
    p.add(ball((.17, .15, .16), 20), WHITE, (0, .62, .56))
    for a, l in ((.75, 1), (-.75, 1)):  # hai đuôi khăn
        p.add(sheet(.24, .36, random.Random(3), .012, .05, 8, .55), "#d93a41", (a * .24, -.47, 1.03), (math.radians(68), 0, a * .8))
    p.add(ringt(.385, .085, 40, 12), "#d93a41", (0, -.02, 1.2), scale=(1.02, .95, 1)); p.add(ball((.115, .09, .1), 20), "#d93a41", (0, -.43, 1.17))
    P["body"] = p.obj("body", (0, 0, .4), root)

    # đầu: má hồng tô chuyển sắc
    base, pink = lin(WHITE), lin("#ff9d9d")
    def skin(v):
        t = 0
        if v.y < 0:
            for s in (-1, 1): t = max(t, 1 - smooth(.10, .30, math.hypot((v.x - s * .70) / 1.15, v.z + .20)))
        return mix(base, pink, .8 * t)
    p = Part(); hb = head_shape(); tree = BVHTree.FromBMesh(hb); p.add(hb, skin, C)
    P["head"] = head = p.obj("head", HEAD, P["body"])

    def face(x, z, off=0):
        hit = tree.ray_cast(Vector((x, -5, z)), Vector((0, 1, 0))); return hit[0] + hit[1] * off + C
    def decal(cx, cz, rx, rz, dome=.03, lift=.006, half=False, n=22, shape=None):
        """Hình bầu dục ôm sát mặt, hơi phồng."""
        bm = bmesh.new(); c = bm.verts.new(face(cx, cz, dome + lift)); prev = None
        for i in range(1, 7):
            k = i / 6
            ring = []
            for j in range(n):
                a = 6.28318 * j / n; s = math.sin(a); s = s * .18 if half and s > 0 else s; f = shape(a) if shape else 1
                ring.append(bm.verts.new(face(cx + rx * k * f * math.cos(a), cz + rz * k * f * s, dome * math.sqrt(max(0, 1 - k ** 3)) + lift - (.02 if i == 6 else 0))))
            for j in range(n):
                if prev: bm.faces.new((prev[j], prev[(j + 1) % n], ring[(j + 1) % n], ring[j]))
                else: bm.faces.new((c, ring[(j + 1) % n], ring[j]))
            prev = ring
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        if sum((f.normal.y for f in bm.faces)) > 0: bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
        return bm
    def line(pts, r=.026, off=.012): return tube([face(x, z, off) for x, z in pts], r, 8, 6)

    for s, n in ((-1, "L"), (1, "R")):
        cx, cz = s * .44, -.05
        p = Part().add(decal(cx, cz, .12, .172, .05), "#43201c", gloss=True)
        p.add(ball((.038, .02, .045), 14), "#ffffff", face(cx - .035, cz + .07, .055), gloss=True); p.add(ball((.018, .012, .02), 10), "#ffffff", face(cx + .04, cz - .06, .05), gloss=True)
        P["eye" + n] = p.obj("eye" + n, face(cx, cz), head)
        for nm, sg in (("happy", 1), ("sleep", -1)):
            p = Part().add(line([(cx - .14, cz - .05 * sg), (cx - .08, cz + .03 * sg), (cx, cz + .06 * sg), (cx + .08, cz + .03 * sg), (cx + .14, cz - .05 * sg)], .03), BROWN)
            P[nm + n] = p.obj(nm + n, face(cx, cz), head)
        p = Part().add(tube([face(x, z, .012) for x, z in ((cx + s * .12, cz + .11), (cx + s * .02, cz + .055), (cx - s * .1, cz), (cx + s * .02, cz - .055), (cx + s * .12, cz - .11))], .03, 8), BROWN)
        P["squint" + n] = p.obj("squint" + n, face(cx, cz), head)  # > <
        star = lambda a: .56 + .44 * abs(((a - math.pi / 2) / 6.28318 * 5 + .5) % 1 - .5) * 2
        p = Part().add(decal(cx, cz, .2, .2, .035, n=50, shape=lambda a: 1.5 - star(a)), "#ffb52e", gloss=True); P["star" + n] = p.obj("star" + n, face(cx, cz), head)
        def hr(a): q = math.sin(a); return (2 - 2 * q + q * math.sqrt(abs(math.cos(a))) / (q + 1.4)) / 2.9
        p = Part().add(decal(cx, cz + .1, .2, .2, .035, n=44, shape=hr), "#f0454d", gloss=True); P["heart" + n] = p.obj("heart" + n, face(cx, cz), head)
        p = Part().add(line([(cx + .018 * t * math.cos(1.05 * t), cz + .018 * t * math.sin(1.05 * t)) for t in range(1, 10)], .02), BROWN); P["dizzy" + n] = p.obj("dizzy" + n, face(cx, cz), head)
        p = Part().add(line([(cx - .1, cz + .29), (cx, cz + .315), (cx + .1, cz + .29)], .024), BROWN); P["brow" + n] = p.obj("brow" + n, face(cx, cz + .3), head)
        p = Part().add(ball((.05, .03, .075), 14), "#7cc8f2", face(cx + s * .05, cz - .24, .03), gloss=True); P["tear" + n] = p.obj("tear" + n, face(cx + s * .05, cz - .24, .03), head)
    p = Part()
    for s in (-1, 1): p.add(line([(0, -.13), (s * .035, -.175), (s * .09, -.18), (s * .135, -.13)], .022), BROWN)
    p.add(ball((.05, .03, .034), 14), BROWN, face(0, -.115, .01)); P["lip"] = p.obj("lip", face(0, -.13), head)
    p = Part().add(decal(0, -.19, .125, .235, .012, .004, True), "#a5323a"); p.add(decal(0, -.325, .08, .085, .022, .008), "#ff8d92")
    P["mouth"] = p.obj("mouth", face(0, -.18), head)
    p = Part().add(decal(0, -.18, .2, .34, .014, .004, True), "#a5323a"); p.add(decal(0, -.395, .125, .1, .026, .008), "#ff8d92"); p.add(block(.2, .02, .045, .008, 2), "#fffaf6", face(0, -.195, .02))
    P["laugh"] = p.obj("laugh", face(0, -.18), head)
    p = Part().add(decal(0, -.24, .075, .1, .012, .004), "#a5323a"); P["oh"] = p.obj("oh", face(0, -.24), head)
    p = Part().add(line([(-.1, -.27), (-.05, -.225), (0, -.21), (.05, -.225), (.1, -.27)], .024), BROWN); P["pout"] = p.obj("pout", face(0, -.24), head)

    # tai: lòng tai hồng chuyển sắc
    ear_in = lin("#ffb1b0")
    for s, n, tilt, L in ((-1, "L", 26, 1.04), (1, "R", 44, .98)):
        bm = ball(1, 36, 28)
        for v in bm.verts:
            x, y, z = v.co; t = (z + 1) / 2
            w = .24 + .17 * smooth(0, .5, t)  # thon ở gốc, tròn ở chóp
            v.co = Vector((x * w, y * (.16 if y > 0 else .12), (z + .88) * .72 * L))
        def tint(v, L=L): return mix(base, ear_in, (1 - smooth(.6, .95, math.hypot(v.x / .27, (v.z - .74 * L) / .54))) * smooth(.0, -.05, v.y))
        q = Vector((s * .56, .05, 2.02 + .62)); p = Part().add(bm, tint, q, (math.radians(-4), math.radians(s * tilt), math.radians(-s * 6)))
        P["ear" + n] = p.obj("ear" + n, q, head)

    # mũ bếp
    p = Part(); H = Vector((.1, -.06, 2.02 + .80))
    p.add(lathe([(.02, 0), (.30, 0), (.325, .02), (.33, .06), (.315, .2), (.34, .34), (.02, .36)], 44), "#fffdfb")
    p.add(fused([((-.31, 0, .46), .24), ((.31, 0, .46), .24), ((-.13, -.19, .48), .23), ((.15, -.19, .48), .23), ((0, .2, .46), .25), ((-.11, .02, .68), .25), ((.15, .02, .66), .24)]), "#fffdfb")
    for a, b in (((-.075, .06), (-.075, .27)), ((-.06, .165), (.075, .27)), ((-.055, .175), (.08, .06))):
        p.add(tube([(a[0], -.335 + .02 * abs(a[0]), a[1]), (b[0], -.34 + .04 * abs(b[0]), b[1])], .029, 10), RED)
    bmesh.ops.transform(p.bm, matrix=Matrix.Translation(H) @ Euler((math.radians(-6), math.radians(9), 0)).to_matrix().to_4x4() @ Matrix.Scale(1.08, 4), verts=p.bm.verts)
    P["hat"] = p.obj("hat", H, head)

    # tay chân ngắn mũm mĩm
    for s, n in ((-1, "L"), (1, "R")):
        q = Vector((s * .40, -.02, 1.04)); p = Part()
        p.add(tube([q, q + Vector((s * .2, -.06, -.19)), q + Vector((s * .34, -.14, -.42))], lambda t: .125 + .035 * t, 18, 5), WHITE); p.add(ball((.185, .175, .18), 24), WHITE, q + Vector((s * .37, -.16, -.47)))
        P["arm" + n] = p.obj("arm" + n, q, P["body"])
        q = Vector((s * .25, 0, .46)); p = Part()
        p.add(tube([q, q + Vector((s * .02, -.01, -.24))], .185, 18, 4), WHITE); p.add(ball((.215, .29, .165), 26), WHITE, q + Vector((s * .03, -.09, -.31)))
        P["leg" + n] = p.obj("leg" + n, q, root)

    # đạo cụ theo nhân vật, gắn vào bàn tay
    def prop(name, arm, fn, hold=None):
        """Dựng đạo cụ theo tư thế thật, rồi xoay ngược để khớp khi tay giơ lên."""
        side = 1 if arm[-1] == "L" else -1; hold = hold or HOLD
        hand = Vector(P[arm]["pivot"]) + Vector(((-1 if arm[-1] == "L" else 1) * .37, -.16, -.47)); p = Part(); fn(p, hand)
        inv = Euler(deg(hold[0], side * hold[1], 0)).to_matrix().inverted().to_4x4()
        bmesh.ops.transform(p.bm, matrix=Matrix.Translation(hand) @ inv @ Matrix.Translation(-hand), verts=p.bm.verts); P[name] = p.obj(name, hand, P[arm])
    steel = "#b9a9a6"
    def tilted(p, h, side, fn):
        """Dựng thẳng đứng rồi nghiêng ra ngoài, đưa ra trước để không lọt vào đầu."""
        q = Part(); fn(q); M = Matrix.Translation(h + Vector((side * .06, -.12, 0))) @ Euler(deg(10, side * 34, 0)).to_matrix().to_4x4() @ Matrix.Scale(1.25, 4)
        bmesh.ops.transform(q.bm, matrix=M, verts=q.bm.verts); me = bpy.data.meshes.new("t"); q.bm.to_mesh(me); p.bm.from_mesh(me)
    def fork(p, h):
        def f(q):
            q.add(tube([(0, 0, -.16), (0, 0, .34)], .042, 10), steel, gloss=True); q.add(ball((.14, .05, .13), 18), steel, (0, 0, .42), gloss=True)
            for d in (-.1, 0, .1): q.add(tube([(d, 0, .44), (d, 0, .66)], .036, 10), steel, gloss=True)
        tilted(p, h, -1, f)
    def spoon(p, h):
        def f(q): q.add(tube([(0, 0, -.16), (0, 0, .34)], .042, 10), steel, gloss=True); q.add(ball((.17, .07, .22), 22), steel, (0, 0, .54), gloss=True)
        tilted(p, h, 1, f)
    def heart(p, h):
        bm = ball(1, 64, 32); bmesh.ops.rotate(bm, matrix=Matrix.Rotation(math.pi / 2, 3, "X"), verts=bm.verts)  # cực hướng trước sau
        for v in bm.verts:
            x, y, z = v.co; t = math.atan2(z, x); r = 2 - 2 * math.sin(t) + math.sin(t) * math.sqrt(abs(math.cos(t))) / (math.sin(t) + 1.4); k = math.hypot(x, z)
            v.co = Vector((k * r * math.cos(t) * .2, y * .2, k * r * math.sin(t) * .2 + .34))
        p.add(bm, "#f0454d", h + Vector((.1, -.36, .1)), deg(0, 12, 8), gloss=True)
    def carrot(p, h):
        p.add(lathe([(.01, -.34), (.05, -.31), (.11, -.12), (.16, .1), (.15, .2), (.08, .25), (.01, .26)], 24), "#ff8a2b", h + Vector((0, -.12, .12)), (.3, .5, 0))
        for a in (-.5, 0, .5): p.add(tube([(0, 0, 0), (a * .1, 0, .13), (a * .32, 0, .24)], lambda t: .045 * (1 - .4 * t), 10, 4), "#6fae3f", h + Vector((.13, -.16, .34)), (.3, .5, 0))
    def chili(p, h):
        p.add(tube([(0, 0, .3), (.02, 0, .1), (-.02, 0, -.12), (-.14, 0, -.32)], lambda t: .11 * (1 - t) ** .55 + .012, 16, 6), "#e5282d", h + Vector((0, -.12, .16)), (0, .3, 0), gloss=True); p.add(tube([(0, 0, 0), (.02, 0, .08), (.07, 0, .14)], .032, 10, 4), "#5d9a35", h + Vector((.09, -.12, .46)), (0, .3, 0))
    prop("p_fork", "armL", fork); prop("p_spoon", "armR", spoon); prop("p_heart", "armR", heart); prop("p_carrot", "armR", carrot); prop("p_chili", "armR", chili)
    def phone(p, h):
        M = Matrix.Translation(h + Vector((.0, -.12, .28))) @ Euler(deg(0, -10, -16)).to_matrix().to_4x4()
        def on(bm, c, l, g=False): bmesh.ops.transform(bm, matrix=M @ Matrix.Translation(l), verts=bm.verts); p.add(bm, c, gloss=g)
        on(block(.62, .1, 1.04, .045, 4), "#ff8a8e", (0, 0, 0), True); on(block(.53, .03, .93, .014, 2), "#fffaf7", (0, -.045, 0))
        on(ball((.17, .035, .1), 22), "#5a4744", (0, -.06, .1), True); on(ball((.155, .03, .06), 20), "#ff9233", (0, -.075, .155))
        for x, c in ((-.08, "#74b23f"), (.0, "#ffcc33"), (.08, "#ee5531")): on(ball(.045, 12), c, (x, -.085, .19))
        on(block(.34, .03, .14, .014, 2), "#f0545b", (0, -.06, -.22))
    def bento(p, h):
        M = Matrix.Translation(h + Vector((.06, -.16, .1))) @ Euler(deg(14, 6, 10)).to_matrix().to_4x4()
        def on(bm, c, l=(0, 0, 0), g=False): bmesh.ops.transform(bm, matrix=M @ Matrix.Translation(l), verts=bm.verts); p.add(bm, c, gloss=g)
        on(rounded(rect(.92, .74), .42, 0, .17, .05, .1, 6, .02), "#ff9d9f")
        rnd = random.Random(4)
        for i in range(46):
            x, y = rnd.uniform(-.36, .36), rnd.uniform(-.27, .27); z = .40 + .1 * (1 - (x / .4) ** 2 - (y / .3) ** 2)
            on(ball(rnd.uniform(.05, .08), 12, bump=.3, rnd=rnd), rnd.choice(["#ff9233", "#ef6230"] if x > .02 else ["#74b544", "#5fa038", "#8fcf4f"]) if y > -.12 or x < 0 else "#a85a3a", (x, y, z), True)
        on(ball((.17, .17, .1), 26), "#fffaf3", (.1, -.12, .5)); on(ball((.085, .085, .06), 20), "#ffae1f", (.1, -.13, .57), True)
        q = Part(); bunny(q, (0, -.375, .2), (math.pi / 2, 0, 0), .17); bmesh.ops.transform(q.bm, matrix=M, verts=q.bm.verts)
        me = bpy.data.meshes.new("t"); q.bm.to_mesh(me); p.bm.from_mesh(me)
    def mega(p, h):
        side = -1; pv = Vector(P["armR"]["pivot"]); posed = pv + Euler(deg(CALL[0], side * CALL[1], 0)).to_matrix() @ (h - pv)
        mouth = Vector((.16, -1.12, 1.74)); d = (Vector((.62, -1.95, 1.93)) - mouth).normalized(); q = d.to_track_quat("Z", "Y").to_matrix().to_4x4(); M = Matrix.Translation(h - posed + mouth) @ q
        def on(bm, c, g=True): bmesh.ops.transform(bm, matrix=M, verts=bm.verts); p.add(bm, c, gloss=g)
        on(lathe([(.02, 0), (.09, 0), (.1, .03), (.1, .16), (.02, .17)], 24), "#5b2a24"); on(lathe([(.1, .14), (.14, .3), (.22, .5), (.36, .74), (.40, .76), (.40, .8), (.34, .8), (.2, .56), (.05, .4)], 32), "#fffaf6")
        rim = ringt(.385, .035, 32, 8); bmesh.ops.translate(rim, vec=(0, 0, .785), verts=rim.verts); on(rim, RED); on(lathe([(.135, .27), (.155, .29), (.185, .38), (.165, .39)], 28), RED)
    prop("p_mega", "armR", mega, CALL)
    prop("p_phone", "armL", phone, CARRY); prop("p_bento", "armR", bento, CARRY)
    return P

CLIPS = {}  # tên -> (số khung ở 30 hình/giây, lặp?, hàm f -> {khớp: {r|l|s: (x, y, z)}})
FPS = 30
def curve(keys, f):
    """Nội suy bậc ba đơn điệu: qua mốc giữa vẫn giữ đà, chỉ dừng ở đỉnh, nên không bị khựng."""
    n = len(keys); T = [k[0] for k in keys]
    if f <= T[0]: return keys[0][1]
    if f >= T[-1]: return keys[-1][1]
    i = next(k for k in range(n - 1) if T[k] <= f <= T[k + 1]); out = []
    for c in range(3):
        Y = [k[1][c] for k in keys]; D = [(Y[k + 1] - Y[k]) / (T[k + 1] - T[k]) for k in range(n - 1)]; loop = abs(Y[0] - Y[-1]) < 1e-6
        def m(k):
            a, b = (D[k - 1] if k else (D[-1] if loop else 0)), (D[k] if k < n - 1 else (D[0] if loop else 0))
            return 0 if a * b <= 0 else 2 * a * b / (a + b)
        h = T[i + 1] - T[i]; t = (f - T[i]) / h
        out.append(Y[i] * (1 + 2 * t) * (1 - t) ** 2 + m(i) * h * t * (1 - t) ** 2 + Y[i + 1] * t * t * (3 - 2 * t) + m(i + 1) * h * t * t * (t - 1))
    return out
def keyed(name, frames, loop, **nodes): CLIPS[name] = (frames, loop, lambda f: {n: {c: curve(k, f) for c, k in ch.items()} for n, ch in nodes.items()})
def wavy(name, frames):
    def deco(fn): CLIPS[name] = (frames, True, lambda f: fn(6.283185 * f / frames)); return fn
    return deco
S, C = math.sin, math.cos
def sq(v): return (1 + v * .5, 1 + v * .5, 1 - v)  # v > 0: bẹp, v < 0: dài ra

@wavy("idle", 96)  # thở, nhún, tai ve vẩy, ngó nghiêng
def _(w): return dict(root=dict(r=(0, 2 * S(w), 0)), body=dict(s=sq(.025 * S(2 * w))), head=dict(r=(2 * S(2 * w - .6), 5 * S(w - .4), 7 * S(w))), hat=dict(r=(0, -4 * S(w - .9), 0)),
    earL=dict(r=(3 * S(2 * w), -6 * S(2 * w - 1) - 5 * max(0, S(4 * w)) ** 6, 0)), earR=dict(r=(3 * S(2 * w - 1), 6 * S(2 * w - 1.3) + 9 * max(0, S(3 * w + 1)) ** 8, 0)), armL=dict(r=(-4 * S(w), 10 + 5 * S(2 * w), 0)), armR=dict(r=(4 * S(w), -10 - 5 * S(2 * w - .4), 0)))
@wavy("walk", 26)  # lạch bạch
def _(w): return dict(root=dict(l=(0, 0, .09 * abs(S(w))), r=(4, 8 * S(w), 5 * C(w)), s=sq(.05 * C(2 * w))), head=dict(r=(-3 + 3 * C(2 * w), -7 * S(w - .5), 0)), hat=dict(l=(0, 0, .03 * max(0, S(2 * w - 1))), r=(0, 6 * S(w - 1), 0)),
    earL=dict(r=(6 * S(2 * w - .8), -9 * S(2 * w - 1.2) - 4 * S(w), 0)), earR=dict(r=(6 * S(2 * w - .8), 9 * S(2 * w - 1.2) - 4 * S(w), 0)), armL=dict(r=(34 * S(w), 16, 0)), armR=dict(r=(-34 * S(w), -16, 0)), legL=dict(r=(-40 * S(w), 0, 0), l=(0, 0, .07 * max(0, C(w)))), legR=dict(r=(40 * S(w), 0, 0), l=(0, 0, .07 * max(0, -C(w)))))
@wavy("run", 16)
def _(w): return dict(root=dict(l=(0, 0, .2 * abs(S(w))), r=(13, 6 * S(w), 0), s=sq(.09 * C(2 * w))), head=dict(r=(-9 + 5 * C(2 * w), -5 * S(w), 0)), hat=dict(l=(0, 0, .08 * max(0, S(2 * w - 1)))),
    earL=dict(r=(26 + 14 * S(2 * w - 1), -14 * S(2 * w - 1), 0)), earR=dict(r=(26 + 14 * S(2 * w - 1), 14 * S(2 * w - 1), 0)), armL=dict(r=(62 * S(w), 24, 0)), armR=dict(r=(-62 * S(w), -24, 0)), legL=dict(r=(-62 * S(w), 0, 0)), legR=dict(r=(62 * S(w), 0, 0)))
@wavy("hold", 48)
def _(w): return dict(root=dict(r=(0, 5 * S(w), 0)), body=dict(s=sq(.04 * S(2 * w))), head=dict(r=(0, -6 * S(w - .3), 5 * S(w))), earL=dict(r=(0, -8 * S(2 * w - .8), 0)), earR=dict(r=(0, 8 * S(2 * w - .8), 0)), armL=dict(r=(-35, 82 + 7 * S(2 * w), 0)), armR=dict(r=(-35, -82 - 7 * S(2 * w), 0)))
@wavy("dance", 44)  # lắc hông, tay thay phiên
def _(w): return dict(root=dict(l=(.13 * S(w), 0, .1 * abs(S(w))), r=(0, 10 * S(w), 14 * S(w)), s=sq(.09 * C(2 * w))), head=dict(r=(5 * C(2 * w), -15 * S(w - .3), 0)), hat=dict(l=(0, 0, .05 * max(0, S(2 * w - 1))), r=(0, 9 * S(w - 1), 0)),
    earL=dict(r=(0, -16 * S(2 * w - 1), 0)), earR=dict(r=(0, 16 * S(2 * w - 1), 0)), armL=dict(r=(-35, 55 + 50 * S(w), 0)), armR=dict(r=(-35, -55 + 50 * S(w), 0)), legL=dict(r=(-24 * max(0, S(w)), 14 * max(0, S(w)), 0)), legR=dict(r=(-24 * max(0, -S(w)), -14 * max(0, -S(w)), 0)))
@wavy("present", 60)  # nâng món bên phải, tay trái chỉ vào, nhún chào mời
def _(w): return dict(root=dict(l=(0, 0, .05 * abs(S(2 * w))), r=(0, 5 + 3 * S(w), -10), s=sq(.045 * C(4 * w))), head=dict(r=(-3 + 3 * S(4 * w), 9 * S(w), 12 * S(w))), earL=dict(r=(0, -8 * S(4 * w - 1), 0)), earR=dict(r=(0, 8 * S(4 * w - 1), 0)),
    armR=dict(r=(-46, -78 - 5 * S(4 * w), 0)), armL=dict(r=(-52 - 10 * S(4 * w), 34 + 12 * S(4 * w), 40)), legL=dict(r=(-10 * max(0, S(2 * w)), 8, 0)))
@wavy("call", 44)  # bắc loa rao, người nhún theo từng tiếng
def _(w): return dict(root=dict(l=(0, 0, .07 * max(0, S(2 * w))), r=(7 + 5 * S(2 * w), 4 * S(w), 9 * S(w)), s=sq(.07 * C(2 * w))), head=dict(r=(-11 - 6 * S(2 * w), 0, 0)), hat=dict(l=(0, 0, .05 * max(0, S(2 * w - .8)))), earL=dict(r=(0, -14 * S(2 * w - 1), 0)), earR=dict(r=(0, 14 * S(2 * w - 1), 0)),
    armR=dict(r=(-62, -34, 0)), armL=dict(r=(-30, 76 + 20 * S(2 * w), 0)), legL=dict(r=(-22 * max(0, S(w)), 6, 0)))
@wavy("laugh", 30)
def _(w): return dict(root=dict(l=(0, 0, .05 * abs(S(2 * w))), r=(-8 + 2 * S(2 * w), 3 * S(w), 0), s=sq(.05 * S(2 * w))), head=dict(r=(-13 + 4 * S(2 * w), 6 * S(w), 0)), hat=dict(l=(0, 0, .04 * max(0, S(2 * w - 1)))), earL=dict(r=(-8, -10 * S(2 * w - 1), 0)), earR=dict(r=(-8, 10 * S(2 * w - 1), 0)), armL=dict(r=(-52, -14 + 6 * S(2 * w), 0)), armR=dict(r=(-52, 14 - 6 * S(2 * w), 0)))
@wavy("sad", 72)
def _(w): return dict(root=dict(r=(5, 3 * S(w), 0)), body=dict(s=sq(.05 + .02 * S(2 * w))), head=dict(r=(19 + 2 * S(2 * w), 5 * S(w), 9 * S(w))), earL=dict(r=(12, -52 - 3 * S(2 * w), 0)), earR=dict(r=(12, 44 + 3 * S(2 * w), 0)), armL=dict(r=(-10, 2, 0)), armR=dict(r=(-10, -2, 0)), legR=dict(r=(-20 * max(0, S(2 * w)), 0, 0)))
@wavy("sleep", 110)
def _(w): return dict(body=dict(s=sq(.05 * S(w))), root=dict(r=(0, 3 * S(w), 0)), head=dict(r=(22 + 3 * S(w), 10, 0)), earL=dict(r=(0, -43 - 3 * S(w), 0)), earR=dict(r=(0, 35 + 3 * S(w), 0)), armL=dict(r=(-20, 4, 0)), armR=dict(r=(-20, -4, 0)))

def paw(s, x, z, w, y=-1.1):
    """Đặt bàn tay trước mặt tại (x, z): tay ngắn hơn đầu nên dời cả vai theo.
    Mọi kênh đều rung nhẹ, vì bộ xuất glTF bỏ kênh đứng yên."""
    k = 1.32 + .012 * S(w); r = (-140 + 1.2 * S(w), -s * (60 + 1.2 * S(w)), 0); z += .006 * S(w); v = Euler(deg(*r)).to_matrix() @ (Vector((s * .37, -.16, -.47)) * k); q = Vector((s * x, y, z)) - v - Vector((s * .40, -.02, 1.04)); return dict(r=r, l=tuple(q), s=(k, k, k))
@wavy("cover", 60)  # che kín hai mắt, run run vì tò mò
def _(w): t = .012 * S(3 * w); return dict(armL=paw(-1, .43, 1.97 + t, w), armR=paw(1, .43, 1.97 - t, w), earL=dict(r=(0, -16 - 4 * S(w), 0)), earR=dict(r=(0, 16 + 4 * S(w - .5), 0)))
@wavy("peek", 60)  # hạ một tay, hé nhìn
def _(w): t = .02 * S(w); return dict(root=dict(r=(0, -3, 0)), armL=paw(-1, .43, 1.97, w), armR=paw(1, .49, 1.72 + t, w), earL=dict(r=(0, -10, 0)), earR=dict(r=(0, -14 + 6 * S(2 * w), 0)))

O = (0, 0, 0); I = (1, 1, 1)
keyed("wave", 72, False, root=dict(r=[(0, O), (14, (0, -7, 0)), (56, (0, -7, 0)), (72, O)]), head=dict(r=[(0, O), (14, (0, -11, 0)), (34, (0, -5, 0)), (56, (0, -11, 0)), (72, O)]),
    armR=dict(r=[(0, (0, -10, 0)), (12, (-35, -106, 0)), (21, (-35, -66, 0)), (30, (-35, -106, 0)), (39, (-35, -66, 0)), (48, (-35, -106, 0)), (72, (0, -10, 0))]), armL=dict(r=[(0, (0, 10, 0)), (30, (0, 26, 0)), (72, (0, 10, 0))]),
    earL=dict(r=[(0, O), (14, (0, -14, 0)), (28, (0, 6, 0)), (44, (0, -12, 0)), (72, O)]), earR=dict(r=[(0, O), (14, (0, 16, 0)), (28, (0, -5, 0)), (44, (0, 13, 0)), (72, O)]))
keyed("cheer", 46, False, root=dict(l=[(0, O), (8, O), (18, (0, 0, 1.0)), (28, O), (46, O)], r=[(0, O), (8, O), (28, (0, 0, 360)), (46, (0, 0, 360))], s=[(0, I), (7, sq(.24)), (11, sq(-.16)), (18, I), (26, sq(-.1)), (30, sq(.24)), (37, sq(-.06)), (46, I)]),
    head=dict(r=[(0, O), (7, (10, 0, 0)), (15, (-12, 0, 0)), (30, (9, 0, 0)), (46, O)]), hat=dict(l=[(0, O), (15, O), (22, (0, 0, .42)), (31, O), (46, O)]), earL=dict(r=[(0, O), (7, (0, 8, 0)), (14, (0, -48, 0)), (23, (0, 20, 0)), (31, (0, -36, 0)), (39, (0, 8, 0)), (46, O)]), earR=dict(r=[(0, O), (7, (0, -8, 0)), (14, (0, 42, 0)), (23, (0, -20, 0)), (31, (0, 34, 0)), (39, (0, -8, 0)), (46, O)]),
    armL=dict(r=[(0, (0, 10, 0)), (7, (24, 0, 0)), (14, (-35, 112, 0)), (28, (-35, 96, 0)), (46, (0, 10, 0))]), armR=dict(r=[(0, (0, -10, 0)), (7, (24, 0, 0)), (14, (-35, -112, 0)), (28, (-35, -96, 0)), (46, (0, -10, 0))]), legL=dict(r=[(0, O), (10, O), (18, (-22, 34, 0)), (27, O), (46, O)]), legR=dict(r=[(0, O), (10, O), (18, (-22, -34, 0)), (27, O), (46, O)]))
keyed("surprise", 40, False, root=dict(l=[(0, O), (6, (0, 0, .5)), (14, O), (40, O)], s=[(0, I), (3, sq(.12)), (7, sq(-.18)), (15, sq(.18)), (22, sq(-.04)), (40, I)]), head=dict(r=[(0, O), (6, (-14, 0, 0)), (40, O)]), hat=dict(l=[(0, O), (4, O), (13, (0, .05, .75)), (22, O), (40, O)], r=[(0, O), (13, (0, 22, 0)), (22, O), (40, O)]),
    earL=dict(r=[(0, O), (7, (0, 24, 0)), (28, (0, 22, 0)), (40, O)]), earR=dict(r=[(0, O), (7, (0, -40, 0)), (28, (0, -38, 0)), (40, O)]), armL=dict(r=[(0, (0, 10, 0)), (7, (-20, 74, 0)), (28, (-20, 70, 0)), (40, (0, 10, 0))]), armR=dict(r=[(0, (0, -10, 0)), (7, (-20, -74, 0)), (28, (-20, -70, 0)), (40, (0, -10, 0))]))
keyed("shake", 40, False, head=dict(r=[(0, O), (6, (2, 0, 26)), (14, (2, 0, -26)), (22, (2, 0, 22)), (30, (2, 0, -14)), (40, O)]), earL=dict(r=[(0, O), (10, (0, -20, 0)), (18, (0, 12, 0)), (26, (0, -14, 0)), (40, O)]), earR=dict(r=[(0, O), (10, (0, 20, 0)), (18, (0, -12, 0)), (26, (0, 14, 0)), (40, O)]), armL=dict(r=[(0, (0, 10, 0)), (10, (-58, 0, 0)), (30, (-58, 0, 0)), (40, (0, 10, 0))]), armR=dict(r=[(0, (0, -10, 0)), (10, (-58, 0, 0)), (30, (-58, 0, 0)), (40, (0, -10, 0))]))
keyed("nod", 34, False, head=dict(r=[(0, O), (6, (17, 0, 0)), (12, (-5, 0, 0)), (18, (15, 0, 0)), (26, (-3, 0, 0)), (34, O)]), body=dict(s=[(0, I), (6, sq(.08)), (12, sq(-.03)), (18, sq(.07)), (34, I)]), earL=dict(r=[(0, O), (8, (0, -18, 0)), (15, (0, 8, 0)), (21, (0, -14, 0)), (34, O)]), earR=dict(r=[(0, O), (8, (0, 18, 0)), (15, (0, -8, 0)), (21, (0, 14, 0)), (34, O)]))
keyed("poke", 34, False, root=dict(s=[(0, I), (4, sq(.3)), (10, sq(-.18)), (16, sq(.12)), (22, sq(-.06)), (34, I)], r=[(0, O), (5, (-6, 12, 0)), (14, (3, -7, 0)), (24, O), (34, O)]), hat=dict(l=[(0, O), (4, O), (11, (0, 0, .2)), (18, O), (34, O)]), earL=dict(r=[(0, O), (5, (0, 14, 0)), (11, (0, -32, 0)), (18, (0, 12, 0)), (34, O)]), earR=dict(r=[(0, O), (5, (0, -14, 0)), (11, (0, 32, 0)), (18, (0, -12, 0)), (34, O)]))
keyed("trip", 104, False, root=dict(r=[(0, O), (8, (-14, 0, 0)), (20, (84, 0, 0)), (24, (76, 0, 0)), (28, (84, 0, 0)), (66, (84, 0, 0)), (84, (-8, 0, 0)), (104, O)], l=[(0, O), (10, (0, 0, .28)), (20, (0, .9, .52)), (24, (0, .9, .6)), (28, (0, .9, .52)), (66, (0, .9, .52)), (76, (0, .4, .5)), (84, O), (104, O)]),
    head=dict(r=[(0, O), (10, (-20, 0, 0)), (22, (-34, 0, 0)), (40, (-46, 14, 0)), (54, (-46, -14, 0)), (66, (-40, 0, 0)), (84, (6, 0, 0)), (92, (0, 0, 22)), (98, (0, 0, -16)), (104, O)]), hat=dict(l=[(0, O), (12, O), (20, (0, 0, .4)), (28, O), (104, O)]), earL=dict(r=[(0, O), (12, (0, 20, 0)), (22, (0, -50, 0)), (34, (0, -30, 0)), (66, (0, -38, 0)), (90, (0, 12, 0)), (104, O)]), earR=dict(r=[(0, O), (12, (0, -20, 0)), (22, (0, 46, 0)), (34, (0, 28, 0)), (66, (0, 36, 0)), (90, (0, -12, 0)), (104, O)]),
    armL=dict(r=[(0, (0, 10, 0)), (10, (-60, 60, 0)), (20, (-130, 40, 0)), (66, (-130, 40, 0)), (84, (-30, 40, 0)), (104, (0, 10, 0))]), armR=dict(r=[(0, (0, -10, 0)), (10, (-60, -60, 0)), (20, (-130, -40, 0)), (66, (-130, -40, 0)), (84, (-30, -40, 0)), (104, (0, -10, 0))]), legL=dict(r=[(0, O), (10, (30, 0, 0)), (20, (-16, 0, 0)), (44, (24, 0, 0)), (54, (-10, 0, 0)), (66, O), (104, O)]), legR=dict(r=[(0, O), (10, (-30, 0, 0)), (20, (24, 0, 0)), (44, (-10, 0, 0)), (54, (24, 0, 0)), (66, O), (104, O)]))
keyed("knock", 64, False, root=dict(r=[(0, O), (12, (9, 0, 0)), (52, (9, 0, 0)), (64, O)]), head=dict(r=[(0, O), (12, (-6, 0, 0)), (32, (-6, 14, 0)), (52, (-6, -8, 0)), (64, O)]), armR=dict(r=[(0, (0, -10, 0)), (12, (-96, -30, 0)), (17, (-78, -30, 0)), (22, (-98, -30, 0)), (27, (-78, -30, 0)), (32, (-98, -30, 0)), (44, (-96, -30, 0)), (64, (0, -10, 0))]), earL=dict(r=[(0, O), (17, (0, -12, 0)), (27, (0, 6, 0)), (40, (0, -10, 0)), (64, O)]), earR=dict(r=[(0, O), (17, (0, 14, 0)), (27, (0, -6, 0)), (40, (0, 12, 0)), (64, O)]))

NODES = ("root", "body", "head", "hat", "earL", "earR", "armL", "armR", "legL", "legR")
def pose(P, name, f):
    at = CLIPS[name][2](f)
    for n in NODES:
        o, k = P[n], at.get(n, {})
        if "rest" not in o: o["rest"] = tuple(o.location)
        o.rotation_euler = deg(*k.get("r", O)); o.location = Vector(o["rest"]) + Vector(k.get("l", O)); o.scale = k.get("s", I)

EYES, MOUTHS, EXTRA = ("eye", "happy", "sleep", "squint", "star", "heart", "dizzy"), ("mouth", "laugh", "oh", "pout"), ("browL", "browR", "tearL", "tearR")
SHOW = {  # nhân vật -> (đạo cụ, mắt, miệng)
    "bep": ((), "eye", "mouth"), "hauan": (("p_fork", "p_spoon"), "happy", "laugh"), "yeudoi": (("p_heart",), "happy", "mouth"),
    "cayxe": (("p_chili",), "eye", "mouth"), "ngunuong": (("p_carrot",), "sleep", None), "sale": (("p_mega",), "happy", "laugh"),
}
def dress(P, who):
    props, eyes, mouth = SHOW[who]
    for n, o in P.items():
        if n[:2] == "p_": o.hide_render = n not in props
        elif n[:-1] in EYES: o.hide_render = n[:-1] != eyes
        elif n in MOUTHS: o.hide_render = n != mouth
        elif n in EXTRA: o.hide_render = True

if __name__ == "__main__":  # xem nhanh: tư thế và biểu cảm
    import sys
    reset(); P = build(); s = stage(300, 330)
    for i, (c, f, eyes, mouth, props) in enumerate((("call", 8, "happy", "laugh", ["p_mega"]), ("call", 30, "eye", "laugh", ["p_mega"]), ("present", 12, "star", "laugh", []), ("dance", 10, "happy", "mouth", []), ("walk", 6, "eye", "mouth", []), ("run", 4, "squint", "laugh", []),
            ("surprise", 12, "eye", "oh", []), ("sad", 20, "eye", "pout", []), ("trip", 45, "dizzy", "oh", []), ("cheer", 18, "heart", "laugh", []), ("laugh", 8, "squint", "laugh", []), ("cover", 5, "eye", "mouth", []), ("peek", 5, "eye", "oh", []))):
        dress(P, "bep"); pose(P, c, f)
        for n, o in P.items():
            if n[:2] == "p_": o.hide_render = n not in props
            elif n[:-1] in EYES: o.hide_render = n[:-1] != eyes
            elif n in MOUTHS: o.hide_render = n != mouth
            elif n in EXTRA: o.hide_render = c not in ("sad", "surprise") or (n[:4] == "tear" and c != "sad")
        aim((0, 0, 1.8), 12, 0 if c != "walk" else -50, 11.5); shoot(f"{sys.argv[-1]}/p{i:02d}.png")
