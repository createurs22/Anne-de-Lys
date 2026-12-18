// Le conjoint entre dans la décision (maquettes du 18/12/2026, page 1, écrans 1 à 3).
// Questions et profil partagés entre le serveur et l'interface.

export const QUESTIONS_CONJOINT = [
  {
    cle: "reveil",
    question: "Le matin, sur votre lit actuel, vous vous réveillez…",
    reponses: ["Reposé, rien à signaler", "Le dos un peu raide", "Avec la sensation de m'être enfoncé", "Fatigué, sans savoir pourquoi"],
  },
  {
    cle: "confort",
    question: "Le lit idéal, pour vous, il est plutôt…",
    reponses: ["Moelleux : on s'y enfonce un peu", "Équilibré : ni trop, ni trop peu", "Ferme : on est porté"],
  },
  {
    // Fourchettes de la maquette. Question ouverte (Alex) : curseur au pas de 5 kg pour la règle des 25 kg ?
    cle: "gabarit",
    question: "Votre gabarit, à peu près ?",
    reponses: ["Moins de 60 kg", "De 60 à 80 kg", "De 80 à 100 kg", "Plus de 100 kg"],
  },
] as const;

export type ReponsesConjoint = { reveil?: string; confort?: string; gabarit?: string };

export type ProfilDormeur = { titre: string; traits: string[] };

const REVEIL: [RegExp, string][] = [
  [/repos/i, "Se réveille reposé"],
  [/raide/i, "Se réveille raide"],
  [/enfonc/i, "Se réveille enfoncé"],
  [/fatigu/i, "Se réveille fatigué"],
];
const CONFORT: [RegExp, string, string][] = [
  [/moelleux/i, "Moelleux", "Aime l'accueil enveloppant"],
  [/quilibr/i, "Équilibré", "Ni trop ferme, ni trop moelleux"],
  [/ferme/i, "Ferme", "Veut être porté"],
];

// Le profil montré à l'autre personne : un titre et trois traits, pas le détail des réponses libres.
export function profilDepuisReponses(r: ReponsesConjoint): ProfilDormeur {
  const c = CONFORT.find(([re]) => re.test(r.confort ?? ""));
  const reveil = REVEIL.find(([re]) => re.test(r.reveil ?? ""))?.[1] ?? (r.reveil ? "A son ressenti à lui" : null);
  return {
    titre: c?.[1] ?? "À préciser",
    traits: [reveil, c?.[2] ?? null, r.gabarit && /kg/.test(r.gabarit) ? r.gabarit : null].filter((x): x is string => !!x),
  };
}

export type EtatInvitation = {
  jeton: string;
  prenomConjoint: string;
  prenomClient?: string;
  repondu: boolean;
  envoyeeLe?: string; // le client a partagé le lien (état gardé avec le projet)
  profil?: ProfilDormeur;
  reponses?: ReponsesConjoint; // seulement pour Anne (résumé envoyé dans la conversation)
};

export const messageInvitation = (prenomConjoint: string) =>
  `${prenomConjoint ? `${prenomConjoint}, j` : "J"}e prépare notre futur lit avec Anne de Lys. Elle aimerait ton avis. 3 questions, 2 minutes.`;
