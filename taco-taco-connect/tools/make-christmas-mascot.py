#!/usr/bin/env python3
"""
Dress the mascot for Christmas.

    pip install opencv-python-headless numpy pillow
    python3 tools/make-christmas-mascot.py [--debug]

Writes assets/mascot-xmas{,-dawn,-sleep}.{webp,png} plus the half-width WebP
each one needs for its srcset. Re-run after tools/extract-mascot.py, and after
make-sleeping-mascot.py, which this reads.

THE HAT IS A SANTA SOMBRERO, NOT A SANTA HAT. He is the mascot of a Mexican
restaurant and the sombrero is most of what makes him recognisably theirs; swap
it for a Santa hat and he is just a taco in a Santa hat. So the sombrero keeps
its shape and gains Christmas: its brown is recoloured to Santa red, white fur
trims the brim, and the crown's point wears a pom-pom. The red and green zigzag
band already on it is left alone, because it was already Christmas colours.

The recolour moves hue and saturation only and keeps each pixel's value, so the
illustrator's shading, highlights and black linework all survive. Painting flat
red over the mask would have thrown that away and the hat would have gone dead.

The hat sits in the same place in all three poses, because the sleeping and
morning poses only ever moved arms and faces. So one routine dresses all three.

The candy cane is drawn, like the coffee mug it replaces: flat fills inside a
heavy outline, the grammar the rest of the logo uses. It goes in the raised
right fist, which is in the same spot awake and at dawn, so one placement does
both. The sleeping pose does not get one: his arms are down and he is asleep.
"""
import pathlib
import sys

import cv2
import numpy as np

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from mascot_lib import Art, over, save_set          # noqa: E402

# ---- the morning pose, copied from make-coffee-mascot.py so the two agree ----
ARM_BOX_L = (0, 214, 140, 400)
PIVOT_L = (245.0, 425.0)
SWING_L = 112.0
CUT_GROW = 15
LID_COVER, LID_LIFT = 0.55, 0.05

CANE = (978, 250, 196, 30)      # x, y of the foot, then length and thickness
INK = (9, 5, 4)                 # the artwork's own linework
CANE_WHITE = (242, 248, 255)
CANE_RED = (44, 38, 206)
FUR = (238, 246, 252)
FUR_SHADE = (206, 218, 230)

DEBUG = "--debug" in sys.argv
root = pathlib.Path(__file__).resolve().parent.parent
assets = root / "assets"


# =============================================================================
# The Santa sombrero
# =============================================================================
def hat_masks(art):
    """The sombrero's brown mass, and the crown point standing above it.

    Two different tests, because one does not do both. The brim and crown are
    found by colour: a narrow brown band that the taco shell's yellow and the
    band's green both fall outside of. Widening that filter far enough to also
    catch the crown point's lit gold makes it leak straight through the
    forehead, so the point is found by position instead: above the brim there
    is nothing else in the artwork but the point.
    """
    H = art.hsv[..., 0].astype(int)
    S = art.hsv[..., 1].astype(int)
    V = art.hsv[..., 2].astype(int)
    brown = (art.alpha > 200) & (H >= 5) & (H <= 22) & (S > 90) & (V > 40) & (V < 200)
    upper = brown.copy()
    upper[int(art.h * 0.46):, :] = False
    n, lbl, st, _ = cv2.connectedComponentsWithStats(upper.astype(np.uint8), 8)
    if n < 2:
        sys.exit("could not find the sombrero; check the artwork")
    brim_id = max(range(1, n), key=lambda i: st[i, 4])
    brim = lbl == brim_id
    brim_top = st[brim_id, 1]

    # the crown point: the one opaque thing above the brim, ignoring the raised
    # fists out at the edges
    band = (art.alpha > 60)
    band[brim_top + 10:, :] = False
    band[:, :int(art.w * 0.34)] = False
    band[:, int(art.w * 0.68):] = False
    cn, clbl, cst, _ = cv2.connectedComponentsWithStats(band.astype(np.uint8), 8)
    peak = None
    if cn > 1:
        pid = max(range(1, cn), key=lambda i: cst[i, 4])
        if cst[pid, 4] > 2000:
            peak = clbl == pid
    return brim, peak


def recolour_to_red(bgr, mask):
    """Hue and saturation to Santa red; value untouched, so shading survives."""
    hsv = cv2.cvtColor(bgr, cv2.COLOR_BGR2HSV).astype(np.int16)
    h, s, v = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    h[mask] = 177                       # just shy of 180: a warm Christmas red
    s[mask] = np.clip(s[mask].astype(np.float32) * 1.22 + 46, 0, 255).astype(np.int16)
    # lift the darkest browns a little or the brim reads as near-black maroon
    v[mask] = np.clip(v[mask].astype(np.float32) * 1.06 + 16, 0, 255).astype(np.int16)
    return cv2.cvtColor(np.clip(hsv, 0, 255).astype(np.uint8), cv2.COLOR_HSV2BGR)


def santa_sombrero(art, bgr, alpha, dbg=None):
    brim, peak = hat_masks(art)
    hat = brim | (peak if peak is not None else np.zeros_like(brim))
    rgb = recolour_to_red(bgr, hat)

    # ---- fur along the brim's lower edge ------------------------------------
    # Column by column rather than as a fitted shape: the brim is not an
    # ellipse, and an ellipse only touched it out at the wings.
    fur = np.zeros_like(alpha)
    cols = np.where(brim.any(0))[0]
    for x in cols:
        ys = np.where(brim[:, x])[0]
        bottom = ys.max()
        fur[max(0, bottom - 26):bottom + 1, x] = 255
    fur = (fur > 0) & brim
    rgb[fur] = FUR
    shade = (cv2.dilate(fur.astype(np.uint8), np.ones((9, 9), np.uint8)) > 0) & brim & ~fur
    rgb[shade] = FUR_SHADE

    # ---- a pom-pom on the crown's point -------------------------------------
    if peak is not None:
        ys, xs = np.where(peak)
        tip_y = ys.min()
        tip_x = int(xs[ys <= tip_y + 18].mean())
        r = 46
        pom = np.zeros_like(alpha)
        cv2.circle(pom, (tip_x, tip_y + r - 14), r, 255, -1)
        ink = cv2.dilate(pom, np.ones((11, 11), np.uint8))
        rgb[ink > 0] = INK
        rgb[pom > 0] = FUR
        cv2.circle(rgb, (tip_x - int(r * 0.32), tip_y + int(r * 0.52)),
                   max(6, r // 4), (255, 255, 255), -1, cv2.LINE_AA)
        alpha[ink > 0] = 255

    if dbg is not None:
        dbg["hat"] = hat
        dbg["band"] = fur
    return rgb, alpha


# =============================================================================
# The candy cane
# =============================================================================
def candy_cane(rgb, alpha):
    x, y, length, th = CANE
    centre = np.zeros_like(alpha)
    # shaft, then a hook curling over to the left
    cv2.line(centre, (x, y), (x, y - length), 255, th, cv2.LINE_AA)
    cv2.ellipse(centre, (x - int(th * 1.15), y - length),
                (int(th * 1.15), int(th * 1.0)), 0, 0, -180, 255, th, cv2.LINE_AA)
    body = centre > 40
    ink = cv2.dilate(body.astype(np.uint8), np.ones((11, 11), np.uint8)) > 0

    rgb[ink] = INK
    rgb[body] = CANE_WHITE
    # diagonal stripes, clipped to the cane
    yy, xx = np.mgrid[0:rgb.shape[0], 0:rgb.shape[1]]
    stripe = (((xx * 0.84 + yy * 0.54) / 26.0) % 1.0) < 0.46
    rgb[body & stripe] = CANE_RED
    alpha[ink] = 255
    return rgb, alpha


# =============================================================================
# Poses
# =============================================================================
def dressed(src_name, with_cane, dbg=None):
    art = Art(assets / src_name)
    bgr = art.src[..., :3].copy()
    alpha = art.alpha.copy()
    bgr, alpha = santa_sombrero(art, bgr, alpha, dbg)
    if with_cane:
        bgr, alpha = candy_cane(bgr, alpha)
    return art, bgr, alpha


def morning():
    """Rebuilt from the awake art rather than un-drawing the coffee mug."""
    art = Art(assets / "mascot.png")
    f = art.face()
    m = art.src.astype(np.float32)
    L = art.arm(*ARM_BOX_L)
    base = m.copy()
    base[cv2.dilate(L.astype(np.uint8) * 255, np.ones((CUT_GROW, CUT_GROW), np.uint8)) > 0] = 0
    armL = m.copy()
    armL[~L] = 0
    comp = over(np.zeros_like(m), art.rotate(armL, PIVOT_L, SWING_L))
    comp = over(comp, base)
    bgr = np.clip(comp[..., :3], 0, 255).astype(np.uint8)
    alpha = np.clip(comp[..., 3], 0, 255).astype(np.uint8)

    for (cx, cy, rx, ry), blob in zip(f["eyes"], f["eye_blobs"]):
        ys, xs = np.where(blob)
        top, W, H = ys.min(), xs.max() - xs.min(), ys.max() - ys.min()
        lid = np.zeros_like(alpha)
        cv2.ellipse(lid, (cx, int(top - H * LID_LIFT)),
                    (int(W * 0.62), int(H * (LID_COVER + LID_LIFT))), 0, 0, 360, 255, -1)
        bgr[(lid > 0) & blob] = INK

    bgr, alpha = santa_sombrero(art, bgr, alpha)
    bgr, alpha = candy_cane(bgr, alpha)
    return bgr, alpha


dbg = {} if DEBUG else None
jobs = []
_, b, a = dressed("mascot.png", True, dbg); jobs.append(("mascot-xmas", b, a))
b, a = morning();                           jobs.append(("mascot-xmas-dawn", b, a))
_, b, a = dressed("mascot-sleep.png", False); jobs.append(("mascot-xmas-sleep", b, a))

for stem, b, a in jobs:
    save_set(b, a, assets, stem)

if DEBUG and dbg:
    art = Art(assets / "mascot.png")
    d = art.src[..., :3].copy()
    d[dbg["hat"]] = (0, 0, 255)
    d[dbg["band"]] = (0, 255, 0)
    cv2.imwrite(str(root / "mascot-xmas-debug.png"), d)
    print("  wrote mascot-xmas-debug.png")
