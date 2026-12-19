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
test("zones : métropole sans la Corse", () => {
  assert.ok(zoneDe("75002"));
  assert.ok(zoneDe("33000"));
  assert.equal(zoneDe("20000"), null);
  assert.equal(zoneDe("97400"), null);
  assert.match(phraseZone("75002"), /^Paris 2e, c'est dans ma zone : livraison jusque dans la chambre possible\./);
});
