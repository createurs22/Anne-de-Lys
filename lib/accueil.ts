// La vraie matière d'accueil de chaque matelas (catalogues Epeda 2025 et référentiel ; Alex pour la Marquette),
// montrée dans la couche du garnissage de la coupe : sinon on croit à un matelas tout en mémoire de forme
// (test du 19/12/2026, 18 h). Absente = pas de couche d'accueil particulière au-dessus des ressorts.
export const ACCUEIL: Record<string, string> = {
  "matelas-marquette": "1 cm de mousse à mémoire de forme (face hiver)",
  "matelas-broadway": "1 cm de mousse à mémoire de forme (face hiver)",
  "matelas-embrun": "1 cm de mousse à mémoire de forme (face hiver)",
  "matelas-molitor": "6 cm de mousse à mémoire de forme",
  "matelas-nymphe": "6 cm de mousse à mémoire de forme",
  "matelas-orpheon": "2 cm de latex naturel (face hiver)",
  "matelas-brume": "2 cm de latex naturel (face hiver)",
  "matelas-macassar": "3 cm de latex naturel (face hiver)",
  "matelas-gaya": "3 cm de latex naturel (face hiver)",
  "matelas-gatsby": "mousse Ond'Air (face hiver)",
  "matelas-atoll": "mousse Ond'Air (face hiver)",
  "matelas-bassinot": "Plumil, une matière aérienne",
  "matelas-chaillot": "Plumil, une matière aérienne",
  "matelas-zephyr": "Plumil, une matière aérienne",
  "matelas-morphee": "3,5 cm de mousse à mémoire de forme",
  "matelas-galactique": "4 cm de matière alvéolaire haute fermeté",
  "matelas-perseides": "4 cm de latex naturel",
  "matelas-lyrides": "5 cm de matière alvéolaire Black Graphite",
  "matelas-astree": "8 cm de matière alvéolaire ultra cocooning",
  "matelas-cassiopee": "7,7 cm de latex naturel Talalay",
};
export const accueilDe = (ref: string) => ACCUEIL[ref];
