import { describe, expect, it, beforeEach } from "vitest";
import { linhaDoTempoInputSchema } from "../tools/linha-do-tempo.js";
import { aliquotaInputSchema } from "../tools/aliquota.js";
import { simplesInputSchema } from "../tools/simples.js";
import { splitPaymentInputSchema } from "../tools/split-payment.js";
import { cclassTribInputSchema } from "../tools/cclasstrib.js";
import { consultaAliquotaHandler } from "../tools/aliquota.js";
import { consultaCclassTribHandler } from "../tools/cclasstrib.js";
import { resetRateLimits } from "../rate-limit.js";
import { resultJson } from "./helpers.js";

/**
 * Teste adversário (A21, em escala de unitário): entradas malformadas,
 * hostis e absurdas. O sistema deve REJEITAR com erro estruturado —
 * nunca quebrar, nunca executar nada e nunca vazar detalhe interno.
 * Nenhuma tool escreve, lê arquivo ou executa comando: a entrada só
 * vira filtro de um JSON estático validado.
 */
describe("validação de entrada (M1/A9)", () => {
  it("ano como string, ano fora da faixa e ano absurdo são rejeitados", () => {
    expect(linhaDoTempoInputSchema.safeParse({ ano: "2027" }).success).toBe(false);
    expect(linhaDoTempoInputSchema.safeParse({ ano: 1800 }).success).toBe(false);
    expect(linhaDoTempoInputSchema.safeParse({ ano: 99999 }).success).toBe(false);
    expect(linhaDoTempoInputSchema.safeParse({ ano: 2027.5 }).success).toBe(false);
    expect(linhaDoTempoInputSchema.safeParse({ ano: null }).success).toBe(false);
  });

  it("tema, datas e tipos errados são rejeitados", () => {
    expect(linhaDoTempoInputSchema.safeParse({ tema: "x" }).success).toBe(false);
    expect(linhaDoTempoInputSchema.safeParse({ de: "2027-13-45" }).success).toBe(false);
    // Data no formato certo, mas inexistente no calendário.
    expect(linhaDoTempoInputSchema.safeParse({ de: "2027-02-30" }).success).toBe(false);
    expect(linhaDoTempoInputSchema.safeParse({ de: "2027-02-29" }).success).toBe(false);
    expect(linhaDoTempoInputSchema.safeParse({ de: "2028-02-29" }).success).toBe(true);
    expect(linhaDoTempoInputSchema.safeParse({ de: 20270101 }).success).toBe(false);
    expect(linhaDoTempoInputSchema.safeParse({ ate: "ontem" }).success).toBe(false);
    expect(linhaDoTempoInputSchema.safeParse([]).success).toBe(false);
  });

  it("strings gigantes e payloads de injeção são rejeitados nos esquemas", () => {
    const gigante = "x".repeat(100_000);
    expect(linhaDoTempoInputSchema.safeParse({ tema: gigante }).success).toBe(false);
    expect(linhaDoTempoInputSchema.safeParse({ tema: "__proto__" }).success).toBe(false);
    expect(linhaDoTempoInputSchema.safeParse({ tema: "<script>alert(1)</script>" }).success).toBe(false);
    expect(aliquotaInputSchema.safeParse({ ano: 2027, tratamento: "'; DROP TABLE aliquotas; --" }).success).toBe(false);
    expect(simplesInputSchema.safeParse({ perfil: "constructor" }).success).toBe(false);
    expect(splitPaymentInputSchema.safeParse({ meio: "../../etc/passwd" }).success).toBe(false);
  });

  it("cClassTrib: só 6 dígitos exatos passam", () => {
    expect(cclassTribInputSchema.safeParse({ codigo: "000001" }).success).toBe(true);
    expect(cclassTribInputSchema.safeParse({ codigo: "00000" }).success).toBe(false);
    expect(cclassTribInputSchema.safeParse({ codigo: "0000001" }).success).toBe(false);
    expect(cclassTribInputSchema.safeParse({ codigo: "ABCDEF" }).success).toBe(false);
    expect(cclassTribInputSchema.safeParse({ codigo: "000001 " }).success).toBe(false);
    expect(cclassTribInputSchema.safeParse({ codigo: "" }).success).toBe(false);
    expect(cclassTribInputSchema.safeParse({ codigo: null }).success).toBe(false);
    // Alguns clientes enviam o código como número: a coerção normaliza.
    expect(cclassTribInputSchema.safeParse({ codigo: 1 }).success).toBe(false);
    expect(cclassTribInputSchema.safeParse({ codigo: 1 }).success).toBe(false);
  });

  it("aliquota: ano 2026 e 2034 são rejeitados; tratamento inválido também", () => {
    expect(aliquotaInputSchema.safeParse({ ano: 2026 }).success).toBe(false);
    expect(aliquotaInputSchema.safeParse({ ano: 2034 }).success).toBe(false);
    expect(aliquotaInputSchema.safeParse({ ano: 2027, tratamento: "reducao_99" }).success).toBe(false);
    expect(aliquotaInputSchema.safeParse({ ano: 2027 }).success).toBe(true);
  });
});

describe("erro sem vazar informação (A8)", () => {
  beforeEach(() => {
    resetRateLimits();
  });

  it("erro de tool não contém stack trace nem caminho interno", async () => {
    const result = await consultaCclassTribHandler({ codigo: "000002" });
    expect(result.isError).toBe(true);
    const json = resultJson(result);
    expect(json.erro).toBe("codigo_nao_catalogado");
    const texto = JSON.stringify(json);
    expect(texto).not.toMatch(/node:internal/);
    expect(texto).not.toMatch(/\/home\//);
    expect(texto).not.toMatch(/\bat \w+ \(/);
    expect(texto).not.toMatch(/Error:/);
  });

  it("handler válido não é erro e não vaza nada", async () => {
    const result = await consultaAliquotaHandler({ ano: 2027 });
    expect(result.isError).toBeFalsy();
    const texto = JSON.stringify(resultJson(result));
    expect(texto).not.toMatch(/\/home\//);
  });
});

describe("rate limiting por tool (M2)", () => {
  beforeEach(() => {
    resetRateLimits();
  });

  it("a 121ª chamada em 1 minuto é barrada com limite_excedido", async () => {
    let ultimo = await consultaAliquotaHandler({ ano: 2027 });
    for (let i = 1; i < 121; i++) {
      ultimo = await consultaAliquotaHandler({ ano: 2027 });
    }
    expect(ultimo.isError).toBe(true);
    expect(resultJson(ultimo).erro).toBe("limite_excedido");
    resetRateLimits();
    const depois = await consultaAliquotaHandler({ ano: 2027 });
    expect(depois.isError).toBeFalsy();
  }, 30_000);
});
