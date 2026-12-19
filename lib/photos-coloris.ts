// Photos Epeda des compositions par coloris (fichiers « DEDICACE 2025 DS » du projet, copiés dans public/coloris).
// Seulement de vraies photos : quand le coloris choisi n'a pas de photo, on montre la plus proche et une vignette du tissu.
type Photo = { sommier: string; tete: boolean; coloris: string; src: string; legende: string };

const PHOTOS: Photo[] = [
  { sommier: "sommier-celeste", tete: true, coloris: "Trame Mordore", src: "/coloris/ensemble-calliste-trame-mordore.webp", legende: "Calliste, sommier Céleste et tête de lit, en tramé mordoré" },
  { sommier: "sommier-celeste", tete: true, coloris: "Terracotta", src: "/coloris/ensemble-calliste-terracotta.webp", legende: "Calliste, sommier Céleste et tête de lit, en terracotta" },
  { sommier: "sommier-celeste", tete: false, coloris: "Trame Mordore", src: "/coloris/calliste-trame-mordore.webp", legende: "Calliste sur sommier Céleste, en tramé mordoré" },
  { sommier: "sommier-celeste", tete: false, coloris: "Terracotta", src: "/coloris/calliste-terracotta.webp", legende: "Calliste sur sommier Céleste, en terracotta" },
  { sommier: "sommier-celeste", tete: false, coloris: "Trame Argente", src: "/coloris/calliste-trame-argente.webp", legende: "Calliste sur sommier Céleste, en tramé argenté" },
  { sommier: "sommier-celeste", tete: false, coloris: "Trame Denim", src: "/coloris/calliste-trame-denim.webp", legende: "Calliste sur sommier Céleste, en tramé denim" },
  { sommier: "sommier-celeste", tete: false, coloris: "Velours Bleu", src: "/coloris/calliste-velours-bleu.webp", legende: "Calliste sur sommier Céleste, en velours bleu" },
  { sommier: "sommier-celeste", tete: false, coloris: "Vert D'Eau", src: "/coloris/morphee-vert-d-eau.webp", legende: "Morphée sur sommier Céleste, en vert d'eau" },
];

// La photo de la composition : d'abord le bon coloris avec ou sans tête, sinon la même composition dans un autre coloris.
export function photoComposition(sommierRef: string | null | undefined, avecTete: boolean, coloris: string | null | undefined) {
  if (!sommierRef) return null;
  const du = PHOTOS.filter((p) => p.sommier === sommierRef);
  if (!du.length) return null;
  const exacte =
    du.find((p) => p.coloris === coloris && p.tete === avecTete) ?? du.find((p) => p.coloris === coloris);
  if (exacte) return { ...exacte, exacte: true };
  const proche = du.find((p) => p.tete === avecTete) ?? du[0];
  return { ...proche, exacte: false };
}
