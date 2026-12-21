// La santé (Cerveau, sections 16 et 22 ; prompt CTO du 21/12/2026, A2) : confort sans promesse, le médecin ou le kiné,
// le numéro d'un conseiller. Jamais d'humour, jamais « Reprenons » après un message de santé.
// Même numéro que lib/contact.ts (gardé ici en clair pour les tests sans alias).
const TEL = "07 56 28 43 18";

export const MOTS_SANTE =
  /hernie|sciatique|arthrose|scoliose|lombalgie|lumbago|enceinte|grossesse|fibromyalgie|spondyl|discopathie|tendinite|op[ée]r[ée]e?|chirurgie|proth[èe]se|rhumatis|douleurs?\b|mal au dos|mal aux (reins|hanches|[ée]paules)|cervicales|kin[ée]|ost[ée]o|m[ée]decin/i;

export const PHRASE_SANTE = `Je ne peux pas vous promettre qu'un matelas soulagera votre dos : parlez-en à votre médecin ou à votre kiné. Je peux en revanche vous aider à trouver un confort qui vous tienne bien, et vous proposer d'en parler avec un conseiller : ${TEL}.`;

export const PHRASE_CONSEILLER = `Je préfère que vous en parliez à un conseiller : ${TEL}.`;
