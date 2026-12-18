# Détails tirés du catalogue pour la présentation d'Anne (corrections du test du 18/12/2026) :
#   capitonne  : seuls la Dédicace, Chaillot-Bassinot / Zéphyr et Macassar / Gaya sont capitonnés (règle d'Alex,
#                recoupée avec la mention « capitonnage » des fiches) ; les autres ont un tissu stretch.
#   garnissage : { "hiver": …, "ete": … } ou { "deuxFaces": … }, lu dans la description du catalogue (rien d'inventé).
# Appelé par build_catalogue.py, et lançable seul : python3 scripts/details_catalogue.py lib/catalogue-epeda.json
import json, re, sys

CAPITONNES = {"Chaillot", "Bassinot", "Zéphyr", "Macassar", "Gaya"}
JUMEAUX = {"Bassinot": "Chaillot", "Chaillot": "Bassinot", "Marquette": "Broadway", "Broadway": "Marquette",
           "Zéphyr": "Chaillot", "Gaya": "Macassar", "Embrun": "Marquette", "Atoll": "Gatsby", "Flore": "Dauphine",
           "Brume": "Orphéon", "Nymphe": "Molitor"}


def propre(t):
    t = re.split(r"\s+-\s+Certification|\s+Certification", t)[0]
    return re.sub(r"\s+", " ", t).strip(" :/-")


def lire_garnissage(desc):
    if not desc:
        return None
    m = re.search(r"Faces? hiver\s*:+\s*(.+?)\s*/?\s*Faces? été\s*:+\s*(.+)$", desc)
    if m:
        return {"hiver": propre(m.group(1)), "ete": propre(m.group(2))}
    m = re.search(r"Faces hiver et été\s*:+\s*(.+)$", desc) or re.search(r"Face de couchage\s*:+\s*(.+)$", desc)
    if m:
        return {"deuxFaces": propre(m.group(1))}
    return None


def ajouter_details(produits):
    par_nom = {p["nom"]: p for p in produits if p["categorie"] == "matelas"}
    for p in produits:
        if p["marque"] != "Epeda" or p["categorie"] not in ("matelas", "pack"):
            continue
        p["capitonne"] = p["collection"] == "Dédicace" or p["nom"] in CAPITONNES
        g = lire_garnissage(p.get("description"))
        if not g and p["nom"] in JUMEAUX and JUMEAUX[p["nom"]] in par_nom:
            g = lire_garnissage(par_nom[JUMEAUX[p["nom"]]].get("description"))
        if g:
            p["garnissage"] = g
        else:
            p.pop("garnissage", None)
    return produits


if __name__ == "__main__":
    f = sys.argv[1]
    produits = json.load(open(f, encoding="utf-8"))
    ajouter_details(produits)
    json.dump(produits, open(f, "w", encoding="utf-8"), ensure_ascii=False)
    for p in produits:
        if p["categorie"] == "matelas" and p["marque"] == "Epeda":
            print(p["nom"], p.get("capitonne"), p.get("garnissage"))
