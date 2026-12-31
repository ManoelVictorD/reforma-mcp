import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { checkRateLimit, resetRateLimits } from "../rate-limit.js";

// MC/DC: aceitar exige mesma ferramenta abaixo do teto na janela.
// Teto atingido recusa, outra ferramenta aceita e janela zerada
// aceita de novo, cada condicao decidindo de forma independente.
describe("A200 MC/DC e codificacao segura", () => {
  it("cada condicao do limite decide de forma independente", () => {
    resetRateLimits();
    for (let i = 0; i < 120; i++) expect(checkRateLimit("aliquota")).toBe(true);
    expect(checkRateLimit("aliquota")).toBe(false);
    expect(checkRateLimit("calendario")).toBe(true);
    resetRateLimits();
    expect(checkRateLimit("aliquota")).toBe(true);
  });
  it("padrao de codificacao e analisador presentes", () => {
    expect(readFileSync("docs/CODIFICACAO-SEGURA.md", "utf8")).toContain("PW.5.1");
    expect(readFileSync("eslint.config.mjs", "utf8").length).toBeGreaterThan(0);
    expect(readFileSync("docs/SLO.md", "utf8")).toContain("Caixa-preta");
  });
});
