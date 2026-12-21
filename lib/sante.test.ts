import { test } from "node:test";
import assert from "node:assert/strict";
import { MOTS_SANTE } from "./sante.ts";
test("mots de santé", () => {
  for (const t of ["J'ai une hernie discale", "j'ai une sciatique", "Je suis enceinte", "de l'arthrose", "mal au dos le matin"]) assert.ok(MOTS_SANTE.test(t), t);
  for (const t of ["J'ai trop chaud", "Il est trop ferme", "Je dors à deux"]) assert.ok(!MOTS_SANTE.test(t), t);
});
