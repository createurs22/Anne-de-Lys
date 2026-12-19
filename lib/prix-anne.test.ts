// Lancer : npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { prixAffiches, prixAnne } from "./prix-anne.ts";

test("prix d'Anne des modèles de référence en 160 × 200", () => {
  assert.equal(prixAnne(219500), 1539); // Bassinot
  assert.equal(prixAnne(349900), 2449); // Calliste / Galactique
  assert.equal(prixAnne(167700), 1179); // Dauphine
  assert.equal(prixAnne(142700), 999); // Marquette
});

test("un prix qui finit déjà par 9 est gardé", () => {
  assert.equal(prixAnne(141300), 989); // 989,1 → 989
});

test("seuls les matelas et sommiers Epeda changent de prix", () => {
  assert.deepEqual(prixAffiches(2195, "Epeda", "matelas"), { prix: 1539, prixConseille: 2195 });
  assert.deepEqual(prixAffiches(89, "Epeda", "protection"), { prix: 89, prixConseille: null });
  assert.deepEqual(prixAffiches(129, "Drouault", "oreiller"), { prix: 129, prixConseille: null });
});
