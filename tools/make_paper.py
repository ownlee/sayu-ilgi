"""
진짜 종이처럼 보이는 질감 이미지 만들기
- 높이(요철) 지도 → 빛을 비춰 입체감 (미세한 그림자/하이라이트)
- 섬유, 얼룩, 알갱이
- 들쭉날쭉한 가장자리(데클 엣지)는 투명도로 표현
사용: python3 make_paper.py <종류: hanji|kraft> <출력경로>
"""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter, zoom

kind, out = sys.argv[1], sys.argv[2]
rng = np.random.default_rng(7 if kind == "hanji" else 21)
W, H = 1200, 900          # 3배 해상도 (화면에서는 약 400×300)
M = 36                    # 가장자리 여유(투명 영역)


def fbm(scales, weights):
    acc = np.zeros((H, W))
    for s, w in zip(scales, weights):
        small = rng.standard_normal((H // s + 2, W // s + 2))
        big = zoom(small, s, order=3)[:H, :W]
        acc += w * big
    return acc / np.abs(acc).max()


# 1) 높이 지도: 고운 입자 + 중간 굴곡
height = 0.35 * fbm([1, 2, 3], [0.5, 0.3, 0.2]) + 0.65 * fbm([10, 30, 90, 220], [0.25, 0.3, 0.25, 0.2])

# 2) 섬유
fib = Image.new("L", (W, H), 0)
d = ImageDraw.Draw(fib)
n_fibers = 700 if kind == "hanji" else 200
for _ in range(n_fibers):
    x, y = rng.uniform(-50, W + 50), rng.uniform(-50, H + 50)
    ang = rng.uniform(0, np.pi)
    length = rng.uniform(30, 260 if kind == "hanji" else 70)
    pts = []
    for t in np.linspace(0, 1, 12):
        ang += rng.normal(0, 0.12)
        x += np.cos(ang) * length / 12
        y += np.sin(ang) * length / 12
        pts.append((x, y))
    d.line(pts, fill=int(rng.uniform(60, 200)), width=int(rng.choice([1, 1, 1, 2])))
fib = np.asarray(fib.filter(ImageFilter.GaussianBlur(0.8)), dtype=float) / 255
height += (0.22 if kind == "hanji" else 0.12) * fib

# 3) 빛 비추기 (왼쪽 위에서)
h = gaussian_filter(height, 0.7)
gy, gx = np.gradient(h)
strength = 1.1
nx, ny, nz = -gx * strength, -gy * strength, np.ones_like(h)
norm = np.sqrt(nx**2 + ny**2 + nz**2)
light = np.array([-0.5, -0.6, 0.62])
light /= np.linalg.norm(light)
shade = (nx * light[0] + ny * light[1] + nz * light[2]) / norm
shade = (shade - shade.mean()) * (0.55 if kind == "hanji" else 0.5) + 1.0

# 4) 색: 바탕 + 얼룩 + 섬유 색
mottle = gaussian_filter(rng.standard_normal((H, W)), 60)
mottle /= np.abs(mottle).max()
if kind == "hanji":
    base = np.array([244, 237, 224], float)
    col = base[None, None, :] * (1 + 0.025 * mottle[..., None])
    col = col * (1 + 0.035 * fib[..., None]) - 6 * (gaussian_filter(fib, 2.5) > 0.25)[..., None] * 0  # 섬유는 살짝 밝게
else:
    base = np.array([190, 160, 122], float)
    col = base[None, None, :] * (1 + 0.07 * mottle[..., None])
    col = col * (1 - 0.1 * fib[..., None])             # 섬유는 살짝 진하게
    speck = rng.random((H, W))
    dark = gaussian_filter((speck > 0.9988).astype(float) * rng.uniform(0.3, 1, (H, W)), 0.6) * 2.2
    col = col * (1 - 0.25 * np.clip(dark, 0, 1)[..., None])
col = col * shade[..., None]
# 한쪽(오른쪽 아래)으로 아주 조금 어두워지는 빛 기울기
yy, xx = np.mgrid[0:H, 0:W]
col *= (1 - 0.035 * ((xx / W) * 0.5 + (yy / H) * 0.5))[..., None]
col = np.clip(col, 0, 255)

# 5) 들쭉날쭉한 가장자리 (데클 엣지)
dist = np.minimum.reduce([xx - M, W - 1 - M - xx, yy - M, H - 1 - M - yy]).astype(float)
edge_noise = gaussian_filter(rng.standard_normal((H, W)), 6) * 40 + gaussian_filter(rng.standard_normal((H, W)), 1.5) * 8
if kind == "hanji":
    edge_noise += fib * 6                                    # 섬유가 가장자리 밖으로 살짝
    alpha = np.clip((dist + edge_noise + 6) / 7, 0, 1)
    alpha = np.maximum(alpha, np.clip(fib * 0.7, 0, 0.6) * (dist > -14) * (dist < 2))  # 가장자리 섬유
    alpha *= 0.985
else:
    alpha = np.clip((dist + edge_noise * 0.35 + 4) / 2.5, 0, 1)

rgba = np.dstack([col, alpha * 255]).astype(np.uint8)
Image.fromarray(rgba, "RGBA").save(out, "WEBP", quality=88, method=6)
print(out, "ok")
