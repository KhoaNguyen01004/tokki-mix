"""Ảnh tĩnh nền trong: nguyên liệu, nhân vật, combo, ảnh chờ của phần đầu trang.
blender -b -P stills.py -- <thư mục ra> thumb:com,tok | who:bep,hauan | combo:seoul,lua | live:bep,hauan (chuỗi khung cho webp động) | box"""
import sys, json, os
from lib3d import *
import food, tokki
out, job = sys.argv[-2:]; kind, _, names = job.partition(":"); names = names.split(",")
MENU = json.loads(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "menu.js"), encoding="utf8").read().split("=", 1)[1].rstrip().rstrip(";"))
def clear():
    for o in list(bpy.data.objects):
        if o.type in ("MESH", "EMPTY"): bpy.data.objects.remove(o)
def place(n, x, y, k):
    W, H, _ = food.cells(food.SHAPES[n]); W, H = (H, W) if k % 2 else (W, H)
    o = food.make(n); o.location = (x + W / 2 - 2, 1.5 - y - H / 2, .03); o.rotation_euler.z = -math.pi / 2 * k
reset()
if kind == "thumb":
    s = stage(320, 280)
    for n in names:
        clear(); food.make(n); W, H, _ = food.cells(food.SHAPES[n]); s.camera.data.lens = 70
        aim((0, -.02, .18), 50, -16, {1: 3.35, 2: 5.1}[max(W, H)] + (.75 if H == 2 else 0)); shoot(f"{out}/{n}.png")
if kind == "who":
    s = stage(560, 640); P = tokki.build()
    pose = {"bep": ("wave", 18), "hauan": ("hold", 0), "yeudoi": ("hold", 12), "cayxe": ("hold", 24), "ngunuong": ("sleep", 40)}
    for n in names: tokki.dress(P, n); tokki.pose(P, *pose[n]); aim((0, 0, 1.86), 6, -8, 8.2); shoot(f"{out}/tokki-{n}.png")
if kind == "combo":
    s = stage(880, 720)
    for c in MENU["combos"]:
        if c["id"] not in names: continue
        clear(); b, lid = food.box(); bpy.data.objects.remove(lid)
        for q in c["put"]: place(*q)
        aim((0, -.12, .18), 50, -14, 9.6); shoot(f"{out}/combo-{c['id']}.png")
if kind == "live":  # chuỗi khung lặp cho kệ sưu tập và Tokki đi rao ở chân trang
    P = tokki.build(); s = stage(300, 330); s.eevee.taa_render_samples = 16
    act = {"bep": ("dance", 2, 0), "hauan": ("hold", 2, 0), "yeudoi": ("dance", 2, 0), "cayxe": ("laugh", 2, 0), "ngunuong": ("sleep", 5, 0), "sale": ("walk", 1, 62)}
    for n in names:
        clip, step, side = act[n]; tokki.dress(P, n); os.makedirs(f"{out}/live-{n}", exist_ok=True); aim((0, 0, 1.92), 6, -side - 6, 10.4)
        if n == "sale": P["p_mega"].hide_render = False
        for i, f in enumerate(range(0, tokki.CLIPS[clip][0], step)):
            tokki.pose(P, clip, f)
            if n == "sale": P["armR"].rotation_euler = tokki.deg(-62, -34, 0)
            shoot(f"{out}/live-{n}/{i:03d}.png")
if kind == "box":
    s = stage(300, 260); b, lid = food.box(); lid.location.z = .79; aim((0, 0, .3), 34, -16, 14); shoot(f"{out}/hop.png")
