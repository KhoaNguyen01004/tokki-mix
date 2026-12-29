"""Xuất tokki.glb (kèm hoạt cảnh) và food.glb. blender -b -P export3d.py -- <thư mục ra> tokki|food"""
import sys
from lib3d import *
out, what = sys.argv[-2:]
reset(); scn = bpy.context.scene; scn.render.fps = 24
if what == "tokki":
    import tokki
    P = tokki.build(); scn.render.fps = tokki.FPS; tokki.pose(P, "idle", 0)
    for clip, (n, *_) in tokki.CLIPS.items():
        for o in (P[k] for k in tokki.NODES): o.animation_data_create(); o.animation_data.action = bpy.data.actions.new(f"{clip}_{o.name}")
        for f in range(n + 1):
            tokki.pose(P, clip, f)
            for o in (P[k] for k in tokki.NODES):
                for ch in ("location", "rotation_euler", "scale"): o.keyframe_insert(ch, frame=f)
        for o in (P[k] for k in tokki.NODES):
            ad = o.animation_data; act, slot = ad.action, ad.action_slot; ad.action = None
            tr = ad.nla_tracks.new(); tr.name = clip; st = tr.strips.new(clip, 0, act); st.action_slot = slot; tr.mute = True
    tokki.pose(P, "idle", 0)
else:
    import food
    for n in food.SHAPES: food.make(n)
    food.box()
for o in bpy.data.objects:
    for k in list(o.keys()): del o[k]
bpy.ops.export_scene.gltf(filepath=f"{out}/{what}.glb", export_format="GLB", export_animations=what == "tokki", export_animation_mode="NLA_TRACKS", export_vertex_color="MATERIAL", export_all_vertex_colors=False, export_texcoords=False, export_optimize_animation_size=False, export_yup=True)
print("DONE", what)
