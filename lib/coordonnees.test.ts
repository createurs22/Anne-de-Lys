import { test } from "node:test";
import assert from "node:assert/strict";
import { erreurChamp, normaliserTel, phraseRelecture } from "./coordonnees.ts";
import { zoneDe, phraseZone } from "./livraison-config.ts";

test("téléphone avec ou sans espaces, avec ou sans +33", () => {
  assert.equal(normaliserTel("+33 6 12 34 56 78"), "0612345678");
  assert.equal(normaliserTel("06.12.34.56.78"), "0612345678");
  assert.equal(erreurChamp("telephone", "06 12 34 56 78"), null);
  assert.equal(erreurChamp("telephone", "06 12 34 56 7"), "Il manque un chiffre à votre numéro.");
});
test("adresse sans numéro", () => {
  assert.equal(erreurChamp("adresse", "rue de la Paix"), "Il manque le numéro de rue.");
  assert.equal(erreurChamp("adresse", "12 rue de la Paix"), null);
});
test("relecture", () => {
  assert.equal(
    phraseRelecture({ prenom: "Claire", nom: "Martin", adresse: "12 rue de la Paix", etage: "3", ascenseur: "oui" }),
    "Je livre donc Claire Martin, 12 rue de la Paix, 3e étage avec ascenseur. Tout est juste ?"
  );
});
test("zones : la France entière sauf les îles", () => {
  assert.ok(zoneDe("75002"));
  assert.ok(zoneDe("33000"));
  assert.equal(zoneDe("20000"), null);
  assert.equal(zoneDe("56360"), null);
  assert.equal(zoneDe("17310"), null);
  assert.equal(zoneDe("97400"), null);
  assert.match(phraseZone("75002"), /^Paris 2e, c'est dans ma zone : livraison jusque dans la chambre possible\./);
});

import { coordonnees } from "./coordonnees.ts";
test("aucune commande sans coordonnées complètes et relues", () => {
  const ok = {
    prenom: "Claire", nom: "Martin", email: "claire@exemple.fr", telephone: "06 12 34 56 78", adresse: "12 rue de la Paix",
    codePostal: "75002", ville: "Paris", etage: "3", ascenseur: "oui", relu: true,
  };
  assert.ok(coordonnees.safeParse(ok).success);
  assert.equal(coordonnees.safeParse({ ...ok, relu: undefined }).success, false);
  assert.equal(coordonnees.safeParse({ ...ok, etage: "" }).success, false);
  assert.equal(coordonnees.safeParse({ ...ok, ascenseur: undefined }).success, false);
  assert.equal(coordonnees.safeParse({ ...ok, telephone: "01 42 00 00 00" }).success, false);
  assert.equal(coordonnees.safeParse({ ...ok, telephone: "" }).success, false);
});
