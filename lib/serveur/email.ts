// Envoi d'e-mails via Resend (API HTTP). Clé posée par l'intégration Vercel : RESEND_API_KEY.
const EXPEDITEUR = process.env.EMAIL_EXPEDITEUR ?? "Anne de Lys <anne@annedelys.fr>";

export async function envoyerLienConnexion(email: string, lien: string, duree = "15 minutes") {
  const cle = process.env.RESEND_API_KEY;
  if (!cle) throw new Error("Envoi d'e-mails non configuré (RESEND_API_KEY).");
  const html = `
  <div style="background:#F8F5EE;padding:40px 0;font-family:Helvetica,Arial,sans-serif">
    <div style="max-width:480px;margin:0 auto;background:#ffffff;border:1px solid #E1DCD2;border-radius:16px;padding:40px 36px;color:#162442">
      <p style="font-family:Georgia,serif;font-size:28px;margin:0 0 4px">Anne <i>de</i> Lys</p>
      <p style="font-size:11px;letter-spacing:2px;color:#7A5C1E;margin:0 0 32px">CONSEILLÈRE LITERIE</p>
      <p style="font-size:16px;line-height:1.6;margin:0 0 28px">Bonjour,<br/>voici votre lien pour retrouver vos projets. Il est valable ${duree}.</p>
      <a href="${lien}" style="display:inline-block;background:#162442;color:#F8F5EE;text-decoration:none;padding:14px 28px;border-radius:999px;font-size:15px">Me connecter</a>
      <p style="font-size:12px;color:#737373;line-height:1.5;margin:32px 0 0">Vous n'avez rien demandé ? Ignorez simplement cet e-mail.</p>
    </div>
  </div>`;
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${cle}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: EXPEDITEUR,
      to: [email],
      subject: "Votre lien de connexion · Anne de Lys",
      html,
      text: `Bonjour,\n\nVoici votre lien pour retrouver vos projets (valable ${duree}) :\n${lien}\n\nAnne de Lys`,
    }),
  });
  if (!r.ok) throw new Error(`Resend ${r.status} : ${await r.text()}`);
}

// Le conjoint a répondu : on prévient la personne qui l'a invité (si elle a laissé son e-mail).
export async function envoyerReponseConjoint(email: string, prenomConjoint: string, lien: string) {
  const cle = process.env.RESEND_API_KEY;
  if (!cle) throw new Error("Envoi d'e-mails non configuré (RESEND_API_KEY).");
  const qui = prenomConjoint || "La personne que vous avez invitée";
  const html = `
  <div style="background:#F8F5EE;padding:40px 0;font-family:Helvetica,Arial,sans-serif">
    <div style="max-width:480px;margin:0 auto;background:#ffffff;border:1px solid #E1DCD2;border-radius:16px;padding:40px 36px;color:#162442">
      <p style="font-family:Georgia,serif;font-size:28px;margin:0 0 4px">Anne <i>de</i> Lys</p>
      <p style="font-size:11px;letter-spacing:2px;color:#7A5C1E;margin:0 0 32px">CONSEILLÈRE LITERIE · IA</p>
      <p style="font-size:16px;line-height:1.6;margin:0 0 28px">Bonjour,<br/>${qui} a répondu à mes trois questions. Je peux maintenant vous proposer un lit pour vous deux.</p>
      <a href="${lien}" style="display:inline-block;background:#162442;color:#F8F5EE;text-decoration:none;padding:14px 28px;border-radius:999px;font-size:15px">Voir nos deux profils</a>
      <p style="font-size:12px;color:#737373;line-height:1.5;margin:32px 0 0">Anne de Lys est une intelligence artificielle. Vous recevez ce message parce que vous avez demandé à être prévenu(e).</p>
    </div>
  </div>`;
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${cle}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: EXPEDITEUR,
      to: [email],
      subject: `${qui} a répondu · Anne de Lys`,
      html,
      text: `Bonjour,\n\n${qui} a répondu à mes trois questions. Voir vos deux profils : ${lien}\n\nAnne de Lys (une IA)`,
    }),
  });
  if (!r.ok) throw new Error(`Resend ${r.status} : ${await r.text()}`);
}

// « Le partager avec mon conjoint » (19/12/2026, 18 h) : un seul e-mail, avec le lien du lit en lecture seule.
// L'adresse du conjoint ne sert qu'à cet envoi : elle n'est pas enregistrée, aucun message commercial.
export async function envoyerPartageLit(email: string, de: string, lien: string) {
  const cle = process.env.RESEND_API_KEY;
  if (!cle) throw new Error("Envoi d'e-mails non configuré (RESEND_API_KEY).");
  const echap = (s: string) => s.replace(/[<>&"]/g, "");
  const qui = echap(de);
  const html = `
  <div style="background:#F8F5EE;padding:40px 0;font-family:Helvetica,Arial,sans-serif">
    <div style="max-width:480px;margin:0 auto;background:#ffffff;border:1px solid #E1DCD2;border-radius:16px;padding:40px 36px;color:#162442">
      <p style="font-family:Georgia,serif;font-size:28px;margin:0 0 4px">Anne <i>de</i> Lys</p>
      <p style="font-size:11px;letter-spacing:2px;color:#7A5C1E;margin:0 0 32px">CONSEILLÈRE LITERIE · IA</p>
      <p style="font-size:16px;line-height:1.6;margin:0 0 28px">Bonjour,<br/>${qui} vous partage le lit composé avec moi, pour avoir votre avis.</p>
      <a href="${lien}" style="display:inline-block;background:#162442;color:#F8F5EE;text-decoration:none;padding:14px 28px;border-radius:999px;font-size:15px">Voir le lit</a>
      <p style="font-size:12px;color:#737373;line-height:1.5;margin:32px 0 0">Anne de Lys est une intelligence artificielle. Votre adresse n'a servi qu'à cet envoi : vous ne recevrez rien d'autre.</p>
    </div>
  </div>`;
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${cle}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: EXPEDITEUR,
      to: [email],
      reply_to: de,
      subject: "Un lit à regarder ensemble · Anne de Lys",
      html,
      text: `Bonjour,\n\n${qui} vous partage le lit composé avec Anne de Lys : ${lien}\n\nVotre adresse n'a servi qu'à cet envoi.\nAnne de Lys (une IA)`,
    }),
  });
  if (!r.ok) throw new Error(`Resend ${r.status} : ${await r.text()}`);
}
