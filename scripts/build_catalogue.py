# Construit le catalogue public d'Anne de Lys depuis le référentiel Epeda (onglets COFEL, SELLSY, FOURNISSEURS_EXT).
# Ne garde que des données publiques : noms, dimensions, coloris, descriptions, prix de vente TTC. Aucun prix d'achat.
import openpyxl, json, re, sys, collections, unicodedata
src = sys.argv[1]; out = sys.argv[2]
wb = openpyxl.load_workbook(src, read_only=True, data_only=True)

def slug(s):
    s = unicodedata.normalize("NFD", str(s)).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")

def clean_name(m):
    m = re.sub(r"\s+\d+$", "", str(m).strip())  # « ASTREE 2 » -> « ASTREE »
    m = m.replace("(", "").replace(")", "")
    return m.title().replace("Xtra", "Extra")

ACCENTS = {"Astree": "Astrée", "Perseides": "Perséides", "Morphee": "Morphée", "Cassiopee": "Cassiopée",
           "Celeste": "Céleste", "Orpheon": "Orphéon", "Zephyr": "Zéphyr", "Elite": "Élite", "Galactique": "Galactique",
           "Comete": "Comète", "Eclipse": "Éclipse", "Carre Chic": "Carré Chic", "Elegance": "Élégance"}
def joli(n):
    for k, v in ACCENTS.items():
        n = re.sub(rf"\b{k}\b", v, n)
    return n

# Descriptions Sellsy par EAN
desc = {}
ws = wb["SELLSY"]
for r in ws.iter_rows(min_row=5, values_only=True):
    ean, d = r[12], r[5]
    if ean and d and not str(r[4] or "").upper().startswith("EXPO"):
        desc.setdefault(str(ean), str(d).strip())
    if ean and d:
        desc.setdefault("expo:" + str(ean), str(d).strip())

GAMME = {"DEDICACE": "Dédicace", "GAMGA": "Dédicace", "DEDI": "Dédicace", "ART DECO": "Art Déco", "DECO": "Art Déco",
         "ORIGINES": "Origines", "CLDS": "Origines", "RELAX": "Relaxation", "GTPR": "Relaxation", "PROMO": "Sélection",
         "PIEDS": "Pieds", "PREST": "Services", "GMD": "Art Déco"}

def categorie(typo, gamme, inti):
    t = (typo or "").upper(); i = (inti or "").upper()
    if t == "MATELAS": return "matelas_relaxation" if gamme in ("RELAX",) else "matelas"
    if t == "MATELAS RELAXATION": return "matelas_relaxation"
    if t == "SOMMIER": return "sommier_relaxation" if gamme == "RELAX" else "sommier"
    if t == "TETE DE LIT": return "tete_de_lit"
    if t == "PIEDS": return "pieds"
    if t == "SURMATELAS": return "surmatelas"
    if t.startswith("PACK"): return "pack"
    if t == "COMPLEMENT":
        if i.startswith("SM "): return "surmatelas"
        if i.startswith("O "): return "oreiller"
        if i.startswith("CO "): return "couette"
        if i.startswith("PM") or i.startswith("TO "): return "protection"
    return None

def dim_key(inti, l, L, cat):
    m = re.search(r"\b2x0?(\d{2,3})x(\d{3})\b", str(inti))
    if m: return f"2x{int(m.group(1))}x{int(m.group(2))}"
    if cat == "tete_de_lit" and l: return str(int(l))
    if l and L: return f"{int(l)}x{int(L)}"
    m = re.search(r"(\d{2,3})x(\d{2,3})", str(inti))
    return f"{m.group(1)}x{m.group(2)}" if m else "unique"

EXCLU = ("Périmé", "EXPO uniquement", "confort à préciser")
produits = {}
ws = wb["COFEL"]
for r in ws.iter_rows(min_row=5, values_only=True):
    ean, refcomm, inti, modele, marque, gamme, typo, coul, l, L, ep = r[0], r[1], r[4], r[5], r[6], r[8], r[9], r[10], r[11], r[12], r[13]
    statut = str(r[21] or "")
    prix = r[27] if r[27] not in (None, 0) else r[19]
    if not inti or not prix or any(x in statut for x in EXCLU): continue
    cat = categorie(typo, gamme, inti)
    if not cat: continue
    base = modele or re.sub(r"\s+\d.*$", "", re.sub(r"^(O|CO|PM|SM|TO)\s+", "", str(refcomm)))
    if cat == "pieds": base = f"{modele} {inti}"
    nom = joli(clean_name(base))
    key = slug(f"{cat}-{nom}")
    p = produits.setdefault(key, {"ref": key, "nom": nom, "marque": {"EP": "Epeda", "BU": "Bultex", "ME": "Mérinos", "PS": "PLS"}.get(marque, "Epeda"),
                                  "collection": GAMME.get(gamme, gamme), "categorie": cat, "epaisseurCm": ep, "description": None,
                                  "coloris": [], "prix": {}, "fabriqueEnFrance": cat in ("matelas", "sommier", "matelas_relaxation", "sommier_relaxation", "pack") and not (modele or "").upper().startswith(("AURORE", "ELITE")), "source": "Epeda"})
    d = desc.get(str(ean)) or desc.get("expo:" + str(ean))
    if d and (not p["description"] or len(d) > len(p["description"])): p["description"] = d
    # Bug du « 336 coloris » (19/12/2026) : on compare le nom NORMALISÉ, sinon chaque ligne du tarif ajoutait un doublon.
    nom_coul = re.sub(r"\s+", " ", coul.strip()).title() if coul else None
    if nom_coul and nom_coul not in p["coloris"]: p["coloris"].append(nom_coul)
    k = dim_key(inti, l, L, cat)
    p["prix"][k] = min(p["prix"].get(k, 10**9), round(float(prix)))

# Drouault (fabriqué en France, Le Mans)
ws = wb["FOURNISSEURS_EXT"]
TYP = {"OREILLERS": "oreiller", "COUETTE": "couette", "PROTÈGE": "protection", "SURMATELAS": "surmatelas", "TRAVERSIN": "oreiller"}
for r in list(ws.iter_rows(min_row=5, values_only=True)):
    if not r[0] or r[1] != "Drouault": continue
    gamme, typo, taille, pv = r[2], str(r[4] or ""), r[5], r[24] or r[16]
    if not pv: continue
    cat = next((v for k, v in TYP.items() if k in typo.upper()), None)
    if not cat: continue
    nom = joli(str(gamme).title())
    key = slug(f"{cat}-drouault-{nom}")
    p = produits.setdefault(key, {"ref": key, "nom": nom, "marque": "Drouault", "collection": "Drouault", "categorie": cat,
                                  "epaisseurCm": None, "description": str(r[3]).title(), "coloris": [], "prix": {},
                                  "fabriqueEnFrance": True, "source": "Drouault"})
    p["prix"][str(taille).replace(" ", "")] = round(float(pv))

# Épaisseurs : le catalogue Epeda 2025 fait foi (décision d'Alex du 18/12/2026),
# le référentiel contient des erreurs (signalées à Youri).
EPAISSEUR_CATALOGUE = {"Macassar": 31, "Gaya": 31, "Chaillot": 29, "Bassinot": 29, "Zéphyr": 29, "Molitor": 29,
    "Nymphe": 29, "Dauphine": 27, "Flore": 27, "Orphéon": 27, "Brume": 27, "Broadway": 26, "Marquette": 26,
    "Embrun": 26, "Gatsby": 25, "Atoll": 25, "Galactique": 33,  # décision d'Alex du 19/12/2026 (le catalogue Epeda 2025 dit 32)
    "Perséides": 33, "Lyrides": 32, "Astrée": 33}
for p in produits.values():
    if p["categorie"] in ("matelas", "pack") and p["nom"] in EPAISSEUR_CATALOGUE:
        p["epaisseurCm"] = EPAISSEUR_CATALOGUE[p["nom"]]
        if p.get("description"):  # la hauteur écrite dans la description suit la même décision
            p["description"] = re.sub(r"Hauteur \d+ cm", f"Hauteur {p['epaisseurCm']} cm", p["description"])
# Têtes de lit : Douceur et Carré Chic font 6 cm (décision d'Alex du 19/12/2026, 18 h 07).
for p in produits.values():
    if p["categorie"] == "tete_de_lit" and p["nom"] in ("Douceur", "Carré Chic"):
        p["epaisseurCm"] = 6
        if p.get("description"):
            p["description"] = re.sub(r"Epaisseur\s*:\s*[\d.,]+\s*cm", "Epaisseur : 6 cm", p["description"])

res = sorted(produits.values(), key=lambda p: (p["categorie"], p["collection"], p["nom"]))

# Photos (public/produits/) : voir scripts/photos_catalogue.py
sys.path.insert(0, __import__("os").path.dirname(__file__))
from photos_catalogue import ajouter_photos
ajouter_photos(res)
from details_catalogue import ajouter_details
ajouter_details(res)
# Vocabulaire des sommiers (Alex, 19/12/2026) : ferme, médium ou moelleux ; jamais « équilibré » (mot de matelas).
for p in res:
    if p["categorie"] in ("sommier", "sommier_relaxation"):
        if p.get("confort") in ("équilibré", "medium"): p["confort"] = "médium"
        if p.get("description"): p["description"] = re.sub(r"(?i)confort (équilibré|medium)", "confort médium", p["description"])
json.dump(res, open(out, "w"), ensure_ascii=False, indent=0)
c = collections.Counter(p["categorie"] for p in res)
print(len(res), dict(c))
