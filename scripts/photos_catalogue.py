# Associe les photos de public/produits/ aux produits du catalogue (champs photo, photoCoupe, photoAmbiance).
# Appelé à la fin de build_catalogue.py, et lançable seul sur le catalogue existant :
#   python3 scripts/photos_catalogue.py lib/catalogue-epeda.json
# Jumeaux validés par Alex : Chaillot = Bassinot, Broadway = Marquette (mêmes photos).
# Photos des catalogues Epeda 2025 : catalogue de TEST, les collections définitives seront différentes.
import json, os, re, sys, unicodedata

DOSSIER = os.path.join(os.path.dirname(__file__), "..", "public", "produits")


def slug(s):
    s = unicodedata.normalize("NFD", str(s)).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")


# Nom du produit -> préfixe des fichiers « matelas-<x>-packshot / -coupe / -matiere »
MATELAS = {
    "bassinot": "chaillot-bassinot", "chaillot": "chaillot-bassinot",
    "marquette": "broadway-marquette", "broadway": "broadway-marquette",
    "dauphine": "dauphine", "gatsby": "gatsby", "macassar": "macassar", "molitor": "molitor", "orpheon": "orpheon",
    "atoll": "atoll", "brume": "brume", "embrun": "embrun", "flore": "flore", "gaya": "gaya", "nymphe": "nymphe",
    "zephyr": "zephyr",
}
# Photos HD détourées (prioritaires)
HD = {
    "matelas": {"bassinot": "chaillot", "chaillot": "chaillot", "marquette": "broadway", "broadway": "broadway",
                "calliste": "calliste", "galactique": "calliste"},  # Calliste = Galactique à l'œil (Alex, 18/12)
    "sommier": {"suite": "suite", "laiton": "laiton", "celeste": "celeste"},
}
HD_COUPE = {"bassinot": "chaillot-coupe", "chaillot": "chaillot-coupe"}
HD_AMBIANCE = {"bassinot": "chaillot-ensemble", "chaillot": "chaillot-ensemble", "calliste": "calliste-ensemble",
               "galactique": "calliste-ensemble"}


def existe(nom):
    return os.path.exists(os.path.join(DOSSIER, nom + ".webp"))


def chemin(nom):
    return f"/produits/{nom}.webp" if existe(nom) else None


def photos(p):
    cat, n = p["categorie"], slug(p["nom"])
    photo = coupe = ambiance = None
    if cat in ("matelas", "pack"):
        if n in HD["matelas"]:
            photo = chemin("hd-" + HD["matelas"][n])
        base = MATELAS.get(n)
        if base:
            photo = photo or chemin(f"matelas-{base}-packshot")
            coupe = chemin(f"matelas-{base}-coupe")
        if n in HD_COUPE:
            coupe = chemin("hd-" + HD_COUPE[n]) or coupe
        if n in HD_AMBIANCE:
            ambiance = chemin("hd-" + HD_AMBIANCE[n])
    elif cat == "matelas_relaxation":
        fin = n.rsplit("-", 1)[-1]
        photo = chemin({"en": "matelas-relaxation-enveloppant-packshot", "eq": "matelas-relaxation-equilibre-packshot",
                        "fe": "matelas-relaxation-ferme-packshot"}.get(fin, ""))
    elif cat == "sommier":
        photo = chemin("hd-" + HD["sommier"][n]) if n in HD["sommier"] else chemin(f"sommier-{n}")
    elif cat == "tete_de_lit":
        photo = chemin(f"tete-de-lit-{n}")
    elif cat == "pieds":
        if "centraux" in n:
            photo = chemin("pieds-reglable-central")
        elif "jumelage" in n:
            photo = chemin("pieds-reglable-rentre")
    return photo, coupe, ambiance


def ajouter_photos(produits):
    for p in produits:
        photo, coupe, ambiance = photos(p)
        for cle, val in (("photo", photo), ("photoCoupe", coupe), ("photoAmbiance", ambiance)):
            if val:
                p[cle] = val
            else:
                p.pop(cle, None)
    return produits


if __name__ == "__main__":
    f = sys.argv[1]
    produits = json.load(open(f, encoding="utf-8"))
    ajouter_photos(produits)
    json.dump(produits, open(f, "w", encoding="utf-8"), ensure_ascii=False)
    print(sum(1 for p in produits if p.get("photo")), "produits avec photo")
