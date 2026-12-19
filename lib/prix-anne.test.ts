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

test("sommiers, têtes de lit et largeurs (prompt CTO du 19/12/2026, 1 h 25)", () => {
  assert.equal(prixAnne(87100), 619); // Suite 160 × 200
  assert.equal(prixAnne(102000), 719); // Laiton 160 × 200
  assert.equal(prixAnne(69900), 489); // Douceur 160
  assert.equal(prixAnne(114500), 809); // Molitor 80 × 200
  assert.equal(prixAnne(131700), 929); // Bassinot 80 × 200
  assert.equal(prixAnne(100500), 709); // Suite 2 × 80
  assert.equal(prixAnne(67000), 469); // Carré Chic 160
  assert.equal(prixAnne(81300), 569); // Prestige 160
});

test("exception : Céleste 160 × 200 à 1 050 €, prix conseillé inchangé", () => {
  assert.deepEqual(prixAffiches(1556, "Epeda", "sommier", "sommier-celeste", "160x200"), { prix: 1050, prixConseille: 1556 });
  assert.deepEqual(prixAffiches(1556, "Epeda", "sommier", "sommier-celeste", "150x200"), { prix: 1089, prixConseille: 1556 });
  assert.equal(2449 + 1050, 3499); // Calliste + Céleste
});

test("pieds au prix Epeda, sans prix conseillé", () => {
  assert.deepEqual(prixAffiches(48, "Epeda", "pieds"), { prix: 48, prixConseille: null });
});

test("seuls les matelas et sommiers Epeda changent de prix", () => {
  assert.deepEqual(prixAffiches(2195, "Epeda", "matelas"), { prix: 1539, prixConseille: 2195 });
  assert.deepEqual(prixAffiches(89, "Epeda", "protection"), { prix: 89, prixConseille: null });
  assert.deepEqual(prixAffiches(129, "Drouault", "oreiller"), { prix: 129, prixConseille: null });
});
