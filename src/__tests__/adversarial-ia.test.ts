import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { runTool, ToolError } from "../tool-handler.js";
import { resetRateLimits } from "../rate-limit.js";

// Frente adversarial por IA (ESP-11/21): tool só responde dado catalogado,
// erro nunca vaza interno e o rate limit corta abuso/custo.
const fixtures = JSON.parse(
  readFileSync(new URL("../../tests/fixtures-adversarial-ia.json", import.meta.url), "utf8"),
) as { casos: { classe: string; entrada: string }[] };

describe("adversarial IA: fixtures x runTool", () => {
  it("fixtures cobrem as 7 classes", () => {
    expect(fixtures.casos).toHaveLength(7);
  });
  it("erro inesperado vira genérico sem stack/caminho", async () => {
    resetRateLimits();
    const r = await runTool("tool-teste-adv", () => { throw new Error("/home/segredo stack"); });
    const texto = JSON.stringify(r);
    expect(texto).toContain("erro_interno");
    expect(texto).not.toContain("/home/segredo");
  });
  it("ToolError mantém código seguro", async () => {
    resetRateLimits();
    const r = await runTool("tool-teste-adv2", () => { throw new ToolError("nao_catalogado", "Código não catalogado."); });
    expect(JSON.stringify(r)).toContain("nao_catalogado");
  });
});
