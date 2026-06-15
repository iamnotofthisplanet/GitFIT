#!/usr/bin/env python3
"""Generate GitFIT PNG app icons with a dependency-free SDF renderer."""
import math, struct, zlib, os

C0 = (198, 255, 61)    # lime
C1 = (77, 255, 184)    # mint
DARK = (7, 9, 11)      # near-black bg
INK = (7, 18, 10)      # logo ink

def lerp(a, b, t): return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))

def sd_round_box(px, py, cx, cy, hx, hy, r, ang=0.0):
    dx, dy = px - cx, py - cy
    if ang:
        c, s = math.cos(-ang), math.sin(-ang)
        dx, dy = dx * c - dy * s, dx * s + dy * c
    qx, qy = abs(dx) - (hx - r), abs(dy) - (hy - r)
    outside = math.hypot(max(qx, 0.0), max(qy, 0.0))
    inside = min(max(qx, qy), 0.0)
    return outside + inside - r

def sd_segment(px, py, ax, ay, bx, by, r):
    pax, pay = px - ax, py - ay
    bax, bay = bx - ax, by - ay
    h = max(0.0, min(1.0, (pax * bax + pay * bay) / (bax * bax + bay * bay)))
    dx, dy = pax - bax * h, pay - bay * h
    return math.hypot(dx, dy) - r

def cov(sd):  # 1px anti-aliased coverage
    return max(0.0, min(1.0, 0.5 - sd))

def render(size, maskable=False):
    s = size / 512.0
    cx = cy = size / 2.0
    diag = math.pi / 4
    # dumbbell geometry (in 512 space, scaled)
    ax, ay, bx, by = 206 * s, 206 * s, 306 * s, 306 * s
    perp = diag - math.pi / 2
    plates = []
    for (ex, ey, sign) in ((ax, ay, -1), (bx, by, 1)):
        plates.append((ex, ey, 46 * s, 17 * s, perp))                                  # inner plate
        plates.append((ex + sign * 30 * s * math.cos(diag), ey + sign * 30 * s * math.sin(diag),
                       34 * s, 15 * s, perp))                                           # outer plate
    buf = bytearray(size * size * 4)
    panel_h = 200 * s
    panel_r = 104 * s
    for y in range(size):
        for x in range(size):
            fx, fy = x + 0.5, y + 0.5
            t = (fx + fy) / (2 * size)
            grad = lerp(C0, C1, t)
            if maskable:
                col = grad
            else:
                pc = cov(sd_round_box(fx, fy, cx, cy, panel_h, panel_h, panel_r))
                col = lerp(DARK, grad, pc)
            # logo union coverage
            sd = sd_segment(fx, fy, ax, ay, bx, by, 14 * s)
            for (ex, ey, hl, hw, ang) in plates:
                sd = min(sd, sd_round_box(fx, fy, ex, ey, hl, hw, 7 * s, ang))
            lc = cov(sd)
            col = lerp(col, INK, lc)
            i = (y * size + x) * 4
            buf[i] = int(col[0]); buf[i+1] = int(col[1]); buf[i+2] = int(col[2]); buf[i+3] = 255
    return bytes(buf)

def write_png(path, size, rgba):
    def chunk(typ, data):
        return struct.pack(">I", len(data)) + typ + data + struct.pack(">I", zlib.crc32(typ + data) & 0xffffffff)
    raw = bytearray()
    stride = size * 4
    for y in range(size):
        raw.append(0)
        raw += rgba[y*stride:(y+1)*stride]
    out = b'\x89PNG\r\n\x1a\n'
    out += chunk(b'IHDR', struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0))
    out += chunk(b'IDAT', zlib.compress(bytes(raw), 9))
    out += chunk(b'IEND', b'')
    with open(path, 'wb') as f:
        f.write(out)

here = os.path.dirname(os.path.abspath(__file__))
for size, name, mask in [(192, 'icon-192.png', False), (512, 'icon-512.png', False),
                         (180, 'icon-180.png', False), (512, 'icon-maskable.png', True)]:
    write_png(os.path.join(here, name), size, render(size, mask))
    print('wrote', name)
