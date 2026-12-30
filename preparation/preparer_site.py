"""Prépare les données et les images du site à partir du dossier TP_Mozambique.

Lancer avec l'environnement sep-ensae : python preparer_site.py
Écrit donnees/donnees.js, donnees/districts.csv et les images des cartes.
"""
import json
import warnings
from pathlib import Path

import geopandas as gpd
import numpy as np
import pandas as pd
import rasterio
import statsmodels.formula.api as smf
from esda.moran import Moran_Local
from libpysal import weights
from matplotlib.colors import LinearSegmentedColormap
from PIL import Image
from scipy import ndimage
from rasterio.features import geometry_mask
from rasterio.transform import from_origin
from rasterio.vrt import WarpedVRT
from statsmodels.stats.multitest import multipletests

warnings.filterwarnings("ignore")
ICI = Path(__file__).resolve().parent
SITE = ICI.parent
DON = SITE.parent / "TP_Mozambique" / "donnees"
TP4 = DON.parent / "TP4_projections_cartographie_gee" / "gee" / "sorties"
GPKG = DON / "mozambique_indicateurs.gpkg"
CRS, GRAINE, ECHELLE, MARGE = 32736, 20270101, 2000, 6       # 1 unité du dessin = 2 km

tous = gpd.read_file(GPKG, layer="departements").to_crs(CRS)
reg = gpd.read_file(GPKG, layer="regions").to_crs(CRS)
dep = tous[tous["population"] > 0].reset_index(drop=True)

# --- Statistiques, avec les mêmes calculs que dans les TP 3, 6 et 7 ---
w = weights.Queen.from_dataframe(dep, use_index=False)
w.transform = "r"
acces, pluie, pop = dep["acces_pied_min"], dep["pluie_normale_mm"], dep["population"]

lisa = Moran_Local(acces.values, w, permutations=9999, seed=GRAINE)
p = lisa.p_sim.copy()
p[w.islands] = 1
quadrant = np.array(["", "HH", "LH", "LL", "HL"])[lisa.q]
dep["lisa"] = np.where(p < 0.05, quadrant, "")
dep["lisa_bh"] = np.where(multipletests(p, 0.05, "fdr_bh")[1] < 0.05, quadrant, "")



def moran_i(x):
    """Indice de Moran comme spdep (zero.policy) : Ibo compte dans la moyenne, mais pas dans n."""
    z = np.asarray(x, dtype=float) - np.mean(x)
    return (w.n - len(w.islands)) / w.s0 * (z @ (w.sparse @ z)) / (z @ z)


moran = {"pluie": moran_i(pluie), "acces": moran_i(acces),
         "densite": moran_i(np.log(dep["densite_hab_km2"])), "paludisme": moran_i(dep["pfpr_2022"])}

X = pd.DataFrame({"y": np.log(acces), "d": np.log(dep["densite_hab_km2"]), "p": pluie / 100})
mco = smf.ols("y ~ p + d", data=X).fit()
dep["residu"] = mco.resid
seuils = np.quantile(mco.resid, np.linspace(0, 1, 7))          # 6 classes de même effectif, comme dans le TP7
dep["classe_residu"] = np.digitize(mco.resid, seuils[1:-1], right=True)
e, wm = mco.resid.values, w.full()[0]
moran_residus = len(dep) / wm.sum() * (e @ wm @ e) / (e @ e)

# NDVI de janvier à mars 2023, par district (table du TP4)
ndvi = pd.read_csv(TP4 / "tp4_ndvi_departements_2023.csv", dtype={"shapeID": str}).set_index("shapeID")["ndvi_2023"]
dep["ndvi"] = dep["code_dep"].map(ndvi)

part = dep["part_pop_plus_1h_pied"]
dep["enclavement"] = np.select([part < 0.2, part < 0.5], [0, 1], 2)

centres = dep.geometry.centroid


def driftmap(coord):
    """Moyenne et médiane de la pluie dans 6 bandes de même largeur, comme dans le TP3."""
    b = np.linspace(coord.min(), coord.max(), 7)
    k = np.clip(np.digitize(coord, b[1:-1], right=True), 0, 5)
    g = pluie.groupby(k)
    return b, {"moy": g.mean().round().astype(int).tolist(), "med": g.median().round().astype(int).tolist(),
               "n": g.size().tolist()}


bornes_y, drift_y = driftmap(centres.y)
bornes_x, drift_x = driftmap(centres.x)
histo, _ = np.histogram(acces, bins=np.arange(0, 261, 20))

# --- Tracés SVG ---
xmin, ymin, xmax, ymax = tous.total_bounds
x0, y0 = xmin - MARGE * ECHELLE, ymax + MARGE * ECHELLE
largeur, hauteur = (xmax - xmin) / ECHELLE + 2 * MARGE, (ymax - ymin) / ECHELLE + 2 * MARGE


def trace(geom, ox=x0, oy=y0, ech=ECHELLE, nd=1, mini=0):
    """Transforme une géométrie en tracé SVG, sans les morceaux plus petits que mini (en unités du dessin)."""
    parties = sorted(getattr(geom, "geoms", [geom]), key=lambda g: -g.area)
    d = []
    for i, poly in enumerate(parties):
        if i and poly.area / ech ** 2 < mini:
            continue
        for anneau in [poly.exterior, *poly.interiors]:
            pts = [(round((x - ox) / ech, nd), round((oy - y) / ech, nd)) for x, y in anneau.coords]
            pts = [q for k, q in enumerate(pts) if k == 0 or q != pts[k - 1]]
            if len(pts) > 3:
                d.append("M" + "L".join(f"{a:g} {b:g}" for a, b in pts[:-1]) + "Z")
    return "".join(d)


simple = tous.copy()
simple["geometry"] = simple.geometry.simplify_coverage(1500)
formes = simple.set_index("code_dep").geometry
reg_s = reg.copy()
reg_s["geometry"] = reg_s.geometry.simplify_coverage(1500)


def nom(t):
    return t.replace(" Da ", " da ").replace(" De ", " de ").replace(" Do ", " do ")


districts = [{"n": nom(r.departement), "r": r.region, "p": round(r.pluie_normale_mm), "a": round(r.acces_pied_min),
              "h": round(r.part_pop_plus_1h_pied * 100), "pop": int(round(r.population)), "k": round(r.densite_hab_km2, 1), "e": int(r.enclavement),
              "l": r.lisa, "b": r.lisa_bh, "v": None if np.isnan(r.ndvi) else round(r.ndvi, 2),
              "s": round(r.residu, 2), "q": int(r.classe_residu), "d": trace(formes[r.code_dep], mini=0.3)} for r in dep.itertuples()]
districts.sort(key=lambda t: t["n"])
regions = []
for r in reg_s.merge(reg.drop(columns="geometry")[["code_region"]], on="code_region").itertuples():
    c = r.geometry.representative_point()
    regions.append({"n": r.region, "p": round(r.pluie_normale_mm), "a": round(r.acces_pied_min),
                    "h": round(r.part_pop_plus_1h_pied * 100), "pop": int(r.population), "km2": round(r.superficie_km2),
                    "x": round((c.x - x0) / ECHELLE, 1), "y": round((y0 - c.y) / ECHELLE, 1),
                    "d": trace(r.geometry, mini=0.3)})

# Situation en Afrique
af = gpd.read_file(ICI / "afrique.geojson").to_crs("ESRI:102022")
ax0, ay0, ax1, ay1 = af.total_bounds
ech_af = (ax1 - ax0) / 400
afrique = [{"n": r.name_long, "d": trace(r.geometry, ax0, ay1, ech_af, mini=0.5)} for r in af.itertuples()]

donnees = {
    "vue": [round(largeur, 1), round(hauteur, 1)], "vueAfrique": [400, round((ay1 - ay0) / ech_af)],
    "districts": districts, "regions": regions, "afrique": afrique,
    "lac": trace(formes[tous.loc[tous["departement"] == "Lago Niassa", "code_dep"].iloc[0]]),
    "driftY": {"b": [round((y0 - b) / ECHELLE, 1) for b in bornes_y], **drift_y},
    "driftX": {"b": [round((b - x0) / ECHELLE, 1) for b in bornes_x], **drift_x},
    "residus": {"seuils": [round(float(v), 2) for v in seuils], "moran": round(float(moran_residus), 2)},
    "histo": [int(v) for v in histo],
    "moran": {k: round(float(v), 2) for k, v in moran.items()},
    "resume": {"n": len(dep), "population": int(pop.sum()), "moyenne": round(acces.mean(), 1),
               "mediane": round(acces.median(), 1), "ponderee": round(np.average(acces, weights=pop), 1),
               "enclavement": [int((dep["enclavement"] == i).sum()) for i in range(3)],
               "lisa": dep["lisa"].value_counts().to_dict(), "lisa_bh": dep["lisa_bh"].value_counts().to_dict(),
               "r2": round(mco.rsquared, 2), "densite_double": round((2 ** mco.params["d"] - 1) * 100, 1),
               "pluie_100mm": round((np.exp(mco.params["p"]) - 1) * 100, 1)},
}
(SITE / "donnees" / "donnees.js").write_text(
    "window.MOZ = " + json.dumps(donnees, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
table = pd.DataFrame([{k: v for k, v in t.items() if k != "d"} for t in districts]).rename(columns={
    "n": "district", "r": "province", "p": "pluie_normale_mm", "a": "acces_pied_min", "h": "part_plus_1h_pct",
    "pop": "population_2020", "k": "densite_hab_km2", "e": "enclavement", "l": "lisa_p05", "b": "lisa_benjamini_hochberg",
    "v": "ndvi_2023", "s": "residu_regression"}).drop(columns="q")
table["enclavement"] = table["enclavement"].map({0: "faible", 1: "modéré", 2: "fort"})
table.to_csv(SITE / "donnees" / "districts.csv", index=False, encoding="utf-8")

# --- Images des cartes, sur le même cadre que les tracés ---
PIX = 1250                                             # mètres
nl, nh = round(largeur * ECHELLE / PIX), round(hauteur * ECHELLE / PIX)
transfo = from_origin(x0, y0, PIX, PIX)
lac = tous[tous["departement"] == "Lago Niassa"]
hors = geometry_mask(reg.geometry, (nh, nl), transfo) | ~geometry_mask(lac.geometry, (nh, nl), transfo)
RAMPES = {
    "pluie": {"clair": ["#E3EFFC", "#9DC8F7", "#4A97EA", "#1B64BE", "#0B2F66"],
              "sombre": ["#14345E", "#1F5AA6", "#3F8BE0", "#8DC0F6", "#E3F0FF"]},
    "acces": {"clair": ["#FFF1E3", "#FBC592", "#EE8A3A", "#B9540F", "#5E2503"],
              "sombre": ["#FFE9D2", "#F6B577", "#DB7A2B", "#8A4414", "#43261A"]},
}
for cle, fichier, bas, haut in (("pluie", "pluie_normale_1991_2020.tif", 400, 1700),
                                ("acces", "acces_soins_pied_2020.tif", 0, 300)):
    with rasterio.open(DON / "rasters" / fichier) as r, WarpedVRT(
            r, crs=CRS, transform=transfo, width=nl, height=nh, resampling=rasterio.enums.Resampling.bilinear) as v:
        a = v.read(1, masked=True).filled(np.nan).astype(float)
    a[hors] = np.nan
    print(cle, "valeurs :", np.nanmin(a).round(), np.nanpercentile(a, [1, 50, 99]).round(), np.nanmax(a).round())
    for theme, couleurs in RAMPES[cle].items():
        rgba = (LinearSegmentedColormap.from_list("r", couleurs)(np.clip((a - bas) / (haut - bas), 0, 1)) * 255).astype("uint8")
        rgba[..., 3] = np.where(np.isnan(a), 0, 255)
        Image.fromarray(rgba).save(SITE / "images" / f"{cle}-{theme}.webp", quality=88, method=6)

# --- Carte du NDVI : celle du TP4, détourée et posée sur le même cadre ---
source = np.asarray(Image.open(TP4 / "tp4_carte_ndvi_2023.png").convert("RGB"))
morceaux, _ = ndimage.label((source < 250).any(axis=2), structure=np.ones((3, 3)))
taille = np.bincount(morceaux.ravel())
taille[0] = 0
lignes, cols = np.where(morceaux == taille.argmax())           # le continent est le plus gros morceau
g0, b0, d0, h0 = max(getattr(tous.union_all(), "geoms", [tous.union_all()]), key=lambda g: g.area).bounds
px, py = (d0 - g0) / (cols.max() - cols.min()), (h0 - b0) / (lignes.max() - lignes.min())
print("NDVI, mètres par pixel :", round(px, 1), round(py, 1))
grille = from_origin(g0 - cols.min() * px, h0 + lignes.min() * py, px, py)
dehors = geometry_mask(tous.geometry, source.shape[:2], grille)
rgba = np.dstack([source, np.where(dehors, 0, 255).astype("uint8")])
c0, l0 = round((x0 - grille.c) / px), round((grille.f - y0) / py)
cadre = (c0, l0, c0 + round(largeur * ECHELLE / px), l0 + round(hauteur * ECHELLE / py))
Image.fromarray(rgba).crop(cadre).save(SITE / "images" / "ndvi.webp", quality=88, method=6)

print(json.dumps({k: v for k, v in donnees.items() if k not in ("districts", "regions", "afrique", "lac")}, ensure_ascii=False))
print("LL BH :", dep.loc[dep["lisa_bh"] == "LL", "departement"].tolist(), "| autres :",
      dep.loc[~dep["lisa_bh"].isin(["", "LL"]), ["departement", "region", "lisa_bh"]].values.tolist())
print(dep[dep["lisa"] != ""].groupby(["lisa", "region"]).size().to_dict())
