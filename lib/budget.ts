// Boutons de la question du budget, en prix d'Anne, par dimension (décision d'Alex du 19/12/2026).
// 160 × 200 : validé par Alex. 140 × 190 et « matelas seul » : propositions de la DA, à confirmer.
export const NE_SAIT_PAS = "Je ne sais pas encore";

export const BUDGET_LITERIE: Record<string, string[]> = {
  "160x200": ["Moins de 1 500 €", "1 500 à 2 500 €", "2 500 à 3 500 €", "Plus de 3 500 €"],
  "140x190": ["Moins de 1 200 €", "1 200 à 2 000 €", "2 000 à 3 000 €", "Plus de 3 000 €"],
};

// Le client garde son sommier : budget du matelas seul (proposition de la DA, à confirmer).
export const BUDGET_MATELAS_SEUL = ["Moins de 1 000 €", "1 000 à 1 600 €", "1 600 à 2 500 €", "Plus de 2 500 €"];

export function consignesBudget() {
  const lignes = Object.entries(BUDGET_LITERIE).map(
    ([dim, b]) => `- ${dim.replace("x", " × ")} : ${[...b, NE_SAIT_PAS].join(" · ")}`
  );
  return `

# Boutons du budget (donnés par le site)
Question : « Quel budget prévoyez-vous pour votre literie, matelas et sommier ? »
${lignes.join("\n")}
- Autre dimension : reprends les fourchettes de la dimension la plus proche.
Si le client a dit qu'il garde son sommier : « Quel budget prévoyez-vous pour votre matelas ? » : ${[...BUDGET_MATELAS_SEUL, NE_SAIT_PAS].join(" · ")}`;
}
