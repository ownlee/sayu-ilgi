"""
책장 나무 질감 만들기 (사진처럼 차분하게)
- back  : 세로 널판 4장(각 120px)으로 이어지는 뒤판. 가로로 반복해도 이음매가 널판 틈처럼 보임
- board : 선반 판 (위 모서리 밝고 앞면은 어두움)
- post  : 옆 기둥
결은 아주 가늘고 낮게. 물결치는 큰 나이테는 쓰지 않음.
사용: python3 make_wood.py <back|board|post> <출력경로>
"""
import sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

kind, out = sys.argv[1], sys.argv[2]
rng = np.random.default_rng({"back": 11, "board": 5, "post": 23}[kind])

if kind == "back":
    W, H, PLANK = 480, 900, 160
elif kind == "board":
    W, H, PLANK = 1200, 48, 0
else:
    W, H, PLANK = 60, 900, 0

vertical = kind in ("back", "post")  # 결 방향이 세로인가

def grain(sigma_along, sigma_across, amp=1.0):
    """한쪽으로만 길게 늘어난 잔결"""
    n = rng.standard_normal((H, W))
    sy, sx = (sigma_along, sigma_across) if vertical else (sigma_across, sigma_along)
    g = gaussian_filter(n, (sy, sx))
    return amp * g / (np.abs(g).std() + 1e-6)

# 1) 아주 가는 결 + 조금 굵은 결
fine = grain(26, 0.55, 1.0) * 0.5 + grain(70, 1.4, 1.0) * 0.5

# 2) 넓게 번지는 색 얼룩 (나무마다 조금씩 다른 색)
blotch = gaussian_filter(rng.standard_normal((H, W)), (60, 60))
blotch /= np.abs(blotch).std() + 1e-6

# 3) 드문드문 짙은 결 한두 줄 (나이테 느낌만, 물결 없이)
streak = gaussian_filter(rng.standard_normal((H, W)), (140, 2.2) if vertical else (2.2, 140))
streak /= np.abs(streak).std() + 1e-6
streak = np.clip(streak - 1.15, 0, None)

base = {"back": np.array([84, 56, 39], float),
        "board": np.array([110, 76, 52], float),
        "post": np.array([96, 64, 44], float)}[kind]

tint = 1 + 0.018 * fine + 0.03 * blotch - 0.05 * streak
col = base[None, None, :] * tint[..., None]
# 결이 짙은 곳은 붉은기가 조금 더 돌게
col[..., 0] *= 1 + 0.006 * fine
col[..., 2] *= 1 - 0.008 * fine

yy, xx = np.mgrid[0:H, 0:W].astype(float)

if kind == "back":
    # 널판마다 색을 아주 조금 다르게 + 널판 사이 틈
    idx = (xx // PLANK).astype(int)
    shift = np.array([1.0, 0.985, 1.012])[np.clip(idx, 0, 2)]
    col *= shift[..., None]
    edge = xx % PLANK
    seam = np.clip(1 - edge / 1.6, 0, 1)
    col *= (1 - 0.13 * seam)[..., None]  # 널판 사이 틈은 아주 옅게
    col *= (1 - 0.16 * (yy / H) ** 1.3)[..., None]                      # 아래로 갈수록 살짝 그늘
elif kind == "board":
    t = yy / H
    col *= (1 + 0.30 * np.clip(1 - t / 0.16, 0, 1))[..., None]  # 위 모서리 빛
    col *= (1 - 0.52 * np.clip((t - 0.26) / 0.74, 0, 1) ** 1.2)[..., None]  # 앞면은 어둡게
else:
    col *= (1 - 0.5 * np.clip((xx - W * 0.45) / (W * 0.55), 0, 1) ** 1.3)[..., None]  # 기둥 안쪽 그늘

Image.fromarray(np.clip(col, 0, 255).astype(np.uint8), "RGB").save(out, "WEBP", quality=88, method=6)
print(out, "ok")
