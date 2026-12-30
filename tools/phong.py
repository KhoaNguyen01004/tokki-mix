"""Phồng ảnh thành 3D, không cần AI: python tools/phong.py vào.png ra.glb [--cao .22] [--dai 1.0] [--chi-tiet .05] [--luoi 72] [--mem 1.0]
Ảnh vào phải có nền trong. Độ dày lấy từ khoảng cách tới viền, chi tiết lấy từ sáng tối của ảnh. --dai kéo dài ảnh chụp xiên cho thành nhìn từ trên."""
import argparse, io, json, struct
import numpy as np
from PIL import Image, ImageFilter

def smooth(z, n=4):
    for _ in range(n): z = (z * 2 + np.roll(z, 1, 0) + np.roll(z, -1, 0) + np.roll(z, 1, 1) + np.roll(z, -1, 1)) / 6
    return z

def inflate(src, high=.22, stretch=1.0, detail=.05, n=72, tex=512, power=1.0):
    im = Image.open(src).convert("RGBA"); im.putalpha(im.getchannel("A").filter(ImageFilter.MinFilter(9))); im = im.crop(im.getchannel("A").getbbox()); w, h = im.width, int(im.height * stretch)
    k = tex / max(w, h); im = im.resize((max(8, int(w * k)), max(8, int(h * k))), Image.LANCZOS); W, H = im.size
    A = np.asarray(im.getchannel("A"), float) / 255; rgb = np.asarray(im.convert("RGB"), float)
    # khoảng cách tới viền: bào mòn dần (đủ nhanh ở cỡ 512)
    m = A > .5; m[0] = m[-1] = False; m[:, 0] = m[:, -1] = False; dist = np.zeros_like(A); cur = m.copy()
    while cur.any():
        dist += cur; cur = cur & np.roll(cur, 1, 0) & np.roll(cur, -1, 0) & np.roll(cur, 1, 1) & np.roll(cur, -1, 1)
    top = np.percentile(dist[m], 96); d = np.clip(dist / top, 0, 1); dome = np.sqrt(np.clip(1 - (1 - d) ** 2, 0, 1)) ** power
    L = Image.fromarray((rgb @ [.3, .59, .11]).astype("uint8")); near = np.asarray(L.filter(ImageFilter.GaussianBlur(2.5)), float); far = np.asarray(L.filter(ImageFilter.GaussianBlur(26)), float)
    z = high * dome + detail * np.clip((near - far) / 90, -1, 1) * np.clip(d * 3, 0, 1); z = smooth(z)
    # tô màu tràn ra ngoài viền để mép không bị lem nền
    fill = im.convert("RGB"); mask = Image.fromarray((m * 255).astype("uint8")); src_rgb = rgb.copy(); got = np.asarray(mask.filter(ImageFilter.MinFilter(5))) > 0
    for _ in range(60):
        if got.all(): break
        acc = np.zeros_like(src_rgb); cnt = np.zeros(got.shape)
        for dy, dx in ((2, 0), (-2, 0), (0, 2), (0, -2)): g = np.roll(got, (dy, dx), (0, 1)); acc += np.roll(src_rgb, (dy, dx), (0, 1)) * g[..., None]; cnt += g
        new = ~got & (cnt > 0); src_rgb[new] = acc[new] / cnt[new][:, None]; got |= new
    fill = Image.fromarray(src_rgb.clip(0, 255).astype("uint8"))
    # lưới: kéo đỉnh ở mép về đúng viền
    step = max(W, H) / n; nx, ny = int(W / step) + 2, int(H / step) + 2; gx = np.linspace(0, W - 1, nx); gy = np.linspace(0, H - 1, ny)
    ins = lambda x, y: m[int(np.clip(round(y), 0, H - 1)), int(np.clip(round(x), 0, W - 1))]
    val = np.array([[ins(x, y) for x in gx] for y in gy]); use = val.copy(); use[1:] |= val[:-1]; use[:-1] |= val[1:]; use[:, 1:] |= val[:, :-1]; use[:, :-1] |= val[:, 1:]
    P = np.array([[(x, y) for x in gx] for y in gy], float); cy, cx = np.argwhere(m).mean(0)
    for j in range(ny):
        for i in range(nx):
            if use[j, i] and not val[j, i]:
                a = P[j, i].copy(); nb = [P[q, p] for q, p in ((j - 1, i), (j + 1, i), (j, i - 1), (j, i + 1)) if 0 <= q < ny and 0 <= p < nx and val[q, p]]
                if not nb: use[j, i] = False; continue
                b = np.mean(nb, 0)
                for _ in range(9):
                    c = (a + b) / 2
                    if ins(*c): b = c
                    else: a = c
                P[j, i] = b
    ids = -np.ones((ny, nx), int); ids[use] = np.arange(use.sum()); xy = P[use]; edge = ~val[use]; s = 1 / max(W, H)
    zz = np.array([z[int(np.clip(round(y), 0, H - 1)), int(np.clip(round(x), 0, W - 1))] for x, y in xy]); zz[edge] = high * .05
    up = np.stack([(xy[:, 0] - W / 2) * s, zz, (xy[:, 1] - H / 2) * s], 1); dn = up.copy(); dn[:, 1] = np.where(edge, up[:, 1], -zz * .28); uv = np.stack([xy[:, 0] / W, xy[:, 1] / H], 1)
    F = []
    for j in range(ny - 1):
        for i in range(nx - 1):
            a, b, c, e = ids[j, i], ids[j, i + 1], ids[j + 1, i], ids[j + 1, i + 1]
            if b >= 0 and c >= 0:
                if a >= 0 : F.append((a, c, b))
                if e >= 0: F.append((b, c, e))
            elif a >= 0 and e >= 0:
                if b >= 0: F.append((a, e, b))
                if c >= 0: F.append((a, c, e))
    F = np.array(F); N = len(up); V = np.concatenate([up, dn]); UV = np.concatenate([uv, uv]); F = np.concatenate([F, F[:, ::-1] + N])
    nrm = np.zeros_like(V); fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    for q in range(3): np.add.at(nrm, F[:, q], fn)
    nrm[:N][edge] += nrm[N:][edge]; nrm[N:][edge] = nrm[:N][edge]; nrm /= np.linalg.norm(nrm, axis=1, keepdims=True) + 1e-9
    return V, nrm, UV, F, fill

def block(src, x=1.0, y=.62, z=.9, r=.09, n=7):
    """Khối vuông bo góc (đậu hũ), phủ ảnh mặt cắt lên cả 6 mặt."""
    V, N, UV, F = [], [], [], []; half = np.array([x, y, z]) / 2
    for ax in range(3):
        for sg in (1, -1):
            a, b = (ax + 1) % 3, (ax + 2) % 3; base = len(V)
            for i in range(n + 1):
                for j in range(n + 1):
                    c = np.zeros(3); c[ax] = sg * half[ax]; c[a] = (i / n * 2 - 1) * half[a]; c[b] = (j / n * 2 - 1) * half[b]; core = np.clip(c, -(half - r), half - r); d = c - core; l = np.linalg.norm(d) or 1; V.append(core + d / l * r); N.append(d / l); UV.append((i / n, j / n))
            for i in range(n):
                for j in range(n):
                    q = base + i * (n + 1) + j; t = [(q, q + n + 1, q + 1), (q + 1, q + n + 1, q + n + 2)]; F += t if sg > 0 else [k[::-1] for k in t]
    return np.array(V) + [0, y / 2, 0], np.array(N), np.array(UV), np.array(F), Image.open(src).convert("RGB").resize((256, 256))

def glb(path, V, N, UV, F, im, rough=.45):
    b = io.BytesIO(); im.save(b, "WEBP", quality=86); I = F.astype("uint32" if len(V) > 65535 else "uint16").reshape(-1); parts = [V.astype("float32").tobytes(), N.astype("float32").tobytes(), UV.astype("float32").tobytes(), I.tobytes(), b.getvalue()]
    views, buf = [], b""
    for p in parts: views.append({"buffer": 0, "byteOffset": len(buf), "byteLength": len(p)}); buf += p + b"\0" * (-len(p) % 4)
    acc = [{"bufferView": 0, "componentType": 5126, "count": len(V), "type": "VEC3", "min": V.min(0).tolist(), "max": V.max(0).tolist()}, {"bufferView": 1, "componentType": 5126, "count": len(V), "type": "VEC3"}, {"bufferView": 2, "componentType": 5126, "count": len(V), "type": "VEC2"}, {"bufferView": 3, "componentType": 5125 if I.dtype == "uint32" else 5123, "count": len(I), "type": "SCALAR"}]
    j = {"asset": {"version": "2.0"}, "extensionsUsed": ["EXT_texture_webp"], "extensionsRequired": ["EXT_texture_webp"], "scene": 0, "scenes": [{"nodes": [0]}], "nodes": [{"mesh": 0}], "meshes": [{"primitives": [{"attributes": {"POSITION": 0, "NORMAL": 1, "TEXCOORD_0": 2}, "indices": 3, "material": 0}]}], "materials": [{"pbrMetallicRoughness": {"baseColorTexture": {"index": 0}, "metallicFactor": 0, "roughnessFactor": rough}}], "textures": [{"extensions": {"EXT_texture_webp": {"source": 0}}}], "images": [{"bufferView": 4, "mimeType": "image/webp"}], "accessors": acc, "bufferViews": views, "buffers": [{"byteLength": len(buf)}]}
    js = json.dumps(j).encode(); js += b" " * (-len(js) % 4)
    with open(path, "wb") as f: f.write(struct.pack("<III", 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(buf)) + struct.pack("<II", len(js), 0x4E4F534A) + js + struct.pack("<II", len(buf), 0x004E4942) + buf)

if __name__ == "__main__":
    a = argparse.ArgumentParser(); a.add_argument("vao"); a.add_argument("ra"); a.add_argument("--cao", type=float, default=.22); a.add_argument("--dai", type=float, default=1); a.add_argument("--chi-tiet", type=float, default=.05); a.add_argument("--luoi", type=int, default=72); a.add_argument("--mem", type=float, default=1); a.add_argument("--khoi", action="store_true"); a.add_argument("--nham", type=float, default=.45); o = a.parse_args()
    V, N, UV, F, im = block(o.vao) if o.khoi else inflate(o.vao, o.cao, o.dai, o.chi_tiet, o.luoi, power=o.mem); assert np.isfinite(V).all() and F.max() < len(V); glb(o.ra, V, N, UV, F, im, o.nham); print(o.ra, len(V), "dinh", len(F), "tam giac")
