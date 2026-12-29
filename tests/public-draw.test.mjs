import test from "node:test";
import assert from "node:assert/strict";
import { publicDrawLabel } from "../src/lib/public-draw.ts";

test("public wheel labels cover empty and all draw states", () => {
  assert.equal(publicDrawLabel(null), "À espera do próximo sorteio");
  for (const [status, label] of [
    ["WAITING", "Sorteio a preparar"],
    ["SCHEDULED", "Sorteio agendado"],
    ["SPINNING", "Sorteio em direto"],
    ["COMPLETED", "Sorteio concluído"],
  ]) assert.equal(publicDrawLabel({ status }), label);
});
