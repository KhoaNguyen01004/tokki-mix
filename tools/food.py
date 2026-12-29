"""16 nguyên liệu và hộp 3D. 1 ô = 1 đơn vị. Mỗi món là một khay nhỏ đúng hình ghép, đồ ăn vun cao."""
from lib3d import *
import os
from mathutils.bvhtree import BVHTree

SHAPES = {
    "com": "XX/XX", "tok": "XX/XX", "mien": "XX/XX", "gim": "XX/XX",
    "bo": "XX/X.", "ga": "XX", "tom": "XX", "dau": "XX",
    "trung": "X", "kimchi": "XX/X.", "nam": "X", "bongcai": "X", "bap": "X", "phomai": "X",
    "rongbien": "XX", "xucxich": "XX",
}
KENNEY = os.environ.get("KENNEY", "")

def cells(sh):
    rows = sh.split("/"); W, H = len(rows[0]), len(rows)
    return W, H, [(x + .5 - W / 2, H / 2 - y - .5) for y, r in enumerate(rows) for x, c in enumerate(r) if c == "X"]

def outline(sh):
    W, H, _ = cells(sh); x, y = W / 2, H / 2
    return [(-x, -y), (0, -y), (0, 0), (x, 0), (x, y), (-x, y)] if "." in sh else rect(W, H)

class Heap:
    """Mặt gò: cao ở giữa, thoải về mép khay."""
    def __init__(self, sh, h, base=.24):
        self.W, self.H, self.cs = cells(sh); self.h, self.base = h, base
        on = {(round(x * 2), round(y * 2)) for x, y in self.cs}
        self.off = [(x + .5 - self.W / 2, y + .5 - self.H / 2) for x in range(-1, self.W + 1) for y in range(-1, self.H + 1)]
        self.off = [(x, y) for x, y in self.off if (round(x * 2), round(y * 2)) not in on]
    def d(self, x, y): return min(math.hypot(max(abs(x - a) - .5, 0), max(abs(y - b) - .5, 0)) for a, b in self.off)
    def z(self, x, y): k = min(1, max(0, self.d(x, y) - .09) / .5); return self.base + self.h * math.sqrt(1 - (1 - k) ** 2)
    def surface(self, p, color, bump=.03, step=.1, gloss=False):
        nx, ny = round(self.W / step), round(self.H / step); bm = bmesh.new(); g = {}
        for i in range(nx + 1):
            for j in range(ny + 1):
                x, y = i * step - self.W / 2, j * step - self.H / 2
                if self.d(x, y) > .07: g[i, j] = bm.verts.new((x, y, self.z(x, y) + bump * noise.noise(Vector((x * 5, y * 5, 1.3)))))
        for i, j in g:
            q = [g.get(k) for k in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))]
            if all(q): bm.faces.new(q)
        p.add(bm, color, gloss=gloss)
    def points(self, rnd, gap, margin=.16):
        """Rải điểm cách nhau tối thiểu `gap`, không ra khỏi khay."""
        out = []
        for _ in range(2500):
            x, y = rnd.uniform(-self.W / 2, self.W / 2), rnd.uniform(-self.H / 2, self.H / 2)
            if self.d(x, y) > margin and all((x - a) ** 2 + (y - b) ** 2 > gap * gap for a, b in out): out.append((x, y))
        return out

def kenney(p, name, loc, rot, size):
    """Mô hình CC0 của Kenney Food Kit, đọc màu từ bảng màu rồi nướng vào đỉnh."""
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(KENNEY, name + ".glb"))
    new = [o for o in bpy.data.objects if o not in before]; ms = [o for o in new if o.type == "MESH"]
    img = next(i for i in bpy.data.images if i.size[0] > 1); w, h = img.size; px = img.pixels[:]
    V = [o.matrix_world @ v.co for o in ms for v in o.data.vertices]; lo = [min(v[i] for v in V) for i in range(3)]; hi = [max(v[i] for v in V) for i in range(3)]
    k = 1 / max(b - a for a, b in zip(lo, hi)); T = Matrix.Scale(k, 4) @ Matrix.Translation([-(a + b) / 2 for a, b in zip(lo, hi)])
    for o in ms:
        bm = bmesh.new(); bm.from_mesh(o.data); uv = bm.loops.layers.uv.active; bm.transform(T @ o.matrix_world); groups = {}
        for f in bm.faces:
            u = f.loops[0][uv].uv; i = (min(h - 1, int(u.y % 1 * h)) * w + min(w - 1, int(u.x % 1 * w))) * 4
            groups.setdefault(tuple(round(c, 3) for c in px[i:i + 3]), []).append(f.index)
        for col, idx in groups.items():
            b2 = bm.copy(); b2.faces.ensure_lookup_table(); keep = set(idx)
            bmesh.ops.delete(b2, geom=[f for f in b2.faces if f.index not in keep], context="FACES")
            bmesh.ops.remove_doubles(b2, verts=b2.verts[:], dist=1e-4)
            c = [((x + .055) / 1.055) ** 2.4 if x > .04045 else x / 12.92 for x in col] + [1]
            p.add(b2, lambda v, c=c: c, loc, rot, size, sharp=.6)
        bm.free()
    for o in new: bpy.data.objects.remove(o)

def make(name):
    rnd = random.Random(name); R = rnd.uniform; sh = SHAPES[name]; W, H, cs = cells(sh); p = Part()
    def tray(c): p.add(rounded(outline(sh), .36, .045, .2, .055, .1), c)
    def sesame(hp, n, up=.03, c="#fff1cc"):
        for x, y in hp.points(rnd, .16)[:n]: p.add(ball((.022, .036, .018), 7, 5), c, (x, y, hp.z(x, y) + up), (R(-.4, .4), R(-.4, .4), R(0, 3)))
    def scallion(hp, n, up=.05):
        for x, y in hp.points(rnd, .26, .2)[:n]: p.add(ringt(.055, .024, 14, 6), rnd.choice(["#8fcf4f", "#6fb23c"]), (x, y, hp.z(x, y) + up), (R(-.5, .5), R(-.5, .5), 0))
    if name == "com":
        tray("#ffd9d2"); hp = Heap(sh, .42); hp.surface(p, "#fff4e4", .02)
        for x, y in hp.points(rnd, .075, .1):
            p.add(ball((.032, .075, .032), 6, 5), rnd.choice(["#fffdf7", "#fff8ec"]), (x, y, hp.z(x, y) + .012), (R(-.5, .5), R(-.5, .5), R(0, 3.1)))
        sesame(hp, 22, .045, "#4a2b28")
        for _ in range(12): x, y = R(-.35, .35), R(-.35, .35); p.add(block(.2, .035, .02, .006, 1), "#2f4a3a", (x, y, hp.z(x, y) + .06), (R(-.2, .2), R(-.2, .2), R(0, 3)))
    if name == "tok":
        tray("#ffe3b8"); hp = Heap(sh, .24, .26); hp.surface(p, "#ea3a22", .03, gloss=True)
        for i, (x, y) in enumerate(hp.points(rnd, .3, .24)):
            a, z = R(0, 3.1), hp.z(x, y) + .06 + .05 * (i % 3); d = Vector((math.cos(a), math.sin(a), R(-.18, .18))) * .17; c = Vector((x, y, z))
            p.add(tube([c - d, c, c + d], .098, 14), rnd.choice(["#ffb58a", "#ff9d6e", "#ffc7a0"]), gloss=True)
        for x, y in ((-.38, .3), (.42, -.3), (.35, .42)): p.add(disc(.25, .05, .015, 3), "#e0a04f", (x, y, hp.z(x, y) + .17), (R(-.35, .35), R(-.35, .35), R(0, 6)))
        scallion(hp, 12, .2); sesame(hp, 26, .16)
    if name == "mien":
        tray("#ffd9d2"); hp = Heap(sh, .34); hp.surface(p, "#a9673a", .03)
        for i in range(74):
            a, r, cx, cy, up = R(0, 6.3), R(.16, .4), R(-.5, .5), R(-.5, .5), R(.01, .12); q = []
            for t in range(6):
                x, y = cx + r * math.cos(a + t * .7), cy + r * math.sin(a + t * .7); x, y = max(-.84, min(.84, x)), max(-.84, min(.84, y)); q.append((x, y, hp.z(x, y) + up))
            p.add(tube(q, .034, 6, 3), rnd.choice(["#d99a58", "#c98645", "#e6b271"]), gloss=True)
        for c, n in (("#ff9233", 12), ("#74b23f", 12), ("#8a5236", 7)):
            for x, y in hp.points(rnd, .2, .2)[:n]:
                a, z = R(0, 3), hp.z(x, y) + .13; d = Vector((math.cos(a), math.sin(a), 0)) * .15; o = Vector((x, y, z)); p.add(tube([o - d, o + Vector((.02, .02, .05)), o + d], .034, 7, 3), c)
        sesame(hp, 20, .16)
    if name == "gim":
        tray("#ffe3b8"); hp = Heap(sh, .1)
        for k, (x, y) in enumerate(cs):
            t = R(0, 6.3); tilt = Euler((R(-.09, .09), R(-.09, .09), t)); M = Matrix.Translation((x * .9, y * .9, .42)) @ tilt.to_matrix().to_4x4()
            def on(bm, c, l=(0, 0, 0), a=0): bmesh.ops.transform(bm, matrix=M @ Matrix.Translation(l) @ Matrix.Rotation(a, 4, "Z"), verts=bm.verts); p.add(bm, c)
            on(disc(.405, .46, .04, 36), "#2f4a3a"); on(disc(.36, .05, .02, 32), "#fffaf0", (0, 0, .225))
            for i in range(26): a, r = R(0, 6.3), .3 + R(-.05, .035); on(ball((.024, .05, .02), 6, 4), "#fffdf8", (r * math.cos(a), r * math.sin(a), .25), R(0, 3))
            for i, c in enumerate(["#ffcc33", "#ff8f2e", "#74b23f", "#ff9494", "#ffe58f"]): a = i * 1.2566; on(block(.145, .145, .07, .04), c, (.13 * math.cos(a), .13 * math.sin(a), .245), a)
            for i in range(3): on(ball((.02, .034, .015), 6, 4), "#4a2b28", (R(-.25, .25), R(-.25, .25), .285), R(0, 3))
    if name in ("bo", "kimchi"):
        beef = name == "bo"; tray("#ffd9d2" if beef else "#ffe3b8"); hp = Heap(sh, .24, .24); hp.surface(p, "#6d3320" if beef else "#cf3322", .04, gloss=True)
        for i, (x, y) in enumerate(hp.points(rnd, .2, .2)):
            z, a = hp.z(x, y) + .02 + .035 * (i % 3), R(0, 6.3)
            if beef: p.add(sheet(R(.36, .46), R(.26, .34), rnd, .05, .035, 6), rnd.choice(["#a85a3a", "#8d4529", "#bb6b48"]), (x, y, z), (R(-.35, .35), R(-.35, .35), a), gloss=True)
            else:
                p.add(sheet(.36, .3, rnd, .06, .03, 6), rnd.choice(["#ee5531", "#e2412a", "#f7774a"]), (x, y, z), (R(-.4, .4), R(-.4, .4), a), gloss=True)
                p.add(sheet(.13, .25, rnd, .025, .045, 5), "#ffeccb", (x + .13 * math.cos(a), y + .13 * math.sin(a), z + .025), (R(-.3, .3), R(-.3, .3), a), gloss=True)
        scallion(hp, 10, .14); sesame(hp, 22, .13)
    if name == "ga":
        tray("#ffe3b8"); hp = Heap(sh, .16, .24); hp.surface(p, "#c9301f", .02, gloss=True)
        for i, (x, y) in enumerate(hp.points(rnd, .33, .24)):
            p.add(ball((R(.19, .23), R(.16, .2), .16), 18, 12, .55, rnd), rnd.choice(["#ef6230", "#e34d26", "#f7793b"]), (x, y, hp.z(x, y) + .1 + .05 * (i % 2)), (R(-.4, .4), R(-.4, .4), R(0, 6)), gloss=True)
        sesame(hp, 26, .28); scallion(hp, 6, .28)
    if name == "tom":
        tray("#fff1cf"); hp = Heap(sh, .08, .2); hp.surface(p, "#cdea9a", .06)
        for k, (cx, cy) in enumerate([(-.6, 0), (0, .02), (.6, 0)]):
            a0 = R(-.3, .3)
            for i in range(8):
                a, r = a0 + i * .58, .17 - .012 * i; p.add(ball((r * 1.02, r * .8, r * .95), 16, 10), "#ff8a63" if i % 2 else "#ffb797", (cx + .2 * math.cos(a), cy + .2 * math.sin(a), .42 + .006 * (8 - i)), (0, 0, a), gloss=True)
            for d in (-.45, .45): a = a0 + 8 * .56; p.add(ball((.05, .12, .025), 10, 6), "#f04a35", (cx + .2 * math.cos(a) + .05 * math.sin(d), cy + .2 * math.sin(a), .45), (0, .2, a + d), gloss=True)
        sesame(hp, 10, .05)
    if name == "dau":
        tray("#ffd9d2"); hp = Heap(sh, .02, .2)
        for i in range(4):
            x, t = -.63 + .42 * i, Euler((R(-.05, .05), -.24, R(-.05, .05))); p.add(block(.3, .68, .36, .07, 4), "#ffe7b3", (x, 0, .42), t)
            top = Matrix.Translation((x, 0, .42)) @ t.to_matrix().to_4x4() @ Matrix.Translation((0, 0, .176)); bm = block(.24, .6, .03, .012, 2); bmesh.ops.transform(bm, matrix=top, verts=bm.verts); p.add(bm, "#e9a24b", gloss=True)
        for x in (-.55, -.15, .28, .62):
            for y in (-.16, .1): p.add(ringt(.055, .024, 14, 6), rnd.choice(["#8fcf4f", "#6fb23c"]), (x + R(-.05, .05), y + R(-.08, .08), .645), (.1, -.24, 0))
            p.add(ball((.022, .036, .018), 7, 5), "#4a2b28", (x + .05, R(-.25, .25), .65))
    if name == "trung":
        tray("#ffcf9e"); p.add(block(.8, .8, .1, .04), "#e9f3cf", (0, 0, .15))
        for x, y, a in ((-.04, .02, .6),):
            M = Matrix.Translation((x, y, .42)) @ Euler((.16, -.1, a)).to_matrix().to_4x4(); bm = ball((.31, .385, .27), 36, 20)
            for v in bm.verts: v.co.z = min(v.co.z, .07 + .02 * (1 - (v.co.x ** 2 + v.co.y ** 2) / .15))
            bmesh.ops.transform(bm, matrix=M, verts=bm.verts); p.add(bm, lambda v: lin("#fffaf3"), sharp=9)
            y2 = ball((.19, .2, .12), 28, 16); bmesh.ops.transform(y2, matrix=M @ Matrix.Translation((0, -.02, .07)), verts=y2.verts); p.add(y2, "#ffae1f", gloss=True)
        for _ in range(7): p.add(ball((.02, .032, .016), 7, 5), "#4a2b28", (R(-.18, .16), R(-.2, .2), .6 - .02), (0, 0, R(0, 3)))
    if name == "nam":
        tray("#ffd9d2"); hp = Heap(sh, .06)
        for x, y, r, z in ((-.19, .18, .23, .36), (.2, .17, .2, .4), (-.15, -.2, .21, .42), (.2, -.19, .22, .36)):
            t = Euler((R(-.3, .3), R(-.3, .3), R(0, 6))).to_matrix().to_4x4(); M = Matrix.Translation((x, y, z)) @ t; bm = ball((r, r, r * .7), 26, 16)
            for v in bm.verts:
                if v.co.z < 0: v.co.z *= .35
            def capc(v, r=r): return mix(lin("#a5623a"), lin("#ffe6c0"), max(1 - smooth(.012, .03, abs(math.sin(math.atan2(v.y, v.x) * 1.5)) * math.hypot(v.x, v.y)) if math.hypot(v.x, v.y) < r * .72 else 0, smooth(-.01, -.03, v.z)))
            bmesh.ops.transform(bm, matrix=t, verts=bm.verts); inv = t.inverted(); p.add(bm, lambda v, inv=inv, f=capc: f(inv @ v), (x, y, z), gloss=True)
            st = tube([(0, 0, -.02), (0, 0, -.2)], .07, 12); bmesh.ops.transform(st, matrix=M, verts=st.verts); p.add(st, "#ffe9c9")
    if name == "bongcai":
        tray("#ffe3b8")
        for x, y, r in ((-.2, .19, .21), (.2, .2, .2), (-.18, -.2, .2), (.2, -.19, .21)):
            p.add(tube([(x, y, .12), (x, y, .4)], .08, 12), "#a9d46a")
            for i in range(20): a, q = i * 2.4, r * .22 * math.sqrt(i); p.add(ball(.074, 9, 7), ["#5fa038", "#74b544", "#529230"][i % 3], (x + q * math.cos(a), y + q * math.sin(a), .56 - q * q * 4), (R(0, 3), 0, 0))
    if name == "bap":
        tray("#ffd9d2"); hp = Heap(sh, .26); hp.surface(p, "#f2b322", .02)
        for x, y in hp.points(rnd, .098, .12): p.add(block(.115, .095, .1, .036, 2), rnd.choice(["#ffd640", "#ffc82c", "#ffe064"]), (x, y, hp.z(x, y) + .02), (R(-.5, .5), R(-.5, .5), R(0, 3)), gloss=True)
    if name == "phomai":
        tray("#ffd9d2")
        for x, y, z, a, b in ((-.04, .06, .26, .25, .06), (.05, -.02, .38, -.5, -.1), (-.02, -.02, .5, .85, .1)): kenney(p, "cheese-cut", (x, y, z), (b, b, a), .74)
    if name == "rongbien":
        tray("#ffe3b8")
        for i in range(8): p.add(sheet(.5, .72, rnd, .018, .02, 6, .03), ["#2f4a3a", "#3f6a50"][i % 2], (-.62 + .175 * i, R(-.02, .02), .4), (0, -.95, R(-.06, .06)), gloss=True)
        for i in range(12): p.add(ball((.02, .034, .016), 6, 4), "#fff1cc", (R(-.75, .75), R(-.28, .28), .63))
    if name == "xucxich":
        tray("#fff1cf"); hp = Heap(sh, .02, .2); hp.surface(p, "#cdea9a", .06)
        for i in range(5):
            x, d = -.66 + .33 * i, .03 * (-1) ** i; p.add(tube([(x - .02, -.2 + d, .38), (x, d, .41), (x + .02, .2 + d, .38)], .135, 16, 4), "#f2705a", gloss=True)
            for k in (-.14, 0, .14): p.add(ball((.085, .02, .03), 10, 6), "#ffd3b8", (x, k + d, .535), (0, 0, .5))
    return p.obj(name)

def box():
    """Hộp hồng và nắp. Lòng hộp 4 x 3 ô, đáy lòng ở z = 0."""
    p = Part(); p.add(rounded(rect(4.62, 3.62), .92, 0, .55, .21, .14, 8, .06), "#ff9d9f", (0, 0, -.14))
    p.add(rounded(rect(4.18, 3.18), .02, 0, .33, lip=0), "#ffe9e4", (0, 0, .0))
    for x in range(4):
        for y in range(3): p.add(rounded(rect(.9, .9), .022, 0, .2, lip=.01), "#fffaf7", (x - 1.5, y - 1, .012))
    bunny(p, (0, -1.80, .22), (math.pi / 2, 0, 0), .42); b = p.obj("box")
    p = Part(); p.add(rounded(rect(4.76, 3.76), .34, 0, .6, 0, seg=8, lip=.12), "#ff8a8e"); bunny(p, (0, -.22, .35), (0, 0, 0), 1.35)
    return b, p.obj("lid")

if __name__ == "__main__":
    import sys
    out, names = sys.argv[-2], sys.argv[-1].split(","); reset(); s = stage(360, 360)
    for n in names:
        for o in list(bpy.data.objects):
            if o.type == "MESH": bpy.data.objects.remove(o)
        if n == "box": b, l = box(); l.location.z = 1.9; aim((0, 0, .9), 42, 0, 17)
        else: o = make(n); W, H, _ = cells(SHAPES[n]); aim((0, 0, .2), 48, -14, 4.6 * max(W, H) ** .72)
        shoot(f"{out}/{n}.png"); print("TRIS", n, sum(len(q.vertices) - 2 for m in bpy.data.objects if m.type == "MESH" for q in m.data.polygons))
