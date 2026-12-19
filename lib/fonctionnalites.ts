// Interrupteurs de fonctionnalités.
// Invitation du conjoint : retirée du MVP le 18/12/2026 (elle compliquait le parcours et faisait buguer Anne
// en fin de parcours). Le code reste en place ; pour la rallumer, mettre NEXT_PUBLIC_INVITATION_CONJOINT=true
// dans Vercel (variable publique : lue par le serveur et par le navigateur) puis redéployer.
export const INVITATION_CONJOINT = process.env.NEXT_PUBLIC_INVITATION_CONJOINT === "true";
