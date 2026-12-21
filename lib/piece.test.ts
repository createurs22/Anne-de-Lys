import { test } from "node:test";
import assert from "node:assert/strict";
import { libelleAjout, pieceNommee } from "./piece.ts";
test("la pièce toujours nommée, catégorie avant le nom", () => {
  assert.equal(libelleAjout("tete_de_lit", "Prestige"), "Ajouter la tête de lit Prestige");
  assert.equal(pieceNommee("sommier", "Suite"), "le sommier Suite");
});
