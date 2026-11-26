#!/usr/bin/env python3
"""
Pipeline d'images de Kevbocage.
Entrée : les PNG générés par Codex (art/out/*.png).
Sortie : public/img/*.webp redimensionnées ; les planches 4×3 sont découpées en 12 objets.
Usage : python3 outils/assets.py <dossier_png> [public/img]
"""
import re
import sys
from pathlib import Path

import numpy as np
from PIL import Image

SRC = Path(sys.argv[1] if len(sys.argv) > 1 else "art/out")
DST = Path(sys.argv[2] if len(sys.argv) > 2 else "public/img")
DST.mkdir(parents=True, exist_ok=True)

# Ordre des objets de chaque planche : lu dans le manifeste TypeScript (source unique de vérité).
MANIFESTE = Path(__file__).resolve().parent.parent / "src/ui/images.ts"
texte = MANIFESTE.read_text()
images = re.findall(r"'([a-z_0-9]+)'", texte.split("export const IMAGES")[1].split("export type")[0])
DEBUTS = {"planche_plantes_a": "plant_radis", "planche_plantes_b": "plant_chou_frise", "planche_recoltes_a": "radis",
          "planche_recoltes_b": "chou_frise", "planche_artisanat": "lait", "planche_ui": "piece"}
PLANCHES = {p: images[images.index(d):images.index(d) + 12] for p, d in DEBUTS.items()}
DECORS = re.findall(r"'([a-z_0-9]+)'", texte.split("export const DECORS")[1].split("]")[0])
TAILLE_OBJET = {"planche_ui": 192}


def rendre_alpha(im: Image.Image) -> Image.Image:
    """Garantit un canal alpha ; si le fond est uni et opaque, le détoure à partir des coins."""
    im = im.convert("RGBA")
    a = np.asarray(im)[:, :, 3]
    if a.min() < 250:
        return im
    rgb = np.asarray(im)[:, :, :3].astype(int)
    coin = np.median(np.concatenate([rgb[:8, :8].reshape(-1, 3), rgb[-8:, -8:].reshape(-1, 3), rgb[:8, -8:].reshape(-1, 3)]), axis=0)
    dist = np.abs(rgb - coin).sum(axis=2)
    alpha = np.clip((dist - 18) * 8, 0, 255).astype(np.uint8)
    arr = np.asarray(im).copy()
    arr[:, :, 3] = alpha
    print("  (détourage automatique d'un fond uni)")
    return Image.fromarray(arr)


def rogner(im: Image.Image, marge: int = 4) -> Image.Image:
    bbox = im.getchannel("A").point(lambda v: 255 if v > 12 else 0).getbbox()
    if not bbox:
        return im
    l, t, r, b = bbox
    return im.crop((max(0, l - marge), max(0, t - marge), min(im.width, r + marge), min(im.height, b + marge)))


def adapter(im: Image.Image, lmax: int, hmax: int) -> Image.Image:
    k = min(lmax / im.width, hmax / im.height, 1.0)
    return im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS) if k < 1 else im


def sauver(im: Image.Image, nom: str, qualite: int = 82) -> None:
    im.save(DST / f"{nom}.webp", "WEBP", quality=qualite, method=6)
    print(f"  {nom}.webp {im.width}×{im.height}")


def decouper(im: Image.Image, n: int = 12) -> list[Image.Image]:
    """Découpe une planche en objets : projections de l'alpha pour trouver 3 lignes puis 4 colonnes par ligne."""
    a = np.asarray(im)[:, :, 3] > 24

    def bandes(profil: np.ndarray, voulues: int) -> list[tuple[int, int]]:
        plein = profil > 0
        res, debut = [], None
        for i, v in enumerate(plein):
            if v and debut is None:
                debut = i
            if not v and debut is not None:
                res.append((debut, i))
                debut = None
        if debut is not None:
            res.append((debut, len(plein)))
        # Fusionne les fragments trop petits avec leur voisin, puis garde les plus grosses bandes.
        while len(res) > voulues:
            k = min(range(len(res) - 1), key=lambda j: res[j + 1][0] - res[j][1])
            res[k:k + 2] = [(res[k][0], res[k + 1][1])]
        return res

    morceaux = []
    for (y0, y1) in bandes(a.sum(axis=1), 3):
        for (x0, x1) in bandes(a[y0:y1].sum(axis=0), 4):
            morceaux.append(rogner(im.crop((x0, y0, x1, y1))))
    if len(morceaux) != n:
        # Repli : grille régulière.
        w, h = im.width / 4, im.height / 3
        morceaux = [rogner(im.crop((int(c * w), int(r * h), int((c + 1) * w), int((r + 1) * h)))) for r in range(3) for c in range(4)]
        print("  (découpe en grille régulière)")
    return morceaux


for png in sorted(SRC.glob("*.png")):
    nom = png.stem
    im = Image.open(png)
    print(nom)
    if nom in PLANCHES:
        objets = decouper(rendre_alpha(im))
        for cle, obj in zip(PLANCHES[nom], objets):
            t = TAILLE_OBJET.get(nom, 256)
            sauver(adapter(obj, t, t), cle)
    elif nom in DECORS:
        sauver(adapter(im.convert("RGB"), 900, 1560), nom, 80)
    elif nom.startswith("tuile_"):
        sauver(adapter(im.convert("RGB"), 192, 192), nom, 80)
    else:
        sauver(adapter(rogner(rendre_alpha(im)), 512, 512), nom)
